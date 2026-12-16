import { useMemo, useState } from 'react';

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
const H_MAG = 200;
const H_PHASE = 180;
const PAD = { left: 54, right: 20, top: 18, bottom: 26 };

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
    const plotHMag = H_MAG - PAD.top - 14;
    const plotHPh = H_PHASE - 14 - PAD.bottom;

    const xOf = (w: number) =>
      PAD.left + ((Math.log10(w) - log0) / Math.max(1e-9, log1 - log0)) * plotW;
    const yMag = (db: number) =>
      PAD.top + (1 - (Math.max(mMin, Math.min(mMax, db)) - mMin) / Math.max(1e-9, mMax - mMin)) * plotHMag;
    const yPh = (deg: number) =>
      14 + (1 - (deg - pMin) / Math.max(1e-9, pMax - pMin)) * plotHPh;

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
  const xOf = (w: number) =>
    PAD.left + ((Math.log10(w) - logMin) / Math.max(1e-9, logMax - logMin)) * plotW;

  const yMagOf = (db: number) => {
    const plotH = H_MAG - PAD.top - 14;
    return PAD.top + (1 - (db - magMin) / Math.max(1e-9, magMax - magMin)) * plotH;
  };
  const yPhOf = (deg: number) => {
    const plotH = H_PHASE - 14 - PAD.bottom;
    return 14 + (1 - (deg - phaseMin) / Math.max(1e-9, phaseMax - phaseMin)) * plotH;
  };

  // Generate log decade ticks and minor ticks
  const minDec = Math.floor(logMin);
  const maxDec = Math.ceil(logMax);
  const majorFreqs: number[] = [];
  const minorFreqs: number[] = [];
  for (let d = minDec; d <= maxDec; d++) {
    const base = Math.pow(10, d);
    if (base >= wMin * 0.99 && base <= wMax * 1.01) majorFreqs.push(base);
    for (let m = 2; m <= 9; m++) {
      const f = m * base;
      if (f > wMin && f < wMax) minorFreqs.push(f);
    }
  }

  const magTicks: number[] = [];
  const magStep = magMax - magMin > 80 ? 20 : 10;
  for (let db = magMin; db <= magMax; db += magStep) magTicks.push(db);

  const phaseTicks: number[] = [];
  const phaseStep = phaseMax - phaseMin > 270 ? 90 : 45;
  for (let deg = phaseMin; deg <= phaseMax; deg += phaseStep) phaseTicks.push(deg);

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
    <div className="rounded-lg border border-[#D8D5CC] bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8D5CC] bg-[#EFECE4]/60 px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="font-exam text-sm font-semibold text-[#1A1A1A]">
            Bode Diagram
          </span>
          <span className="text-xs text-[#6E6B63]">Magnitude &amp; Unwrapped Phase</span>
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
          className="w-full h-auto select-none"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Magnitude panel */}
          <g>
            {minorFreqs.map((f) => (
              <line
                key={`mmin-${f}`}
                x1={xOf(f)}
                y1={PAD.top}
                x2={xOf(f)}
                y2={H_MAG - 14}
                stroke="#EFECE4"
                strokeWidth={0.8}
              />
            ))}
            {majorFreqs.map((f) => (
              <line
                key={`mmaj-${f}`}
                x1={xOf(f)}
                y1={PAD.top}
                x2={xOf(f)}
                y2={H_MAG - 14}
                stroke="#D8D5CC"
                strokeWidth={1}
              />
            ))}
            {magTicks.map((db) => (
              <g key={`db-${db}`}>
                <line
                  x1={PAD.left}
                  y1={yMagOf(db)}
                  x2={W - PAD.right}
                  y2={yMagOf(db)}
                  stroke={db === 0 ? '#9B978C' : '#EFECE4'}
                  strokeWidth={db === 0 ? 1.1 : 0.9}
                  strokeDasharray={db === 0 ? '4 3' : undefined}
                />
                <text
                  x={PAD.left - 6}
                  y={yMagOf(db) + 3.5}
                  textAnchor="end"
                  className="fill-[#6E6B63] font-code text-[10px]"
                >
                  {db}
                </text>
              </g>
            ))}

            {/* Modal frequency & anti-resonance guides */}
            {wnList.map((wn, i) =>
              wn >= wMin && wn <= wMax ? (
                <g key={`wn-m-${i}`}>
                  <line
                    x1={xOf(wn)}
                    y1={PAD.top}
                    x2={xOf(wn)}
                    y2={H_MAG - 14}
                    stroke="#B83A3A"
                    strokeOpacity={0.35}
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
                  y2={H_MAG - 14}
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

            <rect
              x={PAD.left}
              y={PAD.top}
              width={plotW}
              height={H_MAG - PAD.top - 14}
              fill="none"
              stroke="#C2BEB2"
              strokeWidth={1}
            />
            <path d={magPath} fill="none" stroke="#B83A3A" strokeWidth={2} />
            <text
              x={14}
              y={(PAD.top + H_MAG - 14) / 2}
              transform={`rotate(-90 14 ${(PAD.top + H_MAG - 14) / 2})`}
              textAnchor="middle"
              className="fill-[#1A1A1A] font-ui text-[11px] font-medium"
            >
              Magnitude (dB)
            </text>
          </g>

          {/* Phase panel */}
          <g transform={`translate(0, ${H_MAG})`}>
            {minorFreqs.map((f) => (
              <line
                key={`pmin-${f}`}
                x1={xOf(f)}
                y1={14}
                x2={xOf(f)}
                y2={H_PHASE - PAD.bottom}
                stroke="#EFECE4"
                strokeWidth={0.8}
              />
            ))}
            {majorFreqs.map((f) => (
              <g key={`pmaj-${f}`}>
                <line
                  x1={xOf(f)}
                  y1={14}
                  x2={xOf(f)}
                  y2={H_PHASE - PAD.bottom}
                  stroke="#D8D5CC"
                  strokeWidth={1}
                />
                <text
                  x={xOf(f)}
                  y={H_PHASE - 8}
                  textAnchor="middle"
                  className="fill-[#6E6B63] font-code text-[10px]"
                >
                  {f >= 1 ? f.toFixed(0) : f.toString()}
                </text>
              </g>
            ))}
            {phaseTicks.map((deg) => (
              <g key={`deg-${deg}`}>
                <line
                  x1={PAD.left}
                  y1={yPhOf(deg)}
                  x2={W - PAD.right}
                  y2={yPhOf(deg)}
                  stroke={deg === -180 ? '#B83A3A' : '#EFECE4'}
                  strokeOpacity={deg === -180 ? 0.5 : 1}
                  strokeWidth={deg === -180 ? 1.1 : 0.9}
                  strokeDasharray={deg === -180 ? '4 3' : undefined}
                />
                <text
                  x={PAD.left - 6}
                  y={yPhOf(deg) + 3.5}
                  textAnchor="end"
                  className="fill-[#6E6B63] font-code text-[10px]"
                >
                  {deg}°
                </text>
              </g>
            ))}

            {wnList.map((wn, i) =>
              wn >= wMin && wn <= wMax ? (
                <line
                  key={`wn-p-${i}`}
                  x1={xOf(wn)}
                  y1={14}
                  x2={xOf(wn)}
                  y2={H_PHASE - PAD.bottom}
                  stroke="#B83A3A"
                  strokeOpacity={0.35}
                  strokeDasharray="3 3"
                />
              ) : null,
            )}

            <rect
              x={PAD.left}
              y={14}
              width={plotW}
              height={H_PHASE - 14 - PAD.bottom}
              fill="none"
              stroke="#C2BEB2"
              strokeWidth={1}
            />
            <path d={phasePath} fill="none" stroke="#3B6E8C" strokeWidth={2} />
            <text
              x={14}
              y={(14 + H_PHASE - PAD.bottom) / 2}
              transform={`rotate(-90 14 ${(14 + H_PHASE - PAD.bottom) / 2})`}
              textAnchor="middle"
              className="fill-[#1A1A1A] font-ui text-[11px] font-medium"
            >
              Phase (deg)
            </text>
            <text
              x={(PAD.left + W - PAD.right) / 2}
              y={H_PHASE - 2}
              textAnchor="middle"
              className="fill-[#6E6B63] font-ui text-[10.5px]"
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
