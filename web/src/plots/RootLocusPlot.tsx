import { useMemo, useState } from 'react';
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

const SIZE = 380;
const PAD = 38;

export function RootLocusPlot({
  openLoopPoles,
  openLoopZeros,
  closedLoopPoles,
  samples,
  kMax,
}: RootLocusPlotProps) {
  const [hoverInfo, setHoverInfo] = useState<string | null>(null);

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

    // Keep square aspect ratio in s-plane so damping rays and wn circles stay geometric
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

  const spanPx = SIZE - 2 * PAD;
  const xOf = (re: number) =>
    PAD + ((re - bounds.reMin) / (bounds.reMax - bounds.reMin)) * spanPx;
  const yOf = (im: number) =>
    PAD + (1 - (im - bounds.imMin) / (bounds.imMax - bounds.imMin)) * spanPx;
  const rScale = spanPx / bounds.spanData;

  const imagAxisX = xOf(0);
  const realAxisY = yOf(0);

  const circleRadii = useMemo(() => {
    const rawStep = bounds.spanData / 7;
    const step =
      rawStep >= 4 ? 5 : rawStep >= 2 ? 2 : rawStep >= 1 ? 1 : 0.5;
    const out: number[] = [];
    for (let r = step; r <= bounds.spanData * 1.2; r += step) {
      out.push(Number(r.toFixed(2)));
    }
    return out;
  }, [bounds.spanData]);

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
    const sx = ((e.clientX - rect.left) / rect.width) * SIZE;
    const sy = ((e.clientY - rect.top) / rect.height) * SIZE;
    if (sx < PAD || sx > SIZE - PAD || sy < PAD || sy > SIZE - PAD) return;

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
            1 + κ L(s) = 0, κ ∈ [0, {kMax.toFixed(0)}]
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 font-code text-[11px]">
          <span className="text-[#1A1A1A]">× OL Poles ({openLoopPoles.length})</span>
          <span className="text-[#4A7C59]">○ Zeros ({openLoopZeros.length})</span>
          <span className="text-[#B83A3A]">◆ CL Poles (κ=1)</span>
        </div>
      </div>

      <div className="p-2">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="mx-auto h-auto w-full max-w-[400px] select-none"
          onMouseMove={handleSvgMouseMove}
          onMouseLeave={() => setHoverInfo(null)}
        >
          <defs>
            <clipPath id="rl-clip">
              <rect x={PAD} y={PAD} width={spanPx} height={spanPx} />
            </clipPath>
          </defs>

          <g clipPath="url(#rl-clip)">
            {imagAxisX < SIZE - PAD && (
              <rect
                x={Math.max(PAD, imagAxisX)}
                y={PAD}
                width={SIZE - PAD - Math.max(PAD, imagAxisX)}
                height={spanPx}
                fill="#B83A3A"
                fillOpacity={0.055}
              />
            )}

            {/* Constant-wn circles */}
            {circleRadii.map((r) => (
              <circle
                key={`rl-wn-${r}`}
                cx={imagAxisX}
                cy={realAxisY}
                r={r * rScale}
                fill="none"
                stroke="#EFECE4"
                strokeDasharray="2 3"
              />
            ))}

            {/* Constant damping rays */}
            {[0.2, 0.5, 0.707].map((zeta) => {
              const theta = Math.acos(zeta);
              const len = bounds.spanData * 1.5;
              const dx = -len * Math.cos(theta);
              const dy = len * Math.sin(theta);
              return (
                <g key={`rl-zeta-${zeta}`} stroke="#D8D5CC" strokeWidth={0.75} strokeDasharray="3 3">
                  <line x1={imagAxisX} y1={realAxisY} x2={xOf(dx)} y2={yOf(dy)} />
                  <line x1={imagAxisX} y1={realAxisY} x2={xOf(dx)} y2={yOf(-dy)} />
                </g>
              );
            })}

            {/* Principal axes */}
            <line x1={PAD} y1={realAxisY} x2={SIZE - PAD} y2={realAxisY} stroke="#1A1A1A" strokeWidth={1} />
            <line x1={imagAxisX} y1={PAD} x2={imagAxisX} y2={SIZE - PAD} stroke="#1A1A1A" strokeWidth={1} />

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

          <rect x={PAD} y={PAD} width={spanPx} height={spanPx} fill="none" stroke="#1A1A1A" strokeWidth={1.1} />

          <text x={SIZE / 2} y={SIZE - 10} textAnchor="middle" className="fill-[#6E6B63] text-[10px]">
            Real σ (s⁻¹)
          </text>
          <text
            x={13}
            y={SIZE / 2}
            textAnchor="middle"
            transform={`rotate(-90 13 ${SIZE / 2})`}
            className="fill-[#6E6B63] text-[10px]"
          >
            Imag jω (rad/s)
          </text>
          <text x={PAD + 4} y={PAD + 12} className="fill-[#6E6B63] text-[9px] font-code">
            LHP [{bounds.reMin.toFixed(1)}, {bounds.reMax.toFixed(1)}]
          </text>
        </svg>

        <div className="min-h-[20px] px-2 text-center font-code text-[11px] text-[#6E6B63]">
          {hoverInfo ?? 'Hover any locus branch, pole, zero, or closed-loop diamond (κ = 1)'}
        </div>
      </div>
    </div>
  );
}
