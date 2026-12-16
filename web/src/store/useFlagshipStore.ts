import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { create } from 'zustand';

export interface FlagshipParams {
  gravity: number;
  stiffnessScale: number;
  dampingScale: number;
  ignoreFriction: boolean;
}

export interface FlagshipPreset {
  id: string;
  label: string;
  description: string;
  params: FlagshipParams;
}

export const FLAGSHIP_DEFAULT_PARAMS: FlagshipParams = {
  gravity: 9.81,
  stiffnessScale: 1.0,
  dampingScale: 0.35,
  ignoreFriction: true,
};

export const FLAGSHIP_PRESETS: FlagshipPreset[] = [
  {
    id: 'exam-frictionless',
    label: 'Exam Paper Initial (Frictionless)',
    description: 'Conservative 12-DOF Lagrangian evolution with c₁ = μ₁ = μ₆ = c_L = 0.',
    params: {
      gravity: 9.81,
      stiffnessScale: 1.0,
      dampingScale: 0.35,
      ignoreFriction: true,
    },
  },
  {
    id: 'damped-realistic',
    label: 'Damped Laboratory Mechanism',
    description: 'Enables viscous damping across struts, slider dashpot c₁, gear mesh, and hinges.',
    params: {
      gravity: 9.81,
      stiffnessScale: 1.0,
      dampingScale: 0.9,
      ignoreFriction: false,
    },
  },
  {
    id: 'stiff-suspension',
    label: 'Stiffened Struts (2× Stiffness)',
    description: 'Doubles spring rates to shift beam heave, disk, and collar natural frequencies.',
    params: {
      gravity: 9.81,
      stiffnessScale: 2.0,
      dampingScale: 0.4,
      ignoreFriction: true,
    },
  },
  {
    id: 'low-gravity',
    label: 'Micro-Gravity Elastic Coupling (g = 2.0)',
    description: 'Reduces pendulum gravitational restoring torque relative to elastic spring forces.',
    params: {
      gravity: 2.0,
      stiffnessScale: 0.75,
      dampingScale: 0.25,
      ignoreFriction: true,
    },
  },
];

interface FlagshipStoreState {
  params: FlagshipParams;
  playing: boolean;
  speed: number;
  resetToken: number;
  perturbToken: number;
  lastPresetLabel: string | null;

  setParam: <K extends keyof FlagshipParams>(key: K, value: FlagshipParams[K]) => void;
  setParams: (patch: Partial<FlagshipParams>) => void;
  setPlaying: (playing: boolean) => void;
  setSpeed: (speed: number) => void;
  triggerReset: () => void;
  triggerPerturb: () => void;
  applyPreset: (preset: FlagshipPreset) => void;
}

export const useFlagshipStore = create<FlagshipStoreState>((set) => ({
  params: { ...FLAGSHIP_DEFAULT_PARAMS },
  playing: true,
  speed: 1.0,
  resetToken: 0,
  perturbToken: 0,
  lastPresetLabel: FLAGSHIP_PRESETS[0].label,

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

  triggerReset: () =>
    set((s) => ({
      resetToken: s.resetToken + 1,
    })),

  triggerPerturb: () =>
    set((s) => ({
      perturbToken: s.perturbToken + 1,
      playing: true,
    })),

  applyPreset: (preset) =>
    set((s) => ({
      params: { ...preset.params },
      resetToken: s.resetToken + 1,
      lastPresetLabel: preset.label,
      playing: true,
    })),
}));

export function serializeFlagshipQuery(p: FlagshipParams): string {
  const sp = new URLSearchParams();
  sp.set('g', p.gravity.toFixed(2));
  sp.set('kscale', p.stiffnessScale.toFixed(2));
  sp.set('dscale', p.dampingScale.toFixed(2));
  sp.set('fric', p.ignoreFriction ? '0' : '1');
  return sp.toString();
}

export function useFlagshipQueryString(): string {
  const params = useFlagshipStore((s) => s.params);
  return serializeFlagshipQuery(params);
}

export function useFlagshipUrlParamSync(active: boolean) {
  const location = useLocation();
  const params = useFlagshipStore((s) => s.params);
  const setParams = useFlagshipStore((s) => s.setParams);
  const lastWrittenRef = useRef<string | null>(null);

  useEffect(() => {
    if (!active) return;
    const rawSearch = location.search.startsWith('?') ? location.search.slice(1) : location.search;
    if (!rawSearch || rawSearch === lastWrittenRef.current) return;

    const sp = new URLSearchParams(rawSearch);
    const patch: Partial<FlagshipParams> = {};
    const num = (key: string, min: number, max: number) => {
      const raw = sp.get(key);
      if (raw === null) return undefined;
      const v = Number(raw);
      if (!Number.isFinite(v)) return undefined;
      return Math.min(max, Math.max(min, v));
    };

    const g = num('g', 0.5, 25);
    if (g !== undefined) patch.gravity = g;
    const ks = num('kscale', 0.25, 3);
    if (ks !== undefined) patch.stiffnessScale = ks;
    const ds = num('dscale', 0, 2.5);
    if (ds !== undefined) patch.dampingScale = ds;
    const fric = sp.get('fric');
    if (fric === '0' || fric === '1') patch.ignoreFriction = fric === '0';

    if (Object.keys(patch).length > 0) setParams(patch);
  }, [active, location.pathname, location.search, setParams]);

  const qs = serializeFlagshipQuery(params);
  useEffect(() => {
    if (!active) return;
    lastWrittenRef.current = qs;
    const nextUrl = `${window.location.pathname}?${qs}`;
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [active, qs]);
}
