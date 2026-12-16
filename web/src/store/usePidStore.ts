import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { create } from 'zustand';

export type PidDisturbanceMode = 'none' | 'step' | 'sine';

export interface PidParams {
  m: number;
  k: number;
  c: number;
  kp: number;
  ki: number;
  kd: number;
  r: number;
  uMax: number;
  antiWindup: boolean;
  disturbanceMode: PidDisturbanceMode;
  distAmp: number;
  distFreq: number;
}

export interface PidPreset {
  id: string;
  label: string;
  description: string;
  params: Partial<PidParams>;
  initialState?: [number, number, number];
}

export const PID_DEFAULT_PARAMS: PidParams = {
  m: 1.0,
  k: 12.0,
  c: 0.4,
  kp: 18.0,
  ki: 30.0,
  kd: 4.0,
  r: 1.0,
  uMax: 60.0,
  antiWindup: true,
  disturbanceMode: 'none',
  distAmp: 4.0,
  distFreq: 2.0,
};

export const PID_PRESETS: PidPreset[] = [
  {
    id: 'pid-tuned',
    label: 'Well-Damped PID',
    description: 'Zero steady-state step error with controlled damping and bounded effort.',
    params: {
      m: 1.0,
      k: 12.0,
      c: 0.4,
      kp: 18.0,
      ki: 30.0,
      kd: 4.0,
      r: 1.0,
      uMax: 60.0,
      antiWindup: true,
      disturbanceMode: 'none',
    },
    initialState: [0, 0, 0],
  },
  {
    id: 'p-only-droop',
    label: 'Proportional Only (Steady-State Error)',
    description: 'Setting Ki = Kd = 0 exposes Type-0 droop: x_ss = Kp / (k + Kp) = 0.60 m.',
    params: {
      m: 1.0,
      k: 12.0,
      c: 0.4,
      kp: 18.0,
      ki: 0.0,
      kd: 0.0,
      r: 1.0,
      uMax: 60.0,
      antiWindup: true,
      disturbanceMode: 'none',
    },
    initialState: [0, 0, 0],
  },
  {
    id: 'pid-aggressive',
    label: 'High-Gain Quarter Decay',
    description: 'Elevated proportional and integral gains shorten rise time at reduced phase margin.',
    params: {
      m: 1.0,
      k: 12.0,
      c: 0.4,
      kp: 45.0,
      ki: 75.0,
      kd: 5.0,
      r: 1.0,
      uMax: 80.0,
      antiWindup: true,
      disturbanceMode: 'none',
    },
    initialState: [0, 0, 0],
  },
  {
    id: 'routh-boundary',
    label: 'Routh Marginal Limit',
    description: 'Ki = (c + Kd)(k + Kp)/m = 132 puts conjugate poles directly on the jw axis.',
    params: {
      m: 1.0,
      k: 12.0,
      c: 0.4,
      kp: 18.0,
      ki: 132.0,
      kd: 4.0,
      r: 1.0,
      uMax: 120.0,
      antiWindup: true,
      disturbanceMode: 'none',
    },
    initialState: [0, 0, 0],
  },
  {
    id: 'windup-sat',
    label: 'Saturation & Windup',
    description: 'Low actuator limit u_max = 22 N with anti-windup disabled produces integrator windup.',
    params: {
      m: 1.0,
      k: 10.0,
      c: 0.4,
      kp: 18.0,
      ki: 40.0,
      kd: 2.0,
      r: 1.8,
      uMax: 22.0,
      antiWindup: false,
      disturbanceMode: 'none',
    },
    initialState: [0, 0, 0],
  },
];

interface PidStoreState {
  params: PidParams;
  playing: boolean;
  speed: number;
  initialState: [number, number, number];
  resetToken: number;
  impulseRequest: number;
  lastPresetLabel: string | null;

  setParam: <K extends keyof PidParams>(key: K, value: PidParams[K]) => void;
  setParams: (patch: Partial<PidParams>) => void;
  setPlaying: (playing: boolean) => void;
  setSpeed: (speed: number) => void;
  triggerReset: (initialState?: [number, number, number]) => void;
  triggerImpulse: () => void;
  applyPreset: (preset: PidPreset) => void;
}

export const usePidStore = create<PidStoreState>((set) => ({
  params: { ...PID_DEFAULT_PARAMS },
  playing: true,
  speed: 1.0,
  initialState: [0, 0, 0],
  resetToken: 0,
  impulseRequest: 0,
  lastPresetLabel: null,

  setParam: (key, value) =>
    set((s) => ({
      params: { ...s.params, [key]: value },
      lastPresetLabel: null,
    })),

  setParams: (patch) =>
    set((s) => ({
      params: { ...s.params, ...patch },
      lastPresetLabel: null,
    })),

  setPlaying: (playing) => set({ playing }),
  setSpeed: (speed) => set({ speed }),

  triggerReset: (initialState) =>
    set((s) => ({
      initialState: initialState ?? [0, 0, 0],
      resetToken: s.resetToken + 1,
    })),

  triggerImpulse: () =>
    set((s) => ({
      impulseRequest: s.impulseRequest + 1,
      playing: true,
    })),

  applyPreset: (preset) =>
    set((s) => ({
      params: { ...s.params, ...preset.params },
      initialState: preset.initialState ?? s.initialState,
      resetToken: preset.initialState ? s.resetToken + 1 : s.resetToken,
      lastPresetLabel: preset.label,
      playing: true,
    })),
}));

export function serializePidParamsQuery(p: PidParams): string {
  const sp = new URLSearchParams();
  sp.set('m', String(Number(p.m.toFixed(2))));
  sp.set('k', String(Number(p.k.toFixed(2))));
  sp.set('c', String(Number(p.c.toFixed(2))));
  sp.set('kp', String(Number(p.kp.toFixed(2))));
  sp.set('ki', String(Number(p.ki.toFixed(2))));
  sp.set('kd', String(Number(p.kd.toFixed(2))));
  sp.set('r', String(Number(p.r.toFixed(2))));
  sp.set('umax', String(Number(p.uMax.toFixed(1))));
  sp.set('aw', p.antiWindup ? '1' : '0');
  if (p.disturbanceMode !== 'none') {
    sp.set('dmode', p.disturbanceMode);
    sp.set('damp', String(Number(p.distAmp.toFixed(2))));
    if (p.disturbanceMode === 'sine') {
      sp.set('dfreq', String(Number(p.distFreq.toFixed(2))));
    }
  }
  return sp.toString();
}

export function usePidParamsQueryString(): string {
  const params = usePidStore((s) => s.params);
  return serializePidParamsQuery(params);
}

/**
 * Syncs URL query parameters with `usePidStore` via replaceState when inside `/systems/pid-msd/*`.
 */
export function usePidUrlParamSync(active: boolean) {
  const location = useLocation();
  const params = usePidStore((s) => s.params);
  const setParams = usePidStore((s) => s.setParams);
  const lastWrittenRef = useRef<string | null>(null);

  useEffect(() => {
    if (!active) return;
    const rawSearch = location.search.startsWith('?') ? location.search.slice(1) : location.search;
    if (!rawSearch || rawSearch === lastWrittenRef.current) return;

    const sp = new URLSearchParams(rawSearch);
    const patch: Partial<PidParams> = {};
    const num = (key: string, min: number, max: number) => {
      const raw = sp.get(key);
      if (raw === null) return undefined;
      const v = Number(raw);
      if (!Number.isFinite(v)) return undefined;
      return Math.min(max, Math.max(min, v));
    };

    const m = num('m', 0.1, 10);
    if (m !== undefined) patch.m = m;
    const k = num('k', 0.1, 100);
    if (k !== undefined) patch.k = k;
    const c = num('c', 0, 20);
    if (c !== undefined) patch.c = c;
    const kp = num('kp', 0, 120);
    if (kp !== undefined) patch.kp = kp;
    const ki = num('ki', 0, 250);
    if (ki !== undefined) patch.ki = ki;
    const kd = num('kd', 0, 40);
    if (kd !== undefined) patch.kd = kd;
    const r = num('r', -1.65, 3.35);
    if (r !== undefined) patch.r = r;
    const uMax = num('umax', 5, 200);
    if (uMax !== undefined) patch.uMax = uMax;

    const aw = sp.get('aw');
    if (aw === '1' || aw === '0') patch.antiWindup = aw === '1';

    const dmode = sp.get('dmode');
    if (dmode === 'none' || dmode === 'step' || dmode === 'sine') {
      patch.disturbanceMode = dmode;
    }
    const damp = num('damp', 0, 30);
    if (damp !== undefined) patch.distAmp = damp;
    const dfreq = num('dfreq', 0.2, 15);
    if (dfreq !== undefined) patch.distFreq = dfreq;

    if (Object.keys(patch).length > 0) {
      setParams(patch);
    }
  }, [active, location.pathname, location.search, setParams]);

  const qs = serializePidParamsQuery(params);
  useEffect(() => {
    if (!active) return;
    lastWrittenRef.current = qs;
    const nextUrl = `${window.location.pathname}?${qs}`;
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [active, qs]);
}
