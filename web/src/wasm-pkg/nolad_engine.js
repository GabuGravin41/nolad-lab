/* @ts-self-types="./nolad_engine.d.ts" */

/**
 * WASM-exported engine for System 1: 2-DOF Coupled Mass-Spring-Damper.
 */
export class CoupledMsdEngine {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        CoupledMsdEngineFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_coupledmsdengine_free(ptr, 0);
    }
    /**
     * @param {number} dv1
     * @param {number} dv2
     */
    apply_impulse(dv1, dv2) {
        wasm.coupledmsdengine_apply_impulse(this.__wbg_ptr, dv1, dv2);
    }
    /**
     * @param {number} w_min
     * @param {number} w_max
     * @param {number} n_points
     * @param {number} output_idx
     * @param {number} loop_gain
     * @returns {Float64Array}
     */
    compute_frequency_response(w_min, w_max, n_points, output_idx, loop_gain) {
        const ret = wasm.coupledmsdengine_compute_frequency_response(this.__wbg_ptr, w_min, w_max, n_points, output_idx, loop_gain);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * @param {number} t_end
     * @param {number} n_points
     * @param {number} output_idx
     * @param {number} loop_gain
     * @returns {Float64Array}
     */
    compute_step_response(t_end, n_points, output_idx, loop_gain) {
        const ret = wasm.coupledmsdengine_compute_step_response(this.__wbg_ptr, t_end, n_points, output_idx, loop_gain);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * @param {number} w_min
     * @param {number} w_max
     * @param {number} n_points
     * @param {number} output_idx
     * @param {number} loop_gain
     * @returns {Float64Array}
     */
    get_margins(w_min, w_max, n_points, output_idx, loop_gain) {
        const ret = wasm.coupledmsdengine_get_margins(this.__wbg_ptr, w_min, w_max, n_points, output_idx, loop_gain);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * @returns {Float64Array}
     */
    get_poles() {
        const ret = wasm.coupledmsdengine_get_poles(this.__wbg_ptr);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * @returns {Float64Array}
     */
    get_state() {
        const ret = wasm.coupledmsdengine_get_state(this.__wbg_ptr);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * @param {number} t_end
     * @param {number} n_points
     * @param {number} output_idx
     * @param {number} loop_gain
     * @returns {Float64Array}
     */
    get_step_metrics(t_end, n_points, output_idx, loop_gain) {
        const ret = wasm.coupledmsdengine_get_step_metrics(this.__wbg_ptr, t_end, n_points, output_idx, loop_gain);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * @param {number} output_idx
     * @returns {Float64Array}
     */
    get_zeros(output_idx) {
        const ret = wasm.coupledmsdengine_get_zeros(this.__wbg_ptr, output_idx);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * @param {number} m1
     * @param {number} m2
     * @param {number} k1
     * @param {number} k2
     * @param {number} c1
     * @param {number} c2
     */
    constructor(m1, m2, k1, k2, c1, c2) {
        const ret = wasm.coupledmsdengine_new(m1, m2, k1, k2, c1, c2);
        this.__wbg_ptr = ret;
        CoupledMsdEngineFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @param {number} x1
     * @param {number} v1
     * @param {number} x2
     * @param {number} v2
     */
    reset(x1, v1, x2, v2) {
        wasm.coupledmsdengine_reset(this.__wbg_ptr, x1, v1, x2, v2);
    }
    /**
     * @param {number} m1
     * @param {number} m2
     * @param {number} k1
     * @param {number} k2
     * @param {number} c1
     * @param {number} c2
     */
    set_params(m1, m2, k1, k2, c1, c2) {
        wasm.coupledmsdengine_set_params(this.__wbg_ptr, m1, m2, k1, k2, c1, c2);
    }
    /**
     * @param {number} dt
     * @param {number} u_ext
     * @param {number} f_drag1
     * @param {number} f_drag2
     */
    step(dt, u_ext, f_drag1, f_drag2) {
        wasm.coupledmsdengine_step(this.__wbg_ptr, dt, u_ext, f_drag1, f_drag2);
    }
}
if (Symbol.dispose) CoupledMsdEngine.prototype[Symbol.dispose] = CoupledMsdEngine.prototype.free;

/**
 * WASM-exported engine for System 3: 12-DOF Coupled Exam Mechanism ("Problem 7").
 */
export class Flagship12DofEngine {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        Flagship12DofEngineFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_flagship12dofengine_free(ptr, 0);
    }
    apply_perturbation() {
        wasm.flagship12dofengine_apply_perturbation(this.__wbg_ptr);
    }
    /**
     * @returns {Float64Array}
     */
    get_mechanics() {
        const ret = wasm.flagship12dofengine_get_mechanics(this.__wbg_ptr);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * @returns {Float64Array}
     */
    get_state() {
        const ret = wasm.flagship12dofengine_get_state(this.__wbg_ptr);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    constructor() {
        const ret = wasm.flagship12dofengine_new();
        this.__wbg_ptr = ret;
        Flagship12DofEngineFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    reset_canonical() {
        wasm.flagship12dofengine_reset_canonical(this.__wbg_ptr);
    }
    /**
     * @param {number} mode
     * @param {number} torque_amp
     * @param {number} torque_freq
     */
    set_gear_drive(mode, torque_amp, torque_freq) {
        wasm.flagship12dofengine_set_gear_drive(this.__wbg_ptr, mode, torque_amp, torque_freq);
    }
    /**
     * @param {number} lock_mask
     */
    set_locks(lock_mask) {
        wasm.flagship12dofengine_set_locks(this.__wbg_ptr, lock_mask);
    }
    /**
     * @param {number} gravity
     * @param {number} stiffness_scale
     * @param {number} damping_scale
     * @param {boolean} ignore_friction
     * @param {number} j6
     * @param {number} gear_ratio
     */
    set_params(gravity, stiffness_scale, damping_scale, ignore_friction, j6, gear_ratio) {
        wasm.flagship12dofengine_set_params(this.__wbg_ptr, gravity, stiffness_scale, damping_scale, ignore_friction, j6, gear_ratio);
    }
    /**
     * @param {number} dt
     * @param {number} drag_body
     * @param {number} drag_fx
     * @param {number} drag_fy
     */
    step(dt, drag_body, drag_fx, drag_fy) {
        wasm.flagship12dofengine_step(this.__wbg_ptr, dt, drag_body, drag_fx, drag_fy);
    }
}
if (Symbol.dispose) Flagship12DofEngine.prototype[Symbol.dispose] = Flagship12DofEngine.prototype.free;

/**
 * WASM-exported engine for System 2: 1-DOF Mass-Spring-Damper + PID Controller.
 */
export class PidMsdEngine {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        PidMsdEngineFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_pidmsdengine_free(ptr, 0);
    }
    /**
     * @param {number} dv
     */
    apply_impulse(dv) {
        wasm.pidmsdengine_apply_impulse(this.__wbg_ptr, dv);
    }
    /**
     * @param {number} t_end
     * @param {number} n_points
     * @returns {Float64Array}
     */
    compute_closed_loop_step(t_end, n_points) {
        const ret = wasm.pidmsdengine_compute_closed_loop_step(this.__wbg_ptr, t_end, n_points);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * @param {number} w_min
     * @param {number} w_max
     * @param {number} n_points
     * @returns {Float64Array}
     */
    compute_open_loop_freq_resp(w_min, w_max, n_points) {
        const ret = wasm.pidmsdengine_compute_open_loop_freq_resp(this.__wbg_ptr, w_min, w_max, n_points);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * @param {number} k_max
     * @param {number} n_steps
     * @returns {Float64Array}
     */
    compute_root_locus(k_max, n_steps) {
        const ret = wasm.pidmsdengine_compute_root_locus(this.__wbg_ptr, k_max, n_steps);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * @param {number} t_end
     * @param {number} n_points
     * @returns {Float64Array}
     */
    get_closed_loop_metrics(t_end, n_points) {
        const ret = wasm.pidmsdengine_get_closed_loop_metrics(this.__wbg_ptr, t_end, n_points);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * @returns {Float64Array}
     */
    get_closed_loop_poles() {
        const ret = wasm.pidmsdengine_get_closed_loop_poles(this.__wbg_ptr);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * @param {number} w_min
     * @param {number} w_max
     * @param {number} n_points
     * @returns {Float64Array}
     */
    get_margins(w_min, w_max, n_points) {
        const ret = wasm.pidmsdengine_get_margins(this.__wbg_ptr, w_min, w_max, n_points);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * @returns {Float64Array}
     */
    get_open_loop_poles() {
        const ret = wasm.pidmsdengine_get_open_loop_poles(this.__wbg_ptr);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * @returns {Float64Array}
     */
    get_open_loop_zeros() {
        const ret = wasm.pidmsdengine_get_open_loop_zeros(this.__wbg_ptr);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * @returns {number}
     */
    get_routh_critical_ki() {
        const ret = wasm.pidmsdengine_get_routh_critical_ki(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Float64Array}
     */
    get_state() {
        const ret = wasm.pidmsdengine_get_state(this.__wbg_ptr);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * @param {number} m
     * @param {number} k
     * @param {number} c
     * @param {number} kp
     * @param {number} ki
     * @param {number} kd
     * @param {number} r
     * @param {number} u_max
     * @param {boolean} anti_windup
     */
    constructor(m, k, c, kp, ki, kd, r, u_max, anti_windup) {
        const ret = wasm.pidmsdengine_new(m, k, c, kp, ki, kd, r, u_max, anti_windup);
        this.__wbg_ptr = ret;
        PidMsdEngineFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @param {number} x
     * @param {number} v
     * @param {number} integral
     */
    reset(x, v, integral) {
        wasm.pidmsdengine_reset(this.__wbg_ptr, x, v, integral);
    }
    /**
     * @param {number} m
     * @param {number} k
     * @param {number} c
     * @param {number} kp
     * @param {number} ki
     * @param {number} kd
     * @param {number} r
     * @param {number} u_max
     * @param {boolean} anti_windup
     */
    set_params(m, k, c, kp, ki, kd, r, u_max, anti_windup) {
        wasm.pidmsdengine_set_params(this.__wbg_ptr, m, k, c, kp, ki, kd, r, u_max, anti_windup);
    }
    /**
     * @param {number} dt
     * @param {number} d_ext
     * @param {number} f_drag
     */
    step(dt, d_ext, f_drag) {
        wasm.pidmsdengine_step(this.__wbg_ptr, dt, d_ext, f_drag);
    }
}
if (Symbol.dispose) PidMsdEngine.prototype[Symbol.dispose] = PidMsdEngine.prototype.free;
function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbg___wbindgen_throw_4c88d8bf264fd984: function(arg0, arg1) {
            throw new Error(getStringFromWasm0(arg0, arg1));
        },
        __wbindgen_init_externref_table: function() {
            const table = wasm.__wbindgen_externrefs;
            table.set(0, undefined);
            table.set(1024, undefined);
            table.set(1025, null);
            table.set(1026, true);
            table.set(1027, false);
        },
    };
    return {
        __proto__: null,
        "./nolad_engine_bg.js": import0,
    };
}

const CoupledMsdEngineFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_coupledmsdengine_free(ptr, 1));
const Flagship12DofEngineFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_flagship12dofengine_free(ptr, 1));
const PidMsdEngineFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_pidmsdengine_free(ptr, 1));

function getArrayF64FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getFloat64ArrayMemory0().subarray(ptr / 8, ptr / 8 + len);
}

let cachedFloat64ArrayMemory0 = null;
function getFloat64ArrayMemory0() {
    if (cachedFloat64ArrayMemory0 === null || cachedFloat64ArrayMemory0.byteLength === 0) {
        cachedFloat64ArrayMemory0 = new Float64Array(wasm.memory.buffer);
    }
    return cachedFloat64ArrayMemory0;
}

function getStringFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return decodeText(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
cachedTextDecoder.decode();
const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(bytes) {
    numBytesDecoded += bytes.length;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
        cachedTextDecoder.decode();
        numBytesDecoded = bytes.length;
    }
    return cachedTextDecoder.decode(bytes);
}

let wasmModule, wasmInstance, wasm;
function __wbg_finalize_init(instance, module) {
    wasmInstance = instance;
    wasm = instance.exports;
    wasmModule = module;
    cachedFloat64ArrayMemory0 = null;
    cachedUint8ArrayMemory0 = null;
    wasm.__wbindgen_start();
    return wasm;
}

async function __wbg_load(module, imports) {
    if (typeof Response === 'function' && module instanceof Response) {
        if (!module.ok) {
            throw new Error(`failed to fetch Wasm: ${module.status} ${module.statusText} fetching '${module.url}'`);
        }

        if (typeof WebAssembly.instantiateStreaming === 'function') {
            try {
                return await WebAssembly.instantiateStreaming(module, imports);
            } catch (e) {
                const validResponse = expectedResponseType(module.type);

                if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                    console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);

                } else { throw e; }
            }
        }

        const bytes = await module.arrayBuffer();
        return await WebAssembly.instantiate(bytes, imports);
    } else {
        const instance = await WebAssembly.instantiate(module, imports);

        if (instance instanceof WebAssembly.Instance) {
            return { instance, module };
        } else {
            return instance;
        }
    }

    function expectedResponseType(type) {
        switch (type) {
            case 'basic': case 'cors': case 'default': return true;
        }
        return false;
    }
}

function initSync(module) {
    if (wasm !== undefined) return wasm;


    if (module !== undefined) {
        if (Object.getPrototypeOf(module) === Object.prototype) {
            ({module} = module)
        } else {
            console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
        }
    }

    const imports = __wbg_get_imports();
    if (!(module instanceof WebAssembly.Module)) {
        module = new WebAssembly.Module(module);
    }
    const instance = new WebAssembly.Instance(module, imports);
    return __wbg_finalize_init(instance, module);
}

let __wbg_init_promise;
async function __wbg_init(module_or_path) {
    if (wasm !== undefined) return wasm;
    if (__wbg_init_promise === undefined) {
        __wbg_init_promise = __wbg_init_once(module_or_path);
        __wbg_init_promise.catch(() => { __wbg_init_promise = undefined; });
    }
    return __wbg_init_promise;
}

async function __wbg_init_once(module_or_path) {

    if (module_or_path !== undefined) {
        if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
            ({module_or_path} = module_or_path)
        } else {
            console.warn('using deprecated parameters for the initialization function; pass a single object instead')
        }
    }

    if (module_or_path === undefined) {
        module_or_path = new URL('nolad_engine_bg.wasm', import.meta.url);
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}

export { initSync, __wbg_init as default };
