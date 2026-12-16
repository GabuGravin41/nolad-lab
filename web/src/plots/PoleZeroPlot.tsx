import { useMemo, useState } from 'react';
import { GRAPH_PAPER, computeLinearGrid, formatTick } from './gridUtils';

export interface ComplexPoint {
  re: number;
  im: number;
}

interface PoleZeroPlotProps {
  poles: ComplexPoint[];
  zeros: ComplexPoint[];
}

const W = 390;
const H = 382;
const PAD_L = 46;
const PAD_R = 16;
const PAD_T = 18;
const PAD_B = 40;
const SPAN = Math.min(W - PAD_L - PAD_R, H - PAD_T - PAD_B); // 324px square plot

export function PoleZeroPlot({ poles, zeros }: PoleZeroPlotProps) {
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [showSGrid, setShowSGrid] = useState(true);

  let maxRe = 0.5;
  let maxIm = 1.5;
  for (const p of [...poles, ...zeros]) {
    maxRe = Math.max(maxRe, Math.abs(p.re));
    maxIm = Math.max(maxIm, Math.abs(p.im));
  }
  const bound = Math.max(maxRe * 1.35, maxIm * 1.25, 2.0);
  const reMin = -bound * 1.1;
  const reMax = bound * 0.45;
  const imHalf = (reMax - reMin) * 0.5;
  const imMin = -imHalf;
  const imMax = imHalf;

  const xOf = (re: number) => PAD_L + ((re - reMin) / (reMax - reMin)) * SPAN;
  const yOf = (im: number) => PAD_T + (1 - (im - imMin) / (imMax - imMin)) * SPAN;
  const rScale = SPAN / (reMax - reMin);

  const imagAxisX = xOf(0);
  const realAxisY = yOf(0);

  const reGrid = useMemo(() => computeLinearGrid(reMin, reMax, 5, 4), [reMin, reMax]);
  const imGrid = useMemo(() => computeLinearGrid(imMin, imMax, 5, 4), [imMin, imMax]);

  const wnCircles = useMemo(() => {
    const out: number[] = [];
    const maxR = Math.max(Math.abs(reMin), imMax) * 1.15;
    for (let r = reGrid.step; r <= maxR; r += reGrid.step) {
      out.push(Number(r.toPrecision(6)));
    }
    return out;
  }, [reMin, imMax, reGrid.step]);

  const fmtComplex = (pt: ComplexPoint, kind: string) => {
    const wn = Math.hypot(pt.re, pt.im);
    const zeta = wn > 1e-9 ? -pt.re / wn : 0;
    const sign = pt.im >= 0 ? '+' : '-';
    return `${kind}: ${pt.re.toFixed(3)} ${sign} ${Math.abs(pt.im).toFixed(3)}j (ωₙ=${wn.toFixed(2)}, ζ=${zeta.toFixed(3)})`;
  };

  return (
    <div className="overflow-hidden rounded-lg border border-[#D8D5CC] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8D5CC] bg-[#EFECE4]/60 px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="font-exam text-sm font-semibold text-[#1A1A1A]">
            Pole-Zero Map
          </span>
          <span className="text-xs text-[#6E6B63]">Complex s-plane</span>
        </div>
        <div className="flex items-center gap-2.5 font-code text-[11px]">
          <span className="text-[#B83A3A]">× ({poles.length})</span>
          <span className="text-[#4A7C59]">○ ({zeros.length})</span>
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
        <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto h-auto w-full max-w-[400px] select-none">
          <defs>
            <clipPath id="pz-clip">
              <rect x={PAD_L} y={PAD_T} width={SPAN} height={SPAN} />
            </clipPath>
          </defs>

          {/* Drafting paper fill */}
          <rect x={PAD_L} y={PAD_T} width={SPAN} height={SPAN} fill={GRAPH_PAPER.bg} />

          <g clipPath="url(#pz-clip)">
            {/* Subtle RHP instability shading */}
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
                key={`pzxmin-${vx}`}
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
                key={`pzymin-${vy}`}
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
                key={`pzxmaj-${vx}`}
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
                key={`pzymaj-${vy}`}
                x1={PAD_L}
                y1={yOf(vy)}
                x2={PAD_L + SPAN}
                y2={yOf(vy)}
                stroke={vy === 0 ? GRAPH_PAPER.axis : GRAPH_PAPER.major}
                strokeWidth={vy === 0 ? 1.25 : 0.9}
              />
            ))}

            {/* Polar s-grid: constant-wn circles & constant-zeta rays */}
            {showSGrid && (
              <g>
                {wnCircles.map((r) => (
                  <g key={`wn-${r}`}>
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
                  const rayR = Math.abs(reMin) * 0.88;
                  const len = bound * 2;
                  const dx = -len * Math.cos(theta);
                  const dy = len * Math.sin(theta);
                  const lx = xOf(-rayR * Math.cos(theta));
                  const ly = yOf(rayR * Math.sin(theta));
                  return (
                    <g key={`zray-${zeta}`}>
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

            {/* Zeros (sage circles) */}
            {zeros.map((z, i) => (
              <g
                key={`z-${i}`}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredLabel(fmtComplex(z, 'Zero'))}
                onMouseLeave={() => setHoveredLabel(null)}
              >
                <circle
                  cx={xOf(z.re)}
                  cy={yOf(z.im)}
                  r={5.5}
                  fill="#F8F7F2"
                  stroke="#4A7C59"
                  strokeWidth={2}
                />
              </g>
            ))}

            {/* Poles (crimson X) */}
            {poles.map((p, i) => {
              const px = xOf(p.re);
              const py = yOf(p.im);
              return (
                <g
                  key={`p-${i}`}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredLabel(fmtComplex(p, 'Pole'))}
                  onMouseLeave={() => setHoveredLabel(null)}
                >
                  <circle cx={px} cy={py} r={9} fill="transparent" />
                  <line x1={px - 5} y1={py - 5} x2={px + 5} y2={py + 5} stroke="#B83A3A" strokeWidth={2.1} />
                  <line x1={px - 5} y1={py + 5} x2={px + 5} y2={py - 5} stroke="#B83A3A" strokeWidth={2.1} />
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
            <g key={`pzx-${vx}`}>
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
            <g key={`pzy-${vy}`}>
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

        <div className="mt-1 min-h-[18px] truncate px-2 font-code text-[11px] text-[#6E6B63]">
          {hoveredLabel ?? 'Hover any pole (×) or zero (○) for ωₙ and ζ'}
        </div>
      </div>
    </div>
  );
}
