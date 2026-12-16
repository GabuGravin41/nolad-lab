import { useState } from 'react';
import { SliderRow } from './ParameterDock';
import {
  FLAGSHIP_PRESETS,
  type FlagshipParams,
  useFlagshipStore,
} from '../store/useFlagshipStore';

export function FlagshipParameterDock({ compact = false }: { compact?: boolean }) {
  const params = useFlagshipStore((s) => s.params);
  const setParam = useFlagshipStore((s) => s.setParam);
  const applyPreset = useFlagshipStore((s) => s.applyPreset);
  const lastPresetLabel = useFlagshipStore((s) => s.lastPresetLabel);
  const [presetsOpen, setPresetsOpen] = useState(true);

  const updateNum =
    (key: Exclude<keyof FlagshipParams, 'ignoreFriction'>) => (v: number) =>
      setParam(key, v);

  return (
    <div className={compact ? 'space-y-2.5' : 'space-y-4'}>
      <section
        className={`rounded-lg border border-[#D8D5CC] bg-white ${
          compact ? 'space-y-2.5 p-2.5' : 'space-y-3 p-4'
        }`}
      >
        <div className="flex items-center justify-between border-b border-[#EFECE4] pb-1.5">
          <h2 className="font-exam text-sm font-semibold text-[#1A1A1A]">
            Global Multi-Body Parameters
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

        <label className="flex cursor-pointer items-center justify-between rounded border border-[#EFECE4] bg-[#F8F7F2] px-2.5 py-2 text-xs">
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
