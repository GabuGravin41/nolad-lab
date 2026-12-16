import { useMemo, useState } from 'react';
import { GRAPH_PAPER, computeLinearGrid, formatTick } from './gridUtils';
import type { ComplexPoint } from './PoleZeroPlot';

export interface RootLocusSample {
  kappa: number;
  poles: ComplexPoint[];
}

interface RootLocusPlotProps {
  openLoopPoles: ComplexPoint[];
  openLoopZeros: ComplexPoint[];
  closedLoopPoles: ComplexPoint[];
  samples: RootLocusSample[];
  kMax: number;
}

const W = 390;
const H = 382;
const PAD_L = 46;
const PAD_R = 16;
const PAD_T = 18;
const PAD_B = 40;
const SPAN = Math.min(W - PAD_L - PAD_R, H - PAD_T - PAD_B); // 324px square plot

export function RootLocusPlot({
  openLoopPoles,
  openLoopZeros,
  closedLoopPoles,
  samples,
  kMax,
}: RootLocusPlotProps) {
  const [hoverInfo, setHoverInfo] = useState<string | null>(null);
  const [showSGrid, setShowSGrid] = useState(true);

  const branchCount = samples[0]?.poles.length ?? 0;

  const bounds = useMemo(() => {
    let reLo = -4.0;
    let reHi = 1.5;
    let maxIm = 4.0;

    const consider = (pt: ComplexPoint) => {
      if (!Number.isFinite(pt.re) || !Number.isFinite(pt.im)) return;
      reLo = Math.min(reLo, pt.re);
      reHi = Math.max(reHi, pt.re);
      maxIm = Math.max(maxIm, Math.abs(pt.im));
    };

    openLoopPoles.forEach(consider);
    openLoopZeros.forEach(consider);
    closedLoopPoles.forEach(consider);
    for (const s of samples) {
      s.poles.forEach(consider);
    }

    const spanRe = Math.max(4.0, reHi - reLo);
    const padRe = spanRe * 0.16;
    const minRePlot = Math.min(-2.0, reLo - padRe);
    const maxRePlot = Math.max(1.8, reHi + padRe * 0.8);
    const halfSpan = Math.max((maxRePlot - minRePlot) * 0.52, maxIm * 1.18, 3.0);

    const centerRe = 0.5 * (minRePlot + maxRePlot);
    const finalReMin = Math.min(minRePlot, centerRe - halfSpan);
    const finalReMax = Math.max(maxRePlot, centerRe + halfSpan);
    const finalHalf = 0.5 * (finalReMax - finalReMin);

    return {
      reMin: finalReMin,
      reMax: finalReMax,
      imMin: -finalHalf,
      imMax: finalHalf,
      spanData: finalReMax - finalReMin,
    };
  }, [openLoopPoles, openLoopZeros, closedLoopPoles, samples]);

  const xOf = (re: number) =>
    PAD_L + ((re - bounds.reMin) / (bounds.reMax - bounds.reMin)) * SPAN;
  const yOf = (im: number) =>
    PAD_T + (1 - (im - bounds.imMin) / (bounds.imMax - bounds.imMin)) * SPAN;
  const rScale = SPAN / bounds.spanData;

  const imagAxisX = xOf(0);
  const realAxisY = yOf(0);

  const reGrid = useMemo(
    () => computeLinearGrid(bounds.reMin, bounds.reMax, 5, 4),
    [bounds.reMin, bounds.reMax],
  );
  const imGrid = useMemo(
    () => computeLinearGrid(bounds.imMin, bounds.imMax, 5, 4),
    [bounds.imMin, bounds.imMax],
  );

  const circleRadii = useMemo(() => {
    const out: number[] = [];
    for (let r = reGrid.step; r <= bounds.spanData * 1.15; r += reGrid.step) {
      out.push(Number(r.toPrecision(6)));
    }
    return out;
  }, [bounds.spanData, reGrid.step]);

  const branchPaths = useMemo(() => {
    if (branchCount === 0 || samples.length < 2) return [];
    const paths: string[] = [];
    for (let b = 0; b < branchCount; b++) {
      const cmds = samples.map((s, idx) => {
        const pt = s.poles[b];
        const px = xOf(pt.re).toFixed(2);
        const py = yOf(pt.im).toFixed(2);
        return `${idx === 0 ? 'M' : 'L'} ${px} ${py}`;
      });
      paths.push(cmds.join(' '));
    }
    return paths;
  }, [branchCount, samples, bounds]);

  const fmtPoint = (pt: ComplexPoint, label: string) => {
    const wn = Math.hypot(pt.re, pt.im);
    const zeta = wn > 1e-9 ? -pt.re / wn : 0;
    const sign = pt.im >= 0 ? '+' : '-';
    return `${label}: ${pt.re.toFixed(3)} ${sign} ${Math.abs(pt.im).toFixed(3)}j (ωₙ=${wn.toFixed(2)}, ζ=${zeta.toFixed(3)})`;
  };

  const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (samples.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * W;
    const sy = ((e.clientY - rect.top) / rect.height) * H;
    if (sx < PAD_L || sx > PAD_L + SPAN || sy < PAD_T || sy > PAD_T + SPAN) return;

    let bestDist = Infinity;
    let bestKappa = 0;
    let bestPt: ComplexPoint | null = null;
    for (const s of samples) {
      for (const p of s.poles) {
        const dx = xOf(p.re) - sx;
        const dy = yOf(p.im) - sy;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestDist) {
          bestDist = d2;
          bestKappa = s.kappa;
          bestPt = p;
        }
      }
    }
    if (bestPt && bestDist < 18 * 18) {
      setHoverInfo(fmtPoint(bestPt, `κ=${bestKappa.toFixed(2)}`));
    } else {
      setHoverInfo(null);
    }
  };

  return (
    <div className="overflow-hidden rounded-lg border border-[#D8D5CC] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8D5CC] bg-[#EFECE4]/60 px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="font-exam text-sm font-semibold text-[#1A1A1A]">
            Root Locus
          </span>
          <span className="text-xs text-[#6E6B63]">
            κ ∈ [0, {kMax.toFixed(0)}]
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2 font-code text-[11px]">
          <span className="text-[#1A1A1A]">× ({openLoopPoles.length})</span>
          <span className="text-[#4A7C59]">○ ({openLoopZeros.length})</span>
          <span className="text-[#B83A3A]">◆ κ=1</span>
          <button
            type="button"
            onClick={() => setShowSGrid((v) => !v)}
            className={`cursor-pointer rounded border px-2 py-0.5 font-ui text-[11px] font-medium transition-colors ${
              showSGrid
                ? 'border-[#3B6E8C] bg-[#DFECF2] text-[#3B6E8C]'
                : 'border-[#D8D5CC] bg-white text-[#6E6B63] hover:border-[#1A1A1A]'
            }`}
          >
            s-Grid
          </button>
        </div>
      </div>

      <div className="p-2">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="mx-auto h-auto w-full max-w-[400px] select-none"
          onMouseMove={handleSvgMouseMove}
          onMouseLeave={() => setHoverInfo(null)}
        >
          <defs>
            <clipPath id="rl-clip">
              <rect x={PAD_L} y={PAD_T} width={SPAN} height={SPAN} />
            </clipPath>
          </defs>

          {/* Drafting paper fill */}
          <rect x={PAD_L} y={PAD_T} width={SPAN} height={SPAN} fill={GRAPH_PAPER.bg} />

          <g clipPath="url(#rl-clip)">
            {imagAxisX < PAD_L + SPAN && (
              <rect
                x={Math.max(PAD_L, imagAxisX)}
                y={PAD_T}
                width={PAD_L + SPAN - Math.max(PAD_L, imagAxisX)}
                height={SPAN}
                fill="#B83A3A"
                fillOpacity={0.055}
              />
            )}

            {/* Cartesian minor & major gridlines */}
            {reGrid.minor.map((vx) => (
              <line
                key={`rlxmin-${vx}`}
                x1={xOf(vx)}
                y1={PAD_T}
                x2={xOf(vx)}
                y2={PAD_T + SPAN}
                stroke={GRAPH_PAPER.minor}
                strokeWidth={0.7}
              />
            ))}
            {imGrid.minor.map((vy) => (
              <line
                key={`rlymin-${vy}`}
                x1={PAD_L}
                y1={yOf(vy)}
                x2={PAD_L + SPAN}
                y2={yOf(vy)}
                stroke={GRAPH_PAPER.minor}
                strokeWidth={0.7}
              />
            ))}
            {reGrid.major.map((vx) => (
              <line
                key={`rlxmaj-${vx}`}
                x1={xOf(vx)}
                y1={PAD_T}
                x2={xOf(vx)}
                y2={PAD_T + SPAN}
                stroke={vx === 0 ? GRAPH_PAPER.axis : GRAPH_PAPER.major}
                strokeWidth={vx === 0 ? 1.25 : 0.9}
              />
            ))}
            {imGrid.major.map((vy) => (
              <line
                key={`rlymaj-${vy}`}
                x1={PAD_L}
                y1={yOf(vy)}
                x2={PAD_L + SPAN}
                y2={yOf(vy)}
                stroke={vy === 0 ? GRAPH_PAPER.axis : GRAPH_PAPER.major}
                strokeWidth={vy === 0 ? 1.25 : 0.9}
              />
            ))}

            {/* Polar s-grid */}
            {showSGrid && (
              <g>
                {circleRadii.map((r) => (
                  <g key={`rl-wn-${r}`}>
                    <circle
                      cx={imagAxisX}
                      cy={realAxisY}
                      r={r * rScale}
                      fill="none"
                      stroke="#9B978C"
                      strokeOpacity={0.35}
                      strokeDasharray="2 3"
                    />
                    {yOf(r) > PAD_T + 14 && (
                      <text
                        x={imagAxisX - 3}
                        y={yOf(r) + 9}
                        textAnchor="end"
                        className="fill-[#8E897D] font-code text-[8px]"
                      >
                        {formatTick(r, reGrid.step)}
                      </text>
                    )}
                  </g>
                ))}

                {[0.2, 0.5, 0.707].map((zeta) => {
                  const theta = Math.acos(zeta);
                  const rayR = Math.abs(bounds.reMin) * 0.85;
                  const len = bounds.spanData * 1.5;
                  const dx = -len * Math.cos(theta);
                  const dy = len * Math.sin(theta);
                  const lx = xOf(-rayR * Math.cos(theta));
                  const ly = yOf(rayR * Math.sin(theta));
                  return (
                    <g key={`rl-zeta-${zeta}`}>
                      <g stroke="#3B6E8C" strokeOpacity={0.32} strokeWidth={0.85} strokeDasharray="3 3">
                        <line x1={imagAxisX} y1={realAxisY} x2={xOf(dx)} y2={yOf(dy)} />
                        <line x1={imagAxisX} y1={realAxisY} x2={xOf(dx)} y2={yOf(-dy)} />
                      </g>
                      {lx > PAD_L + 8 && ly > PAD_T + 10 && (
                        <text
                          x={lx}
                          y={ly - 3}
                          textAnchor="end"
                          className="fill-[#3B6E8C] fill-opacity-80 font-code text-[8px]"
                        >
                          ζ={zeta === 0.707 ? '0.71' : zeta}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            )}

            {/* Root locus trajectories */}
            {branchPaths.map((d, i) => (
              <path
                key={`branch-${i}`}
                d={d}
                fill="none"
                stroke="#3B6E8C"
                strokeWidth={2.0}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.92}
              />
            ))}

            {/* Open-loop zeros */}
            {openLoopZeros.map((z, idx) => (
              <g
                key={`rl-z-${idx}`}
                className="cursor-pointer"
                onMouseEnter={() => setHoverInfo(fmtPoint(z, 'Zero'))}
              >
                <circle
                  cx={xOf(z.re)}
                  cy={yOf(z.im)}
                  r={5.5}
                  fill="#FFFFFF"
                  stroke="#4A7C59"
                  strokeWidth={2}
                />
              </g>
            ))}

            {/* Open-loop poles (kappa = 0) */}
            {openLoopPoles.map((p, idx) => {
              const cx = xOf(p.re);
              const cy = yOf(p.im);
              const s = 4.8;
              return (
                <g
                  key={`rl-olp-${idx}`}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoverInfo(fmtPoint(p, 'OL Pole'))}
                >
                  <line x1={cx - s} y1={cy - s} x2={cx + s} y2={cy + s} stroke="#1A1A1A" strokeWidth={1.8} />
                  <line x1={cx - s} y1={cy + s} x2={cx + s} y2={cy - s} stroke="#1A1A1A" strokeWidth={1.8} />
                </g>
              );
            })}

            {/* Active Closed-Loop Poles (kappa = 1.0) */}
            {closedLoopPoles.map((p, idx) => {
              const cx = xOf(p.re);
              const cy = yOf(p.im);
              const s = 5.5;
              return (
                <g
                  key={`rl-clp-${idx}`}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoverInfo(fmtPoint(p, 'CL Pole (κ=1)'))}
                >
                  <polygon
                    points={`${cx},${cy - s} ${cx + s},${cy} ${cx},${cy + s} ${cx - s},${cy}`}
                    fill="#B83A3A"
                    stroke="#FFFFFF"
                    strokeWidth={1.2}
                  />
                </g>
              );
            })}
          </g>

          <rect
            x={PAD_L}
            y={PAD_T}
            width={SPAN}
            height={SPAN}
            fill="none"
            stroke={GRAPH_PAPER.frame}
            strokeWidth={1.1}
          />

          {/* Cartesian tick notches & labels */}
          {reGrid.major.map((vx) => (
            <g key={`rlx-${vx}`}>
              <line
                x1={xOf(vx)}
                y1={PAD_T + SPAN}
                x2={xOf(vx)}
                y2={PAD_T + SPAN + 4}
                stroke={GRAPH_PAPER.frame}
              />
              <text
                x={xOf(vx)}
                y={PAD_T + SPAN + 14}
                textAnchor="middle"
                className="fill-[#6E6B63] font-code text-[9.5px]"
              >
                {formatTick(vx, reGrid.step)}
              </text>
            </g>
          ))}
          {imGrid.major.map((vy) => (
            <g key={`rly-${vy}`}>
              <line
                x1={PAD_L - 4}
                y1={yOf(vy)}
                x2={PAD_L}
                y2={yOf(vy)}
                stroke={GRAPH_PAPER.frame}
              />
              <text
                x={PAD_L - 7}
                y={yOf(vy) + 3}
                textAnchor="end"
                className="fill-[#6E6B63] font-code text-[9.5px]"
              >
                {vy === 0 ? '0' : `${formatTick(vy, imGrid.step)}j`}
              </text>
            </g>
          ))}

          <text
            x={PAD_L + SPAN * 0.5}
            y={H - 8}
            textAnchor="middle"
            className="fill-[#1A1A1A] font-ui text-[10.5px] font-medium"
          >
            Real Axis σ (s⁻¹)
          </text>
          <text
            x={13}
            y={PAD_T + SPAN * 0.5}
            transform={`rotate(-90 13 ${PAD_T + SPAN * 0.5})`}
            textAnchor="middle"
            className="fill-[#1A1A1A] font-ui text-[10.5px] font-medium"
          >
            Imag Axis jω (rad/s)
          </text>
        </svg>

        <div className="min-h-[20px] px-2 text-center font-code text-[11px] text-[#6E6B63]">
          {hoverInfo ?? 'Hover any locus branch, pole, zero, or closed-loop diamond (κ = 1)'}
        </div>
      </div>
    </div>
  );
}
