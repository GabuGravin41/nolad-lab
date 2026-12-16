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
const H = 220;
const PAD = { left: 52, right: 20, top: 20, bottom: 32 };

export function StepResponsePlot({
  points,
  dcVal,
  peakVal,
  overshootPct,
  settlingTime,
}: StepResponsePlotProps) {
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;

  const tMax = points.length > 0 ? points[points.length - 1].t : 10;
  let yMin = 0;
  let yMax = Math.max(dcVal * 1.3, 0.1);
  for (const p of points) {
    if (p.y < yMin) yMin = p.y;
    if (p.y > yMax) yMax = p.y;
  }
  const ySpan = Math.max(1e-4, yMax - yMin);
  yMin -= ySpan * 0.08;
  yMax += ySpan * 0.12;

  const xOf = (t: number) => PAD.left + (t / Math.max(1e-6, tMax)) * plotW;
  const yOf = (y: number) => PAD.top + (1 - (y - yMin) / (yMax - yMin)) * plotH;

  const path = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(p.t).toFixed(2)},${yOf(p.y).toFixed(2)}`)
    .join(' ');

  return (
    <div className="rounded-lg border border-[#D8D5CC] bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8D5CC] bg-[#EFECE4]/60 px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="font-exam text-sm font-semibold text-[#1A1A1A]">
            Step Response
          </span>
          <span className="text-xs text-[#6E6B63]">Unit step u(t) = K · 1(t)</span>
        </div>
        <div className="flex flex-wrap gap-3 font-code text-[11px] text-[#6E6B63]">
          <span>
            y_ss = <strong className="text-[#1A1A1A]">{Number.isFinite(dcVal) ? dcVal.toFixed(3) : '—'}</strong>
          </span>
          <span>
            Peak = <strong className="text-[#B83A3A]">{Number.isFinite(peakVal) ? peakVal.toFixed(3) : '—'}</strong>
          </span>
          <span>
            OS = <strong className="text-[#1A1A1A]">{Number.isFinite(overshootPct) ? `${overshootPct.toFixed(1)}%` : '—'}</strong>
          </span>
          <span>
            Ts(2%) = <strong className="text-[#1A1A1A]">{Number.isFinite(settlingTime) ? `${settlingTime.toFixed(2)} s` : '> window'}</strong>
          </span>
        </div>
      </div>

      <div className="p-2">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none">
          {/* Steady-state & 2% band */}
          {Number.isFinite(dcVal) && (
            <>
              <rect
                x={PAD.left}
                y={yOf(dcVal * 1.02)}
                width={plotW}
                height={Math.max(1, Math.abs(yOf(dcVal * 0.98) - yOf(dcVal * 1.02)))}
                fill="#4A7C59"
                fillOpacity={0.12}
              />
              <line
                x1={PAD.left}
                y1={yOf(dcVal)}
                x2={W - PAD.right}
                y2={yOf(dcVal)}
                stroke="#4A7C59"
                strokeDasharray="4 3"
                strokeWidth={1.1}
              />
            </>
          )}

          {/* Zero axis */}
          <line x1={PAD.left} y1={yOf(0)} x2={W - PAD.right} y2={yOf(0)} stroke="#D8D5CC" strokeWidth={1} />

          {/* Time ticks */}
          {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
            const tVal = frac * tMax;
            return (
              <g key={`t-${frac}`}>
                <line
                  x1={xOf(tVal)}
                  y1={PAD.top}
                  x2={xOf(tVal)}
                  y2={H - PAD.bottom}
                  stroke="#EFECE4"
                />
                <text
                  x={xOf(tVal)}
                  y={H - 12}
                  textAnchor="middle"
                  className="fill-[#6E6B63] font-code text-[10px]"
                >
                  {tVal.toFixed(1)}s
                </text>
              </g>
            );
          })}

          {/* Y axis labels */}
          {[yMin, dcVal, yMax].map((val, idx) =>
            Number.isFinite(val) ? (
              <text
                key={`yv-${idx}`}
                x={PAD.left - 6}
                y={yOf(val) + 3.5}
                textAnchor="end"
                className="fill-[#6E6B63] font-code text-[10px]"
              >
                {val.toFixed(2)}
              </text>
            ) : null,
          )}

          <rect x={PAD.left} y={PAD.top} width={plotW} height={plotH} fill="none" stroke="#C2BEB2" strokeWidth={1} />
          <path d={path} fill="none" stroke="#1A1A1A" strokeWidth={2} />
        </svg>
      </div>
    </div>
  );
}
