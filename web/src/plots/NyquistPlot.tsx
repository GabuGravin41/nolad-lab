import { useMemo, useState } from 'react';
import type { FreqPoint } from './BodePlot';

interface NyquistPlotProps {
  points: FreqPoint[];
}

const SIZE = 360;
const PAD = 38;

export function NyquistPlot({ points }: NyquistPlotProps) {
  const [zoomCritical, setZoomCritical] = useState(false);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const { minX, maxX, minY, maxY, posPath, negPath } = useMemo(() => {
    if (zoomCritical) {
      const mMinX = -2.2;
      const mMaxX = 1.2;
      const mMinY = -1.7;
      const mMaxY = 1.7;
      const span = SIZE - 2 * PAD;
      const xOf = (re: number) => PAD + ((re - mMinX) / (mMaxX - mMinX)) * span;
      const yOf = (im: number) => PAD + (1 - (im - mMinY) / (mMaxY - mMinY)) * span;

      const p1 = points
        .map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(p.re).toFixed(2)},${yOf(p.im).toFixed(2)}`)
        .join(' ');
      const p2 = points
        .map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(p.re).toFixed(2)},${yOf(-p.im).toFixed(2)}`)
        .join(' ');
      return { minX: mMinX, maxX: mMaxX, minY: mMinY, maxY: mMaxY, posPath: p1, negPath: p2 };
    }

    let maxAbs = 1.25;
    for (const p of points) {
      const a = Math.max(Math.abs(p.re), Math.abs(p.im));
      if (Number.isFinite(a) && a < 80) {
        maxAbs = Math.max(maxAbs, a * 1.15);
      }
    }
    maxAbs = Math.min(maxAbs, 12);

    const mMinX = Math.min(-1.35, -maxAbs * 0.9);
    const mMaxX = maxAbs;
    const halfSpan = Math.max(maxAbs, (mMaxX - mMinX) * 0.5);
    const midX = (mMinX + mMaxX) * 0.5;
    const fMinX = midX - halfSpan;
    const fMaxX = midX + halfSpan;
    const fMinY = -halfSpan;
    const fMaxY = halfSpan;

    const span = SIZE - 2 * PAD;
    const xOf = (re: number) => PAD + ((re - fMinX) / (fMaxX - fMinX)) * span;
    const yOf = (im: number) => PAD + (1 - (im - fMinY) / (fMaxY - fMinY)) * span;

    const p1 = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(p.re).toFixed(2)},${yOf(p.im).toFixed(2)}`)
      .join(' ');
    const p2 = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(p.re).toFixed(2)},${yOf(-p.im).toFixed(2)}`)
      .join(' ');

    return {
      minX: fMinX,
      maxX: fMaxX,
      minY: fMinY,
      maxY: fMaxY,
      posPath: p1,
      negPath: p2,
    };
  }, [points, zoomCritical]);

  const span = SIZE - 2 * PAD;
  const xOf = (re: number) => PAD + ((re - minX) / (maxX - minX)) * span;
  const yOf = (im: number) => PAD + (1 - (im - minY) / (maxY - minY)) * span;
  const unitR = (1 / (maxX - minX)) * span;

  const hovered = hoverIdx !== null ? points[hoverIdx] ?? null : null;

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (points.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * SIZE;
    const sy = ((e.clientY - rect.top) / rect.height) * SIZE;

    let bestI = 0;
    let bestDist = Infinity;
    for (let i = 0; i < points.length; i++) {
      const dx = xOf(points[i].re) - sx;
      const dy = yOf(points[i].im) - sy;
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        bestDist = d;
        bestI = i;
      }
    }
    setHoverIdx(bestDist < 900 ? bestI : null);
  };

  return (
    <div className="rounded-lg border border-[#D8D5CC] bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8D5CC] bg-[#EFECE4]/60 px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="font-exam text-sm font-semibold text-[#1A1A1A]">
            Nyquist Plot
          </span>
          <span className="text-xs text-[#6E6B63]">Complex G(jω)</span>
        </div>
        <button
          type="button"
          onClick={() => setZoomCritical((z) => !z)}
          className={`rounded border px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
            zoomCritical
              ? 'border-[#B83A3A] bg-[#F4DFDD] text-[#B83A3A]'
              : 'border-[#D8D5CC] bg-white text-[#1A1A1A] hover:border-[#1A1A1A]'
          }`}
        >
          {zoomCritical ? 'Full View' : 'Zoom (-1, 0)'}
        </button>
      </div>

      <div className="p-2">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="w-full max-w-[380px] mx-auto h-auto select-none"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <clipPath id="nyq-clip">
              <rect x={PAD} y={PAD} width={span} height={span} />
            </clipPath>
          </defs>

          {/* Axes */}
          <line x1={PAD} y1={yOf(0)} x2={SIZE - PAD} y2={yOf(0)} stroke="#D8D5CC" strokeWidth={1.1} />
          <line x1={xOf(0)} y1={PAD} x2={xOf(0)} y2={SIZE - PAD} stroke="#D8D5CC" strokeWidth={1.1} />

          {/* Unit circle reference */}
          <circle
            cx={xOf(0)}
            cy={yOf(0)}
            r={unitR}
            fill="none"
            stroke="#D8D5CC"
            strokeDasharray="3 3"
            clipPath="url(#nyq-clip)"
          />

          {/* (-1, 0) Critical point */}
          <g clipPath="url(#nyq-clip)">
            <line
              x1={xOf(-1) - 5}
              y1={yOf(0) - 5}
              x2={xOf(-1) + 5}
              y2={yOf(0) + 5}
              stroke="#B83A3A"
              strokeWidth={1.7}
            />
            <line
              x1={xOf(-1) - 5}
              y1={yOf(0) + 5}
              x2={xOf(-1) + 5}
              y2={yOf(0) - 5}
              stroke="#B83A3A"
              strokeWidth={1.7}
            />
            <text
              x={xOf(-1) - 6}
              y={yOf(0) - 8}
              textAnchor="end"
              className="fill-[#B83A3A] font-code text-[10px]"
            >
              (-1, 0)
            </text>

            {/* Conjugate -w mirror */}
            <path d={negPath} fill="none" stroke="#9B978C" strokeWidth={1.2} strokeDasharray="4 3" />
            {/* +w contour */}
            <path d={posPath} fill="none" stroke="#3B6E8C" strokeWidth={2} />

            {hovered && (
              <circle
                cx={xOf(hovered.re)}
                cy={yOf(hovered.im)}
                r={4}
                fill="#B83A3A"
                stroke="#FFFFFF"
                strokeWidth={1.2}
              />
            )}
          </g>

          <rect x={PAD} y={PAD} width={span} height={span} fill="none" stroke="#C2BEB2" strokeWidth={1} />

          <text x={SIZE / 2} y={SIZE - 12} textAnchor="middle" className="fill-[#6E6B63] font-ui text-[10.5px]">
            Re(G)
          </text>
          <text
            x={13}
            y={SIZE / 2}
            transform={`rotate(-90 13 ${SIZE / 2})`}
            textAnchor="middle"
            className="fill-[#6E6B63] font-ui text-[10.5px]"
          >
            Im(G)
          </text>
        </svg>

        <div className="mt-1 flex items-center justify-between px-2 font-code text-[11px] text-[#6E6B63]">
          <span>Solid: ω &gt; 0 · Dashed: ω &lt; 0</span>
          {hovered && (
            <span className="text-[#1A1A1A] tabular-nums">
              ω={hovered.w.toFixed(2)} ({hovered.re.toFixed(2)} {hovered.im >= 0 ? '+' : ''}
              {hovered.im.toFixed(2)}j)
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
