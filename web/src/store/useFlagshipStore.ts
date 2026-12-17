import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { create } from 'zustand';

export type GearDriveMode = 'off' | 'step' | 'sine';

export interface FlagshipParams {
  gravity: number;
  stiffnessScale: number;
  dampingScale: number;
  ignoreFriction: boolean;
  j6: number;
  gearRatio: number;
  gearDriveMode: GearDriveMode;
  gearTorqueAmp: number;
  gearTorqueFreq: number;
  lockBeam: boolean;
  lockUpper: boolean;
  lockPendulum: boolean;
  lockGears: boolean;
}

export interface FlagshipPreset {
  id: string;
  label: string;
  description: string;
  params: FlagshipParams;
}

export function snapGearRatio(raw: number): number {
  const n1 = Math.round(Math.min(2.2, Math.max(0.8, raw)) * 10);
  return Number((n1 / 10).toFixed(1));
}

export const FLAGSHIP_DEFAULT_PARAMS: FlagshipParams = {
  gravity: 9.81,
  stiffnessScale: 1.0,
  dampingScale: 0.35,
  ignoreFriction: true,
  j6: 0.45,
  gearRatio: 1.5,
  gearDriveMode: 'off',
  gearTorqueAmp: 3.5,
  gearTorqueFreq: 2.2,
  lockBeam: false,
  lockUpper: false,
  lockPendulum: false,
  lockGears: false,
};

export const FLAGSHIP_PRESETS: FlagshipPreset[] = [
  {
    id: 'exam-frictionless',
    label: 'Exam Paper Initial (Frictionless)',
    description: 'Conservative multi-body Lagrangian evolution with c₁ = μ₁ = μ₆ = c_L = 0.',
    params: { ...FLAGSHIP_DEFAULT_PARAMS },
  },
  {
    id: 'damped-realistic',
    label: 'Damped Laboratory Mechanism',
    description: 'Enables viscous damping across struts, dashpot c₁, gear bearings, rolling traction, and hinges.',
    params: {
      ...FLAGSHIP_DEFAULT_PARAMS,
      dampingScale: 0.9,
      ignoreFriction: false,
    },
  },
  {
    id: 'gear-motor-drive',
    label: 'Gear-Driven Rack Actuator',
    description: 'Applies sinusoidal shaft torque τ₆(t) on flywheel J₆ through the rigid gear–pinion–rack train.',
    params: {
      ...FLAGSHIP_DEFAULT_PARAMS,
      ignoreFriction: false,
      dampingScale: 0.45,
      gearDriveMode: 'sine',
      gearTorqueAmp: 4.5,
      gearTorqueFreq: 2.4,
    },
  },
  {
    id: 'heavy-inerter',
    label: 'High-Inertance Overdrive (8:10)',
    description: 'Locks beam and pendulum DOFs at N₁/N₂ = 0.80 so small rack motion spins J₆ faster and amplifies b_eff.',
    params: {
      ...FLAGSHIP_DEFAULT_PARAMS,
      j6: 1.6,
      gearRatio: 0.8,
      lockBeam: true,
      lockPendulum: true,
      ignoreFriction: true,
    },
  },
  {
    id: 'high-torque-reduction',
    label: 'High-Torque Reduction (22:10)',
    description: 'Locks beam and pendulum DOFs at N₁/N₂ = 2.20 to inspect 2.20× torque gain from pinion to J₆.',
    params: {
      ...FLAGSHIP_DEFAULT_PARAMS,
      j6: 0.45,
      gearRatio: 2.2,
      gearDriveMode: 'off',
      lockBeam: true,
      lockPendulum: true,
      ignoreFriction: true,
    },
  },
  {
    id: 'stiff-suspension',
    label: 'Stiffened Struts (2× Stiffness)',
    description: 'Doubles spring rates to shift beam heave, disk, rack, and collar natural frequencies.',
    params: {
      ...FLAGSHIP_DEFAULT_PARAMS,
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
      ...FLAGSHIP_DEFAULT_PARAMS,
      gravity: 2.0,
      stiffnessScale: 0.75,
      dampingScale: 0.25,
      ignoreFriction: true,
    },
  },
];

export function computeLockMask(p: FlagshipParams): number {
  return (
    (p.lockBeam ? 1 : 0) |
    (p.lockUpper ? 2 : 0) |
    (p.lockPendulum ? 4 : 0) |
    (p.lockGears ? 8 : 0)
  );
}

interface FlagshipStoreState {
  params: FlagshipParams;
  playing: boolean;
  speed: number;
  showLabels: boolean;
  showTrail: boolean;
  showForces: boolean;
  resetToken: number;
  perturbToken: number;
  clearTrailToken: number;
  lastPresetLabel: string | null;

  setParam: <K extends keyof FlagshipParams>(key: K, value: FlagshipParams[K]) => void;
  setParams: (patch: Partial<FlagshipParams>) => void;
  setPlaying: (playing: boolean) => void;
  setSpeed: (speed: number) => void;
  setShowLabels: (show: boolean) => void;
  setShowTrail: (show: boolean) => void;
  setShowForces: (show: boolean) => void;
  triggerReset: () => void;
  triggerPerturb: () => void;
  triggerClearTrail: () => void;
  applyPreset: (preset: FlagshipPreset) => void;
}

export const useFlagshipStore = create<FlagshipStoreState>((set) => ({
  params: { ...FLAGSHIP_DEFAULT_PARAMS },
  playing: true,
  speed: 1.0,
  showLabels: true,
  showTrail: true,
  showForces: false,
  resetToken: 0,
  perturbToken: 0,
  clearTrailToken: 0,
  lastPresetLabel: FLAGSHIP_PRESETS[0].label,

  setParam: (key, value) =>
    set((s) => ({
      params: {
        ...s.params,
        [key]: key === 'gearRatio' ? snapGearRatio(Number(value)) : value,
      },
      lastPresetLabel: null,
    })),

  setParams: (patch) =>
    set((s) => ({
      params: {
        ...s.params,
        ...patch,
        gearRatio:
          patch.gearRatio !== undefined ? snapGearRatio(patch.gearRatio) : s.params.gearRatio,
      },
      lastPresetLabel: null,
    })),

  setPlaying: (playing) => set({ playing }),
  setSpeed: (speed) => set({ speed }),
  setShowLabels: (showLabels) => set({ showLabels }),
  setShowTrail: (showTrail) => set({ showTrail }),
  setShowForces: (showForces) => set({ showForces }),

  triggerReset: () =>
    set((s) => ({
      resetToken: s.resetToken + 1,
    })),

  triggerPerturb: () =>
    set((s) => ({
      perturbToken: s.perturbToken + 1,
      playing: true,
    })),

  triggerClearTrail: () =>
    set((s) => ({
      clearTrailToken: s.clearTrailToken + 1,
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
  sp.set('j6', p.j6.toFixed(2));
  sp.set('gr', snapGearRatio(p.gearRatio).toFixed(2));
  sp.set('gmode', p.gearDriveMode);
  sp.set('gtau', p.gearTorqueAmp.toFixed(2));
  sp.set('gw', p.gearTorqueFreq.toFixed(2));
  sp.set('locks', String(computeLockMask(p)));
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
    const j6 = num('j6', 0.02, 3.0);
    if (j6 !== undefined) patch.j6 = j6;
    const gr = num('gr', 0.8, 2.2);
    if (gr !== undefined) patch.gearRatio = snapGearRatio(gr);
    const gmode = sp.get('gmode');
    if (gmode === 'off' || gmode === 'step' || gmode === 'sine') patch.gearDriveMode = gmode;
    const gtau = num('gtau', -12, 12);
    if (gtau !== undefined) patch.gearTorqueAmp = gtau;
    const gw = num('gw', 0.2, 12);
    if (gw !== undefined) patch.gearTorqueFreq = gw;
    const locksRaw = num('locks', 0, 15);
    if (locksRaw !== undefined) {
      const m = Math.round(locksRaw);
      patch.lockBeam = (m & 1) !== 0;
      patch.lockUpper = (m & 2) !== 0;
      patch.lockPendulum = (m & 4) !== 0;
      patch.lockGears = (m & 8) !== 0;
    }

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
