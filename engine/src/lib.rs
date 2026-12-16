pub mod controls;
pub mod rk4;
pub mod systems;

use wasm_bindgen::prelude::*;

use crate::controls::{
    compute_frequency_response, compute_margins, compute_poles, compute_step_metrics,
    compute_step_response,
};
use crate::systems::coupled_msd::CoupledMsd;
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
