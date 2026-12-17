pub mod controls;
pub mod rk4;
pub mod systems;

use wasm_bindgen::prelude::*;

use crate::controls::{
    compute_frequency_response, compute_margins, compute_poles, compute_step_metrics,
    compute_step_response,
};
use crate::systems::coupled_msd::CoupledMsd;
use crate::systems::flagship_12dof::Flagship12Dof;
use crate::systems::pid_msd::PidMsd;
use crate::systems::DynamicalSystem;

/// WASM-exported engine for System 1: 2-DOF Coupled Mass-Spring-Damper.
#[wasm_bindgen]
pub struct CoupledMsdEngine {
    inner: CoupledMsd,
}

#[wasm_bindgen]
impl CoupledMsdEngine {
    #[wasm_bindgen(constructor)]
    pub fn new(m1: f64, m2: f64, k1: f64, k2: f64, c1: f64, c2: f64) -> Self {
        Self {
            inner: CoupledMsd::new(m1, m2, k1, k2, c1, c2),
        }
    }

    pub fn set_params(&mut self, m1: f64, m2: f64, k1: f64, k2: f64, c1: f64, c2: f64) {
        self.inner.set_params(m1, m2, k1, k2, c1, c2);
    }

    pub fn reset(&mut self, x1: f64, v1: f64, x2: f64, v2: f64) {
        self.inner.reset(&[x1, v1, x2, v2]);
    }

    pub fn apply_impulse(&mut self, dv1: f64, dv2: f64) {
        self.inner.apply_impulse(dv1, dv2);
    }

    pub fn step(&mut self, dt: f64, u_ext: f64, f_drag1: f64, f_drag2: f64) {
        self.inner.step_with_drags(dt, u_ext, f_drag1, f_drag2);
    }

    pub fn get_state(&self) -> Vec<f64> {
        self.inner.state_snapshot()
    }

    pub fn compute_frequency_response(
        &self,
        w_min: f64,
        w_max: f64,
        n_points: usize,
        output_idx: usize,
        loop_gain: f64,
    ) -> Vec<f64> {
        let ss = self.inner.state_space(output_idx);
        compute_frequency_response(&ss, w_min, w_max, n_points, loop_gain)
    }

    pub fn get_poles(&self) -> Vec<f64> {
        let ss = self.inner.state_space(0);
        compute_poles(&ss.a)
    }

    pub fn get_zeros(&self, output_idx: usize) -> Vec<f64> {
        self.inner.zeros(output_idx)
    }

    pub fn get_margins(
        &self,
        w_min: f64,
        w_max: f64,
        n_points: usize,
        output_idx: usize,
        loop_gain: f64,
    ) -> Vec<f64> {
        let ss = self.inner.state_space(output_idx);
        let resp = compute_frequency_response(&ss, w_min, w_max, n_points, loop_gain);
        compute_margins(&resp)
    }

    pub fn compute_step_response(
        &self,
        t_end: f64,
        n_points: usize,
        output_idx: usize,
        loop_gain: f64,
    ) -> Vec<f64> {
        let ss = self.inner.state_space(output_idx);
        compute_step_response(&ss, t_end, n_points, loop_gain)
    }

    pub fn get_step_metrics(
        &self,
        t_end: f64,
        n_points: usize,
        output_idx: usize,
        loop_gain: f64,
    ) -> Vec<f64> {
        let ss = self.inner.state_space(output_idx);
        let step_resp = compute_step_response(&ss, t_end, n_points, loop_gain);
        let dc = self.inner.dc_gain(output_idx, loop_gain);
        compute_step_metrics(&step_resp, dc)
    }
}

/// WASM-exported engine for System 2: 1-DOF Mass-Spring-Damper + PID Controller.
#[wasm_bindgen]
pub struct PidMsdEngine {
    inner: PidMsd,
}

#[wasm_bindgen]
impl PidMsdEngine {
    #[wasm_bindgen(constructor)]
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
        Self {
            inner: PidMsd::new(m, k, c, kp, ki, kd, r, u_max, anti_windup),
        }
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
        self.inner
            .set_params(m, k, c, kp, ki, kd, r, u_max, anti_windup);
    }

    pub fn reset(&mut self, x: f64, v: f64, integral: f64) {
        self.inner.reset(x, v, integral);
    }

    pub fn apply_impulse(&mut self, dv: f64) {
        self.inner.apply_impulse(dv);
    }

    pub fn step(&mut self, dt: f64, d_ext: f64, f_drag: f64) {
        self.inner.step(dt, d_ext, f_drag);
    }

    pub fn get_state(&self) -> Vec<f64> {
        self.inner.state_snapshot()
    }

    pub fn get_open_loop_poles(&self) -> Vec<f64> {
        self.inner.get_open_loop_poles()
    }

    pub fn get_open_loop_zeros(&self) -> Vec<f64> {
        self.inner.get_open_loop_zeros()
    }

    pub fn get_closed_loop_poles(&self) -> Vec<f64> {
        self.inner.get_closed_loop_poles()
    }

    pub fn compute_open_loop_freq_resp(
        &self,
        w_min: f64,
        w_max: f64,
        n_points: usize,
    ) -> Vec<f64> {
        self.inner.compute_open_loop_freq_resp(w_min, w_max, n_points)
    }

    pub fn get_margins(&self, w_min: f64, w_max: f64, n_points: usize) -> Vec<f64> {
        self.inner.get_margins(w_min, w_max, n_points)
    }

    pub fn compute_closed_loop_step(&self, t_end: f64, n_points: usize) -> Vec<f64> {
        self.inner.compute_closed_loop_step(t_end, n_points)
    }

    pub fn get_closed_loop_metrics(&self, t_end: f64, n_points: usize) -> Vec<f64> {
        self.inner.get_closed_loop_metrics(t_end, n_points)
    }

    pub fn get_routh_critical_ki(&self) -> f64 {
        self.inner.routh_critical_ki()
    }

    pub fn compute_root_locus(&self, k_max: f64, n_steps: usize) -> Vec<f64> {
        self.inner.compute_root_locus(k_max, n_steps)
    }
}

/// WASM-exported engine for System 3: 12-DOF Coupled Exam Mechanism ("Problem 7").
#[wasm_bindgen]
pub struct Flagship12DofEngine {
    inner: Flagship12Dof,
}

#[wasm_bindgen]
impl Flagship12DofEngine {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        Self {
            inner: Flagship12Dof::new(),
        }
    }

    pub fn set_params(
        &mut self,
        gravity: f64,
        stiffness_scale: f64,
        damping_scale: f64,
        ignore_friction: bool,
        j6: f64,
        gear_ratio: f64,
    ) {
        self.inner.set_params(
            gravity,
            stiffness_scale,
            damping_scale,
            ignore_friction,
            j6,
            gear_ratio,
        );
    }

    pub fn set_gear_drive(&mut self, mode: u8, torque_amp: f64, torque_freq: f64) {
        self.inner.set_gear_drive(mode, torque_amp, torque_freq);
    }

    pub fn set_locks(&mut self, lock_mask: u32) {
        self.inner.set_locks(lock_mask);
    }

    pub fn reset_canonical(&mut self) {
        self.inner.reset_canonical();
    }

    pub fn apply_perturbation(&mut self) {
        self.inner.apply_perturbation();
    }

    pub fn step(&mut self, dt: f64, drag_body: i32, drag_fx: f64, drag_fy: f64) {
        self.inner.step(dt, drag_body, drag_fx, drag_fy);
    }

    pub fn get_state(&self) -> Vec<f64> {
        self.inner.snapshot()
    }

    pub fn get_mechanics(&self) -> Vec<f64> {
        self.inner.mechanics_snapshot()
    }
}

impl Default for Flagship12DofEngine {
    fn default() -> Self {
        Self::new()
    }
}
