import { KatexMath } from './KatexMath';
import {
  PRESETS,
  type SystemParams,
  useSystemStore,
} from '../store/useSystemStore';

interface SliderRowProps {
  labelTex: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  accent?: string;
  onChange: (val: number) => void;
}

export function SliderRow({
  labelTex,
  value,
  min,
  max,
  step,
  unit,
  accent = '#1A1A1A',
  onChange,
}: SliderRowProps) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#1A1A1A] font-medium">
          <KatexMath math={labelTex} />
        </span>
        <span className="font-code tabular-nums text-[#6E6B63]">
          <strong className="text-[#1A1A1A]">{value.toFixed(2)}</strong> {unit}
        </span>
      </div>
      <input
        type="range"
        className="exam-slider"
        style={{ '--slider-accent': accent } as React.CSSProperties}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </div>
  );
}

interface ParameterDockProps {
  showForcing?: boolean;
  showPresets?: boolean;
  compact?: boolean;
}

export function ParameterDock({
  showForcing = true,
  showPresets = true,
  compact = false,
}: ParameterDockProps) {
  const m1 = useSystemStore((s) => s.m1);
  const m2 = useSystemStore((s) => s.m2);
  const k1 = useSystemStore((s) => s.k1);
  const k2 = useSystemStore((s) => s.k2);
  const c1 = useSystemStore((s) => s.c1);
  const c2 = useSystemStore((s) => s.c2);
  const forcingMode = useSystemStore((s) => s.forcingMode);
  const forcingAmp = useSystemStore((s) => s.forcingAmp);
  const forcingFreq = useSystemStore((s) => s.forcingFreq);
  const setParam = useSystemStore((s) => s.setParam);
  const applyPreset = useSystemStore((s) => s.applyPreset);

  const antiResFreq = Math.sqrt(k2 / m2);

  // Compute exact undamped modal frequencies for quick-snap reference
  const aTerm = (k1 + k2) / m1 + k2 / m2;
  const bTerm = (k1 * k2) / (m1 * m2);
  const disc = Math.sqrt(Math.max(0, aTerm * aTerm - 4 * bTerm));
  const wMode1 = Math.sqrt(Math.max(0, 0.5 * (aTerm - disc)));
  const wMode2 = Math.sqrt(Math.max(0, 0.5 * (aTerm + disc)));

  const update = (key: keyof SystemParams) => (val: number) => setParam(key, val);

  return (
    <div className={compact ? 'space-y-2.5' : 'space-y-4'}>
      {showPresets && (
        <section
          className={`rounded-lg border border-[#D8D5CC] bg-[#EFECE4]/55 ${
            compact ? 'p-2.5 space-y-1.5' : 'p-4 space-y-2.5'
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-exam text-sm font-semibold text-[#1A1A1A]">
              Canonical Regimes
            </h2>
            <span className="text-[11px] text-[#6E6B63]">Click to load</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                title={preset.description}
                onClick={() => applyPreset(preset)}
                className={`rounded-md border border-[#D8D5CC] bg-white font-medium text-[#1A1A1A] hover:border-[#1A1A1A] hover:bg-[#F8F7F2] transition-colors cursor-pointer ${
                  compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </section>
      )}

      <section
        className={`rounded-lg border border-[#D8D5CC] bg-white ${
          compact ? 'p-2.5 space-y-2' : 'p-4 space-y-3.5'
        }`}
      >
        <div
          className={`flex items-center justify-between border-b border-[#EFECE4] ${
            compact ? 'pb-1.5' : 'pb-2'
          }`}
        >
          <h2 className="font-exam text-sm font-semibold text-[#1A1A1A]">
            Physical Parameters
          </h2>
          <span className="font-code text-[11px] text-[#6E6B63]">SI Units</span>
        </div>

        <div
          className={
            compact
              ? 'grid grid-cols-2 gap-x-3.5 gap-y-2'
              : 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1'
          }
        >
          <SliderRow
            labelTex="m_1"
            value={m1}
            min={0.2}
            max={6.0}
            step={0.1}
            unit="kg"
            accent="#B83A3A"
            onChange={update('m1')}
          />
          <SliderRow
            labelTex="m_2"
            value={m2}
            min={0.2}
            max={6.0}
            step={0.1}
            unit="kg"
            accent="#3B6E8C"
            onChange={update('m2')}
          />
          <SliderRow
            labelTex="k_1"
            value={k1}
            min={0.5}
            max={30.0}
            step={0.5}
            unit="N/m"
            accent="#1A1A1A"
            onChange={update('k1')}
          />
          <SliderRow
            labelTex="k_2"
            value={k2}
            min={0.2}
            max={30.0}
            step={0.2}
            unit="N/m"
            accent="#3B6E8C"
            onChange={update('k2')}
          />
          <SliderRow
            labelTex="c_1"
            value={c1}
            min={0.0}
            max={8.0}
            step={0.05}
            unit="N·s/m"
            accent="#4A7C59"
            onChange={update('c1')}
          />
          <SliderRow
            labelTex="c_2"
            value={c2}
            min={0.0}
            max={8.0}
            step={0.05}
            unit="N·s/m"
            accent="#4A7C59"
            onChange={update('c2')}
          />
        </div>
      </section>

      {showForcing && (
        <section
          className={`rounded-lg border border-[#D8D5CC] bg-white ${
            compact ? 'p-2.5 space-y-2' : 'p-4 space-y-3'
          }`}
        >
          <div
            className={`flex items-center justify-between border-b border-[#EFECE4] ${
              compact ? 'pb-1.5' : 'pb-2'
            }`}
          >
            <h2 className="font-exam text-sm font-semibold text-[#1A1A1A]">
              External Excitation <KatexMath math="u(t)" />
            </h2>
            <span className="text-[11px] text-[#6E6B63]">Acts on <KatexMath math="m_1" /></span>
          </div>

          <div className="grid grid-cols-3 gap-1.5 rounded-md bg-[#EFECE4] p-1">
            {(
              [
                { id: 'none', label: 'Free (0)' },
                { id: 'step', label: 'Step' },
                { id: 'sine', label: 'Sinusoid' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setParam('forcingMode', opt.id)}
                className={`rounded py-1 text-xs font-medium transition-colors cursor-pointer ${
                  forcingMode === opt.id
                    ? 'bg-white text-[#1A1A1A] shadow-2xs'
                    : 'text-[#6E6B63] hover:text-[#1A1A1A]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {forcingMode !== 'none' && (
            <div className={compact ? 'space-y-2 pt-0.5' : 'space-y-3 pt-1'}>
              <div
                className={
                  compact && forcingMode === 'sine'
                    ? 'grid grid-cols-2 gap-x-3.5 gap-y-2'
                    : 'space-y-3'
                }
              >
                <SliderRow
                  labelTex="A"
                  value={forcingAmp}
                  min={0.5}
                  max={12.0}
                  step={0.5}
                  unit="N"
                  accent="#B83A3A"
                  onChange={update('forcingAmp')}
                />

                {forcingMode === 'sine' && (
                  <SliderRow
                    labelTex="\omega"
                    value={forcingFreq}
                    min={0.2}
                    max={12.0}
                    step={0.02}
                    unit="rad/s"
                    accent="#B83A3A"
                    onChange={update('forcingFreq')}
                  />
                )}
              </div>

              {forcingMode === 'sine' && (
                <div className="flex flex-wrap items-center gap-1 pt-0.5">
                  <span className="text-[11px] text-[#6E6B63]">Snap ω:</span>
                  <button
                    type="button"
                    onClick={() => setParam('forcingFreq', Number(wMode1.toFixed(3)))}
                    className="rounded border border-[#D8D5CC] bg-[#F8F7F2] px-1.5 py-0.5 font-code text-[10.5px] hover:border-[#B83A3A] cursor-pointer"
                  >
                    ω₁={wMode1.toFixed(2)}
                  </button>
                  <button
                    type="button"
                    onClick={() => setParam('forcingFreq', Number(antiResFreq.toFixed(3)))}
                    className="rounded border border-[#4A7C59]/50 bg-[#E2ECE5]/60 px-1.5 py-0.5 font-code text-[10.5px] text-[#1A1A1A] hover:border-[#4A7C59] cursor-pointer"
                  >
                    ω_z={antiResFreq.toFixed(2)}
                  </button>
                  <button
                    type="button"
                    onClick={() => setParam('forcingFreq', Number(wMode2.toFixed(3)))}
                    className="rounded border border-[#D8D5CC] bg-[#F8F7F2] px-1.5 py-0.5 font-code text-[10.5px] hover:border-[#3B6E8C] cursor-pointer"
                  >
                    ω₂={wMode2.toFixed(2)}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
