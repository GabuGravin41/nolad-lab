use nalgebra::{Complex, DMatrix, DVector, RowDVector};
use std::cmp::Ordering;

/// Linear time-invariant state-space representation:
///   x_dot = A x + B u
///   y     = C x + D u
pub struct StateSpace {
    pub a: DMatrix<f64>,
    pub b: DVector<f64>,
    pub c: RowDVector<f64>,
    pub d: f64,
}

/// Evaluates `K * G(j*w)` across `n_points` log-spaced frequencies in `[w_min, w_max]`.
///
/// Returns a flat array with stride 5:
/// `[w, mag_db, phase_deg_unwrapped, re, im, ...]`
pub fn compute_frequency_response(
    ss: &StateSpace,
    w_min: f64,
    w_max: f64,
    n_points: usize,
    loop_gain: f64,
) -> Vec<f64> {
    let n = ss.a.nrows();
    if n == 0 || n_points == 0 || w_min <= 0.0 || w_max <= w_min {
        return Vec::new();
    }

    let pts = n_points.max(2);
    let log_min = w_min.ln();
    let log_max = w_max.ln();

    let a_c = ss.a.map(|v| Complex::new(v, 0.0));
    let b_c = ss.b.map(|v| Complex::new(v, 0.0));
    let c_c = ss.c.map(|v| Complex::new(v, 0.0));
    let eye_c = DMatrix::<Complex<f64>>::identity(n, n);

    let mut out = Vec::with_capacity(pts * 5);
    let mut prev_phase: Option<f64> = None;

    for i in 0..pts {
        let frac = (i as f64) / ((pts - 1) as f64);
        let w = (log_min + frac * (log_max - log_min)).exp();

        let jw_eye = &eye_c * Complex::new(0.0, w);
        let m = &jw_eye - &a_c;

        // Solve (j*w*I - A) z = B; fall back with tiny damping jitter if near an undamped pole.
        let z = m.clone().lu().solve(&b_c).unwrap_or_else(|| {
            let reg = &m + eye_c.scale(1e-12);
            reg.lu()
                .solve(&b_c)
                .unwrap_or_else(|| DVector::zeros(n))
        });

        let g_raw = (c_c.clone() * z)[(0, 0)] + Complex::new(ss.d, 0.0);
        let g = g_raw * Complex::new(loop_gain, 0.0);

        let mag = g.norm().max(1e-12);
        let mag_db = 20.0 * mag.log10();

        let raw_deg = g.im.atan2(g.re).to_degrees();
        let phase_deg = match prev_phase {
            None => {
                // Keep initial phase in (-180, 180]
                let mut p = raw_deg;
                while p > 180.0 {
                    p -= 360.0;
                }
                while p <= -180.0 {
                    p += 360.0;
                }
                p
            }
            Some(prev) => {
                let mut p = raw_deg;
                while p - prev > 180.0 {
                    p -= 360.0;
                }
                while p - prev < -180.0 {
                    p += 360.0;
                }
                p
            }
        };
        prev_phase = Some(phase_deg);

        out.push(w);
        out.push(mag_db);
        out.push(phase_deg);
        out.push(g.re);
        out.push(g.im);
    }

    out
}

/// Computes eigenvalues (poles) of `A` sorted deterministically and returns `[re1, im1, ...]`.
pub fn compute_poles(a: &DMatrix<f64>) -> Vec<f64> {
    let eigs = a.complex_eigenvalues();
    let mut list: Vec<Complex<f64>> = eigs.iter().copied().collect();
    list.sort_by(|x, y| {
        x.im.abs()
            .partial_cmp(&y.im.abs())
            .unwrap_or(Ordering::Equal)
            .then_with(|| x.re.partial_cmp(&y.re).unwrap_or(Ordering::Equal))
            .then_with(|| y.im.partial_cmp(&x.im).unwrap_or(Ordering::Equal))
    });

    let mut out = Vec::with_capacity(list.len() * 2);
    for c in list {
        out.push(c.re);
        out.push(c.im);
    }
    out
}

/// Scans a 5-stride frequency response `[w, mag_db, phase_deg, re, im, ...]`
/// and extracts stability margins `[gm_db, w_pc, pm_deg, w_gc]`.
///
/// Returns `f64::INFINITY` for any margin whose crossover is never encountered.
pub fn compute_margins(freq_resp: &[f64]) -> Vec<f64> {
    let count = freq_resp.len() / 5;
    if count < 2 {
        return vec![f64::INFINITY, f64::NAN, f64::INFINITY, f64::NAN];
    }

    let mut best_gm_db = f64::INFINITY;
    let mut best_w_pc = f64::NAN;
    let mut best_pm_deg = f64::INFINITY;
    let mut best_w_gc = f64::NAN;

    for i in 0..(count - 1) {
        let base0 = i * 5;
        let base1 = (i + 1) * 5;

        let w0 = freq_resp[base0];
        let m0 = freq_resp[base0 + 1];
        let p0 = freq_resp[base0 + 2];

        let w1 = freq_resp[base1];
        let m1 = freq_resp[base1 + 1];
        let p1 = freq_resp[base1 + 2];

        // Gain crossover: mag_db crosses 0 dB
        if (m0 >= 0.0 && m1 <= 0.0) || (m0 <= 0.0 && m1 >= 0.0) {
            let denom = m1 - m0;
            let alpha = if denom.abs() > 1e-12 {
                (-m0 / denom).clamp(0.0, 1.0)
            } else {
                0.5
            };
            let w_gc = (w0.ln() + alpha * (w1.ln() - w0.ln())).exp();
            let p_gc = p0 + alpha * (p1 - p0);
            // Distance above -180 deg (wrap modulo 360 if phase wrapped lower)
            let mut pm = 180.0 + p_gc;
            while pm > 360.0 {
                pm -= 360.0;
            }
            while pm < -180.0 {
                pm += 360.0;
            }
            if !best_pm_deg.is_finite() || pm < best_pm_deg {
                best_pm_deg = pm;
                best_w_gc = w_gc;
            }
        }

        // Phase crossover: unwrapped phase crosses -180 deg (or -180 - 360*k, primarily -180)
        if (p0 >= -180.0 && p1 <= -180.0) || (p0 <= -180.0 && p1 >= -180.0) {
            let denom = p1 - p0;
            let alpha = if denom.abs() > 1e-12 {
                ((-180.0 - p0) / denom).clamp(0.0, 1.0)
            } else {
                0.5
            };
            let w_pc = (w0.ln() + alpha * (w1.ln() - w0.ln())).exp();
            let m_pc = m0 + alpha * (m1 - m0);
            let gm_db = -m_pc;
            if !best_gm_db.is_finite() || gm_db < best_gm_db {
                best_gm_db = gm_db;
                best_w_pc = w_pc;
            }
        }
    }

    vec![best_gm_db, best_w_pc, best_pm_deg, best_w_gc]
}

/// Integrates the LTI state-space model `x_dot = A x + B u` with `u = loop_gain`
/// from `x(0) = 0` over `[0, t_end]` and returns `[t0, y0, t1, y1, ...]`.
pub fn compute_step_response(
    ss: &StateSpace,
    t_end: f64,
    n_points: usize,
    loop_gain: f64,
) -> Vec<f64> {
    let n = ss.a.nrows();
    if n == 0 || n_points < 2 || t_end <= 0.0 {
        return Vec::new();
    }

    let pts = n_points.max(2);
    let dt = t_end / ((pts - 1) as f64);
    let mut x = DVector::<f64>::zeros(n);
    let bu = &ss.b * loop_gain;

    let mut out = Vec::with_capacity(pts * 2);

    let eval_y = |state: &DVector<f64>| -> f64 {
        (ss.c.clone() * state)[(0, 0)] + ss.d * loop_gain
    };

    out.push(0.0);
    out.push(eval_y(&x));

    let substeps = ((dt / 0.005).ceil() as usize).max(4);
    let h = dt / (substeps as f64);

    for i in 1..pts {
        for _ in 0..substeps {
            let k1 = &ss.a * &x + &bu;
            let k2 = &ss.a * (&x + &k1 * (0.5 * h)) + &bu;
            let k3 = &ss.a * (&x + &k2 * (0.5 * h)) + &bu;
            let k4 = &ss.a * (&x + &k3 * h) + &bu;
            x += (k1 + k2 * 2.0 + k3 * 2.0 + k4) * (h / 6.0);
        }
        let t = (i as f64) * dt;
        out.push(t);
        out.push(eval_y(&x));
    }

    out
}

/// Extracts transient step metrics `[dc_val, peak_val, overshoot_pct, rise_time_10_90, settling_time_2pct]`
/// from a 2-stride step response `[t0, y0, ...]`.
pub fn compute_step_metrics(step_resp: &[f64], dc_val: f64) -> Vec<f64> {
    let count = step_resp.len() / 2;
    if count < 2 || !dc_val.is_finite() || dc_val.abs() < 1e-12 {
        return vec![dc_val, f64::NAN, f64::NAN, f64::NAN, f64::NAN];
    }

    let sign = dc_val.signum();
    let target = dc_val.abs();

    let mut peak_signed = 0.0_f64;
    let mut peak_abs = 0.0_f64;
    let mut t_10 = f64::NAN;
    let mut t_90 = f64::NAN;

    for i in 0..count {
        let t = step_resp[i * 2];
        let y = step_resp[i * 2 + 1];
        let y_aligned = y * sign;

        if y_aligned > peak_abs {
            peak_abs = y_aligned;
            peak_signed = y;
        }
        if t_10.is_nan() && y_aligned >= 0.1 * target {
            t_10 = t;
        }
        if t_90.is_nan() && y_aligned >= 0.9 * target {
            t_90 = t;
        }
    }

    let overshoot_pct = ((peak_abs - target) / target * 100.0).max(0.0);
    let rise_time = if t_10.is_finite() && t_90.is_finite() {
        t_90 - t_10
    } else {
        f64::NAN
    };

    // Settling time (2% band around dc_val): last sample outside 2% band
    let tol = 0.02 * target;
    let mut settling_time = 0.0_f64;
    let mut last_out_idx: Option<usize> = None;
    for i in 0..count {
        let y = step_resp[i * 2 + 1];
        if (y - dc_val).abs() > tol {
            last_out_idx = Some(i);
        }
    }
    if let Some(idx) = last_out_idx {
        if idx + 1 < count {
            settling_time = step_resp[(idx + 1) * 2];
        } else {
            settling_time = f64::NAN;
        }
    }

    vec![dc_val, peak_signed, overshoot_pct, rise_time, settling_time]
}
