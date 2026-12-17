import { useState } from 'react';
import { SliderRow } from './ParameterDock';
import {
  FLAGSHIP_PRESETS,
  type FlagshipParams,
  type GearDriveMode,
  useFlagshipStore,
} from '../store/useFlagshipStore';

const JP_CONST = 0.14;
const PINION_PITCH_R = 0.16;
const PINION_TEETH_N2 = 10;

export function FlagshipParameterDock({ compact = false }: { compact?: boolean }) {
  const params = useFlagshipStore((s) => s.params);
  const setParam = useFlagshipStore((s) => s.setParam);
  const applyPreset = useFlagshipStore((s) => s.applyPreset);
  const lastPresetLabel = useFlagshipStore((s) => s.lastPresetLabel);
  const [presetsOpen, setPresetsOpen] = useState(true);

  const updateNum =
    (
      key: Exclude<
        keyof FlagshipParams,
        'ignoreFriction' | 'gearDriveMode' | 'lockBeam' | 'lockUpper' | 'lockPendulum' | 'lockGears'
      >,
    ) =>
    (v: number) =>
      setParam(key, v);

  const n1Teeth = Math.round(params.gearRatio * PINION_TEETH_N2);
  const r6 = PINION_PITCH_R * params.gearRatio;
  const jEq = params.j6 + JP_CONST * params.gearRatio * params.gearRatio;
  const bEff = jEq / (r6 * r6);

  const lockItems: {
    key: 'lockBeam' | 'lockUpper' | 'lockPendulum' | 'lockGears';
    label: string;
    dofs: string;
  }[] = [
    { key: 'lockBeam', label: 'Beam', dofs: 'z, β, φ' },
    { key: 'lockUpper', label: 'Upper Track', dofs: 'x, ψ, y, u, w' },
    { key: 'lockPendulum', label: 'Pendulum', dofs: 'θ₇, θ₈, s' },
    { key: 'lockGears', label: 'Gears', dofs: 'θ₆' },
  ];

  return (
    <div className={compact ? 'space-y-2.5' : 'space-y-4'}>
      {/* 1. Global & Friction */}
      <section
        className={`rounded-lg border border-[#D8D5CC] bg-white ${
          compact ? 'space-y-2 p-2.5' : 'space-y-3 p-4'
        }`}
      >
        <div className="flex items-center justify-between border-b border-[#EFECE4] pb-1.5">
          <h2 className="font-exam text-sm font-semibold text-[#1A1A1A]">
            Global &amp; Friction
          </h2>
          <span className="font-code text-[11px] text-[#6E6B63]">12 DOF · 24 states</span>
        </div>

        <SliderRow
          labelTex="g"
          value={params.gravity}
          min={1.0}
          max={20.0}
          step={0.1}
          unit="m/s²"
          accent="#B83A3A"
          onChange={updateNum('gravity')}
        />
        <SliderRow
          labelTex="\alpha_k\ \text{(spring scale)}"
          value={params.stiffnessScale}
          min={0.3}
          max={2.5}
          step={0.05}
          unit="×"
          accent="#3B6E8C"
          onChange={updateNum('stiffnessScale')}
        />

        <label className="flex cursor-pointer items-center justify-between rounded border border-[#EFECE4] bg-[#F8F7F2] px-2.5 py-1.5 text-xs">
          <div>
            <div className="font-semibold text-[#1A1A1A]">Ignore Friction</div>
            <div className="text-[10.5px] font-code text-[#6E6B63]">
              c₁ = μ₁ = μ₆ = c_L = 0
            </div>
          </div>
          <input
            type="checkbox"
            checked={params.ignoreFriction}
            onChange={(e) => setParam('ignoreFriction', e.target.checked)}
            className="h-3.5 w-3.5 accent-[#B83A3A]"
          />
        </label>

        {!params.ignoreFriction && (
          <SliderRow
            labelTex="\alpha_c\ \text{(damping)}"
            value={params.dampingScale}
            min={0.0}
            max={2.0}
            step={0.05}
            unit="×"
            accent="#4A7C59"
            onChange={updateNum('dampingScale')}
          />
        )}
      </section>

      {/* 2. Gear-Rack Inerter & Drive */}
      <section
        className={`rounded-lg border border-[#D8D5CC] bg-white ${
          compact ? 'space-y-2 p-2.5' : 'space-y-3 p-4'
        }`}
      >
        <div className="flex items-center justify-between border-b border-[#EFECE4] pb-1.5">
          <h2 className="font-exam text-sm font-semibold text-[#1A1A1A]">
            Gear-Rack Inerter &amp; Drive
          </h2>
          <span className="font-code text-[10.5px] text-[#3B6E8C]">J₆ + J_p(N₁/N₂)²</span>
        </div>

        <SliderRow
          labelTex="J_6"
          value={params.j6}
          min={0.02}
          max={2.5}
          step={0.02}
          unit="kg·m²"
          accent="#1A1A1A"
          onChange={updateNum('j6')}
        />
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#1A1A1A]">
              Teeth Ratio N₁:N₂
            </span>
            <span className="font-code tabular-nums text-[#3B6E8C]">
              <strong>{n1Teeth}:10</strong> ({params.gearRatio.toFixed(1)}×)
            </span>
          </div>
          <input
            type="range"
            className="exam-slider"
            style={{ '--slider-accent': '#3B6E8C' } as React.CSSProperties}
            min={0.8}
            max={2.2}
            step={0.1}
            value={params.gearRatio}
            onChange={(e) => setParam('gearRatio', parseFloat(e.target.value))}
          />
        </div>

        <div className="grid grid-cols-2 gap-1.5 rounded border border-[#EFECE4] bg-[#F8F7F2] px-2 py-1.5 font-code text-[10px] text-[#1A1A1A]">
          <span>MA (τ₆/τ_p) = {params.gearRatio.toFixed(2)}×</span>
          <span className="text-right text-[#3B6E8C]">ω₆/ω_p = {(1 / params.gearRatio).toFixed(2)}×</span>
          <span>J_eq = {jEq.toFixed(3)} kg·m²</span>
          <span className="text-right text-[#4A7C59]">b_eff = {bEff.toFixed(1)} kg</span>
        </div>

        <div className="space-y-1.5 pt-0.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#1A1A1A]">Shaft Torque τ₆(t)</span>
            <div className="flex rounded border border-[#D8D5CC] bg-[#F8F7F2] p-0.5 text-[11px]">
              {(['off', 'step', 'sine'] as GearDriveMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setParam('gearDriveMode', mode)}
                  className={`cursor-pointer rounded px-2 py-0.5 font-medium capitalize transition-colors ${
                    params.gearDriveMode === mode
                      ? 'bg-[#1A1A1A] text-white'
                      : 'text-[#6E6B63] hover:text-[#1A1A1A]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {params.gearDriveMode !== 'off' && (
            <>
              <SliderRow
                labelTex="\tau_0"
                value={params.gearTorqueAmp}
                min={-10.0}
                max={10.0}
                step={0.25}
                unit="N·m"
                accent="#B83A3A"
                onChange={updateNum('gearTorqueAmp')}
              />
              {params.gearDriveMode === 'sine' && (
                <SliderRow
                  labelTex="\omega_d"
                  value={params.gearTorqueFreq}
                  min={0.3}
                  max={8.0}
                  step={0.1}
                  unit="rad/s"
                  accent="#3B6E8C"
                  onChange={updateNum('gearTorqueFreq')}
                />
              )}
            </>
          )}
        </div>
      </section>

      {/* 3. Subsystem Locks */}
      <section
        className={`rounded-lg border border-[#D8D5CC] bg-white ${
          compact ? 'space-y-2 p-2.5' : 'space-y-2.5 p-4'
        }`}
      >
        <div className="flex items-center justify-between border-b border-[#EFECE4] pb-1.5">
          <h2 className="font-exam text-sm font-semibold text-[#1A1A1A]">
            Subsystem Locks
          </h2>
          <span className="font-code text-[10.5px] text-[#6E6B63]">Isolate DOFs</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {lockItems.map((item) => {
            const locked = params[item.key];
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={locked}
                onClick={() => setParam(item.key, !locked)}
                className={`cursor-pointer rounded border px-2 py-1.5 text-left transition-colors ${
                  locked
                    ? 'border-[#B83A3A] bg-[#F4DFDD]/70 text-[#1A1A1A]'
                    : 'border-[#D8D5CC] bg-[#F8F7F2] text-[#1A1A1A] hover:border-[#1A1A1A]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span>{item.label}</span>
                  <span
                    className={`font-code text-[9.5px] ${
                      locked ? 'text-[#B83A3A]' : 'text-[#6E6B63]'
                    }`}
                  >
                    {locked ? 'LOCKED' : 'FREE'}
                  </span>
                </div>
                <div className="font-code text-[10px] text-[#6E6B63]">{item.dofs}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Presets */}
      <section className="overflow-hidden rounded-lg border border-[#D8D5CC] bg-white">
        <button
          type="button"
          onClick={() => setPresetsOpen((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left transition-colors hover:bg-[#F8F7F2]"
        >
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="font-exam text-sm font-semibold text-[#1A1A1A]">
              Mechanism Regimes
            </h2>
            {lastPresetLabel && (
              <span className="truncate font-code text-[11px] text-[#B83A3A]">
                · {lastPresetLabel}
              </span>
            )}
          </div>
          <span className="font-code text-xs text-[#6E6B63]">
            {presetsOpen ? '▾ Hide' : '▸ Show'}
          </span>
        </button>

        {presetsOpen && (
          <div className="grid grid-cols-1 gap-1.5 border-t border-[#EFECE4] p-2.5">
            {FLAGSHIP_PRESETS.map((preset) => {
              const active = lastPresetLabel === preset.label;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`cursor-pointer rounded border px-2.5 py-2 text-left transition-colors ${
                    active
                      ? 'border-[#1A1A1A] bg-[#EFECE4]'
                      : 'border-[#D8D5CC] bg-[#F8F7F2] hover:border-[#1A1A1A]'
                  }`}
                >
                  <div className="text-xs font-semibold text-[#1A1A1A]">
                    {preset.label}
                  </div>
                  <div className="mt-0.5 text-[11px] leading-snug text-[#6E6B63]">
                    {preset.description}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
