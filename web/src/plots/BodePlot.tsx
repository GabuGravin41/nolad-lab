import { useMemo, useState } from 'react';
import { GRAPH_PAPER } from './gridUtils';

export interface FreqPoint {
  w: number;
  magDb: number;
  phaseDeg: number;
  re: number;
  im: number;
}

interface BodePlotProps {
  points: FreqPoint[];
  wnList: number[];
  zeroFreq: number | null;
}

const W = 620;
const H_MAG = 204;
const H_PHASE = 186;
const PAD = { left: 54, right: 20, top: 18, bottom: 32 };

export function BodePlot({ points, wnList, zeroFreq }: BodePlotProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const { wMin, wMax, magMin, magMax, phaseMin, phaseMax, magPath, phasePath } = useMemo(() => {
    if (points.length === 0) {
      return {
        wMin: 0.1,
        wMax: 100,
        magMin: -60,
        magMax: 20,
        phaseMin: -270,
        phaseMax: 0,
        magPath: '',
        phasePath: '',
      };
    }

    const w0 = points[0].w;
    const w1 = points[points.length - 1].w;
    const log0 = Math.log10(w0);
    const log1 = Math.log10(w1);

    let rawMagMin = Infinity;
    let rawMagMax = -Infinity;
    let rawPhMin = Infinity;
    let rawPhMax = -Infinity;

    for (const p of points) {
      if (p.magDb < rawMagMin) rawMagMin = p.magDb;
      if (p.magDb > rawMagMax) rawMagMax = p.magDb;
      if (p.phaseDeg < rawPhMin) rawPhMin = p.phaseDeg;
      if (p.phaseDeg > rawPhMax) rawPhMax = p.phaseDeg;
    }

    const mMin = Math.floor(Math.max(-100, rawMagMin - 6) / 10) * 10;
    const mMax = Math.ceil(Math.min(80, rawMagMax + 6) / 10) * 10;
    const pMin = Math.floor(Math.min(-180, rawPhMin - 10) / 45) * 45;
    const pMax = Math.ceil(Math.max(0, rawPhMax + 10) / 45) * 45;

    const plotW = W - PAD.left - PAD.right;
    const plotHMag = H_MAG - PAD.top - 12;
    const plotHPh = H_PHASE - 12 - PAD.bottom;

    const xOf = (w: number) =>
      PAD.left + ((Math.log10(w) - log0) / Math.max(1e-9, log1 - log0)) * plotW;
    const yMag = (db: number) =>
      PAD.top +
      (1 - (Math.max(mMin, Math.min(mMax, db)) - mMin) / Math.max(1e-9, mMax - mMin)) * plotHMag;
    const yPh = (deg: number) =>
      12 + (1 - (deg - pMin) / Math.max(1e-9, pMax - pMin)) * plotHPh;

    const mp = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(p.w).toFixed(2)},${yMag(p.magDb).toFixed(2)}`)
      .join(' ');
    const pp = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(p.w).toFixed(2)},${yPh(p.phaseDeg).toFixed(2)}`)
      .join(' ');

    return {
      wMin: w0,
      wMax: w1,
      magMin: mMin,
      magMax: mMax,
      phaseMin: pMin,
      phaseMax: pMax,
      magPath: mp,
      phasePath: pp,
    };
  }, [points]);

  const logMin = Math.log10(wMin);
  const logMax = Math.log10(wMax);
  const plotW = W - PAD.left - PAD.right;
  const plotHMag = H_MAG - PAD.top - 12;
  const plotHPh = H_PHASE - 12 - PAD.bottom;

  const xOf = (w: number) =>
    PAD.left + ((Math.log10(w) - logMin) / Math.max(1e-9, logMax - logMin)) * plotW;
  const yMagOf = (db: number) =>
    PAD.top + (1 - (db - magMin) / Math.max(1e-9, magMax - magMin)) * plotHMag;
  const yPhOf = (deg: number) =>
    12 + (1 - (deg - phaseMin) / Math.max(1e-9, phaseMax - phaseMin)) * plotHPh;

  const decadePx = plotW / Math.max(0.5, logMax - logMin);
  const labelMinorSubTicks = decadePx >= 75;

  const minDec = Math.floor(logMin);
  const maxDec = Math.ceil(logMax);
  const majorFreqs: number[] = [];
  const minorFreqs: { f: number; mult: number }[] = [];
  for (let d = minDec; d <= maxDec; d++) {
    const base = Math.pow(10, d);
    if (base >= wMin * 0.99 && base <= wMax * 1.01) majorFreqs.push(base);
    for (let m = 2; m <= 9; m++) {
      const f = m * base;
      if (f > wMin && f < wMax) minorFreqs.push({ f, mult: m });
    }
  }

  const magTicks: number[] = [];
  const magMinorTicks: number[] = [];
  const magStep = magMax - magMin > 80 ? 20 : 10;
  for (let db = magMin; db <= magMax; db += magStep) {
    magTicks.push(db);
    if (db + magStep * 0.5 < magMax) magMinorTicks.push(db + magStep * 0.5);
  }

  const phaseTicks: number[] = [];
  const phaseMinorTicks: number[] = [];
  const phaseStep = phaseMax - phaseMin > 270 ? 90 : 45;
  for (let deg = phaseMin; deg <= phaseMax; deg += phaseStep) {
    phaseTicks.push(deg);
    if (deg + phaseStep * 0.5 < phaseMax) phaseMinorTicks.push(deg + phaseStep * 0.5);
  }

  const fmtFreq = (f: number) => {
    if (f >= 1) return Number(f.toFixed(2)).toString();
    return Number(f.toPrecision(2)).toString();
  };

  const hovered = hoverIdx !== null ? points[hoverIdx] ?? null : null;

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (points.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * W;
    const frac = Math.max(0, Math.min(1, (svgX - PAD.left) / plotW));
    const idx = Math.round(frac * (points.length - 1));
    setHoverIdx(idx);
  };

  return (
    <div className="overflow-hidden rounded-lg border border-[#D8D5CC] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8D5CC] bg-[#EFECE4]/60 px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="font-exam text-sm font-semibold text-[#1A1A1A]">
            Bode Diagram
          </span>
          <span className="text-xs text-[#6E6B63]">Semi-Log Gain &amp; Phase</span>
        </div>
        {hovered ? (
          <div className="font-code text-[11px] tabular-nums text-[#1A1A1A]">
            ω = <strong>{hovered.w.toFixed(3)}</strong> rad/s · |G| ={' '}
            <strong className="text-[#B83A3A]">{hovered.magDb.toFixed(1)} dB</strong> · ∠G ={' '}
            <strong className="text-[#3B6E8C]">{hovered.phaseDeg.toFixed(1)}°</strong>
          </div>
        ) : (
          <div className="font-code text-[11px] text-[#6E6B63]">Hover curve to inspect</div>
        )}
      </div>

      <div className="p-2">
        <svg
          viewBox={`0 0 ${W} ${H_MAG + H_PHASE}`}
          className="h-auto w-full select-none"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <clipPath id="bode-mag-clip">
              <rect x={PAD.left} y={PAD.top} width={plotW} height={plotHMag} />
            </clipPath>
            <clipPath id="bode-ph-clip">
              <rect x={PAD.left} y={12} width={plotW} height={plotHPh} />
            </clipPath>
          </defs>

          {/* Magnitude panel */}
          <g>
            <rect
              x={PAD.left}
              y={PAD.top}
              width={plotW}
              height={plotHMag}
              fill={GRAPH_PAPER.bg}
            />

            <g clipPath="url(#bode-mag-clip)">
              {minorFreqs.map(({ f }) => (
                <line
                  key={`mmin-${f}`}
                  x1={xOf(f)}
                  y1={PAD.top}
                  x2={xOf(f)}
                  y2={H_MAG - 12}
                  stroke="#E7E3D8"
                  strokeWidth={0.75}
                />
              ))}
              {magMinorTicks.map((db) => (
                <line
                  key={`dbm-${db}`}
                  x1={PAD.left}
                  y1={yMagOf(db)}
                  x2={W - PAD.right}
                  y2={yMagOf(db)}
                  stroke={GRAPH_PAPER.minor}
                  strokeWidth={0.7}
                />
              ))}
              {majorFreqs.map((f) => (
                <line
                  key={`mmaj-${f}`}
                  x1={xOf(f)}
                  y1={PAD.top}
                  x2={xOf(f)}
                  y2={H_MAG - 12}
                  stroke="#CFC9BC"
                  strokeWidth={1.05}
                />
              ))}
              {magTicks.map((db) => (
                <line
                  key={`db-${db}`}
                  x1={PAD.left}
                  y1={yMagOf(db)}
                  x2={W - PAD.right}
                  y2={yMagOf(db)}
                  stroke={db === 0 ? GRAPH_PAPER.axis : GRAPH_PAPER.major}
                  strokeWidth={db === 0 ? 1.15 : 0.9}
                  strokeDasharray={db === 0 ? '4 3' : undefined}
                />
              ))}
              {magMin <= 0 && magMax >= 0 && (
                <text
                  x={W - PAD.right - 4}
                  y={yMagOf(0) - 4}
                  textAnchor="end"
                  className="fill-[#6E6B63] font-code text-[8.5px]"
                >
                  0 dB
                </text>
              )}

              {/* Modal frequency & anti-resonance guides */}
              {wnList.map((wn, i) =>
                wn >= wMin && wn <= wMax ? (
                  <g key={`wn-m-${i}`}>
                    <line
                      x1={xOf(wn)}
                      y1={PAD.top}
                      x2={xOf(wn)}
                      y2={H_MAG - 12}
                      stroke="#B83A3A"
                      strokeOpacity={0.38}
                      strokeDasharray="3 3"
                    />
                    <text
                      x={xOf(wn) + 3}
                      y={PAD.top + 10}
                      className="fill-[#B83A3A] font-code text-[9.5px]"
                    >
                      ω{i + 1}
                    </text>
                  </g>
                ) : null,
              )}
              {zeroFreq && zeroFreq >= wMin && zeroFreq <= wMax && (
                <g>
                  <line
                    x1={xOf(zeroFreq)}
                    y1={PAD.top}
                    x2={xOf(zeroFreq)}
                    y2={H_MAG - 12}
                    stroke="#4A7C59"
                    strokeOpacity={0.55}
                    strokeDasharray="3 3"
                  />
                  <text
                    x={xOf(zeroFreq) + 3}
                    y={PAD.top + 22}
                    className="fill-[#4A7C59] font-code text-[9.5px]"
                  >
                    ω_z
                  </text>
                </g>
              )}

              <path d={magPath} fill="none" stroke="#B83A3A" strokeWidth={2} />
            </g>

            {magTicks.map((db) => (
              <g key={`dbt-${db}`}>
                <line
                  x1={PAD.left - 4}
                  y1={yMagOf(db)}
                  x2={PAD.left}
                  y2={yMagOf(db)}
                  stroke={GRAPH_PAPER.frame}
                />
                <text
                  x={PAD.left - 7}
                  y={yMagOf(db) + 3.2}
                  textAnchor="end"
                  className="fill-[#6E6B63] font-code text-[9.5px]"
                >
                  {db}
                </text>
              </g>
            ))}

            <rect
              x={PAD.left}
              y={PAD.top}
              width={plotW}
              height={plotHMag}
              fill="none"
              stroke={GRAPH_PAPER.frame}
              strokeWidth={1.1}
            />
            <text
              x={14}
              y={PAD.top + plotHMag * 0.5}
              transform={`rotate(-90 14 ${PAD.top + plotHMag * 0.5})`}
              textAnchor="middle"
              className="fill-[#1A1A1A] font-ui text-[11px] font-medium"
            >
              Magnitude (dB)
            </text>
          </g>

          {/* Phase panel */}
          <g transform={`translate(0, ${H_MAG})`}>
            <rect
              x={PAD.left}
              y={12}
              width={plotW}
              height={plotHPh}
              fill={GRAPH_PAPER.bg}
            />

            <g clipPath="url(#bode-ph-clip)">
              {minorFreqs.map(({ f }) => (
                <line
                  key={`pmin-${f}`}
                  x1={xOf(f)}
                  y1={12}
                  x2={xOf(f)}
                  y2={H_PHASE - PAD.bottom}
                  stroke="#E7E3D8"
                  strokeWidth={0.75}
                />
              ))}
              {phaseMinorTicks.map((deg) => (
                <line
                  key={`degm-${deg}`}
                  x1={PAD.left}
                  y1={yPhOf(deg)}
                  x2={W - PAD.right}
                  y2={yPhOf(deg)}
                  stroke={GRAPH_PAPER.minor}
                  strokeWidth={0.7}
                />
              ))}
              {majorFreqs.map((f) => (
                <line
                  key={`pmaj-${f}`}
                  x1={xOf(f)}
                  y1={12}
                  x2={xOf(f)}
                  y2={H_PHASE - PAD.bottom}
                  stroke="#CFC9BC"
                  strokeWidth={1.05}
                />
              ))}
              {phaseTicks.map((deg) => (
                <line
                  key={`deg-${deg}`}
                  x1={PAD.left}
                  y1={yPhOf(deg)}
                  x2={W - PAD.right}
                  y2={yPhOf(deg)}
                  stroke={deg === -180 ? '#B83A3A' : GRAPH_PAPER.major}
                  strokeOpacity={deg === -180 ? 0.6 : 1}
                  strokeWidth={deg === -180 ? 1.15 : 0.9}
                  strokeDasharray={deg === -180 ? '4 3' : undefined}
                />
              ))}
              {phaseMin <= -180 && phaseMax >= -180 && (
                <text
                  x={W - PAD.right - 4}
                  y={yPhOf(-180) - 4}
                  textAnchor="end"
                  className="fill-[#B83A3A] font-code text-[8.5px]"
                >
                  -180°
                </text>
              )}

              {wnList.map((wn, i) =>
                wn >= wMin && wn <= wMax ? (
                  <line
                    key={`wn-p-${i}`}
                    x1={xOf(wn)}
                    y1={12}
                    x2={xOf(wn)}
                    y2={H_PHASE - PAD.bottom}
                    stroke="#B83A3A"
                    strokeOpacity={0.38}
                    strokeDasharray="3 3"
                  />
                ) : null,
              )}

              <path d={phasePath} fill="none" stroke="#3B6E8C" strokeWidth={2} />
            </g>

            {/* Minor x ticks & selective 2, 5 decade labels */}
            {minorFreqs.map(({ f, mult }) => (
              <g key={`pft-${f}`}>
                <line
                  x1={xOf(f)}
                  y1={H_PHASE - PAD.bottom}
                  x2={xOf(f)}
                  y2={H_PHASE - PAD.bottom + 2.5}
                  stroke={GRAPH_PAPER.frame}
                />
                {labelMinorSubTicks && (mult === 2 || mult === 5) && (
                  <text
                    x={xOf(f)}
                    y={H_PHASE - PAD.bottom + 12}
                    textAnchor="middle"
                    className="fill-[#8E897D] font-code text-[8.5px]"
                  >
                    {fmtFreq(f)}
                  </text>
                )}
              </g>
            ))}

            {majorFreqs.map((f) => (
              <g key={`pfm-${f}`}>
                <line
                  x1={xOf(f)}
                  y1={H_PHASE - PAD.bottom}
                  x2={xOf(f)}
                  y2={H_PHASE - PAD.bottom + 4.5}
                  stroke={GRAPH_PAPER.frame}
                />
                <text
                  x={xOf(f)}
                  y={H_PHASE - PAD.bottom + 14}
                  textAnchor="middle"
                  className="fill-[#1A1A1A] font-code text-[9.5px] font-medium"
                >
                  {fmtFreq(f)}
                </text>
              </g>
            ))}

            {phaseTicks.map((deg) => (
              <g key={`degt-${deg}`}>
                <line
                  x1={PAD.left - 4}
                  y1={yPhOf(deg)}
                  x2={PAD.left}
                  y2={yPhOf(deg)}
                  stroke={GRAPH_PAPER.frame}
                />
                <text
                  x={PAD.left - 7}
                  y={yPhOf(deg) + 3.2}
                  textAnchor="end"
                  className="fill-[#6E6B63] font-code text-[9.5px]"
                >
                  {deg}°
                </text>
              </g>
            ))}

            <rect
              x={PAD.left}
              y={12}
              width={plotW}
              height={plotHPh}
              fill="none"
              stroke={GRAPH_PAPER.frame}
              strokeWidth={1.1}
            />
            <text
              x={14}
              y={12 + plotHPh * 0.5}
              transform={`rotate(-90 14 ${12 + plotHPh * 0.5})`}
              textAnchor="middle"
              className="fill-[#1A1A1A] font-ui text-[11px] font-medium"
            >
              Phase (deg)
            </text>
            <text
              x={PAD.left + plotW * 0.5}
              y={H_PHASE - 4}
              textAnchor="middle"
              className="fill-[#1A1A1A] font-ui text-[10.5px] font-medium"
            >
              Frequency ω (rad/s)
            </text>
          </g>

          {/* Interactive crosshair */}
          {hovered && (
            <g>
              <line
                x1={xOf(hovered.w)}
                y1={PAD.top}
                x2={xOf(hovered.w)}
                y2={H_MAG + H_PHASE - PAD.bottom}
                stroke="#1A1A1A"
                strokeOpacity={0.35}
                strokeDasharray="2 2"
              />
              <circle
                cx={xOf(hovered.w)}
                cy={yMagOf(Math.max(magMin, Math.min(magMax, hovered.magDb)))}
                r={3.5}
                fill="#B83A3A"
                stroke="#FFFFFF"
                strokeWidth={1.2}
              />
              <circle
                cx={xOf(hovered.w)}
                cy={H_MAG + yPhOf(hovered.phaseDeg)}
                r={3.5}
                fill="#3B6E8C"
                stroke="#FFFFFF"
                strokeWidth={1.2}
              />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
