import { useState } from 'react';

export interface ComplexPoint {
  re: number;
  im: number;
}

interface PoleZeroPlotProps {
  poles: ComplexPoint[];
  zeros: ComplexPoint[];
}

const SIZE = 360;
const PAD = 38;

export function PoleZeroPlot({ poles, zeros }: PoleZeroPlotProps) {
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);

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

  const span = SIZE - 2 * PAD;
  const xOf = (re: number) => PAD + ((re - reMin) / (reMax - reMin)) * span;
  const yOf = (im: number) => PAD + (1 - (im - imMin) / (imMax - imMin)) * span;
  const rScale = span / (reMax - reMin);

  const imagAxisX = xOf(0);
  const realAxisY = yOf(0);

  const fmtComplex = (pt: ComplexPoint, kind: string) => {
    const wn = Math.hypot(pt.re, pt.im);
    const zeta = wn > 1e-9 ? -pt.re / wn : 0;
    const sign = pt.im >= 0 ? '+' : '-';
    return `${kind}: ${pt.re.toFixed(3)} ${sign} ${Math.abs(pt.im).toFixed(3)}j (ωₙ=${wn.toFixed(2)}, ζ=${zeta.toFixed(3)})`;
  };

  return (
    <div className="rounded-lg border border-[#D8D5CC] bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8D5CC] bg-[#EFECE4]/60 px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="font-exam text-sm font-semibold text-[#1A1A1A]">
            Pole-Zero Map
          </span>
          <span className="text-xs text-[#6E6B63]">Complex s-plane</span>
        </div>
        <div className="flex items-center gap-3 font-code text-[11px]">
          <span className="text-[#B83A3A]">× Poles ({poles.length})</span>
          <span className="text-[#4A7C59]">○ Zeros ({zeros.length})</span>
        </div>
      </div>

      <div className="p-2">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full max-w-[380px] mx-auto h-auto select-none">
          <defs>
            <clipPath id="pz-clip">
              <rect x={PAD} y={PAD} width={span} height={span} />
            </clipPath>
          </defs>

          <g clipPath="url(#pz-clip)">
            {/* Subtle RHP instability shading */}
            {imagAxisX < SIZE - PAD && (
              <rect
                x={imagAxisX}
                y={PAD}
                width={SIZE - PAD - imagAxisX}
                height={span}
                fill="#B83A3A"
                fillOpacity={0.05}
              />
            )}

            {/* Constant-wn circles */}
            {[1, 2, 3, 4, 5, 6].map((r) => (
              <circle
                key={`wn-${r}`}
                cx={imagAxisX}
                cy={realAxisY}
                r={r * rScale}
                fill="none"
                stroke="#EFECE4"
                strokeDasharray="2 3"
              />
            ))}

            {/* Constant damping ratio rays zeta = 0.2, 0.5, 0.707 */}
            {[0.2, 0.5, 0.707].map((zeta) => {
              const theta = Math.acos(zeta);
              const len = bound * 2;
              const dx = -len * Math.cos(theta);
              const dy = len * Math.sin(theta);
              return (
                <g key={`zray-${zeta}`} stroke="#EFECE4" strokeWidth={0.9}>
                  <line x1={imagAxisX} y1={realAxisY} x2={xOf(dx)} y2={yOf(dy)} />
                  <line x1={imagAxisX} y1={realAxisY} x2={xOf(dx)} y2={yOf(-dy)} />
                </g>
              );
            })}

            {/* Real & Imaginary axes */}
            <line x1={PAD} y1={realAxisY} x2={SIZE - PAD} y2={realAxisY} stroke="#9B978C" strokeWidth={1.1} />
            <line x1={imagAxisX} y1={PAD} x2={imagAxisX} y2={SIZE - PAD} stroke="#9B978C" strokeWidth={1.1} />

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

          <rect x={PAD} y={PAD} width={span} height={span} fill="none" stroke="#C2BEB2" strokeWidth={1} />
          <text x={SIZE / 2} y={SIZE - 12} textAnchor="middle" className="fill-[#6E6B63] font-ui text-[10.5px]">
            Real Axis σ (s⁻¹)
          </text>
          <text
            x={13}
            y={SIZE / 2}
            transform={`rotate(-90 13 ${SIZE / 2})`}
            textAnchor="middle"
            className="fill-[#6E6B63] font-ui text-[10.5px]"
          >
            Imaginary Axis jω (rad/s)
          </text>
        </svg>

        <div className="mt-1 px-2 font-code text-[11px] text-[#6E6B63] truncate min-h-[18px]">
          {hoveredLabel ?? 'Hover any pole (×) or zero (○) for ωₙ and ζ'}
        </div>
      </div>
    </div>
  );
}
