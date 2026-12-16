use nalgebra::{Complex, DMatrix, DVector, RowDVector};

use crate::controls::{
    compute_frequency_response, compute_margins, compute_poles, compute_step_metrics,
    compute_step_response, StateSpace,
};
use crate::rk4::rk4_step;

/// Physical track & rigid-body geometry (SI meters).
pub const TRACK_LEN_M: f64 = 6.00;
pub const MASS_WIDTH_M: f64 = 0.50;
pub const MIN_COIL_GAP_M: f64 = 0.25;
pub const X_EQ_M: f64 = 2.25;

/// Minimum displacement before hitting the left wall coil-bind stop (-1.75 m).
pub const X_MIN: f64 = -(X_EQ_M - 0.5 * MASS_WIDTH_M - MIN_COIL_GAP_M);
/// Maximum displacement before hitting the right rail bumper (+3.50 m).
pub const X_MAX: f64 = TRACK_LEN_M - X_EQ_M - 0.5 * MASS_WIDTH_M;
/// Restitution coefficient for hard left/right end-stop collisions.
pub const RESTITUTION: f64 = 0.75;

pub const CONTACT_LEFT_WALL: u8 = 1;
pub const CONTACT_RIGHT_WALL: u8 = 4;

/// System 02: 1-DOF Mass-Spring-Damper under Closed-Loop PID Control.
///
/// State vector: `[x, v, z]` where `z(t) = \int_0^t (r(\tau) - x(\tau)) d\tau`.
/// Control law (derivative on measurement):
///   u_raw = kp * (r - x) + ki * z - kd * v
///   u_ctrl = clamp(u_raw, -u_max, u_max)
#[derive(Debug, Clone)]
pub struct PidMsd {
    pub m: f64,
    pub k: f64,
    pub c: f64,
    pub kp: f64,
    pub ki: f64,
    pub kd: f64,
    pub r: f64,
    pub u_max: f64,
    pub anti_windup: bool,
    pub state: [f64; 3],
    pub t: f64,
    pub last_u_ctrl: f64,
    pub last_u_raw: f64,
    pub saturated: bool,
    pub last_contact_mask: u8,
}

impl PidMsd {
    #[allow(clippy::too_many_arguments)]
    pub fn new(
        m: f64,
        k: f64,
        c: f64,
        kp: f64,
        ki: f64,
        kd: f64,
        r: f64,
        u_max: f64,
        anti_windup: bool,
    ) -> Self {
        let mut sys = Self {
            m: 1.0,
            k: 12.0,
            c: 0.4,
            kp: 18.0,
            ki: 30.0,
            kd: 4.0,
            r: 1.0,
            u_max: 60.0,
            anti_windup: true,
            state: [0.0; 3],
            t: 0.0,
            last_u_ctrl: 0.0,
            last_u_raw: 0.0,
            saturated: false,
            last_contact_mask: 0,
        };
        sys.set_params(m, k, c, kp, ki, kd, r, u_max, anti_windup);
        sys
    }

    #[allow(clippy::too_many_arguments)]
    pub fn set_params(
        &mut self,
        m: f64,
        k: f64,
        c: f64,
        kp: f64,
        ki: f64,
        kd: f64,
        r: f64,
        u_max: f64,
        anti_windup: bool,
    ) {
        self.m = m.max(0.05);
        self.k = k.max(0.0);
        self.c = c.max(0.0);
        self.kp = kp.max(0.0);
        self.ki = ki.max(0.0);
        self.kd = kd.max(0.0);
        self.r = r.clamp(X_MIN + 0.05, X_MAX - 0.05);
        self.u_max = u_max.max(1.0);
        self.anti_windup = anti_windup;
        self.refresh_control_snapshot();
    }

    pub fn reset(&mut self, x: f64, v: f64, integral: f64) {
        self.state = [x.clamp(X_MIN, X_MAX), v, integral];
        self.t = 0.0;
        self.last_contact_mask = 0;
        self.resolve_contacts();
        self.refresh_control_snapshot();
    }

    pub fn apply_impulse(&mut self, dv: f64) {
        self.state[1] += dv;
    }

    fn compute_control_and_zdot(&self, x: f64, v: f64, z: f64) -> (f64, f64, f64, bool) {
        let err = self.r - x;
        let u_raw = self.kp * err + self.ki * z - self.kd * v;
        let u_sat = u_raw.clamp(-self.u_max, self.u_max);
        let is_sat = (u_raw - u_sat).abs() > 1e-12;

        // Conditional integration (clamping anti-windup): block integral growth if saturated
        // and error pushes control further into saturation.
        let z_dot = if self.ki <= 1e-12 {
            0.0
        } else if self.anti_windup && is_sat && err * u_raw > 0.0 {
            0.0
        } else {
            err
        };

        (u_sat, u_raw, z_dot, is_sat)
    }

    fn refresh_control_snapshot(&mut self) {
        let (u_sat, u_raw, _, is_sat) =
            self.compute_control_and_zdot(self.state[0], self.state[1], self.state[2]);
        self.last_u_ctrl = u_sat;
        self.last_u_raw = u_raw;
        self.saturated = is_sat;
    }

    fn resolve_contacts(&mut self) -> u8 {
        let mut mask = 0u8;
        if self.state[0] <= X_MIN {
            self.state[0] = X_MIN;
            if self.state[1] < 0.0 {
                self.state[1] = -RESTITUTION * self.state[1];
                mask |= CONTACT_LEFT_WALL;
            }
        }
        if self.state[0] >= X_MAX {
            self.state[0] = X_MAX;
            if self.state[1] > 0.0 {
                self.state[1] = -RESTITUTION * self.state[1];
                mask |= CONTACT_RIGHT_WALL;
            }
        }
        mask
    }

    pub fn step(&mut self, dt: f64, d_ext: f64, f_drag: f64) {
        let safe_dt = dt.clamp(0.0, 0.05);
        if safe_dt == 0.0 {
            return;
        }

        let total_substeps = ((safe_dt / 0.002).ceil() as usize).max(4);
        let sub_dt = safe_dt / (total_substeps as f64);

        let mut combined_mask = 0u8;
        for _ in 0..total_substeps {
            let m = self.m;
            let k = self.k;
            let c = self.c;
            let kp = self.kp;
            let ki = self.ki;
            let kd = self.kd;
            let r = self.r;
            let u_max = self.u_max;
            let anti_windup = self.anti_windup;

            let mut s = self.state;
            rk4_step(&mut s, self.t, sub_dt, 1, |_, st| {
                let err = r - st[0];
                let u_raw = kp * err + ki * st[2] - kd * st[1];
                let u_sat = u_raw.clamp(-u_max, u_max);
                let is_sat = (u_raw - u_sat).abs() > 1e-12;
                let z_dot = if ki <= 1e-12 {
                    0.0
                } else if anti_windup && is_sat && err * u_raw > 0.0 {
                    0.0
                } else {
                    err
                };
                let accel = (u_sat + d_ext + f_drag - c * st[1] - k * st[0]) / m;
                [st[1], accel, z_dot]
            });
            self.state = s;
            self.t += sub_dt;
            combined_mask |= self.resolve_contacts();
        }

        self.last_contact_mask = combined_mask;
        self.refresh_control_snapshot();
    }

    pub fn total_energy(&self) -> f64 {
        let x = self.state[0];
        let v = self.state[1];
        0.5 * self.m * v * v + 0.5 * self.k * x * x
    }

    pub fn state_snapshot(&self) -> Vec<f64> {
        vec![
            self.t,
            self.state[0],
            self.state[1],
            self.state[2],
            self.last_u_ctrl,
            self.r,
            self.total_energy(),
            self.last_contact_mask as f64,
            if self.saturated { 1.0 } else { 0.0 },
        ]
    }

    /// Open-loop transfer `L(s) = (kd s^2 + kp s + ki) / (s (m s^2 + c s + k))` when `ki > 0`,
    /// or `(kd s + kp) / (m s^2 + c s + k)` when `ki == 0`.
    pub fn open_loop_state_space(&self) -> StateSpace {
        let m = self.m;
        let k = self.k;
        let c = self.c;
        let kp = self.kp;
        let ki = self.ki;
        let kd = self.kd;

        if ki > 1e-12 {
            // States: [x, w, z] where w = m * x_dot - kd * e, z_dot = e
            let a = DMatrix::from_row_slice(
                3,
                3,
                &[
                    0.0,
                    1.0 / m,
                    0.0,
                    -k,
                    -c / m,
                    ki,
                    0.0,
                    0.0,
                    0.0,
                ],
            );
            let b = DVector::from_vec(vec![kd / m, kp - (c * kd) / m, 1.0]);
            let c_row = RowDVector::from_vec(vec![1.0, 0.0, 0.0]);
            StateSpace { a, b, c: c_row, d: 0.0 }
        } else {
            // Type 0 (P / PD): States [x, w] where w = m * x_dot - kd * e
            let a = DMatrix::from_row_slice(2, 2, &[0.0, 1.0 / m, -k, -c / m]);
            let b = DVector::from_vec(vec![kd / m, kp - (c * kd) / m]);
            let c_row = RowDVector::from_vec(vec![1.0, 0.0]);
            StateSpace { a, b, c: c_row, d: 0.0 }
        }
    }

    /// Closed-loop linear state-space from setpoint step `r` to output `x` (derivative on measurement).
    pub fn closed_loop_state_space(&self, kappa: f64) -> StateSpace {
        let m = self.m;
        let k = self.k;
        let c = self.c;
        let kp = if self.kp <= 1e-12 && self.ki <= 1e-12 && self.kd <= 1e-12 {
            1.0
        } else {
            self.kp
        };
        let ki = self.ki;
        let kd = self.kd;

        if ki > 1e-12 {
            let a = DMatrix::from_row_slice(
                3,
                3,
                &[
                    0.0,
                    1.0,
                    0.0,
                    -(k + kappa * kp) / m,
                    -(c + kappa * kd) / m,
                    (kappa * ki) / m,
                    -1.0,
                    0.0,
                    0.0,
                ],
            );
            let b = DVector::from_vec(vec![0.0, (kappa * kp) / m, 1.0]);
            let c_row = RowDVector::from_vec(vec![1.0, 0.0, 0.0]);
            StateSpace { a, b, c: c_row, d: 0.0 }
        } else {
            let a = DMatrix::from_row_slice(
                2,
                2,
                &[0.0, 1.0, -(k + kappa * kp) / m, -(c + kappa * kd) / m],
            );
            let b = DVector::from_vec(vec![0.0, (kappa * kp) / m]);
            let c_row = RowDVector::from_vec(vec![1.0, 0.0]);
            StateSpace { a, b, c: c_row, d: 0.0 }
        }
    }

    pub fn get_open_loop_poles(&self) -> Vec<f64> {
        let ss = self.open_loop_state_space();
        compute_poles(&ss.a)
    }

    pub fn get_open_loop_zeros(&self) -> Vec<f64> {
        let kp = self.kp;
        let ki = self.ki;
        let kd = self.kd;

        if ki > 1e-12 {
            if kd > 1e-12 {
                // kd s^2 + kp s + ki = 0
                let disc = kp * kp - 4.0 * kd * ki;
                if disc >= 0.0 {
                    let sd = disc.sqrt();
                    let r1 = (-kp + sd) / (2.0 * kd);
                    let r2 = (-kp - sd) / (2.0 * kd);
                    vec![r1, 0.0, r2, 0.0]
                } else {
                    let re = -kp / (2.0 * kd);
                    let im = (-disc).sqrt() / (2.0 * kd);
                    vec![re, im, re, -im]
                }
            } else if kp > 1e-12 {
                // kp s + ki = 0
                vec![-ki / kp, 0.0]
            } else {
                Vec::new()
            }
        } else if kd > 1e-12 && kp > 1e-12 {
            // kd s + kp = 0
            vec![-kp / kd, 0.0]
        } else {
            Vec::new()
        }
    }

    pub fn get_closed_loop_poles(&self) -> Vec<f64> {
        // Note: closed-loop state-space evaluated strictly with current kp/ki/kd (even if 0)
        let m = self.m;
        let k = self.k;
        let c = self.c;
        let kp = self.kp;
        let ki = self.ki;
        let kd = self.kd;

        if ki > 1e-12 {
            let a = DMatrix::from_row_slice(
                3,
                3,
                &[
                    0.0,
                    1.0,
                    0.0,
                    -(k + kp) / m,
                    -(c + kd) / m,
                    ki / m,
                    -1.0,
                    0.0,
                    0.0,
                ],
            );
            compute_poles(&a)
        } else {
            let a = DMatrix::from_row_slice(2, 2, &[0.0, 1.0, -(k + kp) / m, -(c + kd) / m]);
            compute_poles(&a)
        }
    }

    pub fn compute_open_loop_freq_resp(&self, w_min: f64, w_max: f64, n_points: usize) -> Vec<f64> {
        let ss = self.open_loop_state_space();
        compute_frequency_response(&ss, w_min, w_max, n_points, 1.0)
    }

    pub fn get_margins(&self, w_min: f64, w_max: f64, n_points: usize) -> Vec<f64> {
        let resp = self.compute_open_loop_freq_resp(w_min, w_max, n_points);
        compute_margins(&resp)
    }

    pub fn compute_closed_loop_step(&self, t_end: f64, n_points: usize) -> Vec<f64> {
        let m = self.m;
        let k = self.k;
        let c = self.c;
        let kp = self.kp;
        let ki = self.ki;
        let kd = self.kd;

        let ss = if ki > 1e-12 {
            StateSpace {
                a: DMatrix::from_row_slice(
                    3,
                    3,
                    &[
                        0.0,
                        1.0,
                        0.0,
                        -(k + kp) / m,
                        -(c + kd) / m,
                        ki / m,
                        -1.0,
                        0.0,
                        0.0,
                    ],
                ),
                b: DVector::from_vec(vec![0.0, kp / m, 1.0]),
                c: RowDVector::from_vec(vec![1.0, 0.0, 0.0]),
                d: 0.0,
            }
        } else {
            StateSpace {
                a: DMatrix::from_row_slice(2, 2, &[0.0, 1.0, -(k + kp) / m, -(c + kd) / m]),
                b: DVector::from_vec(vec![0.0, kp / m]),
                c: RowDVector::from_vec(vec![1.0, 0.0]),
                d: 0.0,
            }
        };
        compute_step_response(&ss, t_end, n_points, 1.0)
    }

    pub fn get_closed_loop_metrics(&self, t_end: f64, n_points: usize) -> Vec<f64> {
        let resp = self.compute_closed_loop_step(t_end, n_points);
        let dc_val = if self.ki > 1e-12 {
            1.0
        } else if self.k + self.kp > 1e-12 {
            self.kp / (self.k + self.kp)
        } else {
            0.0
        };
        compute_step_metrics(&resp, dc_val)
    }

    /// Exact Routh–Hurwitz critical integral gain `Ki_crit = (c + kd)(k + kp) / m`.
    pub fn routh_critical_ki(&self) -> f64 {
        (self.c + self.kd) * (self.k + self.kp) / self.m
    }

    /// Root Locus sweep for closed-loop characteristic polynomial `1 + kappa * L(s) = 0`
    /// as normalized gain multiplier `kappa` varies from `0.0` to `k_max`.
    ///
    /// Branches are matched continuously across steps using exact minimum-displacement matching.
    /// Returns flat stride `1 + 2 * n_branches`: `[kappa, re1, im1, re2, im2, ...]`.
    pub fn compute_root_locus(&self, k_max: f64, n_steps: usize) -> Vec<f64> {
        let steps = n_steps.max(4);
        let safe_kmax = k_max.max(1.0);
        let n_branches = if self.ki > 1e-12 { 3 } else { 2 };
        let mut out = Vec::with_capacity(steps * (1 + 2 * n_branches));

        let mut prev_eigs: Option<Vec<Complex<f64>>> = None;

        for i in 0..steps {
            // Quadratic spacing near kappa=0 to capture breakaway curvature sharply, plus exact kappa=1.0 vicinity
            let frac = (i as f64) / ((steps - 1) as f64);
            let kappa = safe_kmax * frac * frac;
            let ss = self.closed_loop_state_space(kappa);
            let raw: Vec<Complex<f64>> = ss.a.complex_eigenvalues().iter().copied().collect();

            let ordered = if let Some(prev) = &prev_eigs {
                match_nearest_branches(prev, &raw)
            } else {
                let mut sorted = raw;
                sorted.sort_by(|a, b| {
                    b.im.partial_cmp(&a.im)
                        .unwrap_or(std::cmp::Ordering::Equal)
                        .then_with(|| a.re.partial_cmp(&b.re).unwrap_or(std::cmp::Ordering::Equal))
                });
                sorted
            };

            out.push(kappa);
            for z in &ordered {
                out.push(z.re);
                out.push(z.im);
            }
            prev_eigs = Some(ordered);
        }

        out
    }
}

fn match_nearest_branches(prev: &[Complex<f64>], curr: &[Complex<f64>]) -> Vec<Complex<f64>> {
    let n = prev.len();
    if n == 2 && curr.len() == 2 {
        let d_id = (prev[0] - curr[0]).norm_sqr() + (prev[1] - curr[1]).norm_sqr();
        let d_sw = (prev[0] - curr[1]).norm_sqr() + (prev[1] - curr[0]).norm_sqr();
        if d_id <= d_sw {
            vec![curr[0], curr[1]]
        } else {
            vec![curr[1], curr[0]]
        }
    } else if n == 3 && curr.len() == 3 {
        const PERMS: [[usize; 3]; 6] = [
            [0, 1, 2],
            [0, 2, 1],
            [1, 0, 2],
            [1, 2, 0],
            [2, 0, 1],
            [2, 1, 0],
        ];
        let mut best_perm = PERMS[0];
        let mut best_cost = f64::INFINITY;
        for perm in PERMS {
            let cost = (prev[0] - curr[perm[0]]).norm_sqr()
                + (prev[1] - curr[perm[1]]).norm_sqr()
                + (prev[2] - curr[perm[2]]).norm_sqr();
            if cost < best_cost {
                best_cost = cost;
                best_perm = perm;
            }
        }
        vec![curr[best_perm[0]], curr[best_perm[1]], curr[best_perm[2]]]
    } else {
        curr.to_vec()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn closed_loop_poles_match_characteristic_polynomial() {
        let sys = PidMsd::new(1.0, 12.0, 0.4, 18.0, 30.0, 4.0, 1.0, 60.0, true);
        let poles = sys.get_closed_loop_poles();
        assert_eq!(poles.len(), 6);

        // m s^3 + (c + kd) s^2 + (k + kp) s + ki = 0
        for i in 0..3 {
            let s = Complex::new(poles[2 * i], poles[2 * i + 1]);
            let poly = s * s * s * sys.m
                + s * s * (sys.c + sys.kd)
                + s * (sys.k + sys.kp)
                + Complex::new(sys.ki, 0.0);
            assert!(
                poly.norm() < 1e-9,
                "pole {:?} did not satisfy characteristic polynomial (res={})",
                s,
                poly.norm()
            );
        }
    }

    #[test]
    fn zero_steady_state_error_with_integral_and_droop_without() {
        let pid = PidMsd::new(1.0, 12.0, 0.4, 18.0, 30.0, 4.0, 1.0, 60.0, true);
        let pid_step = pid.compute_closed_loop_step(8.0, 200);
        let y_final_pid = *pid_step.last().unwrap();
        assert!(
            (y_final_pid - 1.0).abs() < 0.005,
            "PID steady-state expected ~1.000, got {}",
            y_final_pid
        );

        let pd = PidMsd::new(1.0, 12.0, 0.4, 18.0, 0.0, 4.0, 1.0, 60.0, true);
        let pd_step = pd.compute_closed_loop_step(8.0, 200);
        let y_final_pd = *pd_step.last().unwrap();
        let expected_pd = 18.0 / (12.0 + 18.0);
        assert!(
            (y_final_pd - expected_pd).abs() < 0.005,
            "PD steady-state expected {}, got {}",
            expected_pd,
            y_final_pd
        );
    }

    #[test]
    fn routh_critical_ki_boundary_verified() {
        let m = 1.0_f64;
        let k = 12.0_f64;
        let c = 0.4_f64;
        let kp = 18.0_f64;
        let kd = 4.0_f64;
        let ki_crit = (c + kd) * (k + kp) / m; // 4.4 * 30 = 132.0
        assert!((ki_crit - 132.0).abs() < 1e-10);

        let marginal = PidMsd::new(m, k, c, kp, ki_crit, kd, 1.0, 100.0, true);
        assert!((marginal.routh_critical_ki() - ki_crit).abs() < 1e-10);
        let poles = marginal.get_closed_loop_poles();
        let w_expected = ((k + kp) / m).sqrt();

        let mut imag_axis_hits = 0;
        for i in 0..3 {
            let re = poles[2 * i];
            let im = poles[2 * i + 1];
            if re.abs() < 1e-8 && (im.abs() - w_expected).abs() < 1e-6 {
                imag_axis_hits += 1;
            }
        }
        assert_eq!(imag_axis_hits, 2, "expected jw pair at +/-j*{}", w_expected);

        let unstable = PidMsd::new(m, k, c, kp, ki_crit * 1.1, kd, 1.0, 100.0, true);
        let u_poles = unstable.get_closed_loop_poles();
        let has_rhp = (0..3).any(|i| u_poles[2 * i] > 1e-3);
        assert!(has_rhp, "expected RHP pole above Ki_crit");
    }

    #[test]
    fn anti_windup_reduces_saturated_overshoot_and_wall_bounds_hold() {
        let mut with_aw = PidMsd::new(1.0, 10.0, 0.5, 16.0, 35.0, 2.0, 2.0, 24.0, true);
        let mut no_aw = PidMsd::new(1.0, 10.0, 0.5, 16.0, 35.0, 2.0, 2.0, 24.0, false);

        let mut peak_aw = 0.0_f64;
        let mut peak_no_aw = 0.0_f64;
        for _ in 0..400 {
            with_aw.step(0.02, 0.0, 0.0);
            no_aw.step(0.02, 0.0, 0.0);
            peak_aw = peak_aw.max(with_aw.state[0]);
            peak_no_aw = peak_no_aw.max(no_aw.state[0]);
        }
        assert!(
            peak_aw < peak_no_aw,
            "expected anti-windup peak ({}) < windup peak ({})",
            peak_aw,
            peak_no_aw
        );

        // Rigid-body track wall clamping test
        let mut wall_test = PidMsd::new(1.0, 10.0, 0.1, 0.0, 0.0, 0.0, 0.0, 100.0, true);
        wall_test.reset(0.0, -30.0, 0.0);
        for _ in 0..200 {
            wall_test.step(0.02, 0.0, 0.0);
            assert!(
                wall_test.state[0] >= X_MIN - 1e-9 && wall_test.state[0] <= X_MAX + 1e-9,
                "position {} escaped track bounds [{}, {}]",
                wall_test.state[0],
                X_MIN,
                X_MAX
            );
        }
    }
}
