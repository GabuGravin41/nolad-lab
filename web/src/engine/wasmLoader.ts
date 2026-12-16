import init, { CoupledMsdEngine, PidMsdEngine } from '../wasm-pkg/nolad_engine';

export interface NoladWasmModule {
  CoupledMsdEngine: typeof CoupledMsdEngine;
  PidMsdEngine: typeof PidMsdEngine;
}

let initPromise: Promise<NoladWasmModule> | null = null;

export function initWasm(): Promise<NoladWasmModule> {
  if (!initPromise) {
    initPromise = init().then(() => ({
      CoupledMsdEngine,
      PidMsdEngine,
    }));
  }
  return initPromise;
}
