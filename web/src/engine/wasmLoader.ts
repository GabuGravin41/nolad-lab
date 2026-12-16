import init, { CoupledMsdEngine } from '../wasm-pkg/nolad_engine';

export interface NoladWasmModule {
  CoupledMsdEngine: typeof CoupledMsdEngine;
}

let initPromise: Promise<NoladWasmModule> | null = null;

export function initWasm(): Promise<NoladWasmModule> {
  if (!initPromise) {
    initPromise = init().then(() => ({
      CoupledMsdEngine,
    }));
  }
  return initPromise;
}
