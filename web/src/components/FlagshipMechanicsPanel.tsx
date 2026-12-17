import type { FlagshipMechanicsSnapshot } from '../renderer/Flagship12DofStage';

export interface MechanicsPeaks {
  x: number;
  y: number;
  w: number;
  u: number;
  z: number;
  thetaP: number;
  theta6: number;
  fStrutL: number;
  fK1: number;
  fC1: number;
  fRackOnPinion: number;
  fToothMesh: number;
  fK2: number;
  tCable: number;
  fK4: number;
  fK3: number;
  fK5: number;
  fStrutR: number;
  fRoll: number;
}

export function createEmptyPeaks(): MechanicsPeaks {
  return {
    x: 0,
    y: 0,
    w: 0,
    u: 0,
    z: 0,
    thetaP: 0,
    theta6: 0,
    fStrutL: 0,
    fK1: 0,
    fC1: 0,
    fRackOnPinion: 0,
    fToothMesh: 0,
    fK2: 0,
    tCable: 0,
    fK4: 0,
    fK3: 0,
    fK5: 0,
    fStrutR: 0,
    fRoll: 0,
  };
}

export function accumulatePeaks(
  peaks: MechanicsPeaks,
  m: FlagshipMechanicsSnapshot,
): void {
  peaks.x = Math.max(peaks.x, Math.abs(m.x));
  peaks.y = Math.max(peaks.y, Math.abs(m.y));
  peaks.w = Math.max(peaks.w, Math.abs(m.w));
  peaks.u = Math.max(peaks.u, Math.abs(m.u));
  peaks.z = Math.max(peaks.z, Math.abs(m.z));
  peaks.thetaP = Math.max(peaks.thetaP, Math.abs(m.thetaP));
  peaks.theta6 = Math.max(peaks.theta6, Math.abs(m.theta6));
  peaks.fStrutL = Math.max(peaks.fStrutL, Math.abs(m.fStrutL));
  peaks.fK1 = Math.max(peaks.fK1, Math.abs(m.fK1));
  peaks.fC1 = Math.max(peaks.fC1, Math.abs(m.fC1));
  peaks.fRackOnPinion = Math.max(peaks.fRackOnPinion, Math.abs(m.fRackOnPinion));
  peaks.fToothMesh = Math.max(peaks.fToothMesh, Math.abs(m.fToothMesh));
  peaks.fK2 = Math.max(peaks.fK2, Math.abs(m.fK2));
  peaks.tCable = Math.max(peaks.tCable, Math.abs(m.tCable));
  peaks.fK4 = Math.max(peaks.fK4, Math.abs(m.fK4));
  peaks.fK3 = Math.max(peaks.fK3, Math.abs(m.fK3));
  peaks.fK5 = Math.max(peaks.fK5, Math.abs(m.fK5));
  peaks.fStrutR = Math.max(peaks.fStrutR, Math.abs(m.fStrutR));
  peaks.fRoll = Math.max(peaks.fRoll, Math.abs(m.fRoll));
}

interface ForceLinkSpec {
  id: keyof Pick<
    MechanicsPeaks,
    | 'fStrutL'
    | 'fK1'
    | 'fC1'
    | 'fRackOnPinion'
    | 'fToothMesh'
    | 'fK2'
    | 'tCable'
    | 'fK4'
    | 'fK3'
    | 'fK5'
    | 'fStrutR'
    | 'fRoll'
  >;
  label: string;
  path: string;
  color: string;
}

const FORCE_CHAIN: ForceLinkSpec[] = [
  { id: 'fStrutL', label: 'Left Strut (k_L, c_L)', path: 'Ceiling → Left Beam', color: '#4A7C59' },
  { id: 'fK1', label: 'Spring k₁', path: 'Beam Wall → Disk m₂', color: '#1A1A1A' },
  { id: 'fC1', label: 'Damper c₁', path: 'Beam Wall → Disk m₂', color: '#6E6B63' },
  { id: 'fRackOnPinion', label: 'Rack → Pinion', path: 'Disk m₂ → Pinion N₂', color: '#3B6E8C' },
  { id: 'fToothMesh', label: 'Tooth Mesh F_t', path: 'Pinion N₂ ↔ Gear N₁', color: '#3B6E8C' },
  { id: 'fK2', label: 'Coupling Spring k₂', path: 'Disk m₂ → Block m₃', color: '#B83A3A' },
  { id: 'tCable', label: 'Pulley Cable T', path: 'm₃ → Pulley R_p → m₅', color: '#1A1A1A' },
  { id: 'fK4', label: 'Ground Spring k₄', path: 'Block m₅ → Ground', color: '#4A7C59' },
  { id: 'fK3', label: 'Absorber Spring k₃', path: 'Block m₃ → Block m₄', color: '#B83A3A' },
  { id: 'fK5', label: 'Collar Spring k₅', path: 'Link θ₇ → Collar m₉', color: '#4A7C59' },
  { id: 'fStrutR', label: 'Right Strut (k_R, c_R)', path: 'Ceiling → Right Beam', color: '#3B6E8C' },
  { id: 'fRoll', label: 'Rolling Traction', path: 'Disk m₂ ↔ Beam Track', color: '#6E6B63' },
];

function fmtSigned(v: number, digits = 2): string {
  const clean = Math.abs(v) < Math.pow(10, -(digits + 1)) ? 0 : v;
  const sign = clean >= 0 ? '+' : '';
  return `${sign}${clean.toFixed(digits)}`;
}

function fmtRatio(num: number, den: number): string {
  if (den < 1e-4) return '—';
  return `${(num / den).toFixed(2)}×`;
}

interface FlagshipMechanicsPanelProps {
  mech: FlagshipMechanicsSnapshot | null;
  peaks: MechanicsPeaks;
  onResetPeaks: () => void;
  compact?: boolean;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
}

export function FlagshipMechanicsPanel({
  mech,
  peaks,
  onResetPeaks,
  compact = false,
  isExpanded = false,
  onToggleExpand,
}: FlagshipMechanicsPanelProps) {
  const n1 = mech ? Math.round(mech.gearRatio * 10) : 15;
  const ma = mech ? mech.gearRatio : 1.5;
  const speedRatio = 1 / Math.max(0.01, ma);

  const chainPeakMax = Math.max(
    1,
    peaks.fStrutL,
    peaks.fK1,
    peaks.fC1,
    peaks.fRackOnPinion,
    peaks.fToothMesh,
    peaks.fK2,
    peaks.tCable,
    peaks.fK4,
    peaks.fK3,
    peaks.fK5,
    peaks.fStrutR,
    peaks.fRoll,
  );

  const ratios = [
    { label: '|F_k2| / |F_k1|', desc: 'Disk→block force ratio', val: fmtRatio(peaks.fK2, peaks.fK1) },
    { label: '|T_cable| / |F_k2|', desc: 'Block→cable transfer', val: fmtRatio(peaks.tCable, peaks.fK2) },
    { label: '|F_k4| / |T_cable|', desc: 'Cable→ground ratio', val: fmtRatio(peaks.fK4, peaks.tCable) },
    { label: '|F_rack| / |F_k1|', desc: 'Rack inerter share', val: fmtRatio(peaks.fRackOnPinion, peaks.fK1) },
    { label: '|y|_max / |x|_max', desc: 'Block/disk travel', val: fmtRatio(peaks.y, peaks.x) },
    { label: '|w|_max / |x|_max', desc: 'Cable-mass/disk travel', val: fmtRatio(peaks.w, peaks.x) },
    { label: '|u|_max / |z|_max', desc: 'Absorber/heave gain', val: fmtRatio(peaks.u, peaks.z) },
    { label: '|θ_p| / |θ₆|', desc: 'Angular amplification', val: fmtRatio(peaks.thetaP, peaks.theta6) },
  ];

  const eGear = mech ? Math.max(0, mech.eKinGear) : 0;
  const eOtherKin = mech ? Math.max(0, mech.eKin - mech.eKinGear) : 0;
  const eSpring = mech ? Math.max(0, mech.ePotSpring) : 0;
  const eGravRaw = mech ? mech.ePotGrav : 0;
  const eGravBar = Math.max(0, eGravRaw);
  const eTotal = eGear + eOtherKin + eSpring + eGravRaw;
  const eBarDenom = Math.max(1e-6, eGear + eOtherKin + eSpring + eGravBar);

  const energyParts = [
    { label: 'Gear T_g', val: eGear, barVal: eGear, color: '#3B6E8C' },
    { label: 'Other T', val: eOtherKin, barVal: eOtherKin, color: '#B83A3A' },
    { label: 'Springs V_k', val: eSpring, barVal: eSpring, color: '#4A7C59' },
    { label: 'Gravity V_g', val: eGravRaw, barVal: eGravBar, color: '#6E6B63' },
  ];

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-lg border border-[#D8D5CC] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8D5CC] bg-[#EFECE4]/60 px-3 py-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-exam text-xs font-semibold text-[#1A1A1A] sm:text-sm">
            Mechanics, Gear Amplification &amp; Force Flow
          </span>
          {mech && (
            <span className="font-code text-[10px] text-[#6E6B63]">
              {n1}:10 · r_p={mech.rPinion.toFixed(2)}m · R₆={mech.rGear6.toFixed(2)}m
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onResetPeaks}
            className="cursor-pointer rounded border border-[#D8D5CC] bg-white px-2 py-0.5 text-[11px] font-medium text-[#6E6B63] hover:border-[#1A1A1A] hover:text-[#1A1A1A]"
          >
            Reset Peaks
          </button>
          {onToggleExpand && (
            <button
              type="button"
              onClick={onToggleExpand}
              title={isExpanded ? 'Restore pane size (Esc)' : 'Expand mechanics pane'}
              className="cursor-pointer rounded border border-[#D8D5CC] bg-white px-2 py-0.5 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A]"
            >
              {isExpanded ? '⤡' : '⤢'}
            </button>
          )}
        </div>
      </div>

      <div className={compact ? 'min-h-0 flex-1 overflow-y-auto p-2.5 space-y-3' : 'overflow-y-auto p-3 space-y-4'}>
        {!mech ? (
          <div className="flex h-36 items-center justify-center rounded border border-dashed border-[#D8D5CC] bg-[#F8F7F2] text-xs text-[#6E6B63]">
            Waiting for simulation engine telemetry...
          </div>
        ) : (
          <>
            {/* Section A: Gear-Train Kinematics & Amplification */}
            <section className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6B63]">
                  1. Gear-Train Kinematics &amp; Mechanical Amplification
                </h3>
                <span className="font-code text-[10px] text-[#6E6B63]">
                  θ_p = x/r_p · θ₆ = x/R₆ (zero slip)
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {/* Rack */}
                <div className="rounded border border-[#D8D5CC] border-l-4 border-l-[#B83A3A] bg-[#F8F7F2] px-2.5 py-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#1A1A1A]">Rack (m₂)</span>
                    <span className="font-code text-[10px] text-[#6E6B63]">linear</span>
                  </div>
                  <div className="mt-1.5 space-y-0.5 font-code text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-[#6E6B63]">x</span>
                      <span className="text-[#1A1A1A]">{fmtSigned(mech.x, 3)} m</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#6E6B63]">ẋ</span>
                      <span className="text-[#1A1A1A]">{fmtSigned(mech.vx, 3)} m/s</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#6E6B63]">F_rack→p</span>
                      <span className="font-semibold text-[#B83A3A]">
                        {fmtSigned(mech.fRackOnPinion, 2)} N
                      </span>
                    </div>
                  </div>
                </div>

                {/* Pinion */}
                <div className="rounded border border-[#D8D5CC] border-l-4 border-l-[#3B6E8C] bg-[#F8F7F2] px-2.5 py-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#1A1A1A]">Pinion (N₂ = 10)</span>
                    <span className="font-code text-[10px] text-[#6E6B63]">
                      r_p={mech.rPinion.toFixed(2)}m
                    </span>
                  </div>
                  <div className="mt-1.5 space-y-0.5 font-code text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-[#6E6B63]">θ_p</span>
                      <span className="text-[#1A1A1A]">
                        {fmtSigned(mech.thetaP, 2)} rad ({fmtSigned(mech.thetaP / (2 * Math.PI), 2)} rev)
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#6E6B63]">ω_p</span>
                      <span className="text-[#1A1A1A]">{fmtSigned(mech.omegaP, 2)} rad/s</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#6E6B63]">τ_p,mesh</span>
                      <span className="font-semibold text-[#3B6E8C]">
                        {fmtSigned(mech.tauPinionMesh, 3)} N·m
                      </span>
                    </div>
                  </div>
                </div>

                {/* Gear 6 */}
                <div className="rounded border border-[#D8D5CC] border-l-4 border-l-[#1A1A1A] bg-[#F8F7F2] px-2.5 py-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#1A1A1A]">Gear J₆ (N₁ = {n1})</span>
                    <span className="font-code text-[10px] text-[#6E6B63]">
                      R₆={mech.rGear6.toFixed(2)}m
                    </span>
                  </div>
                  <div className="mt-1.5 space-y-0.5 font-code text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-[#6E6B63]">θ₆</span>
                      <span className="text-[#1A1A1A]">
                        {fmtSigned(mech.theta6, 2)} rad ({fmtSigned(mech.theta6 / (2 * Math.PI), 2)} rev)
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#6E6B63]">ω₆</span>
                      <span className="text-[#1A1A1A]">{fmtSigned(mech.omega6, 2)} rad/s</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#6E6B63]">τ₆,mesh</span>
                      <span className="font-semibold text-[#1A1A1A]">
                        {fmtSigned(mech.tauGear6Mesh, 3)} N·m
                      </span>
                    </div>
                    {Math.abs(mech.tau6Input) > 1e-4 && (
                      <div className="flex justify-between">
                        <span className="text-[#6E6B63]">τ₆,ext</span>
                        <span className="font-semibold text-[#B83A3A]">
                          {fmtSigned(mech.tau6Input, 3)} N·m
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Gear Summary Bar */}
              <div className="grid grid-cols-2 gap-1.5 rounded border border-[#D8D5CC] bg-[#EFECE4]/55 px-2.5 py-2 font-code text-[11px] sm:grid-cols-5">
                <div>
                  <div className="text-[10px] text-[#6E6B63]">MA (τ₆/τ_p)</div>
                  <div className="font-semibold text-[#1A1A1A]">{ma.toFixed(2)}×</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#6E6B63]">Speed (ω₆/ω_p)</div>
                  <div className="font-semibold text-[#1A1A1A]">{speedRatio.toFixed(3)}×</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#6E6B63]">Mesh Force F_t</div>
                  <div className="font-semibold text-[#3B6E8C]">{fmtSigned(mech.fToothMesh, 2)} N</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#6E6B63]">Mesh Power P</div>
                  <div className="font-semibold text-[#4A7C59]">{fmtSigned(mech.gearPower, 3)} W</div>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <div className="text-[10px] text-[#6E6B63]">Reflected b_eff</div>
                  <div className="font-semibold text-[#1A1A1A]">{mech.bEff.toFixed(2)} kg</div>
                </div>
              </div>
            </section>

            {/* Section B: Corner-to-Corner Force Transmission Chain */}
            <section className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6B63]">
                  2. Corner-to-Corner Force Transmission Chain
                </h3>
                <span className="font-code text-[10px] text-[#6E6B63]">
                  Scale: ±{chainPeakMax.toFixed(1)} N peak
                </span>
              </div>

              <div className="rounded border border-[#D8D5CC] bg-[#F8F7F2] px-2.5 py-2 space-y-1.5">
                {FORCE_CHAIN.map((item) => {
                  const val = mech[item.id];
                  const peak = peaks[item.id];
                  const magPct = Math.min(50, (Math.abs(val) / chainPeakMax) * 50);
                  const peakPct = Math.min(50, (peak / chainPeakMax) * 50);

                  return (
                    <div
                      key={item.id}
                      className="grid grid-cols-[minmax(120px,1.2fr)_minmax(90px,1.4fr)_auto] items-center gap-2 text-[11px]"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium text-[#1A1A1A]">{item.label}</div>
                        <div className="truncate text-[10px] text-[#6E6B63]">{item.path}</div>
                      </div>

                      {/* Signed centered gauge */}
                      <div className="relative h-3 overflow-hidden rounded-xs border border-[#D8D5CC] bg-white">
                        <div className="absolute inset-y-0 left-1/2 w-px bg-[#D8D5CC]" />
                        {peak > 1e-3 && (
                          <>
                            <div
                              style={{ left: `${50 - peakPct}%` }}
                              className="absolute inset-y-0 w-px bg-[#1A1A1A]/35"
                            />
                            <div
                              style={{ left: `${50 + peakPct}%` }}
                              className="absolute inset-y-0 w-px bg-[#1A1A1A]/35"
                            />
                          </>
                        )}
                        <div
                          style={{
                            left: val >= 0 ? '50%' : `${50 - magPct}%`,
                            width: `${magPct}%`,
                            backgroundColor: val < 0 ? '#B83A3A' : item.color,
                          }}
                          className="absolute top-0.5 bottom-0.5 opacity-80 transition-[width,left] duration-75"
                        />
                      </div>

                      <div className="text-right font-code whitespace-nowrap">
                        <span className="text-[#1A1A1A]">{fmtSigned(val, 2)} N</span>
                        <span className="ml-1.5 text-[10px] text-[#6E6B63]">
                          (max {peak.toFixed(1)})
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 8 Peak Transfer Ratios */}
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {ratios.map((r) => (
                  <div
                    key={r.label}
                    className="rounded border border-[#D8D5CC] bg-white px-2 py-1.5"
                  >
                    <div className="font-code text-[10px] text-[#6E6B63]">{r.label}</div>
                    <div className="font-code text-xs font-semibold text-[#1A1A1A]">{r.val}</div>
                    <div className="truncate text-[10px] text-[#6E6B63]">{r.desc}</div>
                  </div>
                ))}
              </div>
            </section>

            {/* Section C: Stacked Energy Partition */}
            <section className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6B63]">
                  3. Energy Partition (T + V_k + V_g)
                </h3>
                <span className="font-code text-[11px] font-semibold text-[#1A1A1A]">
                  Total E = {eTotal.toFixed(3)} J
                </span>
              </div>

              <div className="flex h-3.5 w-full overflow-hidden rounded border border-[#D8D5CC] bg-[#EFECE4]">
                {energyParts.map((part) => {
                  const pct = (part.barVal / eBarDenom) * 100;
                  if (pct <= 0.2) return null;
                  return (
                    <div
                      key={part.label}
                      style={{ width: `${pct}%`, backgroundColor: part.color }}
                      title={`${part.label}: ${part.val.toFixed(3)} J (${pct.toFixed(1)}%)`}
                      className="h-full transition-[width] duration-75"
                    />
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-1.5 font-code text-[11px] sm:grid-cols-4">
                {energyParts.map((part) => {
                  const pct = (part.barVal / eBarDenom) * 100;
                  return (
                    <div
                      key={part.label}
                      className="flex items-center justify-between rounded border border-[#EFECE4] bg-[#F8F7F2] px-2 py-1"
                    >
                      <span className="flex items-center gap-1.5 text-[#6E6B63]">
                        <span
                          style={{ backgroundColor: part.color }}
                          className="inline-block h-2 w-2 shrink-0 rounded-xs"
                        />
                        {part.label}
                      </span>
                      <span className="text-[#1A1A1A]">
                        {part.val.toFixed(2)}J ({pct.toFixed(0)}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
