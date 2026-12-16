import { useEffect, useRef, useState } from 'react';
import { PAPER_TOKENS } from '../renderer/primitives';
import { GRAPH_PAPER, computeLinearGrid, formatTick } from './gridUtils';

export interface PidHistorySample {
  t: number;
  x: number;
  v: number;
  r: number;
  uCtrl: number;
}

type ChannelKey = 'x' | 'v' | 'uCtrl' | 'err';
type ViewMode = 'overlay' | 'grid';

interface ChannelMeta {
  key: ChannelKey;
  title: string;
  unit: string;
  color: string;
  accessor: (s: PidHistorySample) => number;
}

const CHANNELS: ChannelMeta[] = [
  {
    key: 'x',
    title: 'Position x(t) vs r',
    unit: 'm',
    color: PAPER_TOKENS.crimson,
    accessor: (s) => s.x,
  },
  {
    key: 'v',
    title: 'Velocity v(t)',
    unit: 'm/s',
    color: PAPER_TOKENS.slate,
    accessor: (s) => s.v,
  },
  {
    key: 'uCtrl',
    title: 'Control Force u(t)',
    unit: 'N',
    color: PAPER_TOKENS.sage,
    accessor: (s) => s.uCtrl,
  },
  {
    key: 'err',
    title: 'Tracking Error r − x(t)',
    unit: 'm',
    color: PAPER_TOKENS.ink,
    accessor: (s) => s.r - s.x,
  },
];

interface PidSparklineGridProps {
  historyRef: React.MutableRefObject<PidHistorySample[]>;
  uMax: number;
  compact?: boolean;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
}

export function PidSparklineGrid({
  historyRef,
  uMax,
  compact = false,
  isExpanded = false,
  onToggleExpand,
}: PidSparklineGridProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('overlay');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewModeRef = useRef<ViewMode>(viewMode);
  const uMaxRef = useRef<number>(uMax);
  viewModeRef.current = viewMode;
  uMaxRef.current = uMax;

  useEffect(() => {
    let rafId = 0;

    const render = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const width = Math.max(1, Math.floor(rect.width));
        const height = Math.max(1, Math.floor(rect.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
          canvas.width = Math.floor(width * dpr);
          canvas.height = Math.floor(height * dpr);
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, width, height);
          const samples = historyRef.current;
          if (viewModeRef.current === 'overlay') {
            drawOverlayPlot(ctx, width, height, samples);
          } else {
            drawGridPlots(ctx, width, height, samples, uMaxRef.current);
          }
        }
      }
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [historyRef]);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-lg border border-[#D8D5CC] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8D5CC] bg-[#EFECE4]/60 px-3 py-1.5">
        <div className="flex items-center gap-2">
          <span className="font-exam text-xs font-semibold text-[#1A1A1A] sm:text-sm">
            Time-Domain Response
          </span>
          {viewMode === 'overlay' && (
            <span className="flex items-center gap-2 font-code text-[10px]">
              <span className="text-[#4A7C59]">-- r(t)</span>
              <span className="text-[#B83A3A]">─ x(t)</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-0.5 rounded bg-[#EFECE4] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setViewMode('overlay')}
              className={`cursor-pointer rounded px-2 py-0.5 font-medium transition-colors ${
                viewMode === 'overlay'
                  ? 'bg-white text-[#1A1A1A] shadow-2xs'
                  : 'text-[#6E6B63] hover:text-[#1A1A1A]'
              }`}
            >
              Overlay
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`cursor-pointer rounded px-2 py-0.5 font-medium transition-colors ${
                viewMode === 'grid'
                  ? 'bg-white text-[#1A1A1A] shadow-2xs'
                  : 'text-[#6E6B63] hover:text-[#1A1A1A]'
              }`}
            >
              All 4
            </button>
          </div>
          {onToggleExpand && (
            <button
              type="button"
              onClick={onToggleExpand}
              title={isExpanded ? 'Restore pane size (Esc)' : 'Expand curves pane'}
              className="cursor-pointer rounded border border-[#D8D5CC] bg-white px-2 py-0.5 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A]"
            >
              {isExpanded ? '⤡' : '⤢'}
            </button>
          )}
        </div>
      </div>

      <div className={compact ? 'min-h-0 flex-1 p-1.5' : 'h-64 p-2'}>
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>
    </div>
  );
}

function drawOverlayPlot(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  samples: PidHistorySample[],
) {
  const padL = 42;
  const padR = 14;
  const padT = 18;
  const padB = 22;
  const pw = Math.max(20, width - padL - padR);
  const ph = Math.max(20, height - padT - padB);

  let maxAbs = 1.0;
  for (const s of samples) {
    maxAbs = Math.max(maxAbs, Math.abs(s.x), Math.abs(s.r));
  }
  maxAbs *= 1.15;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = GRAPH_PAPER.bg;
  ctx.fillRect(padL, padT, pw, ph);

  // Vertical time divisions (10 subdivisions = 5 major divisions)
  for (let i = 1; i < 10; i++) {
    const gx = padL + (i / 10) * pw;
    const isMajor = i % 2 === 0;
    ctx.strokeStyle = isMajor ? GRAPH_PAPER.major : GRAPH_PAPER.minor;
    ctx.lineWidth = isMajor ? 0.9 : 0.65;
    ctx.beginPath();
    ctx.moveTo(gx, padT);
    ctx.lineTo(gx, padT + ph);
    ctx.stroke();
  }

  const yOf = (val: number) => padT + ph * 0.5 * (1 - val / maxAbs);
  const yGrid = computeLinearGrid(-maxAbs, maxAbs, 4, 2);

  for (const val of yGrid.minor) {
    const gy = yOf(val);
    ctx.strokeStyle = GRAPH_PAPER.minor;
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(padL, gy);
    ctx.lineTo(padL + pw, gy);
    ctx.stroke();
  }

  ctx.fillStyle = PAPER_TOKENS.muted;
  ctx.font = '500 9.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const val of yGrid.major) {
    const gy = yOf(val);
    ctx.strokeStyle = val === 0 ? GRAPH_PAPER.axis : GRAPH_PAPER.major;
    ctx.lineWidth = val === 0 ? 1.15 : 0.85;
    ctx.beginPath();
    ctx.moveTo(padL, gy);
    ctx.lineTo(padL + pw, gy);
    ctx.stroke();
    ctx.fillText(formatTick(val, yGrid.step), padL - 5, gy);
  }

  ctx.strokeStyle = GRAPH_PAPER.frame;
  ctx.lineWidth = 1;
  ctx.strokeRect(padL, padT, pw, ph);

  if (samples.length < 2) return;
  const tStart = samples[0].t;
  const tEnd = samples[samples.length - 1].t;
  const tSpan = Math.max(0.5, tEnd - tStart);
  const xOf = (t: number) => padL + ((t - tStart) / tSpan) * pw;

  ctx.fillStyle = PAPER_TOKENS.muted;
  ctx.font = '500 9px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`${tStart.toFixed(1)}s`, padL, padT + ph + 4);
  ctx.textAlign = 'center';
  ctx.fillText(`Δt = ${tSpan.toFixed(1)}s window`, padL + pw * 0.5, padT + ph + 4);
  ctx.textAlign = 'right';
  ctx.fillText(`${tEnd.toFixed(1)}s`, padL + pw, padT + ph + 4);

  // Setpoint r(t) dashed sage line
  ctx.save();
  ctx.strokeStyle = PAPER_TOKENS.sage;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  for (let i = 0; i < samples.length; i++) {
    const px = xOf(samples[i].t);
    const py = yOf(samples[i].r);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();

  // Plant output x(t) solid crimson
  ctx.save();
  ctx.strokeStyle = PAPER_TOKENS.crimson;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  for (let i = 0; i < samples.length; i++) {
    const px = xOf(samples[i].t);
    const py = yOf(samples[i].x);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();

  const last = samples[samples.length - 1];
  const lx = xOf(last.t);
  const ly = yOf(last.x);
  ctx.fillStyle = PAPER_TOKENS.crimson;
  ctx.beginPath();
  ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = PAPER_TOKENS.ink;
  ctx.font = '10px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const err = last.r - last.x;
  ctx.fillText(
    `x = ${last.x.toFixed(3)} m   r = ${last.r.toFixed(2)} m   e = ${err >= 0 ? '+' : ''}${err.toFixed(3)} m`,
    padL + 6,
    4,
  );
}

function drawGridPlots(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  samples: PidHistorySample[],
  uMax: number,
) {
  const cols = 2;
  const rows = 2;
  const gap = 8;
  const cellW = (width - gap) / cols;
  const cellH = (height - gap) / rows;

  CHANNELS.forEach((ch, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const ox = col * (cellW + gap);
    const oy = row * (cellH + gap);

    ctx.save();
    ctx.strokeStyle = PAPER_TOKENS.grid;
    ctx.lineWidth = 1;
    ctx.strokeRect(ox + 0.5, oy + 0.5, cellW - 1, cellH - 1);

    const padX = 8;
    const padTop = 20;
    const padBot = 8;
    const pw = Math.max(10, cellW - 2 * padX);
    const ph = Math.max(10, cellH - padTop - padBot);

    ctx.fillStyle = PAPER_TOKENS.ink;
    ctx.font = '600 10px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(ch.title, ox + padX, oy + 4);

    if (samples.length > 0) {
      const latest = ch.accessor(samples[samples.length - 1]);
      ctx.fillStyle = ch.color;
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${latest.toFixed(2)} ${ch.unit}`, ox + cellW - padX, oy + 4);
    }

    let maxAbs = ch.key === 'uCtrl' ? Math.max(uMax * 1.1, 5) : 0.6;
    for (const s of samples) {
      maxAbs = Math.max(maxAbs, Math.abs(ch.accessor(s)));
      if (ch.key === 'x') maxAbs = Math.max(maxAbs, Math.abs(s.r));
    }
    maxAbs *= 1.12;

    const midY = oy + padTop + ph * 0.5;
    ctx.fillStyle = GRAPH_PAPER.bg;
    ctx.fillRect(ox + padX, oy + padTop, pw, ph);

    ctx.strokeStyle = GRAPH_PAPER.minor;
    ctx.lineWidth = 0.7;
    for (let d = 1; d < 4; d++) {
      const gx = ox + padX + (d / 4) * pw;
      ctx.beginPath();
      ctx.moveTo(gx, oy + padTop);
      ctx.lineTo(gx, oy + padTop + ph);
      ctx.stroke();
    }

    ctx.strokeStyle = GRAPH_PAPER.axis;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(ox + padX, midY);
    ctx.lineTo(ox + padX + pw, midY);
    ctx.stroke();

    if (ch.key === 'uCtrl' && uMax < maxAbs) {
      const yTop = oy + padTop + ph * 0.5 * (1 - uMax / maxAbs);
      const yBot = oy + padTop + ph * 0.5 * (1 + uMax / maxAbs);
      ctx.strokeStyle = PAPER_TOKENS.crimson;
      ctx.setLineDash([2, 2]);
      ctx.beginPath();
      ctx.moveTo(ox + padX, yTop);
      ctx.lineTo(ox + padX + pw, yTop);
      ctx.moveTo(ox + padX, yBot);
      ctx.lineTo(ox + padX + pw, yBot);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (samples.length >= 2) {
      const t0 = samples[0].t;
      const tSpan = Math.max(0.5, samples[samples.length - 1].t - t0);

      if (ch.key === 'x') {
        ctx.strokeStyle = PAPER_TOKENS.sage;
        ctx.lineWidth = 1.1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        for (let i = 0; i < samples.length; i++) {
          const px = ox + padX + ((samples[i].t - t0) / tSpan) * pw;
          const py = oy + padTop + ph * 0.5 * (1 - samples[i].r / maxAbs);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.strokeStyle = ch.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < samples.length; i++) {
        const px = ox + padX + ((samples[i].t - t0) / tSpan) * pw;
        const val = ch.accessor(samples[i]);
        const py = oy + padTop + ph * 0.5 * (1 - val / maxAbs);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    ctx.restore();
  });
}
