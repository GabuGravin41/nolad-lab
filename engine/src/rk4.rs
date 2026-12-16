/// Generic fixed-substep 4th-order Runge-Kutta integrator for an N-dimensional ODE.
///
/// Automatically increases substeps if `dt / substeps` exceeds `0.005` s to preserve
/// numerical stability on stiff spring configurations.
pub fn rk4_step<const N: usize, F>(
    state: &mut [f64; N],
    t: f64,
    dt: f64,
    min_substeps: usize,
    mut deriv: F,
) where
    F: FnMut(f64, &[f64; N]) -> [f64; N],
{
    if dt <= 0.0 || !dt.is_finite() {
        return;
    }

    let auto_substeps = (dt / 0.005).ceil() as usize;
    let substeps = min_substeps.max(auto_substeps).max(1);
    let h = dt / (substeps as f64);
    let mut t_cur = t;

    for _ in 0..substeps {
        let s0 = *state;
        let k1 = deriv(t_cur, &s0);

        let mut s1 = [0.0; N];
        for i in 0..N {
            s1[i] = s0[i] + 0.5 * h * k1[i];
        }
        let k2 = deriv(t_cur + 0.5 * h, &s1);

        let mut s2 = [0.0; N];
        for i in 0..N {
            s2[i] = s0[i] + 0.5 * h * k2[i];
        }
        let k3 = deriv(t_cur + 0.5 * h, &s2);

        let mut s3 = [0.0; N];
        for i in 0..N {
            s3[i] = s0[i] + h * k3[i];
        }
        let k4 = deriv(t_cur + h, &s3);

        for i in 0..N {
            state[i] = s0[i] + (h / 6.0) * (k1[i] + 2.0 * k2[i] + 2.0 * k3[i] + k4[i]);
        }

        t_cur += h;
    }
}
