use crate::rk4::rk4_step;

/// Physical geometry and parameter constants for System 03 (12-DOF Exam Mechanism).
pub const BEAM_LEN_M: f64 = 3.60;
pub const DISK_RADIUS_M: f64 = 0.42;
pub const ECCENTRIC_E_M: f64 = 0.20;
pub const PENDULUM_L1_M: f64 = 1.25;
pub const PENDULUM_L2_M: f64 = 1.15;
pub const COLLAR_S0_M: f64 = 0.55;
pub const COLLAR_S_MIN: f64 = 0.22;
pub const COLLAR_S_MAX: f64 = PENDULUM_L1_M - 0.18;
pub const CABLE_WHEEL_R_M: f64 = 0.22;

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

            k_l: 42.0,
            k_r: 38.0,
            k_phi: 16.0,
            k1: 22.0,
            k2: 18.0,
            k3: 28.0,
            k4: 20.0,
            k5: 28.0,
            k_cable: 55.0,
            k_gear: 9.5,
            k_hinge: 6.5,

            state: [0.0; 24],
            t: 0.0,
        };
        sys.reset_canonical();
        sys
    }

    pub fn set_params(
        &mut self,
        g: f64,
        stiffness_scale: f64,
        damping_scale: f64,
        ignore_friction: bool,
    ) {
        self.g = g.clamp(0.5, 25.0);
        self.stiffness_scale = stiffness_scale.clamp(0.25, 3.0);
        self.damping_scale = damping_scale.clamp(0.0, 2.5);
        self.ignore_friction = ignore_friction;
    }

    pub fn reset_canonical(&mut self) {
        self.t = 0.0;
        self.state = [0.0; 24];
        // Positions q = [z, beta, phi, x, psi, y, u, w, theta6, theta7, theta8, s]
        self.state[0] = 0.14;  // z heave
        self.state[1] = 0.08;  // beta tilt
        self.state[2] = 0.09;  // phi sway
        self.state[3] = 0.22;  // x rolling disk
        self.state[4] = 0.48;  // psi disk angle
        self.state[5] = -0.10; // y block m3
        self.state[6] = 0.16;  // u vertical mass m4
        self.state[7] = -0.12; // w hanging mass m5
        self.state[8] = 0.35;  // theta6 primary gear
        self.state[9] = 0.58;  // theta7 upper pendulum link
        self.state[10] = -0.44; // theta8 lower pendulum link
        self.state[11] = COLLAR_S0_M + 0.12; // s spring collar

        // Initial velocities qdot
        self.state[12] = 0.0;
        self.state[13] = 0.12;
        self.state[14] = -0.10;
        self.state[15] = 0.28;
        self.state[16] = 1.4;
        self.state[17] = -0.22;
        self.state[18] = 0.0;
        self.state[19] = 0.15;
        self.state[20] = 0.8;
        self.state[21] = 0.45;
        self.state[22] = 2.15;
        self.state[23] = 0.0;
    }

    pub fn apply_perturbation(&mut self) {
        self.state[13] += 0.25;
        self.state[15] += 0.65;
        self.state[21] += 0.90;
        self.state[22] -= 1.40;
    }

    fn effective_stiffnesses(&self) -> (f64, f64, f64, f64, f64, f64, f64, f64, f64, f64, f64) {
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
            self.k_gear * ks,
            self.k_hinge * ks,
        )
    }

    /// Evaluates total mechanical energy E = T + V from the conservative Lagrangian.
    pub fn total_energy(&self) -> f64 {
        let st = &self.state;
        let (z, beta, phi, x, psi, y, u, w, th6, th7, th8, s) = (
            st[0], st[1], st[2], st[3], st[4], st[5], st[6], st[7], st[8], st[9], st[10], st[11],
        );
        let (dz, db, dphi, dx, dpsi, dy, du, dw, om6, dth7, dth8, ds) = (
            st[12], st[13], st[14], st[15], st[16], st[17], st[18], st[19], st[20], st[21],
            st[22], st[23],
        );

        let (kl, kr, kphi, k1, k2, k3, k4, k5, kcab, kgear, khinge) = self.effective_stiffnesses();

        let m_z = self.m_beam + self.m2 + self.m3 + self.m8 + self.m9;
        let m_sigma = m_z + self.m4;
        let j_eq = self.j6 + self.jp * self.gear_ratio * self.gear_ratio;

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
            + 0.5 * j_eq * om6 * om6;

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
            + 0.5 * kgear * (DISK_RADIUS_M * th6 - x).powi(2)
            + 0.5 * khinge * (th7 - beta).powi(2);

        let v_grav = self.g
            * (m_sigma * self.l0 * (1.0 - phi.cos())
                + (self.m2 * x + (self.m3 + self.m4) * y) * beta.sin()
                + self.m2 * ECCENTRIC_E_M * (1.0 - (psi + beta).cos())
                + self.m9 * s * (1.0 - th7.cos())
                + self.m8
                    * (PENDULUM_L1_M * (1.0 - th7.cos())
                        + PENDULUM_L2_M * (1.0 - th8.cos())));

        t_total + v_springs + v_grav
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

    pub fn step(&mut self, dt: f64, drag_bob_fx: f64, drag_bob_fy: f64) {
        let safe_dt = dt.clamp(0.0, 0.05);
        if safe_dt == 0.0 {
            return;
        }

        let substeps = ((safe_dt / 0.002).ceil() as usize).max(6);
        let sub_dt = safe_dt / (substeps as f64);

        let g = self.g;
        let (kl, kr, kphi, k1, k2, k3, k4, k5, kcab, kgear, khinge) = self.effective_stiffnesses();
        let damp = if self.ignore_friction {
            0.0
        } else {
            self.damping_scale
        };

        let m_z = self.m_beam + self.m2 + self.m3 + self.m8 + self.m9;
        let m_sigma = m_z + self.m4;
        let j_eq = self.j6 + self.jp * self.gear_ratio * self.gear_ratio;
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

        for _ in 0..substeps {
            let mut s = self.state;
            rk4_step(&mut s, self.t, sub_dt, 1, |_, st| {
                let (z, beta, phi, x, psi, y, u, w, th6, th7, th8, col_s) = (
                    st[0], st[1], st[2], st[3], st[4], st[5], st[6], st[7], st[8], st[9], st[10],
                    st[11],
                );
                let (dz, db, dphi, dx, dpsi, dy, du, dw, om6, dth7, dth8, dcol_s) = (
                    st[12], st[13], st[14], st[15], st[16], st[17], st[18], st[19], st[20],
                    st[21], st[22], st[23],
                );

                // Viscous damping forces (zero when ignore_friction = true)
                let c_l = 0.45 * damp;
                let c_r = 0.40 * damp;
                let c_1 = 0.35 * damp;
                let c_2 = 0.25 * damp;
                let c_p = 0.14 * damp;

                // Generalized conservative forces Q_i = -dV/dq_i - damping
                let f_z = -kl * (z - half_l * beta)
                    - kr * (z + half_l * beta)
                    - c_l * (dz - half_l * db)
                    - c_r * (dz + half_l * db);
                let f_u = -k3 * u - 0.3 * damp * du;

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

                let dd_phi = (-kphi * phi - m_sigma * g * l0 * phi.sin() - c_l * l0 * dphi)
                    / (m_sigma * l0 * l0);

                // 2x2 coupled (x, psi) for disk + eccentric marker
                let f_x = -k1 * x
                    + k2 * (y - x)
                    + kgear * (DISK_RADIUS_M * th6 - x)
                    - m2 * g * beta.sin()
                    + m2 * ECCENTRIC_E_M * dpsi * dpsi * psi.sin()
                    - c_1 * dx
                    + c_2 * (dy - dx);
                let f_psi =
                    -m2 * g * ECCENTRIC_E_M * (psi + beta).sin() - 0.12 * damp * dpsi;

                let mxp = m2 * ECCENTRIC_E_M * psi.cos();
                let det_xp = (m2 * i_disk - mxp * mxp).max(1e-6);
                let dd_x = (i_disk * f_x - mxp * f_psi) / det_xp;
                let dd_psi = (-mxp * f_x + m2 * f_psi) / det_xp;

                // y (m3+m4), w (m5), theta6 (gear train)
                let f_y = -k2 * (y - x)
                    + kcab * (w - (y + half_l * beta))
                    - (m3 + m4) * g * beta.sin()
                    - c_2 * (dy - dx);
                let dd_y = f_y / (m3 + m4);

                let f_w = -kcab * (w - (y + half_l * beta)) - k4 * w - 0.25 * damp * dw;
                let dd_w = f_w / m5;

                let f_th6 =
                    -DISK_RADIUS_M * kgear * (DISK_RADIUS_M * th6 - x) - 0.12 * damp * om6;
                let dd_th6 = f_th6 / j_eq;

                // 3-DOF pendulum (theta7, theta8) + radial spring collar s
                // Interactive pointer force on bob m8 maps via virtual work Q = J^T * [fx, fy]
                let q_drag7 = drag_bob_fx * l1 * th7.cos() + drag_bob_fy * l1 * th7.sin();
                let q_drag8 = drag_bob_fx * l2 * th8.cos() + drag_bob_fy * l2 * th8.sin();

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

                [
                    dz, db, dphi, dx, dpsi, dy, du, dw, om6, dth7, dth8, dcol_s, ddz, dd_beta,
                    dd_phi, dd_x, dd_psi, dd_y, ddu, dd_w, dd_th6, dd_th7, dd_th8, dd_s,
                ]
            });

            // Soft rigid end-stop constraints on telescoping collar s and on-beam track x / y
            if s[11] < COLLAR_S_MIN {
                s[11] = COLLAR_S_MIN;
                if s[23] < 0.0 {
                    s[23] = -0.6 * s[23];
                }
            } else if s[11] > COLLAR_S_MAX {
                s[11] = COLLAR_S_MAX;
                if s[23] > 0.0 {
                    s[23] = -0.6 * s[23];
                }
            }
            if s[3] < -0.52 {
                s[3] = -0.52;
                if s[15] < 0.0 {
                    s[15] = -0.7 * s[15];
                }
            } else if s[3] > 0.65 {
                s[3] = 0.65;
                if s[15] > 0.0 {
                    s[15] = -0.7 * s[15];
                }
            }
            if s[5] < -0.35 {
                s[5] = -0.35;
                if s[17] < 0.0 {
                    s[17] = -0.7 * s[17];
                }
            } else if s[5] > 0.55 {
                s[5] = 0.55;
                if s[17] > 0.0 {
                    s[17] = -0.7 * s[17];
                }
            }

            self.state = s;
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
        sys.set_params(9.81, 1.0, 0.35, true);
        let e0 = sys.total_energy();
        assert!(e0 > 0.5 && e0.is_finite());

        for _ in 0..250 {
            sys.step(0.02, 0.0, 0.0);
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
        sys.set_params(9.81, 1.0, 1.0, false);
        let e0 = sys.total_energy();

        for _ in 0..200 {
            sys.step(0.02, 0.0, 0.0);
        }

        let e_end = sys.total_energy();
        assert!(
            e_end < e0 * 0.85,
            "expected damped energy {} to decay noticeably below initial {}",
            e_end,
            e0
        );
    }
}
