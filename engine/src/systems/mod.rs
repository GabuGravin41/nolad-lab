pub mod coupled_msd;
pub mod flagship_12dof;
pub mod pid_msd;

use crate::controls::StateSpace;

/// Shared abstraction for canonical mechanical / control systems in Nolad Lab.
pub trait DynamicalSystem {
    fn state_dim(&self) -> usize;
    fn step(&mut self, dt: f64, u_ext: f64, drags: &[f64]);
    fn reset(&mut self, initial_state: &[f64]);
    fn state_snapshot(&self) -> Vec<f64>;
    fn total_energy(&self) -> f64;
    fn state_space(&self, output_idx: usize) -> StateSpace;
    fn zeros(&self, output_idx: usize) -> Vec<f64>;
}
