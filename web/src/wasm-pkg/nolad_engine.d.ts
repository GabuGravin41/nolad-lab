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

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_coupledmsdengine_free: (a: number, b: number) => void;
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
