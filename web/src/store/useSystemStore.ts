import { useEffect } from 'react';
import { create } from 'zustand';

export type ForcingMode = 'none' | 'step' | 'sine';

export interface SystemParams {
  m1: number;
  m2: number;
  k1: number;
  k2: number;
  c1: number;
  c2: number;
  outputIdx: 0 | 1;
  loopGain: number;
  forcingMode: ForcingMode;
  forcingAmp: number;
  forcingFreq: number;
  simSpeed: number;
}

export const DEFAULT_PARAMS: SystemParams = {
  m1: 1.5,
  m2: 1.0,
  k1: 10.0,
  k2: 8.0,
  c1: 0.35,
  c2: 0.2,
  outputIdx: 0,
  loopGain: 1.0,
  forcingMode: 'none',
  forcingAmp: 2.5,
  forcingFreq: 2.83,
  simSpeed: 1.0,
};

export interface PresetDef {
  id: string;
  label: string;
  description: string;
  params: Partial<SystemParams>;
  initialState?: [number, number, number, number];
}

export const PRESETS: PresetDef[] = [
  {
    id: 'canonical',
    label: 'Canonical Damped',
    description: 'Lightly damped coupled system with two distinct resonant peaks.',
    params: {
      m1: 1.5,
      m2: 1.0,
      k1: 10.0,
      k2: 8.0,
      c1: 0.35,
      c2: 0.2,
      forcingMode: 'none',
      loopGain: 1.0,
    },
    initialState: [0.45, 0.0, -0.15, 0.0],
  },
  {
    id: 'antiResonance',
    label: 'Anti-Resonance (TMD)',
    description: 'Harmonic drive at sqrt(k2 / m2); motion transfers primarily to m2.',
    params: {
      m1: 1.5,
      m2: 1.0,
      k1: 10.0,
      k2: 8.0,
      c1: 0.15,
      c2: 0.02,
      forcingMode: 'sine',
      forcingAmp: 3.0,
      forcingFreq: Number(Math.sqrt(8.0 / 1.0).toFixed(3)),
      outputIdx: 0,
    },
    initialState: [0.0, 0.0, 0.0, 0.0],
  },
  {
    id: 'beating',
    label: 'Tuned Beating Exchange',
    description: 'Matched uncoupled frequencies (m1=5, m2=0.2, k1=19.2, k2=0.8) producing beating with period ~15.6 s.',
    params: {
      m1: 5.0,
      m2: 0.2,
      k1: 19.2,
      k2: 0.8,
      c1: 0.02,
      c2: 0.005,
      forcingMode: 'none',
    },
    initialState: [0.28, 0.0, 0.0, 0.0],
  },
  {
    id: 'goldenModes',
    label: 'Undamped Unit Modes',
    description: 'Unit masses and stiffnesses (m=1, k=1, c=0) with modal frequencies 0.618 and 1.618 rad/s.',
    params: {
      m1: 1.0,
      m2: 1.0,
      k1: 1.0,
      k2: 1.0,
      c1: 0.0,
      c2: 0.0,
      forcingMode: 'none',
      loopGain: 1.0,
    },
    initialState: [0.5, 0.0, 0.0, 0.0],
  },
  {
    id: 'overdamped',
    label: 'Heavy Damping',
    description: 'High viscous damping removing step overshoot.',
    params: {
      m1: 1.5,
      m2: 1.0,
      k1: 8.0,
      k2: 6.0,
      c1: 5.5,
      c2: 4.0,
      forcingMode: 'step',
      forcingAmp: 4.0,
    },
    initialState: [0.0, 0.0, 0.0, 0.0],
  },
];

export function clampParam(key: keyof SystemParams, val: number): number {
  if (!Number.isFinite(val)) return DEFAULT_PARAMS[key] as number;
  switch (key) {
    case 'm1':
    case 'm2':
      return Math.min(10.0, Math.max(0.1, val));
    case 'k1':
    case 'k2':
      return Math.min(40.0, Math.max(0.1, val));
    case 'c1':
    case 'c2':
      return Math.min(12.0, Math.max(0.0, val));
    case 'loopGain':
      return Math.min(50.0, Math.max(0.1, val));
    case 'forcingAmp':
      return Math.min(15.0, Math.max(0.1, val));
    case 'forcingFreq':
      return Math.min(20.0, Math.max(0.1, val));
    case 'simSpeed':
      return Math.min(4.0, Math.max(0.1, val));
    default:
      return val;
  }
}

export function parseParamsFromSearch(search: string): Partial<SystemParams> {
  const sp = new URLSearchParams(search);
  const parsed: Partial<SystemParams> = {};

  const numField = (qKey: string, pKey: keyof SystemParams) => {
    const raw = sp.get(qKey);
    if (raw !== null && raw !== '') {
      const n = Number(raw);
      if (Number.isFinite(n)) {
        (parsed as Record<string, number>)[pKey] = clampParam(pKey, n);
      }
    }
  };

  numField('m1', 'm1');
  numField('m2', 'm2');
  numField('k1', 'k1');
  numField('k2', 'k2');
  numField('c1', 'c1');
  numField('c2', 'c2');
  numField('gain', 'loopGain');
  numField('amp', 'forcingAmp');
  numField('w', 'forcingFreq');
  numField('speed', 'simSpeed');

  const out = sp.get('out');
  if (out === '0' || out === '1') {
    parsed.outputIdx = out === '1' ? 1 : 0;
  }
  const drive = sp.get('drive');
  if (drive === 'none' || drive === 'step' || drive === 'sine') {
    parsed.forcingMode = drive;
  }
  return parsed;
}

export function serializeParamsToSearch(s: SystemParams): string {
  const sp = new URLSearchParams();
  const fmt = (n: number) => Number(n.toFixed(3)).toString();
  sp.set('m1', fmt(s.m1));
  sp.set('m2', fmt(s.m2));
  sp.set('k1', fmt(s.k1));
  sp.set('k2', fmt(s.k2));
  sp.set('c1', fmt(s.c1));
  sp.set('c2', fmt(s.c2));
  sp.set('out', String(s.outputIdx));
  sp.set('gain', fmt(s.loopGain));
  if (s.forcingMode !== 'none') {
    sp.set('drive', s.forcingMode);
    sp.set('amp', fmt(s.forcingAmp));
    if (s.forcingMode === 'sine') {
      sp.set('w', fmt(s.forcingFreq));
    }
  }
  if (Math.abs(s.simSpeed - 1.0) > 1e-3) {
    sp.set('speed', fmt(s.simSpeed));
  }
  return sp.toString();
}

interface SystemStoreState extends SystemParams {
  isPlaying: boolean;
  resetSignal: number;
  impulseSignal: number;
  pendingResetState: [number, number, number, number];
  setParam: <K extends keyof SystemParams>(key: K, value: SystemParams[K]) => void;
  setParamsBulk: (patch: Partial<SystemParams>) => void;
  applyPreset: (preset: PresetDef) => void;
  setIsPlaying: (playing: boolean) => void;
  togglePlaying: () => void;
  triggerReset: (initialState?: [number, number, number, number]) => void;
  triggerImpulse: () => void;
}

const INITIAL_PARAMS: SystemParams = {
  ...DEFAULT_PARAMS,
  ...(typeof window !== 'undefined' ? parseParamsFromSearch(window.location.search) : {}),
};

export const useSystemStore = create<SystemStoreState>((set) => ({
  ...INITIAL_PARAMS,
  isPlaying: true,
  resetSignal: 0,
  impulseSignal: 0,
  pendingResetState: [0.45, 0.0, -0.15, 0.0],

  setParam: (key, value) =>
    set((state) => {
      const nextVal =
        typeof value === 'number' && key !== 'outputIdx'
          ? (clampParam(key, value) as SystemParams[typeof key])
          : value;
      if (state[key] === nextVal) return state;
      return { ...state, [key]: nextVal };
    }),

  setParamsBulk: (patch) =>
    set((state) => ({
      ...state,
      ...patch,
    })),

  applyPreset: (preset) =>
    set((state) => ({
      ...state,
      ...preset.params,
      pendingResetState: preset.initialState ?? [0.45, 0.0, -0.15, 0.0],
      resetSignal: state.resetSignal + 1,
      isPlaying: true,
    })),

  setIsPlaying: (playing) => set({ isPlaying: playing }),
  togglePlaying: () => set((state) => ({ isPlaying: !state.isPlaying })),

  triggerReset: (initialState) =>
    set((state) => ({
      pendingResetState: initialState ?? state.pendingResetState,
      resetSignal: state.resetSignal + 1,
    })),

  triggerImpulse: () =>
    set((state) => ({
      impulseSignal: state.impulseSignal + 1,
      isPlaying: true,
    })),
}));

/**
 * Reactive selector returning the serialized query string for the current parameters.
 */
export function useParamsQueryString(): string {
  const m1 = useSystemStore((s) => s.m1);
  const m2 = useSystemStore((s) => s.m2);
  const k1 = useSystemStore((s) => s.k1);
  const k2 = useSystemStore((s) => s.k2);
  const c1 = useSystemStore((s) => s.c1);
  const c2 = useSystemStore((s) => s.c2);
  const outputIdx = useSystemStore((s) => s.outputIdx);
  const loopGain = useSystemStore((s) => s.loopGain);
  const forcingMode = useSystemStore((s) => s.forcingMode);
  const forcingAmp = useSystemStore((s) => s.forcingAmp);
  const forcingFreq = useSystemStore((s) => s.forcingFreq);
  const simSpeed = useSystemStore((s) => s.simSpeed);

  return serializeParamsToSearch({
    m1,
    m2,
    k1,
    k2,
    c1,
    c2,
    outputIdx,
    loopGain,
    forcingMode,
    forcingAmp,
    forcingFreq,
    simSpeed,
  });
}

/**
 * Keeps URL query string synced via replaceState whenever parameters change
 * while a Coupled-MSD route is active.
 */
export function useUrlParamSync(active: boolean = true) {
  const qs = useParamsQueryString();

  useEffect(() => {
    if (!active) return;
    const nextUrl = `${window.location.pathname}?${qs}`;
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [active, qs]);
}
