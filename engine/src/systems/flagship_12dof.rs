use crate::rk4::rk4_step;

/// Physical geometry and parameter constants for System 03 (12-DOF Exam Mechanism).
pub const BEAM_LEN_M: f64 = 3.60;
pub const DISK_RADIUS_M: f64 = 0.42;
pub const ECCENTRIC_E_M: f64 = 0.20;
pub const PINION_TEETH_N2: usize = 10;
pub const PINION_PITCH_R_M: f64 = 0.16;
pub const PENDULUM_L1_M: f64 = 1.25;
pub const PENDULUM_L2_M: f64 = 1.15;
pub const COLLAR_S0_M: f64 = 0.55;
pub const COLLAR_S_MIN: f64 = 0.22;
pub const COLLAR_S_MAX: f64 = PENDULUM_L1_M - 0.18;
pub const CABLE_WHEEL_R_M: f64 = 0.22;

const DISK_X_MIN: f64 = -0.45;
const DISK_X_MAX: f64 = 0.42;
const BLOCK_Y_MIN: f64 = -0.35;
const BLOCK_Y_MAX: f64 = 0.48;
const DISK_BLOCK_MAX_DIFF: f64 = 0.56; // Enforces y - x >= -0.56 (no interpenetration)
const M4_U_MIN: f64 = -0.45;
const M4_U_MAX: f64 = 0.42;
const M5_W_MIN: f64 = -0.42;
const M5_W_MAX: f64 = 0.42;

/// State array order (24 elements):
///   0..12  positions q     = [z, beta, phi, x, psi, y, u, w, theta6, theta7, theta8, s]
///   12..24 velocities qdot = [z', beta', phi', x', psi', y', u', w', omega6, theta7', theta8', s']
#[derive(Debug, Clone)]
pub struct Flagship12Dof {
    pub g: f64,
    pub stiffness_scale: f64,
    pub damping_scale: f64,
    pub ignore_friction: bool,

    // Body masses & inertias
    pub m_beam: f64,
    pub i_beam: f64,
    pub m2: f64,
    pub m3: f64,
    pub m4: f64,
    pub m5: f64,
    pub j6: f64,
    pub jp: f64,
    pub gear_ratio: f64,
    pub m8: f64,
    pub m9: f64,
    pub l0: f64,

    // Gear actuator & subsystem lock bitmask
    pub tau6_mode: u8,
    pub tau6_amp: f64,
    pub tau6_freq: f64,
    pub lock_mask: u32,

    // Nominal spring stiffnesses
    pub k_l: f64,
    pub k_r: f64,
    pub k_phi: f64,
    pub k1: f64,
    pub k2: f64,
    pub k3: f64,
    pub k4: f64,
    pub k5: f64,
    pub k_cable: f64,
    pub k_gear: f64,
    pub k_hinge: f64,

    pub state: [f64; 24],
    pub t: f64,
}

impl Flagship12Dof {
    pub fn new() -> Self {
        let mut sys = Self {
            g: 9.81,
            stiffness_scale: 1.0,
            damping_scale: 0.35,
            ignore_friction: true,

            m_beam: 4.0,
            i_beam: 3.4,
            m2: 1.6,
            m3: 1.2,
            m4: 0.8,
            m5: 1.0,
            j6: 0.45,
            jp: 0.14,
            gear_ratio: 1.5,
            m8: 0.9,
            m9: 0.5,
            l0: 1.6,

            tau6_mode: 0,
            tau6_amp: 3.5,
            tau6_freq: 2.2,
            lock_mask: 0,

            k_l: 42.0,
            k_r: 38.0,
            k_phi: 16.0,
            k1: 22.0,
            k2: 18.0,
            k3: 28.0,
            k4: 20.0,
            k5: 28.0,
            k_cable: 55.0,
            k_gear: 45.0,
            k_hinge: 6.5,

            state: [0.0; 24],
            t: 0.0,
        };
        sys.reset_canonical();
        sys
    }

    #[inline]
    pub fn gear_pitch_r6(&self) -> f64 {
        PINION_PITCH_R_M * self.gear_ratio
    }

    #[inline]
    pub fn sync_gear_kinematics(&mut self) {
        let r6 = self.gear_pitch_r6();
        self.state[8] = self.state[3] / r6;
        self.state[20] = self.state[15] / r6;
    }

    pub fn set_params(
        &mut self,
        g: f64,
        stiffness_scale: f64,
        damping_scale: f64,
        ignore_friction: bool,
        j6: f64,
        gear_ratio: f64,
    ) {
        self.g = g.clamp(0.5, 25.0);
        self.stiffness_scale = stiffness_scale.clamp(0.25, 3.0);
        self.damping_scale = damping_scale.clamp(0.0, 2.5);
        self.ignore_friction = ignore_friction;
        self.j6 = j6.clamp(0.02, 3.0);
        let n1 = (gear_ratio * (PINION_TEETH_N2 as f64))
            .round()
            .clamp(8.0, 22.0);
        self.gear_ratio = n1 / (PINION_TEETH_N2 as f64);
        self.sync_gear_kinematics();
    }

    pub fn set_gear_drive(&mut self, mode: u8, amp: f64, freq: f64) {
        self.tau6_mode = mode.min(2);
        self.tau6_amp = amp.clamp(-12.0, 12.0);
        self.tau6_freq = freq.clamp(0.2, 12.0);
    }

    pub fn set_locks(&mut self, mask: u32) {
        self.lock_mask = mask;
        self.zero_locked_velocities();
    }

    fn zero_locked_velocities(&mut self) {
        if self.lock_mask & 1 != 0 {
            self.state[12] = 0.0;
            self.state[13] = 0.0;
            self.state[14] = 0.0;
        }
        if self.lock_mask & 2 != 0 {
            self.state[15] = 0.0;
            self.state[16] = 0.0;
            self.state[17] = 0.0;
            self.state[18] = 0.0;
            self.state[19] = 0.0;
            self.state[20] = 0.0;
        }
        if self.lock_mask & 4 != 0 {
            self.state[21] = 0.0;
            self.state[22] = 0.0;
            self.state[23] = 0.0;
        }
        if self.lock_mask & 8 != 0 {
            self.state[15] = 0.0;
            self.state[20] = 0.0;
        }
    }

    pub fn eval_tau6(&self, t: f64) -> f64 {
        match self.tau6_mode {
            1 => self.tau6_amp,
            2 => self.tau6_amp * (self.tau6_freq * t).sin(),
            _ => 0.0,
        }
    }

    pub fn reset_canonical(&mut self) {
        self.t = 0.0;
        self.state = [0.0; 24];
        // Positions q = [z, beta, phi, x, psi, y, u, w, theta6, theta7, theta8, s]
        self.state[0] = 0.14;  // z heave
        self.state[1] = 0.08;  // beta tilt
        self.state[2] = 0.09;  // phi sway
        self.state[3] = 0.18;  // x rolling disk
        self.state[4] = 0.48;  // psi disk angle
        self.state[5] = -0.08; // y block m3
        self.state[6] = 0.16;  // u vertical mass m4
        self.state[7] = -0.12; // w hanging mass m5
        self.state[9] = 0.58;  // theta7 upper pendulum link
        self.state[10] = -0.44; // theta8 lower pendulum link
        self.state[11] = COLLAR_S0_M + 0.12; // s spring collar

        // Initial velocities qdot
        self.state[12] = 0.0;
        self.state[13] = 0.12;
        self.state[14] = -0.10;
        self.state[15] = 0.24;
        self.state[16] = 1.4;
        self.state[17] = -0.22;
        self.state[18] = 0.0;
        self.state[19] = 0.15;
        self.state[21] = 0.45;
        self.state[22] = 2.15;
        self.state[23] = 0.0;

        self.sync_gear_kinematics();
    }

    pub fn apply_perturbation(&mut self) {
        self.state[13] += 0.25;
        self.state[15] += 0.65;
        self.state[21] += 0.90;
        self.state[22] -= 1.40;
        self.sync_gear_kinematics();
    }

    fn effective_stiffnesses(&self) -> (f64, f64, f64, f64, f64, f64, f64, f64, f64, f64) {
        let ks = self.stiffness_scale;
        (
            self.k_l * ks,
            self.k_r * ks,
            self.k_phi * ks,
            self.k1 * ks,
            self.k2 * ks,
            self.k3 * ks,
            self.k4 * ks,
            self.k5 * ks,
            self.k_cable * ks,
            self.k_hinge * ks,
        )
    }

    /// Returns `(total_kinetic, spring_potential, gravity_potential, gear_train_kinetic)` in Joules.
    pub fn energy_breakdown(&self) -> (f64, f64, f64, f64) {
        let st = &self.state;
        let (z, beta, phi, x, psi, y, u, w, th7, th8, s) = (
            st[0], st[1], st[2], st[3], st[4], st[5], st[6], st[7], st[9], st[10], st[11],
        );
        let (dz, db, dphi, dx, dpsi, dy, du, dw, dth7, dth8, ds) = (
            st[12], st[13], st[14], st[15], st[16], st[17], st[18], st[19], st[21], st[22],
            st[23],
        );

        let (kl, kr, kphi, k1, k2, k3, k4, k5, kcab, khinge) = self.effective_stiffnesses();

        let m_z = self.m_beam + self.m2 + self.m3 + self.m8 + self.m9;
        let m_sigma = m_z + self.m4;
        let r6 = self.gear_pitch_r6();
        let j_eq = self.j6 + self.jp * self.gear_ratio * self.gear_ratio;
        let b_eff = j_eq / (r6 * r6);
        let e_kin_gear = 0.5 * b_eff * dx * dx;

        let t_beam = 0.5 * m_z * dz * dz
            + 0.5 * self.m4 * (dz + du) * (dz + du)
            + 0.5 * self.i_beam * db * db
            + 0.5 * m_sigma * self.l0 * self.l0 * dphi * dphi;

        let i_disk = 0.5 * self.m2 * DISK_RADIUS_M * DISK_RADIUS_M
            + self.m2 * ECCENTRIC_E_M * ECCENTRIC_E_M;
        let t_disk = 0.5 * self.m2 * dx * dx
            + 0.5 * i_disk * dpsi * dpsi
            + self.m2 * ECCENTRIC_E_M * dx * dpsi * psi.cos();

        let t_blocks = 0.5 * (self.m3 + self.m4) * dy * dy
            + 0.5 * self.m5 * dw * dw
            + e_kin_gear;

        let t_pend = 0.5 * self.m9 * (ds * ds + s * s * dth7 * dth7)
            + 0.5
                * self.m8
                * (PENDULUM_L1_M * PENDULUM_L1_M * dth7 * dth7
                    + PENDULUM_L2_M * PENDULUM_L2_M * dth8 * dth8
                    + 2.0 * PENDULUM_L1_M * PENDULUM_L2_M * dth7 * dth8 * (th7 - th8).cos());

        let t_total = t_beam + t_disk + t_blocks + t_pend;

        let half_l = 0.5 * BEAM_LEN_M;
        let v_springs = 0.5 * kl * (z - half_l * beta).powi(2)
            + 0.5 * kr * (z + half_l * beta).powi(2)
            + 0.5 * kphi * phi * phi
            + 0.5 * k1 * x * x
            + 0.5 * k2 * (y - x).powi(2)
            + 0.5 * k3 * u * u
            + 0.5 * kcab * (w - (y + half_l * beta)).powi(2)
            + 0.5 * k4 * w * w
            + 0.5 * k5 * (s - COLLAR_S0_M).powi(2)
            + 0.5 * khinge * (th7 - beta).powi(2);

        let v_grav = self.g
            * (m_sigma * self.l0 * (1.0 - phi.cos())
                + (self.m2 * x + (self.m3 + self.m4) * y) * beta.sin()
                + self.m2 * ECCENTRIC_E_M * (1.0 - (psi + beta).cos())
                + self.m9 * s * (1.0 - th7.cos())
                + self.m8
                    * (PENDULUM_L1_M * (1.0 - th7.cos())
                        + PENDULUM_L2_M * (1.0 - th8.cos())));

        (t_total, v_springs, v_grav, e_kin_gear)
    }

    /// Evaluates total mechanical energy E = T + V from the conservative Lagrangian.
    pub fn total_energy(&self) -> f64 {
        let (t, vs, vg, _) = self.energy_breakdown();
        t + vs + vg
    }

    /// World coordinates (in model meters relative to beam equilibrium center) of pendulum bob m8.
    pub fn bob_world_xy(&self) -> (f64, f64) {
        let z = self.state[0];
        let beta = self.state[1];
        let phi = self.state[2];
        let th7 = self.state[9];
        let th8 = self.state[10];

        let pivot_x = self.l0 * phi.sin() + 0.15 * beta.cos();
        let pivot_y = -z + 0.15 * beta.sin() - 0.14;
        let x7 = pivot_x + PENDULUM_L1_M * th7.sin();
        let y7 = pivot_y - PENDULUM_L1_M * th7.cos();
        let x8 = x7 + PENDULUM_L2_M * th8.sin();
        let y8 = y7 - PENDULUM_L2_M * th8.cos();
        (x8, y8)
    }

    pub fn step(&mut self, dt: f64, drag_body: i32, drag_fx: f64, drag_fy: f64) {
        let safe_dt = dt.clamp(0.0, 0.05);
        if safe_dt == 0.0 {
            return;
        }

        let substeps = ((safe_dt / 0.002).ceil() as usize).max(6);
        let sub_dt = safe_dt / (substeps as f64);

        let g = self.g;
        let (kl, kr, kphi, k1, k2, k3, k4, k5, kcab, khinge) = self.effective_stiffnesses();
        let damp = if self.ignore_friction {
            0.0
        } else {
            self.damping_scale
        };

        let m_z = self.m_beam + self.m2 + self.m3 + self.m8 + self.m9;
        let m_sigma = m_z + self.m4;
        let r6 = self.gear_pitch_r6();
        let j_eq = self.j6 + self.jp * self.gear_ratio * self.gear_ratio;
        let b_eff = j_eq / (r6 * r6);
        let m_x_eff = self.m2 + b_eff;
        let i_beam = self.i_beam;
        let m2 = self.m2;
        let m3 = self.m3;
        let m4 = self.m4;
        let m5 = self.m5;
        let m8 = self.m8;
        let m9 = self.m9;
        let l0 = self.l0;
        let l1 = PENDULUM_L1_M;
        let l2 = PENDULUM_L2_M;
        let half_l = 0.5 * BEAM_LEN_M;
        let i_disk = 0.5 * m2 * DISK_RADIUS_M * DISK_RADIUS_M + m2 * ECCENTRIC_E_M * ECCENTRIC_E_M;
        let tau6_mode = self.tau6_mode;
        let tau6_amp = self.tau6_amp;
        let tau6_freq = self.tau6_freq;
        let lock_mask = self.lock_mask;
        let ignore_friction = self.ignore_friction;

        for _ in 0..substeps {
            let mut s = self.state;
            rk4_step(&mut s, self.t, sub_dt, 1, |t_sub, st| {
                let (z, beta, phi, x, psi, y, u, w, _th6, th7, th8, col_s) = (
                    st[0], st[1], st[2], st[3], st[4], st[5], st[6], st[7], st[8], st[9], st[10],
                    st[11],
                );
                let (dz, db, dphi, dx, dpsi, dy, du, dw, _om6, dth7, dth8, dcol_s) = (
                    st[12], st[13], st[14], st[15], st[16], st[17], st[18], st[19], st[20],
                    st[21], st[22], st[23],
                );

                // Viscous damping forces (zero when ignore_friction = true)
                let c_l = 0.45 * damp;
                let c_r = 0.40 * damp;
                let c_1 = 0.35 * damp;
                let c_2 = 0.25 * damp;
                let c_p = 0.14 * damp;
                let c_gear_bear = 0.14 * damp;
                let c_roll = 2.4 * damp;

                let tau6 = match tau6_mode {
                    1 => tau6_amp,
                    2 => tau6_amp * (tau6_freq * t_sub).sin(),
                    _ => 0.0,
                };
                let tau_drag = if drag_body == 6 { drag_fx * 0.85 } else { 0.0 };
                let om6_kin = dx / r6;

                // Rim-to-beam viscous rolling traction on disk m2 (zero in frictionless mode)
                let f_slip = c_roll * (dx - DISK_RADIUS_M * dpsi);

                // Generalized conservative forces Q_i = -dV/dq_i - damping + external drag
                let mut f_z = -kl * (z - half_l * beta)
                    - kr * (z + half_l * beta)
                    - c_l * (dz - half_l * db)
                    - c_r * (dz + half_l * db);
                let mut f_u = -k3 * u - 0.3 * damp * du;
                let mut f_phi = -kphi * phi - m_sigma * g * l0 * phi.sin() - c_l * l0 * dphi;

                if drag_body == 3 {
                    f_u += -drag_fy;
                } else if drag_body == 5 {
                    f_z += -drag_fy;
                    f_phi += drag_fx * l0 * 0.5;
                }

                // 2x2 coupled (z, u) inertia inverse
                let ddz = (f_z - f_u) / m_z;
                let ddu = ((m_z + m4) * f_u - m4 * f_z) / (m_z * m4);

                let f_beta = half_l * kl * (z - half_l * beta)
                    - half_l * kr * (z + half_l * beta)
                    + half_l * kcab * (w - (y + half_l * beta))
                    + khinge * (th7 - beta)
                    - g * (m2 * x + (m3 + m4) * y) * beta.cos()
                    - m2 * g * ECCENTRIC_E_M * (psi + beta).sin()
                    - 0.35 * damp * db;
                let dd_beta = f_beta / i_beam;
                let dd_phi = f_phi / (m_sigma * l0 * l0);

                // 2x2 coupled (x, psi) with rigid rack-pinion-gear reflected inertance b_eff
                let mut f_x = -k1 * x
                    + k2 * (y - x)
                    + (tau6 + tau_drag - c_gear_bear * om6_kin) / r6
                    - f_slip
                    - m2 * g * beta.sin()
                    + m2 * ECCENTRIC_E_M * dpsi * dpsi * psi.sin()
                    - c_1 * dx
                    + c_2 * (dy - dx);
                if drag_body == 1 {
                    f_x += drag_fx;
                }
                let f_psi = -m2 * g * ECCENTRIC_E_M * (psi + beta).sin()
                    + DISK_RADIUS_M * f_slip
                    - 0.12 * damp * dpsi;

                let mxp = m2 * ECCENTRIC_E_M * psi.cos();
                let det_xp = (m_x_eff * i_disk - mxp * mxp).max(1e-6);
                let dd_x = (i_disk * f_x - mxp * f_psi) / det_xp;
                let dd_psi = (-mxp * f_x + m_x_eff * f_psi) / det_xp;

                // y (m3+m4), w (m5), and kinematically locked theta6 = x / r6
                let mut f_y = -k2 * (y - x)
                    + kcab * (w - (y + half_l * beta))
                    - (m3 + m4) * g * beta.sin()
                    - c_2 * (dy - dx);
                if drag_body == 2 {
                    f_y += drag_fx;
                } else if drag_body == 3 {
                    f_y += drag_fx * 0.4;
                }
                let dd_y = f_y / (m3 + m4);

                let mut f_w = -kcab * (w - (y + half_l * beta)) - k4 * w - 0.25 * damp * dw;
                if drag_body == 4 {
                    f_w += -drag_fy;
                }
                let dd_w = f_w / m5;

                let dd_th6 = dd_x / r6;

                // 3-DOF pendulum (theta7, theta8) + radial spring collar s
                let (q_drag7, q_drag8) = if drag_body == 0 {
                    (
                        drag_fx * l1 * th7.cos() + drag_fy * l1 * th7.sin(),
                        drag_fx * l2 * th8.cos() + drag_fy * l2 * th8.sin(),
                    )
                } else {
                    (0.0, 0.0)
                };

                let f_s = m9 * col_s * dth7 * dth7
                    - k5 * (col_s - COLLAR_S0_M)
                    - m9 * g * (1.0 - th7.cos())
                    - 0.22 * damp * dcol_s;
                let dd_s = f_s / m9;

                let sin_diff = (th7 - th8).sin();
                let cos_diff = (th7 - th8).cos();

                let f_th7 = -2.0 * m9 * col_s * dcol_s * dth7
                    - m8 * l1 * l2 * sin_diff * dth8 * dth8
                    - (m9 * col_s + m8 * l1) * g * th7.sin()
                    - khinge * (th7 - beta)
                    - c_p * dth7
                    + q_drag7;

                let f_th8 = m8 * l1 * l2 * sin_diff * dth7 * dth7
                    - m8 * l2 * g * th8.sin()
                    - c_p * dth8
                    + q_drag8;

                let m77 = m9 * col_s * col_s + m8 * l1 * l1;
                let m78 = m8 * l1 * l2 * cos_diff;
                let m88 = m8 * l2 * l2;
                let det_78 = (m77 * m88 - m78 * m78).max(1e-6);
                let dd_th7 = (m88 * f_th7 - m78 * f_th8) / det_78;
                let dd_th8 = (-m78 * f_th7 + m77 * f_th8) / det_78;

                let mut out = [
                    dz, db, dphi, dx, dpsi, dy, du, dw, om6_kin, dth7, dth8, dcol_s, ddz, dd_beta,
                    dd_phi, dd_x, dd_psi, dd_y, ddu, dd_w, dd_th6, dd_th7, dd_th8, dd_s,
                ];

                if lock_mask & 1 != 0 {
                    for &i in &[0usize, 1, 2] {
                        out[i] = 0.0;
                        out[i + 12] = 0.0;
                    }
                }
                if lock_mask & 2 != 0 {
                    for &i in &[3usize, 4, 5, 6, 7, 8] {
                        out[i] = 0.0;
                        out[i + 12] = 0.0;
                    }
                }
                if lock_mask & 4 != 0 {
                    for &i in &[9usize, 10, 11] {
                        out[i] = 0.0;
                        out[i + 12] = 0.0;
                    }
                }
                if lock_mask & 8 != 0 {
                    out[3] = 0.0;
                    out[15] = 0.0;
                    out[8] = 0.0;
                    out[20] = 0.0;
                }

                out
            });

            // Rigid physical end-stops and non-interpenetration constraints
            let stop_e_collar = if ignore_friction { 1.0 } else { 0.6 };
            let stop_e_track = if ignore_friction { 1.0 } else { 0.7 };
            let stop_e_vert = if ignore_friction { 1.0 } else { 0.55 };

            if s[11] < COLLAR_S_MIN {
                s[11] = COLLAR_S_MIN;
                if s[23] < 0.0 {
                    s[23] = -stop_e_collar * s[23];
                }
            } else if s[11] > COLLAR_S_MAX {
                s[11] = COLLAR_S_MAX;
                if s[23] > 0.0 {
                    s[23] = -stop_e_collar * s[23];
                }
            }

            if s[3] < DISK_X_MIN {
                s[3] = DISK_X_MIN;
                if s[15] < 0.0 {
                    s[15] = -stop_e_track * s[15];
                }
            } else if s[3] > DISK_X_MAX {
                s[3] = DISK_X_MAX;
                if s[15] > 0.0 {
                    s[15] = -stop_e_track * s[15];
                }
            }

            if s[5] < BLOCK_Y_MIN {
                s[5] = BLOCK_Y_MIN;
                if s[17] < 0.0 {
                    s[17] = -stop_e_track * s[17];
                }
            } else if s[5] > BLOCK_Y_MAX {
                s[5] = BLOCK_Y_MAX;
                if s[17] > 0.0 {
                    s[17] = -stop_e_track * s[17];
                }
            }

            // Strict disk m2 (+ rack inerter) - block m3 non-interpenetration (x - y <= DISK_BLOCK_MAX_DIFF)
            if lock_mask & 2 == 0 {
                let overlap = (s[3] - s[5]) - DISK_BLOCK_MAX_DIFF;
                if overlap > 0.0 {
                    let m_left = if lock_mask & 8 == 0 { m_x_eff } else { 1e9 };
                    let m_right = m3 + m4;
                    let total_m = m_left + m_right;
                    if lock_mask & 8 != 0 {
                        s[5] = (s[5] + overlap).min(BLOCK_Y_MAX);
                    } else {
                        let shift_x = overlap * (m_right / total_m);
                        let shift_y = overlap * (m_left / total_m);
                        s[3] = (s[3] - shift_x).max(DISK_X_MIN);
                        s[5] = (s[5] + shift_y).min(BLOCK_Y_MAX);
                        let rem = (s[3] - s[5]) - DISK_BLOCK_MAX_DIFF;
                        if rem > 0.0 {
                            if s[5] < BLOCK_Y_MAX {
                                s[5] = (s[5] + rem).min(BLOCK_Y_MAX);
                            } else {
                                s[3] = (s[3] - rem).max(DISK_X_MIN);
                            }
                        }
                    }

                    let v_rel = s[15] - s[17];
                    if v_rel > 0.0 {
                        let e_rest = if ignore_friction { 1.0 } else { 0.55 };
                        if lock_mask & 8 != 0 {
                            s[17] = s[15] - e_rest * (s[17] - s[15]);
                        } else {
                            let inv_m = 1.0 / m_x_eff + 1.0 / m_right;
                            let impulse = -(1.0 + e_rest) * v_rel / inv_m;
                            s[15] += impulse / m_x_eff;
                            s[17] -= impulse / m_right;
                        }
                    }
                }
            }

            // Vertical coil-bind and top guide-post stop on mass m4 (u = s[6])
            if s[6] < M4_U_MIN {
                s[6] = M4_U_MIN;
                if s[18] < 0.0 {
                    s[18] = -stop_e_vert * s[18];
                }
            } else if s[6] > M4_U_MAX {
                s[6] = M4_U_MAX;
                if s[18] > 0.0 {
                    s[18] = -stop_e_vert * s[18];
                }
            }

            // Vertical travel stop on hanging mass m5 (w = s[7])
            if s[7] < M5_W_MIN {
                s[7] = M5_W_MIN;
                if s[19] < 0.0 {
                    s[19] = -stop_e_vert * s[19];
                }
            } else if s[7] > M5_W_MAX {
                s[7] = M5_W_MAX;
                if s[19] > 0.0 {
                    s[19] = -stop_e_vert * s[19];
                }
            }

            self.state = s;
            self.zero_locked_velocities();
            self.sync_gear_kinematics();
            self.t += sub_dt;
        }
    }

    pub fn snapshot(&self) -> Vec<f64> {
        let (bx, by) = self.bob_world_xy();
        vec![
            self.t,
            self.state[0],  // z
            self.state[1],  // beta
            self.state[2],  // phi
            self.state[3],  // x
            self.state[4],  // psi
            self.state[5],  // y
            self.state[6],  // u
            self.state[7],  // w
            self.state[8],  // theta6
            self.state[9],  // theta7
            self.state[10], // theta8
            self.state[11], // s
            self.state[20], // omega6
            self.total_energy(),
            bx,
            by,
            self.eval_tau6(self.t),
        ]
    }

    /// Returns 26 instantaneous internal forces, gear torques, kinematics, power, and energy partition.
    pub fn mechanics_snapshot(&self) -> Vec<f64> {
        let st = &self.state;
        let (z, beta, _phi, x, psi, y, u, w, _th7, _th8, col_s) = (
            st[0], st[1], st[2], st[3], st[4], st[5], st[6], st[7], st[9], st[10], st[11],
        );
        let (dz, db, _dphi, dx, dpsi, dy, _du, _dw) = (
            st[12], st[13], st[14], st[15], st[16], st[17], st[18], st[19],
        );

        let (kl, kr, _kphi, k1, k2, k3, k4, k5, kcab, _khinge) = self.effective_stiffnesses();
        let damp = if self.ignore_friction {
            0.0
        } else {
            self.damping_scale
        };

        let c_l = 0.45 * damp;
        let c_r = 0.40 * damp;
        let c_1 = 0.35 * damp;
        let c_2 = 0.25 * damp;
        let c_gear_bear = 0.14 * damp;
        let c_roll = 2.4 * damp;

        let half_l = 0.5 * BEAM_LEN_M;
        let r_p = PINION_PITCH_R_M;
        let r6 = self.gear_pitch_r6();
        let j_eq = self.j6 + self.jp * self.gear_ratio * self.gear_ratio;
        let b_eff = j_eq / (r6 * r6);
        let m_x_eff = self.m2 + b_eff;
        let i_disk = 0.5 * self.m2 * DISK_RADIUS_M * DISK_RADIUS_M
            + self.m2 * ECCENTRIC_E_M * ECCENTRIC_E_M;

        let theta_p = x / r_p;
        let om_p = dx / r_p;
        let theta_6 = x / r6;
        let om6 = dx / r6;
        let tau6 = self.eval_tau6(self.t);

        let f_k1 = -k1 * x;
        let f_c1 = -c_1 * dx;
        let f_k2 = k2 * (y - x);
        let t_cable = kcab * (w - (y + half_l * beta));
        let f_k3 = k3 * u;
        let f_k4 = k4 * w;
        let f_k5 = -k5 * (col_s - COLLAR_S0_M);
        let f_strut_l = kl * (z - half_l * beta) + c_l * (dz - half_l * db);
        let f_strut_r = kr * (z + half_l * beta) + c_r * (dz + half_l * db);
        let f_roll = -c_roll * (dx - DISK_RADIUS_M * dpsi);

        let dd_x = if self.lock_mask & 2 != 0 || self.lock_mask & 8 != 0 {
            0.0
        } else {
            let f_x = f_k1
                + f_k2
                + (tau6 - c_gear_bear * om6) / r6
                + f_roll
                - self.m2 * self.g * beta.sin()
                + self.m2 * ECCENTRIC_E_M * dpsi * dpsi * psi.sin()
                + f_c1
                + c_2 * (dy - dx);
            let f_psi = -self.m2 * self.g * ECCENTRIC_E_M * (psi + beta).sin()
                - DISK_RADIUS_M * f_roll
                - 0.12 * damp * dpsi;
            let mxp = self.m2 * ECCENTRIC_E_M * psi.cos();
            let det_xp = (m_x_eff * i_disk - mxp * mxp).max(1e-6);
            (i_disk * f_x - mxp * f_psi) / det_xp
        };

        let alpha_6 = dd_x / r6;
        let f_rack_on_pinion = b_eff * dd_x + (c_gear_bear * om6 - tau6) / r6;
        let f_tooth_mesh = (self.j6 * alpha_6 + c_gear_bear * om6 - tau6) / r6;
        let tau_pinion_mesh = f_tooth_mesh * r_p;
        let tau_gear6_mesh = f_tooth_mesh * r6;
        let gear_power = f_tooth_mesh * dx;

        let (e_kin, e_pot_spring, e_pot_grav, e_kin_gear) = self.energy_breakdown();

        vec![
            f_k1,             // 0
            f_c1,             // 1
            f_rack_on_pinion, // 2
            f_tooth_mesh,     // 3
            tau_pinion_mesh,  // 4
            tau_gear6_mesh,   // 5
            f_k2,             // 6
            t_cable,          // 7
            f_k3,             // 8
            f_k4,             // 9
            f_k5,             // 10
            f_strut_l,        // 11
            f_strut_r,        // 12
            f_roll,           // 13
            theta_p,          // 14
            om_p,             // 15
            theta_6,          // 16
            om6,              // 17
            gear_power,       // 18
            r_p,              // 19
            r6,               // 20
            b_eff,            // 21
            e_kin,            // 22
            e_pot_spring,     // 23
            e_pot_grav,       // 24
            e_kin_gear,       // 25
        ]
    }
}

impl Default for Flagship12Dof {
    fn default() -> Self {
        Self::new()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn flagship_frictionless_runs_bounded_and_conserves_energy() {
        let mut sys = Flagship12Dof::new();
        sys.set_params(9.81, 1.0, 0.35, true, 0.45, 1.5);
        let e0 = sys.total_energy();
        assert!(e0 > 0.5 && e0.is_finite());

        for _ in 0..250 {
            sys.step(0.02, -1, 0.0, 0.0);
        }

        let snap = sys.snapshot();
        for &v in &snap {
            assert!(v.is_finite(), "non-finite state in flagship snapshot");
        }
        let e_end = sys.total_energy();
        let rel_err = (e_end - e0).abs() / e0;
        assert!(
            rel_err < 0.005,
            "frictionless energy drifted by {:.4}% (E0={}, E={})",
            rel_err * 100.0,
            e0,
            e_end
        );
    }

    #[test]
    fn flagship_damped_decays_energy() {
        let mut sys = Flagship12Dof::new();
        sys.set_params(9.81, 1.0, 1.0, false, 0.45, 1.5);
        let e0 = sys.total_energy();

        for _ in 0..200 {
            sys.step(0.02, -1, 0.0, 0.0);
        }

        let e_end = sys.total_energy();
        assert!(
            e_end < e0 * 0.85,
            "expected damped energy {} to decay noticeably below initial {}",
            e_end,
            e0
        );
    }

    #[test]
    fn flagship_gear_torque_drives_disk_and_blocks() {
        let mut sys = Flagship12Dof::new();
        sys.state = [0.0; 24];
        sys.state[11] = COLLAR_S0_M;
        sys.t = 0.0;
        sys.set_params(9.81, 1.0, 0.25, false, 0.45, 1.5);
        sys.sync_gear_kinematics();
        sys.set_locks(1 | 4);
        sys.set_gear_drive(1, 5.0, 2.0);

        for _ in 0..40 {
            sys.step(0.02, -1, 0.0, 0.0);
        }

        let th6 = sys.state[8];
        let x = sys.state[3];
        let y = sys.state[5];
        assert!(th6 > 0.1, "expected gear angle th6 > 0.1, got {}", th6);
        assert!(x > 0.02, "expected rack-driven disk x > 0.02, got {}", x);
        assert!(y > 0.005, "expected coupled block y > 0.005, got {}", y);
    }

    #[test]
    fn flagship_non_interpenetration_and_coil_bind() {
        let mut sys = Flagship12Dof::new();
        sys.set_params(9.81, 1.0, 0.35, false, 0.45, 1.5);
        sys.state[15] = 6.0;  // Fast rightward disk xdot
        sys.state[17] = -6.0; // Fast leftward block ydot
        sys.state[18] = 6.0;  // Fast downward m4 udot

        for _ in 0..100 {
            sys.step(0.02, -1, 0.0, 0.0);
            let x = sys.state[3];
            let y = sys.state[5];
            let u = sys.state[6];
            assert!(
                y - x >= -0.565,
                "disk-block gap violated: x={}, y={}, y-x={}",
                x,
                y,
                y - x
            );
            assert!(
                u <= 0.425 && u >= -0.455,
                "m4 coil-bind/top-stop violated: u={}",
                u
            );
        }
    }

    #[test]
    fn flagship_subsystem_locks_hold_coordinates() {
        let mut sys = Flagship12Dof::new();
        sys.set_locks(1 | 4);
        sys.set_gear_drive(1, 4.0, 2.0);
        let init_locked = [
            sys.state[0],
            sys.state[1],
            sys.state[2],
            sys.state[9],
            sys.state[10],
            sys.state[11],
        ];

        for _ in 0..50 {
            sys.step(0.02, -1, 0.0, 0.0);
        }

        let after_locked = [
            sys.state[0],
            sys.state[1],
            sys.state[2],
            sys.state[9],
            sys.state[10],
            sys.state[11],
        ];
        for (a, b) in init_locked.iter().zip(after_locked.iter()) {
            assert!(
                (a - b).abs() < 1e-12,
                "locked coordinate drifted from {} to {}",
                a,
                b
            );
        }
    }

    #[test]
    fn flagship_exact_gear_kinematics_and_torque_ratio() {
        for &ratio in &[1.5_f64, 2.2_f64, 0.8_f64] {
            let mut sys = Flagship12Dof::new();
            sys.set_params(9.81, 1.0, 0.35, false, 0.45, ratio);
            sys.set_gear_drive(1, 5.0, 2.0);
            sys.set_locks(1 | 4);

            for _ in 0..35 {
                sys.step(0.02, -1, 0.0, 0.0);
                let m = sys.mechanics_snapshot();
                let theta_p = m[14];
                let om_p = m[15];
                let theta_6 = m[16];
                let om6 = m[17];
                let r_p = m[19];
                let r6 = m[20];
                let x = sys.state[3];
                let dx = sys.state[15];

                assert!(
                    (r_p * theta_p - x).abs() < 1e-12,
                    "pinion pitch displacement slip: r_p*theta_p={}, x={}",
                    r_p * theta_p,
                    x
                );
                assert!(
                    (r6 * theta_6 - x).abs() < 1e-12,
                    "gear6 pitch displacement slip: r6*theta_6={}, x={}",
                    r6 * theta_6,
                    x
                );
                if theta_6.abs() > 1e-6 {
                    assert!(
                        (theta_p / theta_6 - sys.gear_ratio).abs() < 1e-11,
                        "tooth speed ratio mismatch: got {}, expected {}",
                        theta_p / theta_6,
                        sys.gear_ratio
                    );
                }
                if om6.abs() > 1e-6 {
                    assert!((om_p / om6 - sys.gear_ratio).abs() < 1e-11);
                }

                let f_mesh = m[3];
                let tau_p = m[4];
                let tau_6 = m[5];
                let p_mesh = m[18];
                if f_mesh.abs() > 1e-6 {
                    assert!(
                        (tau_6 / tau_p - sys.gear_ratio).abs() < 1e-9,
                        "torque amplification ratio mismatch: got {}, expected {}",
                        tau_6 / tau_p,
                        sys.gear_ratio
                    );
                }
                assert!(
                    (p_mesh - f_mesh * dx).abs() < 1e-9,
                    "power identity mismatch"
                );
                assert!((p_mesh - tau_6 * om6).abs() < 1e-9);
            }
        }
    }
}
