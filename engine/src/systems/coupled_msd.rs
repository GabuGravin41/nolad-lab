use nalgebra::{DMatrix, DVector, RowDVector};

use crate::controls::StateSpace;
use crate::rk4::rk4_step;
use crate::systems::DynamicalSystem;

/// Physical track & rigid-body geometry (SI meters).
pub const TRACK_LEN_M: f64 = 7.50;
pub const MASS_WIDTH_M: f64 = 0.50;
pub const MIN_COIL_GAP_M: f64 = 0.25;
pub const X1_EQ_M: f64 = 2.25;
pub const X2_EQ_M: f64 = 4.75;

/// Minimum displacement of `m1` before hitting the left wall coil-bind stop (`-1.75 m`).
pub const X1_MIN: f64 = -(X1_EQ_M - 0.5 * MASS_WIDTH_M - MIN_COIL_GAP_M);
/// Minimum relative separation `x2 - x1` before `m2` hits `m1`'s coil-bind stop (`-1.75 m`).
pub const DELTA_MIN: f64 = -((X2_EQ_M - X1_EQ_M) - MASS_WIDTH_M - MIN_COIL_GAP_M);
/// Maximum displacement of `m2` before hitting the right rail bumper (`+2.50 m`).
pub const X2_MAX: f64 = TRACK_LEN_M - X2_EQ_M - 0.5 * MASS_WIDTH_M;
/// Restitution coefficient for hard coil-bind / end-stop impacts.
pub const RESTITUTION: f64 = 0.75;

/// Contact bitmask flags returned in `state_snapshot()[6]`.
pub const CONTACT_LEFT_WALL: u8 = 1;
pub const CONTACT_INTERMASS: u8 = 2;
pub const CONTACT_RIGHT_WALL: u8 = 4;

/// System 1: 2-DOF Coupled Mass-Spring-Damper.
///
/// State vector: `[x1, v1, x2, v2]`.
/// Equations of motion:
///   m1 x1'' + (c1 + c2) x1' - c2 x2' + (k1 + k2) x1 - k2 x2 = u_ext + f_drag1
///   m2 x2'' - c2 x1' + c2 x2' - k2 x1 + k2 x2               = f_drag2
#[derive(Debug, Clone)]
pub struct CoupledMsd {
    pub m1: f64,
    pub m2: f64,
    pub k1: f64,
    pub k2: f64,
    pub c1: f64,
    pub c2: f64,
    pub state: [f64; 4],
    pub t: f64,
    pub last_contact_mask: u8,
}

impl CoupledMsd {
    pub fn new(m1: f64, m2: f64, k1: f64, k2: f64, c1: f64, c2: f64) -> Self {
        let mut sys = Self {
            m1: 1.0,
            m2: 1.0,
            k1: 1.0,
            k2: 1.0,
            c1: 0.0,
            c2: 0.0,
            state: [0.0; 4],
            t: 0.0,
            last_contact_mask: 0,
        };
        sys.set_params(m1, m2, k1, k2, c1, c2);
        sys
    }

    pub fn set_params(&mut self, m1: f64, m2: f64, k1: f64, k2: f64, c1: f64, c2: f64) {
        self.m1 = m1.max(0.05);
        self.m2 = m2.max(0.05);
        self.k1 = k1.max(0.0);
        self.k2 = k2.max(0.0);
        self.c1 = c1.max(0.0);
        self.c2 = c2.max(0.0);
    }

    pub fn apply_impulse(&mut self, dv1: f64, dv2: f64) {
        self.state[1] += dv1;
        self.state[3] += dv2;
    }

    /// Enforces rigid-body non-interpenetration and rail end-stops with momentum-conserving
    /// restitution `RESTITUTION`. Returns a bitmask of active contacts in this substep.
    pub fn resolve_contacts(&mut self) -> u8 {
        let mut mask: u8 = 0;
        let inv1 = 1.0 / self.m1;
        let inv2 = 1.0 / self.m2;
        let inv_sum = inv1 + inv2;

        // 1. Left wall coil-bind stop
        if self.state[0] < X1_MIN {
            self.state[0] = X1_MIN;
            if self.state[1] < 0.0 {
                self.state[1] = -RESTITUTION * self.state[1];
            }
            mask |= CONTACT_LEFT_WALL;
        }

        // 2. Inter-mass collision / coil-bind stop (x2 - x1 >= DELTA_MIN)
        if self.state[2] - self.state[0] < DELTA_MIN {
            let pen = DELTA_MIN - (self.state[2] - self.state[0]);
            self.state[0] -= pen * (inv1 / inv_sum);
            self.state[2] += pen * (inv2 / inv_sum);

            let v_rel = self.state[3] - self.state[1];
            if v_rel < 0.0 {
                let impulse = -(1.0 + RESTITUTION) * v_rel / inv_sum;
                self.state[1] -= impulse * inv1;
                self.state[3] += impulse * inv2;
            }
            mask |= CONTACT_INTERMASS;
        }

        // 3. Right rail bumper stop
        if self.state[2] > X2_MAX {
            self.state[2] = X2_MAX;
            if self.state[3] > 0.0 {
                self.state[3] = -RESTITUTION * self.state[3];
            }
            mask |= CONTACT_RIGHT_WALL;
        }

        // 4. Final clamping pass for simultaneous wall + inter-mass pin
        if self.state[0] < X1_MIN {
            self.state[0] = X1_MIN;
            if self.state[1] < 0.0 {
                self.state[1] = 0.0;
            }
            if self.state[2] < self.state[0] + DELTA_MIN {
                self.state[2] = self.state[0] + DELTA_MIN;
                if self.state[3] < self.state[1] {
                    self.state[3] = self.state[1];
                }
                mask |= CONTACT_INTERMASS;
            }
            mask |= CONTACT_LEFT_WALL;
        }

        if self.state[2] > X2_MAX {
            self.state[2] = X2_MAX;
            if self.state[3] > 0.0 {
                self.state[3] = 0.0;
            }
            if self.state[0] > self.state[2] - DELTA_MIN {
                self.state[0] = self.state[2] - DELTA_MIN;
                if self.state[1] > self.state[3] {
                    self.state[1] = self.state[3];
                }
                mask |= CONTACT_INTERMASS;
            }
            mask |= CONTACT_RIGHT_WALL;
        }

        mask
    }

    pub fn step_with_drags(&mut self, dt: f64, u_ext: f64, f_drag1: f64, f_drag2: f64) {
        if dt <= 0.0 || !dt.is_finite() {
            return;
        }

        let m1 = self.m1;
        let m2 = self.m2;
        let k1 = self.k1;
        let k2 = self.k2;
        let c1 = self.c1;
        let c2 = self.c2;

        let substeps = ((dt / 0.005).ceil() as usize).max(4);
        let h = dt / (substeps as f64);
        let mut t_cur = self.t;
        let mut contact_mask: u8 = 0;

        for _ in 0..substeps {
            rk4_step(&mut self.state, t_cur, h, 1, |_t, s| {
                let x1 = s[0];
                let v1 = s[1];
                let x2 = s[2];
                let v2 = s[3];

                let a1 = (-(c1 + c2) * v1 + c2 * v2 - (k1 + k2) * x1 + k2 * x2 + u_ext + f_drag1)
                    / m1;
                let a2 = (c2 * v1 - c2 * v2 + k2 * x1 - k2 * x2 + f_drag2) / m2;

                [v1, a1, v2, a2]
            });
            contact_mask |= self.resolve_contacts();
            t_cur += h;
        }

        self.t += dt;
        self.last_contact_mask = contact_mask;
    }

    pub fn dc_gain(&self, output_idx: usize, loop_gain: f64) -> f64 {
        let _ = output_idx; // Both x1 and x2 have steady-state displacement 1/k1 for unit force on m1
        if self.k1 > 1e-12 {
            loop_gain / self.k1
        } else {
            f64::INFINITY
        }
    }
}

impl DynamicalSystem for CoupledMsd {
    fn state_dim(&self) -> usize {
        4
    }

    fn step(&mut self, dt: f64, u_ext: f64, drags: &[f64]) {
        let f1 = drags.first().copied().unwrap_or(0.0);
        let f2 = drags.get(1).copied().unwrap_or(0.0);
        self.step_with_drags(dt, u_ext, f1, f2);
    }

    fn reset(&mut self, initial_state: &[f64]) {
        for i in 0..4 {
            self.state[i] = initial_state.get(i).copied().unwrap_or(0.0);
        }
        self.t = 0.0;
        let _ = self.resolve_contacts();
        self.last_contact_mask = 0;
    }

    fn state_snapshot(&self) -> Vec<f64> {
        vec![
            self.t,
            self.state[0],
            self.state[1],
            self.state[2],
            self.state[3],
            self.total_energy(),
            self.last_contact_mask as f64,
        ]
    }

    fn total_energy(&self) -> f64 {
        let x1 = self.state[0];
        let v1 = self.state[1];
        let x2 = self.state[2];
        let v2 = self.state[3];
        let kinetic = 0.5 * self.m1 * v1 * v1 + 0.5 * self.m2 * v2 * v2;
        let potential = 0.5 * self.k1 * x1 * x1 + 0.5 * self.k2 * (x2 - x1) * (x2 - x1);
        kinetic + potential
    }

    fn state_space(&self, output_idx: usize) -> StateSpace {
        let m1 = self.m1;
        let m2 = self.m2;
        let k1 = self.k1;
        let k2 = self.k2;
        let c1 = self.c1;
        let c2 = self.c2;

        let a = DMatrix::from_row_slice(
            4,
            4,
            &[
                0.0,
                1.0,
                0.0,
                0.0,
                -(k1 + k2) / m1,
                -(c1 + c2) / m1,
                k2 / m1,
                c2 / m1,
                0.0,
                0.0,
                0.0,
                1.0,
                k2 / m2,
                c2 / m2,
                -k2 / m2,
                -c2 / m2,
            ],
        );

        let b = DVector::from_column_slice(&[0.0, 1.0 / m1, 0.0, 0.0]);

        let c = if output_idx == 1 {
            RowDVector::from_row_slice(&[0.0, 0.0, 1.0, 0.0])
        } else {
            RowDVector::from_row_slice(&[1.0, 0.0, 0.0, 0.0])
        };

        StateSpace { a, b, c, d: 0.0 }
    }

    fn zeros(&self, output_idx: usize) -> Vec<f64> {
        if output_idx == 0 {
            // Numerator of G1(s): m2 * s^2 + c2 * s + k2 = 0
            let disc = self.c2 * self.c2 - 4.0 * self.m2 * self.k2;
            let two_a = 2.0 * self.m2;
            if disc >= 0.0 {
                let sq = disc.sqrt();
                let r1 = (-self.c2 - sq) / two_a;
                let r2 = (-self.c2 + sq) / two_a;
                vec![r1, 0.0, r2, 0.0]
            } else {
                let re = -self.c2 / two_a;
                let im = (-disc).sqrt() / two_a;
                vec![re, -im, re, im]
            }
        } else {
            // Numerator of G2(s): c2 * s + k2 = 0
            if self.c2 > 1e-9 {
                vec![-self.k2 / self.c2, 0.0]
            } else {
                Vec::new()
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::controls::{compute_frequency_response, compute_poles};

    #[test]
    fn test_energy_conservation() {
        let mut sys = CoupledMsd::new(1.0, 1.0, 1.0, 1.0, 0.0, 0.0);
        sys.reset(&[1.0, 0.0, 0.0, 0.0]);
        let e0 = sys.total_energy();
        assert!((e0 - 1.0).abs() < 1e-12, "Expected E0 = 1.0, got {e0}");

        for _ in 0..1000 {
            sys.step_with_drags(0.01, 0.0, 0.0, 0.0);
        }

        let e_final = sys.total_energy();
        let rel_err = (e_final - e0).abs() / e0;
        assert!(
            rel_err < 0.001,
            "Energy drifted by {:.6}% (e0={e0}, e_final={e_final})",
            rel_err * 100.0
        );
    }

    #[test]
    fn test_analytical_eigenvalues() {
        let sys = CoupledMsd::new(1.0, 1.0, 1.0, 1.0, 0.0, 0.0);
        let ss = sys.state_space(0);
        let poles = compute_poles(&ss.a);
        assert_eq!(poles.len(), 8);

        let w1_expected = ((3.0 - 5.0_f64.sqrt()) / 2.0).sqrt(); // ~0.618034
        let w2_expected = ((3.0 + 5.0_f64.sqrt()) / 2.0).sqrt(); // ~1.618034

        let mut pos_imags: Vec<f64> = poles
            .chunks_exact(2)
            .filter_map(|p| {
                assert!(p[0].abs() < 1e-6, "Expected zero real part, got {}", p[0]);
                if p[1] > 0.0 {
                    Some(p[1])
                } else {
                    None
                }
            })
            .collect();
        pos_imags.sort_by(|a, b| a.partial_cmp(b).unwrap());

        assert_eq!(pos_imags.len(), 2);
        assert!(
            (pos_imags[0] - w1_expected).abs() < 1e-4,
            "w1 mismatch: {} vs {w1_expected}",
            pos_imags[0]
        );
        assert!(
            (pos_imags[1] - w2_expected).abs() < 1e-4,
            "w2 mismatch: {} vs {w2_expected}",
            pos_imags[1]
        );
    }

    #[test]
    fn test_dc_gain() {
        let sys = CoupledMsd::new(1.2, 0.8, 2.5, 4.0, 0.3, 0.2);
        let expected_gain = 1.0 / 2.5;

        for output_idx in [0_usize, 1_usize] {
            let ss = sys.state_space(output_idx);
            let resp = compute_frequency_response(&ss, 1e-4, 10.0, 50, 1.0);
            let mag = (resp[3] * resp[3] + resp[4] * resp[4]).sqrt();
            assert!(
                (mag - expected_gain).abs() < 1e-3,
                "DC gain mismatch for output {output_idx}: got {mag}, expected {expected_gain}"
            );
        }
    }

    #[test]
    fn test_analytical_zeros() {
        // Collocated: m2=1, c2=0, k2=9 -> zeros at 0 +- 3j
        let sys1 = CoupledMsd::new(1.0, 1.0, 1.0, 9.0, 0.0, 0.0);
        let z1 = sys1.zeros(0);
        assert_eq!(z1.len(), 4);
        assert!(z1[0].abs() < 1e-9 && (z1[1] + 3.0).abs() < 1e-9);
        assert!(z1[2].abs() < 1e-9 && (z1[3] - 3.0).abs() < 1e-9);

        // Non-collocated: c2=2, k2=8 -> zero at -4 + 0j
        let sys2 = CoupledMsd::new(1.0, 1.0, 1.0, 8.0, 0.1, 2.0);
        let z2 = sys2.zeros(1);
        assert_eq!(z2, vec![-4.0, 0.0]);
    }

    #[test]
    fn test_no_interpenetration_and_wall_bounds() {
        let mut sys = CoupledMsd::new(1.5, 1.0, 10.0, 8.0, 0.1, 0.1);
        sys.reset(&[0.0, 0.0, -1.5, -25.0]);
        let mut saw_contact = false;

        for _ in 0..400 {
            sys.step_with_drags(0.016, -120.0, 0.0, 0.0);
            let [x1, _, x2, _] = sys.state;
            assert!(x1 >= X1_MIN - 1e-9, "x1 breached left wall: {x1}");
            assert!(
                x2 - x1 >= DELTA_MIN - 1e-9,
                "m2 interpenetrated m1: x2-x1 = {}",
                x2 - x1
            );
            assert!(x2 <= X2_MAX + 1e-9, "x2 breached right wall: {x2}");
            if sys.last_contact_mask > 0 {
                saw_contact = true;
            }
        }
        assert!(saw_contact, "Expected collision contact mask to activate");
    }

    #[test]
    fn test_collision_momentum_conservation() {
        let mut sys = CoupledMsd::new(2.0, 1.0, 0.0, 0.0, 0.0, 0.0);
        // Place m2 just right of inter-mass stop moving left at -6.0 m/s
        sys.reset(&[0.0, 0.0, DELTA_MIN + 0.01, -6.0]);
        let p_before = sys.m1 * sys.state[1] + sys.m2 * sys.state[3];

        let mut hit = false;
        for _ in 0..20 {
            sys.step_with_drags(0.005, 0.0, 0.0, 0.0);
            if (sys.last_contact_mask & CONTACT_INTERMASS) != 0 {
                hit = true;
                break;
            }
        }
        assert!(hit, "Expected inter-mass impact");

        let p_after = sys.m1 * sys.state[1] + sys.m2 * sys.state[3];
        assert!(
            (p_after - p_before).abs() < 1e-9,
            "Momentum not conserved across impact: {p_before} vs {p_after}"
        );

        let v_rel_after = sys.state[3] - sys.state[1];
        let expected_v_rel = RESTITUTION * 6.0;
        assert!(
            (v_rel_after - expected_v_rel).abs() < 1e-6,
            "Relative velocity mismatch: {v_rel_after} vs {expected_v_rel}"
        );
    }
}
