import { useMemo, useState } from 'react';
import { GRAPH_PAPER, computeLinearGrid, formatTick } from './gridUtils';

interface StepPoint {
  t: number;
  y: number;
}

interface StepResponsePlotProps {
  points: StepPoint[];
  dcVal: number;
  peakVal: number;
  overshootPct: number;
  settlingTime: number;
}

const W = 620;
const H = 236;
const PAD = { left: 54, right: 20, top: 18, bottom: 36 };

export function StepResponsePlot({
  points,
  dcVal,
  peakVal,
  overshootPct,
  settlingTime,
}: StepResponsePlotProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;

  const tMax = points.length > 0 ? points[points.length - 1].t : 10;

  const { yMin, yMax, tGrid, yGrid, path, peakPoint } = useMemo(() => {
    let rawMin = 0;
    let rawMax = Math.max(Number.isFinite(dcVal) ? dcVal * 1.25 : 1.0, 0.1);
    let maxPt: StepPoint | null = null;

    for (const p of points) {
      if (p.y < rawMin) rawMin = p.y;
      if (p.y > rawMax) rawMax = p.y;
      if (!maxPt || p.y > maxPt.y) maxPt = p;
    }

    const span = Math.max(1e-4, rawMax - rawMin);
    const lo = rawMin - span * 0.08;
    const hi = rawMax + span * 0.14;

    const tg = computeLinearGrid(0, tMax, 6, 4);
    const yg = computeLinearGrid(lo, hi, 5, 4);

    const xOf = (t: number) => PAD.left + (t / Math.max(1e-6, tMax)) * plotW;
    const yOf = (y: number) => PAD.top + (1 - (y - lo) / (hi - lo)) * plotH;

    const d = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(p.t).toFixed(2)},${yOf(p.y).toFixed(2)}`)
      .join(' ');

    return {
      yMin: lo,
      yMax: hi,
      tGrid: tg,
      yGrid: yg,
      path: d,
      peakPoint: maxPt,
    };
  }, [points, dcVal, tMax, plotW, plotH]);

  const xOf = (t: number) => PAD.left + (t / Math.max(1e-6, tMax)) * plotW;
  const yOf = (y: number) => PAD.top + (1 - (y - yMin) / (yMax - yMin)) * plotH;

  const hovered = hoverIdx !== null ? points[hoverIdx] ?? null : null;

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (points.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * W;
    const frac = Math.max(0, Math.min(1, (svgX - PAD.left) / plotW));
    const targetT = frac * tMax;
    let bestI = 0;
    let bestDt = Infinity;
    for (let i = 0; i < points.length; i++) {
      const dt = Math.abs(points[i].t - targetT);
      if (dt < bestDt) {
        bestDt = dt;
        bestI = i;
      }
    }
    setHoverIdx(bestI);
  };

  return (
    <div className="overflow-hidden rounded-lg border border-[#D8D5CC] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8D5CC] bg-[#EFECE4]/60 px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="font-exam text-sm font-semibold text-[#1A1A1A]">
            Step Response
          </span>
          {hovered ? (
            <span className="font-code text-[11px] tabular-nums text-[#1A1A1A]">
              t = <strong>{hovered.t.toFixed(2)} s</strong> · y ={' '}
              <strong className="text-[#B83A3A]">{hovered.y.toFixed(3)}</strong>
            </span>
          ) : (
            <span className="text-xs text-[#6E6B63]">Unit step response</span>
          )}
        </div>
        <div className="flex flex-wrap gap-3 font-code text-[11px] text-[#6E6B63]">
          <span>
            y_ss ={' '}
            <strong className="text-[#1A1A1A]">
              {Number.isFinite(dcVal) ? dcVal.toFixed(3) : '—'}
            </strong>
          </span>
          <span>
            Peak ={' '}
            <strong className="text-[#B83A3A]">
              {Number.isFinite(peakVal) ? peakVal.toFixed(3) : '—'}
            </strong>
          </span>
          <span>
            OS ={' '}
            <strong className="text-[#1A1A1A]">
              {Number.isFinite(overshootPct) ? `${overshootPct.toFixed(1)}%` : '—'}
            </strong>
          </span>
          <span>
            Ts(2%) ={' '}
            <strong className="text-[#1A1A1A]">
              {Number.isFinite(settlingTime) ? `${settlingTime.toFixed(2)} s` : '> window'}
            </strong>
          </span>
        </div>
      </div>

      <div className="p-2">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full select-none"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <clipPath id="step-clip">
              <rect x={PAD.left} y={PAD.top} width={plotW} height={plotH} />
            </clipPath>
          </defs>

          {/* Engineering graph paper fill */}
          <rect x={PAD.left} y={PAD.top} width={plotW} height={plotH} fill={GRAPH_PAPER.bg} />

          <g clipPath="url(#step-clip)">
            {/* Minor time & amplitude gridlines */}
            {tGrid.minor.map((tv) => (
              <line
                key={`stmin-${tv}`}
                x1={xOf(tv)}
                y1={PAD.top}
                x2={xOf(tv)}
                y2={H - PAD.bottom}
                stroke={GRAPH_PAPER.minor}
                strokeWidth={0.7}
              />
            ))}
            {yGrid.minor.map((yv) => (
              <line
                key={`symin-${yv}`}
                x1={PAD.left}
                y1={yOf(yv)}
                x2={W - PAD.right}
                y2={yOf(yv)}
                stroke={GRAPH_PAPER.minor}
                strokeWidth={0.7}
              />
            ))}

            {/* Major time & amplitude gridlines */}
            {tGrid.major.map((tv) => (
              <line
                key={`stmaj-${tv}`}
                x1={xOf(tv)}
                y1={PAD.top}
                x2={xOf(tv)}
                y2={H - PAD.bottom}
                stroke={GRAPH_PAPER.major}
                strokeWidth={0.95}
              />
            ))}
            {yGrid.major.map((yv) => (
              <line
                key={`symaj-${yv}`}
                x1={PAD.left}
                y1={yOf(yv)}
                x2={W - PAD.right}
                y2={yOf(yv)}
                stroke={yv === 0 ? GRAPH_PAPER.axis : GRAPH_PAPER.major}
                strokeWidth={yv === 0 ? 1.2 : 0.95}
              />
            ))}

            {/* Steady-state ±2% band */}
            {Number.isFinite(dcVal) && (
              <>
                <rect
                  x={PAD.left}
                  y={yOf(dcVal * 1.02)}
                  width={plotW}
                  height={Math.max(1, Math.abs(yOf(dcVal * 0.98) - yOf(dcVal * 1.02)))}
                  fill="#4A7C59"
                  fillOpacity={0.13}
                />
                <line
                  x1={PAD.left}
                  y1={yOf(dcVal)}
                  x2={W - PAD.right}
                  y2={yOf(dcVal)}
                  stroke="#4A7C59"
                  strokeDasharray="4 3"
                  strokeWidth={1.15}
                />
                <text
                  x={W - PAD.right - 4}
                  y={yOf(dcVal) - 4}
                  textAnchor="end"
                  className="fill-[#4A7C59] font-code text-[9px]"
                >
                  y_ss ±2%
                </text>
              </>
            )}

            {/* Vertical settling time marker */}
            {Number.isFinite(settlingTime) && settlingTime > 0 && settlingTime <= tMax && (
              <g>
                <line
                  x1={xOf(settlingTime)}
                  y1={PAD.top}
                  x2={xOf(settlingTime)}
                  y2={H - PAD.bottom}
                  stroke="#4A7C59"
                  strokeOpacity={0.75}
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
                <text
                  x={xOf(settlingTime) + 3}
                  y={PAD.top + 11}
                  className="fill-[#4A7C59] font-code text-[9px]"
                >
                  t_s
                </text>
              </g>
            )}

            {/* Peak overshoot dot & horizontal guide */}
            {peakPoint &&
              Number.isFinite(overshootPct) &&
              overshootPct > 0.5 &&
              Number.isFinite(peakPoint.y) && (
                <g>
                  <line
                    x1={PAD.left}
                    y1={yOf(peakPoint.y)}
                    x2={xOf(peakPoint.t)}
                    y2={yOf(peakPoint.y)}
                    stroke="#B83A3A"
                    strokeOpacity={0.45}
                    strokeDasharray="2 3"
                  />
                  <circle
                    cx={xOf(peakPoint.t)}
                    cy={yOf(peakPoint.y)}
                    r={3.2}
                    fill="#B83A3A"
                    stroke="#FFFFFF"
                    strokeWidth={1}
                  />
                </g>
              )}

            {/* Step response trajectory */}
            <path d={path} fill="none" stroke="#1A1A1A" strokeWidth={2} />

            {/* Interactive crosshair */}
            {hovered && (
              <g>
                <line
                  x1={xOf(hovered.t)}
                  y1={PAD.top}
                  x2={xOf(hovered.t)}
                  y2={H - PAD.bottom}
                  stroke="#1A1A1A"
                  strokeOpacity={0.35}
                  strokeDasharray="2 2"
                />
                <circle
                  cx={xOf(hovered.t)}
                  cy={yOf(hovered.y)}
                  r={3.5}
                  fill="#B83A3A"
                  stroke="#FFFFFF"
                  strokeWidth={1.2}
                />
              </g>
            )}
          </g>

          {/* Outer frame */}
          <rect
            x={PAD.left}
            y={PAD.top}
            width={plotW}
            height={plotH}
            fill="none"
            stroke={GRAPH_PAPER.frame}
            strokeWidth={1.1}
          />

          {/* Time axis ticks */}
          {tGrid.major.map((tv) => (
            <g key={`stt-${tv}`}>
              <line
                x1={xOf(tv)}
                y1={H - PAD.bottom}
                x2={xOf(tv)}
                y2={H - PAD.bottom + 4}
                stroke={GRAPH_PAPER.frame}
              />
              <text
                x={xOf(tv)}
                y={H - PAD.bottom + 14}
                textAnchor="middle"
                className="fill-[#6E6B63] font-code text-[9.5px]"
              >
                {formatTick(tv, tGrid.step)}s
              </text>
            </g>
          ))}

          {/* Y axis ticks */}
          {yGrid.major.map((yv) => (
            <g key={`syt-${yv}`}>
              <line
                x1={PAD.left - 4}
                y1={yOf(yv)}
                x2={PAD.left}
                y2={yOf(yv)}
                stroke={GRAPH_PAPER.frame}
              />
              <text
                x={PAD.left - 7}
                y={yOf(yv) + 3}
                textAnchor="end"
                className="fill-[#6E6B63] font-code text-[9.5px]"
              >
                {formatTick(yv, yGrid.step)}
              </text>
            </g>
          ))}

          <text
            x={PAD.left + plotW * 0.5}
            y={H - 5}
            textAnchor="middle"
            className="fill-[#1A1A1A] font-ui text-[10.5px] font-medium"
          >
            Time t (s)
          </text>
          <text
            x={14}
            y={PAD.top + plotH * 0.5}
            transform={`rotate(-90 14 ${PAD.top + plotH * 0.5})`}
            textAnchor="middle"
            className="fill-[#1A1A1A] font-ui text-[10.5px] font-medium"
          >
            Response y(t)
          </text>
        </svg>
      </div>
    </div>
  );
}
