import init, {
  CoupledMsdEngine,
  Flagship12DofEngine,
  PidMsdEngine,
} from '../wasm-pkg/nolad_engine';

export interface NoladWasmModule {
  CoupledMsdEngine: typeof CoupledMsdEngine;
  PidMsdEngine: typeof PidMsdEngine;
  Flagship12DofEngine: typeof Flagship12DofEngine;
}

let initPromise: Promise<NoladWasmModule> | null = null;

export function initWasm(): Promise<NoladWasmModule> {
  if (!initPromise) {
    initPromise = init().then(() => ({
      CoupledMsdEngine,
      PidMsdEngine,
      Flagship12DofEngine,
    }));
  }
  return initPromise;
}
