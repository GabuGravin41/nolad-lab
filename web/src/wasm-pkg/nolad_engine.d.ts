/* tslint:disable */
/* eslint-disable */

/**
 * WASM-exported engine for System 1: 2-DOF Coupled Mass-Spring-Damper.
 */
export class CoupledMsdEngine {
    free(): void;
    [Symbol.dispose](): void;
    apply_impulse(dv1: number, dv2: number): void;
    compute_frequency_response(w_min: number, w_max: number, n_points: number, output_idx: number, loop_gain: number): Float64Array;
    compute_step_response(t_end: number, n_points: number, output_idx: number, loop_gain: number): Float64Array;
    get_margins(w_min: number, w_max: number, n_points: number, output_idx: number, loop_gain: number): Float64Array;
    get_poles(): Float64Array;
    get_state(): Float64Array;
    get_step_metrics(t_end: number, n_points: number, output_idx: number, loop_gain: number): Float64Array;
    get_zeros(output_idx: number): Float64Array;
    constructor(m1: number, m2: number, k1: number, k2: number, c1: number, c2: number);
    reset(x1: number, v1: number, x2: number, v2: number): void;
    set_params(m1: number, m2: number, k1: number, k2: number, c1: number, c2: number): void;
    step(dt: number, u_ext: number, f_drag1: number, f_drag2: number): void;
}

/**
 * WASM-exported engine for System 3: 12-DOF Coupled Exam Mechanism ("Problem 7").
 */
export class Flagship12DofEngine {
    free(): void;
    [Symbol.dispose](): void;
    apply_perturbation(): void;
    get_mechanics(): Float64Array;
    get_state(): Float64Array;
    constructor();
    reset_canonical(): void;
    set_gear_drive(mode: number, torque_amp: number, torque_freq: number): void;
    set_locks(lock_mask: number): void;
    set_params(gravity: number, stiffness_scale: number, damping_scale: number, ignore_friction: boolean, j6: number, gear_ratio: number): void;
    step(dt: number, drag_body: number, drag_fx: number, drag_fy: number): void;
}

/**
 * WASM-exported engine for System 2: 1-DOF Mass-Spring-Damper + PID Controller.
 */
export class PidMsdEngine {
    free(): void;
    [Symbol.dispose](): void;
    apply_impulse(dv: number): void;
    compute_closed_loop_step(t_end: number, n_points: number): Float64Array;
    compute_open_loop_freq_resp(w_min: number, w_max: number, n_points: number): Float64Array;
    compute_root_locus(k_max: number, n_steps: number): Float64Array;
    get_closed_loop_metrics(t_end: number, n_points: number): Float64Array;
    get_closed_loop_poles(): Float64Array;
    get_margins(w_min: number, w_max: number, n_points: number): Float64Array;
    get_open_loop_poles(): Float64Array;
    get_open_loop_zeros(): Float64Array;
    get_routh_critical_ki(): number;
    get_state(): Float64Array;
    constructor(m: number, k: number, c: number, kp: number, ki: number, kd: number, r: number, u_max: number, anti_windup: boolean);
    reset(x: number, v: number, integral: number): void;
    set_params(m: number, k: number, c: number, kp: number, ki: number, kd: number, r: number, u_max: number, anti_windup: boolean): void;
    step(dt: number, d_ext: number, f_drag: number): void;
}

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_coupledmsdengine_free: (a: number, b: number) => void;
    readonly __wbg_flagship12dofengine_free: (a: number, b: number) => void;
    readonly __wbg_pidmsdengine_free: (a: number, b: number) => void;
    readonly coupledmsdengine_apply_impulse: (a: number, b: number, c: number) => void;
    readonly coupledmsdengine_compute_frequency_response: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number];
    readonly coupledmsdengine_compute_step_response: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly coupledmsdengine_get_margins: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number];
    readonly coupledmsdengine_get_poles: (a: number) => [number, number];
    readonly coupledmsdengine_get_state: (a: number) => [number, number];
    readonly coupledmsdengine_get_step_metrics: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly coupledmsdengine_get_zeros: (a: number, b: number) => [number, number];
    readonly coupledmsdengine_new: (a: number, b: number, c: number, d: number, e: number, f: number) => number;
    readonly coupledmsdengine_reset: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly coupledmsdengine_set_params: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => void;
    readonly coupledmsdengine_step: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly flagship12dofengine_apply_perturbation: (a: number) => void;
    readonly flagship12dofengine_get_mechanics: (a: number) => [number, number];
    readonly flagship12dofengine_get_state: (a: number) => [number, number];
    readonly flagship12dofengine_new: () => number;
    readonly flagship12dofengine_reset_canonical: (a: number) => void;
    readonly flagship12dofengine_set_gear_drive: (a: number, b: number, c: number, d: number) => void;
    readonly flagship12dofengine_set_locks: (a: number, b: number) => void;
    readonly flagship12dofengine_set_params: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => void;
    readonly flagship12dofengine_step: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly pidmsdengine_apply_impulse: (a: number, b: number) => void;
    readonly pidmsdengine_compute_closed_loop_step: (a: number, b: number, c: number) => [number, number];
    readonly pidmsdengine_compute_open_loop_freq_resp: (a: number, b: number, c: number, d: number) => [number, number];
    readonly pidmsdengine_compute_root_locus: (a: number, b: number, c: number) => [number, number];
    readonly pidmsdengine_get_closed_loop_metrics: (a: number, b: number, c: number) => [number, number];
    readonly pidmsdengine_get_closed_loop_poles: (a: number) => [number, number];
    readonly pidmsdengine_get_margins: (a: number, b: number, c: number, d: number) => [number, number];
    readonly pidmsdengine_get_open_loop_poles: (a: number) => [number, number];
    readonly pidmsdengine_get_open_loop_zeros: (a: number) => [number, number];
    readonly pidmsdengine_get_routh_critical_ki: (a: number) => number;
    readonly pidmsdengine_get_state: (a: number) => [number, number];
    readonly pidmsdengine_new: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => number;
    readonly pidmsdengine_reset: (a: number, b: number, c: number, d: number) => void;
    readonly pidmsdengine_set_params: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number) => void;
    readonly pidmsdengine_step: (a: number, b: number, c: number, d: number) => void;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
