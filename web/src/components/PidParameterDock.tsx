import { useState } from 'react';
import { KatexMath } from './KatexMath';
import { SliderRow } from './ParameterDock';
import { PID_PRESETS, type PidParams, usePidStore } from '../store/usePidStore';

interface PidParameterDockProps {
  showSetpointAndDisturbance?: boolean;
  showPresets?: boolean;
  compact?: boolean;
}

export function PidParameterDock({
  showSetpointAndDisturbance = true,
  showPresets = true,
  compact = false,
}: PidParameterDockProps) {
  const params = usePidStore((s) => s.params);
  const setParam = usePidStore((s) => s.setParam);
  const applyPreset = usePidStore((s) => s.applyPreset);
  const lastPresetLabel = usePidStore((s) => s.lastPresetLabel);
  const [presetsOpen, setPresetsOpen] = useState(!compact);

  const updateNum =
    (
      key: Exclude<
        keyof PidParams,
        'antiWindup' | 'disturbanceMode'
      >,
    ) =>
    (v: number) =>
      setParam(key, v);

  return (
    <div className={compact ? 'space-y-2.5' : 'space-y-4'}>
      {/* Section 1: Mechanical Plant Parameters */}
      <section
        className={`rounded-lg border border-[#D8D5CC] bg-white ${
          compact ? 'space-y-2 p-2.5' : 'space-y-3 p-4'
        }`}
      >
        <div
          className={`flex items-center justify-between border-b border-[#EFECE4] ${
            compact ? 'pb-1.5' : 'pb-2'
          }`}
        >
          <h2 className="font-exam text-sm font-semibold text-[#1A1A1A]">
            Plant Parameters
          </h2>
          <span className="font-code text-[11px] text-[#6E6B63]">
            m x'' + c x' + k x = u
          </span>
        </div>

        <div
          className={
            compact
              ? 'grid grid-cols-3 gap-x-3 gap-y-2'
              : 'grid grid-cols-1 gap-3'
          }
        >
          <SliderRow
            labelTex="m"
            value={params.m}
            min={0.2}
            max={6.0}
            step={0.1}
            unit="kg"
            accent="#B83A3A"
            onChange={updateNum('m')}
          />
          <SliderRow
            labelTex="k"
            value={params.k}
            min={0.5}
            max={40.0}
            step={0.5}
            unit="N/m"
            accent="#1A1A1A"
            onChange={updateNum('k')}
          />
          <SliderRow
            labelTex="c"
            value={params.c}
            min={0.0}
            max={8.0}
            step={0.05}
            unit="N·s/m"
            accent="#4A7C59"
            onChange={updateNum('c')}
          />
        </div>
      </section>

      {/* Section 2: PID Gains & Anti-Windup */}
      <section
        className={`rounded-lg border border-[#D8D5CC] bg-white ${
          compact ? 'space-y-2 p-2.5' : 'space-y-3 p-4'
        }`}
      >
        <div
          className={`flex items-center justify-between border-b border-[#EFECE4] ${
            compact ? 'pb-1.5' : 'pb-2'
          }`}
        >
          <h2 className="font-exam text-sm font-semibold text-[#1A1A1A]">
            PID Gains
          </h2>
          <span className="font-code text-[11px] text-[#6E6B63]">
            <KatexMath math="K_p e + K_i\!\int\!e - K_d\dot{x}" />
          </span>
        </div>

        <div
          className={
            compact
              ? 'grid grid-cols-2 gap-x-3.5 gap-y-2'
              : 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1'
          }
        >
          <SliderRow
            labelTex="K_p"
            value={params.kp}
            min={0.0}
            max={80.0}
            step={0.5}
            unit="N/m"
            accent="#3B6E8C"
            onChange={updateNum('kp')}
          />
          <SliderRow
            labelTex="K_i"
            value={params.ki}
            min={0.0}
            max={160.0}
            step={1.0}
            unit="N/(m·s)"
            accent="#B83A3A"
            onChange={updateNum('ki')}
          />
          <SliderRow
            labelTex="K_d"
            value={params.kd}
            min={0.0}
            max={25.0}
            step={0.25}
            unit="N·s/m"
            accent="#4A7C59"
            onChange={updateNum('kd')}
          />
          <SliderRow
            labelTex="u_{\max}"
            value={params.uMax}
            min={8.0}
            max={150.0}
            step={2.0}
            unit="N"
            accent="#1A1A1A"
            onChange={updateNum('uMax')}
          />
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded border border-[#EFECE4] bg-[#F8F7F2] px-2.5 py-1.5 text-xs">
          <span className="font-medium text-[#1A1A1A]">
            Conditional-integration anti-windup
          </span>
          <input
            type="checkbox"
            checked={params.antiWindup}
            onChange={(e) => setParam('antiWindup', e.target.checked)}
            className="h-3.5 w-3.5 accent-[#4A7C59]"
          />
        </label>
      </section>

      {/* Section 3: Setpoint & External Disturbance */}
      {showSetpointAndDisturbance && (
        <section
          className={`rounded-lg border border-[#D8D5CC] bg-white ${
            compact ? 'space-y-2 p-2.5' : 'space-y-3 p-4'
          }`}
        >
          <div
            className={`flex items-center justify-between border-b border-[#EFECE4] ${
              compact ? 'pb-1.5' : 'pb-2'
            }`}
          >
            <h2 className="font-exam text-sm font-semibold text-[#1A1A1A]">
              Setpoint <KatexMath math="r" /> &amp; Disturbance{' '}
              <KatexMath math="d(t)" />
            </h2>
          </div>

          <SliderRow
            labelTex="r"
            value={params.r}
            min={-1.5}
            max={2.8}
            step={0.05}
            unit="m"
            accent="#4A7C59"
            onChange={updateNum('r')}
          />

          <div className="grid grid-cols-3 gap-1.5 rounded-md bg-[#EFECE4] p-1">
            {(
              [
                { id: 'none', label: 'd = 0' },
                { id: 'step', label: 'Step Load' },
                { id: 'sine', label: 'Sinusoid' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setParam('disturbanceMode', opt.id)}
                className={`cursor-pointer rounded py-1 text-xs font-medium transition-colors ${
                  params.disturbanceMode === opt.id
                    ? 'bg-white text-[#1A1A1A] shadow-2xs'
                    : 'text-[#6E6B63] hover:text-[#1A1A1A]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {params.disturbanceMode !== 'none' && (
            <div
              className={
                compact && params.disturbanceMode === 'sine'
                  ? 'grid grid-cols-2 gap-x-3 gap-y-2'
                  : 'space-y-2'
              }
            >
              <SliderRow
                labelTex="d_0"
                value={params.distAmp}
                min={0.5}
                max={20.0}
                step={0.5}
                unit="N"
                accent="#B83A3A"
                onChange={updateNum('distAmp')}
              />
              {params.disturbanceMode === 'sine' && (
                <SliderRow
                  labelTex="\omega_d"
                  value={params.distFreq}
                  min={0.3}
                  max={10.0}
                  step={0.1}
                  unit="rad/s"
                  accent="#3B6E8C"
                  onChange={updateNum('distFreq')}
                />
              )}
            </div>
          )}
        </section>
      )}

      {/* Section 4: Canonical Regimes */}
      {showPresets && (
        <section className="overflow-hidden rounded-lg border border-[#D8D5CC] bg-white">
          <button
            type="button"
            onClick={() => setPresetsOpen((v) => !v)}
            className="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left transition-colors hover:bg-[#F8F7F2]"
          >
            <div className="flex min-w-0 items-center gap-2">
              <h2 className="font-exam text-sm font-semibold text-[#1A1A1A]">
                Canonical Regimes
              </h2>
              {lastPresetLabel && (
                <span className="truncate font-code text-[11px] text-[#B83A3A]">
                  · {lastPresetLabel}
                </span>
              )}
            </div>
            <span className="font-code text-xs text-[#6E6B63]">
              {presetsOpen ? '▾ Hide' : '▸ Show (5)'}
            </span>
          </button>

          {presetsOpen && (
            <div className="grid grid-cols-1 gap-1.5 border-t border-[#EFECE4] p-2.5">
              {PID_PRESETS.map((preset) => {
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
      )}
    </div>
  );
}
