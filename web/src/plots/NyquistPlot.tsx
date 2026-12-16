import { useMemo, useState } from 'react';
import type { FreqPoint } from './BodePlot';
import { GRAPH_PAPER, computeLinearGrid, formatTick } from './gridUtils';

interface NyquistPlotProps {
  points: FreqPoint[];
}

const W = 390;
const H = 382;
const PAD_L = 46;
const PAD_R = 16;
const PAD_T = 16;
const PAD_B = 40;
const SPAN = Math.min(W - PAD_L - PAD_R, H - PAD_T - PAD_B); // 326px square plot area

export function NyquistPlot({ points }: NyquistPlotProps) {
  const [zoomCritical, setZoomCritical] = useState(false);
  const [showMCircles, setShowMCircles] = useState(true);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const { minX, maxX, minY, maxY, posPath, negPath } = useMemo(() => {
    if (zoomCritical) {
      const mMinX = -2.2;
      const mMaxX = 1.2;
      const mMinY = -1.7;
      const mMaxY = 1.7;
      const xOf = (re: number) => PAD_L + ((re - mMinX) / (mMaxX - mMinX)) * SPAN;
      const yOf = (im: number) => PAD_T + (1 - (im - mMinY) / (mMaxY - mMinY)) * SPAN;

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

    const xOf = (re: number) => PAD_L + ((re - fMinX) / (fMaxX - fMinX)) * SPAN;
    const yOf = (im: number) => PAD_T + (1 - (im - fMinY) / (fMaxY - fMinY)) * SPAN;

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

  const xOf = (re: number) => PAD_L + ((re - minX) / (maxX - minX)) * SPAN;
  const yOf = (im: number) => PAD_T + (1 - (im - minY) / (maxY - minY)) * SPAN;
  const pxPerUnit = SPAN / (maxX - minX);

  const xGrid = useMemo(() => computeLinearGrid(minX, maxX, 5, 4), [minX, maxX]);
  const yGrid = useMemo(() => computeLinearGrid(minY, maxY, 5, 4), [minY, maxY]);

  // Compute 2-3 directional arrowheads along +w contour indicating increasing frequency
  const arrowHeads = useMemo(() => {
    const arrows: { cx: number; cy: number; angleDeg: number }[] = [];
    if (points.length < 4) return arrows;
    let distSinceLast = 24;
    for (let i = 1; i < points.length - 1 && arrows.length < 3; i++) {
      const p0 = points[i - 1];
      const p1 = points[i];
      if (!Number.isFinite(p0.re) || !Number.isFinite(p1.re)) continue;
      if (p1.re < minX || p1.re > maxX || p1.im < minY || p1.im > maxY) continue;
      const x0 = xOf(p0.re);
      const y0 = yOf(p0.im);
      const x1 = xOf(p1.re);
      const y1 = yOf(p1.im);
      const seg = Math.hypot(x1 - x0, y1 - y0);
      distSinceLast += seg;
      if (distSinceLast >= 68 && seg > 1.2) {
        const angleDeg = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
        arrows.push({ cx: x1, cy: y1, angleDeg });
        distSinceLast = 0;
      }
    }
    return arrows;
  }, [points, minX, maxX, minY, maxY]);

  const hovered = hoverIdx !== null ? points[hoverIdx] ?? null : null;

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (points.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * W;
    const sy = ((e.clientY - rect.top) / rect.height) * H;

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
    <div className="overflow-hidden rounded-lg border border-[#D8D5CC] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8D5CC] bg-[#EFECE4]/60 px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="font-exam text-sm font-semibold text-[#1A1A1A]">
            Nyquist Plot
          </span>
          <span className="text-xs text-[#6E6B63]">Complex G(jω)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowMCircles((v) => !v)}
            className={`cursor-pointer rounded border px-2 py-0.5 text-[11px] font-medium transition-colors ${
              showMCircles
                ? 'border-[#4A7C59] bg-[#E2ECE5] text-[#4A7C59]'
                : 'border-[#D8D5CC] bg-white text-[#6E6B63] hover:border-[#1A1A1A]'
            }`}
          >
            M-Circles
          </button>
          <button
            type="button"
            onClick={() => setZoomCritical((z) => !z)}
            className={`cursor-pointer rounded border px-2 py-0.5 text-[11px] font-medium transition-colors ${
              zoomCritical
                ? 'border-[#B83A3A] bg-[#F4DFDD] text-[#B83A3A]'
                : 'border-[#D8D5CC] bg-white text-[#1A1A1A] hover:border-[#1A1A1A]'
            }`}
          >
            {zoomCritical ? 'Full View' : 'Zoom (-1, 0)'}
          </button>
        </div>
      </div>

      <div className="p-2">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="mx-auto h-auto w-full max-w-[400px] select-none"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <clipPath id="nyq-clip">
              <rect x={PAD_L} y={PAD_T} width={SPAN} height={SPAN} />
            </clipPath>
          </defs>

          {/* Drafting paper fill */}
          <rect x={PAD_L} y={PAD_T} width={SPAN} height={SPAN} fill={GRAPH_PAPER.bg} />

          {/* Cartesian Minor & Major Gridlines */}
          <g clipPath="url(#nyq-clip)">
            {xGrid.minor.map((vx) => (
              <line
                key={`nxmin-${vx}`}
                x1={xOf(vx)}
                y1={PAD_T}
                x2={xOf(vx)}
                y2={PAD_T + SPAN}
                stroke={GRAPH_PAPER.minor}
                strokeWidth={0.7}
              />
            ))}
            {yGrid.minor.map((vy) => (
              <line
                key={`nymin-${vy}`}
                x1={PAD_L}
                y1={yOf(vy)}
                x2={PAD_L + SPAN}
                y2={yOf(vy)}
                stroke={GRAPH_PAPER.minor}
                strokeWidth={0.7}
              />
            ))}
            {xGrid.major.map((vx) => (
              <line
                key={`nxmaj-${vx}`}
                x1={xOf(vx)}
                y1={PAD_T}
                x2={xOf(vx)}
                y2={PAD_T + SPAN}
                stroke={vx === 0 ? GRAPH_PAPER.axis : GRAPH_PAPER.major}
                strokeWidth={vx === 0 ? 1.25 : 0.95}
              />
            ))}
            {yGrid.major.map((vy) => (
              <line
                key={`nymaj-${vy}`}
                x1={PAD_L}
                y1={yOf(vy)}
                x2={PAD_L + SPAN}
                y2={yOf(vy)}
                stroke={vy === 0 ? GRAPH_PAPER.axis : GRAPH_PAPER.major}
                strokeWidth={vy === 0 ? 1.25 : 0.95}
              />
            ))}

            {/* Constant-M circles (closed-loop magnitude contours) */}
            {showMCircles && (
              <g>
                {/* M = 1 (0 dB): Re = -0.5 */}
                <line
                  x1={xOf(-0.5)}
                  y1={PAD_T}
                  x2={xOf(-0.5)}
                  y2={PAD_T + SPAN}
                  stroke="#4A7C59"
                  strokeOpacity={0.45}
                  strokeWidth={0.95}
                  strokeDasharray="3 3"
                />
                <text
                  x={xOf(-0.5) + 3}
                  y={PAD_T + 12}
                  className="fill-[#4A7C59] font-code text-[8.5px]"
                >
                  0dB
                </text>

                {/* M = sqrt(2) (+3 dB): center (-2, 0), r = sqrt(2) */}
                <circle
                  cx={xOf(-2.0)}
                  cy={yOf(0)}
                  r={Math.SQRT2 * pxPerUnit}
                  fill="none"
                  stroke="#4A7C59"
                  strokeOpacity={0.42}
                  strokeWidth={0.9}
                  strokeDasharray="3 3"
                />
                {/* M = 2 (+6 dB): center (-4/3, 0), r = 2/3 */}
                <circle
                  cx={xOf(-4 / 3)}
                  cy={yOf(0)}
                  r={(2 / 3) * pxPerUnit}
                  fill="none"
                  stroke="#4A7C59"
                  strokeOpacity={0.55}
                  strokeWidth={0.95}
                  strokeDasharray="3 2"
                />
                <text
                  x={xOf(-4 / 3)}
                  y={yOf(2 / 3) - 3}
                  textAnchor="middle"
                  className="fill-[#4A7C59] font-code text-[8.5px]"
                >
                  +6dB
                </text>
                {/* M = 1/sqrt(2) (-3 dB): center (+1, 0), r = sqrt(2) */}
                <circle
                  cx={xOf(1.0)}
                  cy={yOf(0)}
                  r={Math.SQRT2 * pxPerUnit}
                  fill="none"
                  stroke="#9B978C"
                  strokeOpacity={0.45}
                  strokeWidth={0.85}
                  strokeDasharray="2 3"
                />
                {xOf(-2.0) > PAD_L + 10 && yOf(Math.SQRT2) > PAD_T + 10 && (
                  <text
                    x={xOf(-2.0) + 12}
                    y={yOf(Math.SQRT2 * 0.95) - 2}
                    className="fill-[#4A7C59] font-code text-[8.5px]"
                  >
                    +3dB
                  </text>
                )}
              </g>
            )}

            {/* Unit circle |G| = 1 */}
            <circle
              cx={xOf(0)}
              cy={yOf(0)}
              r={pxPerUnit}
              fill="none"
              stroke="#9B978C"
              strokeWidth={1.05}
              strokeDasharray="4 3"
            />
            {yOf(1) > PAD_T + 14 && (
              <text
                x={xOf(0.72)}
                y={yOf(0.72) - 4}
                className="fill-[#6E6B63] font-code text-[8.5px]"
              >
                |G|=1
              </text>
            )}

            {/* (-1, 0) Critical point */}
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
              y={yOf(0) - 7}
              textAnchor="end"
              className="fill-[#B83A3A] font-code text-[9.5px]"
            >
              (-1, 0)
            </text>

            {/* Conjugate -w mirror & +w contour */}
            <path d={negPath} fill="none" stroke="#9B978C" strokeWidth={1.15} strokeDasharray="4 3" />
            <path d={posPath} fill="none" stroke="#3B6E8C" strokeWidth={2.0} />

            {/* Increasing-w directional arrowheads */}
            {arrowHeads.map((arr, idx) => (
              <polygon
                key={`nyq-arr-${idx}`}
                points="-5,-3.2 4.5,0 -5,3.2"
                fill="#3B6E8C"
                transform={`translate(${arr.cx.toFixed(2)},${arr.cy.toFixed(2)}) rotate(${arr.angleDeg.toFixed(1)})`}
              />
            ))}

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

          {/* Outer border & tick notches */}
          <rect
            x={PAD_L}
            y={PAD_T}
            width={SPAN}
            height={SPAN}
            fill="none"
            stroke={GRAPH_PAPER.frame}
            strokeWidth={1.1}
          />

          {xGrid.major.map((vx) => {
            const px = xOf(vx);
            return (
              <g key={`nxt-${vx}`}>
                <line
                  x1={px}
                  y1={PAD_T + SPAN}
                  x2={px}
                  y2={PAD_T + SPAN + 4}
                  stroke={GRAPH_PAPER.frame}
                  strokeWidth={1}
                />
                <text
                  x={px}
                  y={PAD_T + SPAN + 14}
                  textAnchor="middle"
                  className="fill-[#6E6B63] font-code text-[9.5px]"
                >
                  {formatTick(vx, xGrid.step)}
                </text>
              </g>
            );
          })}

          {yGrid.major.map((vy) => {
            const py = yOf(vy);
            return (
              <g key={`nyt-${vy}`}>
                <line
                  x1={PAD_L - 4}
                  y1={py}
                  x2={PAD_L}
                  y2={py}
                  stroke={GRAPH_PAPER.frame}
                  strokeWidth={1}
                />
                <text
                  x={PAD_L - 7}
                  y={py + 3}
                  textAnchor="end"
                  className="fill-[#6E6B63] font-code text-[9.5px]"
                >
                  {formatTick(vy, yGrid.step)}
                </text>
              </g>
            );
          })}

          <text
            x={PAD_L + SPAN * 0.5}
            y={H - 8}
            textAnchor="middle"
            className="fill-[#1A1A1A] font-ui text-[10.5px] font-medium"
          >
            Re(G)
          </text>
          <text
            x={13}
            y={PAD_T + SPAN * 0.5}
            transform={`rotate(-90 13 ${PAD_T + SPAN * 0.5})`}
            textAnchor="middle"
            className="fill-[#1A1A1A] font-ui text-[10.5px] font-medium"
          >
            Im(G)
          </text>
        </svg>

        <div className="mt-1 flex items-center justify-between px-2 font-code text-[11px] text-[#6E6B63]">
          <span>Solid (+▶): ω &gt; 0 · Dashed: ω &lt; 0</span>
          {hovered && (
            <span className="tabular-nums text-[#1A1A1A]">
              ω={hovered.w.toFixed(2)} ({hovered.re.toFixed(2)} {hovered.im >= 0 ? '+' : ''}
              {hovered.im.toFixed(2)}j)
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
