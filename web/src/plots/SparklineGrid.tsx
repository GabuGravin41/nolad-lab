import { useEffect, useRef, useState } from 'react';
import { PAPER_TOKENS } from '../renderer/primitives';
import { GRAPH_PAPER, computeLinearGrid, formatTick } from './gridUtils';

export interface TelemetrySample {
  t: number;
  x1: number;
  x2: number;
  v1: number;
  v2: number;
  energy: number;
  u: number;
}

interface SparklineGridProps {
  historyRef: React.MutableRefObject<TelemetrySample[]>;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
}

interface ChannelSpec {
  key: keyof TelemetrySample;
  label: string;
  unit: string;
  color: string;
  minSpan: number;
  fixedZeroMin?: boolean;
}

const CHANNELS: ChannelSpec[] = [
  { key: 'x1', label: 'x₁(t)', unit: 'm', color: PAPER_TOKENS.crimson, minSpan: 0.4 },
  { key: 'x2', label: 'x₂(t)', unit: 'm', color: PAPER_TOKENS.slate, minSpan: 0.4 },
  { key: 'v1', label: 'v₁(t)', unit: 'm/s', color: PAPER_TOKENS.crimson, minSpan: 0.8 },
  { key: 'v2', label: 'v₂(t)', unit: 'm/s', color: PAPER_TOKENS.slate, minSpan: 0.8 },
  { key: 'energy', label: 'E(t)', unit: 'J', color: PAPER_TOKENS.sage, minSpan: 0.25, fixedZeroMin: true },
  { key: 'u', label: 'u(t)', unit: 'N', color: PAPER_TOKENS.ink, minSpan: 1.0 },
];

const MAX_SAMPLES = 260;

function drawSingleChannelCard(
  ctx: CanvasRenderingContext2D,
  samples: TelemetrySample[],
  ch: ChannelSpec,
  cx: number,
  cy: number,
  cellW: number,
  cellH: number,
) {
  ctx.fillStyle = '#FCFBF8';
  ctx.fillRect(cx, cy, cellW, cellH);
  ctx.strokeStyle = PAPER_TOKENS.grid;
  ctx.lineWidth = 1;
  ctx.strokeRect(cx, cy, cellW, cellH);

  let minV = Infinity;
  let maxV = -Infinity;
  for (let i = 0; i < samples.length; i++) {
    const v = samples[i][ch.key];
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }
  if (!Number.isFinite(minV)) {
    minV = -ch.minSpan;
    maxV = ch.minSpan;
  }
  if (ch.fixedZeroMin) {
    minV = 0;
    maxV = Math.max(maxV * 1.12, ch.minSpan);
  } else {
    const absMax = Math.max(Math.abs(minV), Math.abs(maxV), ch.minSpan);
    minV = -absMax * 1.1;
    maxV = absMax * 1.1;
  }

  const headerH = cellH < 64 ? 17 : 21;
  const plotTop = cy + headerH;
  const plotBottom = cy + cellH - 6;
  const plotLeft = cx + 6;
  const plotRight = cx + cellW - 8;
  const plotH = Math.max(8, plotBottom - plotTop);
  const plotW = Math.max(10, plotRight - plotLeft);

  if (minV <= 0 && maxV >= 0) {
    const yZero = plotBottom - ((0 - minV) / (maxV - minV)) * plotH;
    ctx.strokeStyle = GRAPH_PAPER.axis;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(plotLeft, yZero);
    ctx.lineTo(plotRight, yZero);
    ctx.stroke();
  }

  // Vertical time quarter divisions inside card
  ctx.strokeStyle = GRAPH_PAPER.minor;
  ctx.lineWidth = 0.7;
  for (let d = 1; d < 4; d++) {
    const gx = plotLeft + (d / 4) * plotW;
    ctx.beginPath();
    ctx.moveTo(gx, plotTop);
    ctx.lineTo(gx, plotBottom);
    ctx.stroke();
  }

  const latestVal = samples.length > 0 ? samples[samples.length - 1][ch.key] : 0;
  ctx.fillStyle = ch.color;
  ctx.font = 'italic 600 11.5px "STIX Two Text", Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(ch.label, cx + 7, cy + 4);

  ctx.fillStyle = PAPER_TOKENS.muted;
  ctx.font = '500 10.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${latestVal.toFixed(2)} ${ch.unit}`, cx + cellW - 7, cy + 4.5);

  if (samples.length >= 2) {
    const startX = plotRight - ((samples.length - 1) / (MAX_SAMPLES - 1)) * plotW;

    ctx.strokeStyle = ch.color;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    let lastX = plotRight;
    let lastY = plotBottom;
    for (let i = 0; i < samples.length; i++) {
      const px = startX + (i / (MAX_SAMPLES - 1)) * plotW;
      const norm = (samples[i][ch.key] - minV) / (maxV - minV);
      const py = plotBottom - Math.max(0, Math.min(1, norm)) * plotH;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
      lastX = px;
      lastY = py;
    }
    ctx.stroke();

    ctx.fillStyle = ch.color;
    ctx.beginPath();
    ctx.arc(lastX, lastY, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawOverlayOscilloscope(
  ctx: CanvasRenderingContext2D,
  samples: TelemetrySample[],
  cx: number,
  cy: number,
  w: number,
  h: number,
) {
  ctx.fillStyle = '#FCFBF8';
  ctx.fillRect(cx, cy, w, h);
  ctx.strokeStyle = PAPER_TOKENS.grid;
  ctx.lineWidth = 1;
  ctx.strokeRect(cx, cy, w, h);

  let absMax = 0.4;
  for (let i = 0; i < samples.length; i++) {
    const a1 = Math.abs(samples[i].x1);
    const a2 = Math.abs(samples[i].x2);
    if (a1 > absMax) absMax = a1;
    if (a2 > absMax) absMax = a2;
  }
  const bound = absMax * 1.14;
  const minV = -bound;
  const maxV = bound;

  const plotTop = cy + 24;
  const plotBottom = cy + h - 18;
  const plotLeft = cx + 44;
  const plotRight = cx + w - 10;
  const plotH = Math.max(18, plotBottom - plotTop);
  const plotW = Math.max(20, plotRight - plotLeft);

  const yOf = (val: number) =>
    plotBottom - Math.max(0, Math.min(1, (val - minV) / (maxV - minV))) * plotH;

  // Drafting background & graph-paper frame
  ctx.fillStyle = GRAPH_PAPER.bg;
  ctx.fillRect(plotLeft, plotTop, plotW, plotH);

  // Vertical time-division gridlines (10 minor -> 5 major divisions)
  const vSubdivs = 10;
  for (let i = 1; i < vSubdivs; i++) {
    const gx = plotLeft + (i / vSubdivs) * plotW;
    const isMajor = i % 2 === 0;
    ctx.strokeStyle = isMajor ? GRAPH_PAPER.major : GRAPH_PAPER.minor;
    ctx.lineWidth = isMajor ? 0.9 : 0.65;
    ctx.beginPath();
    ctx.moveTo(gx, plotTop);
    ctx.lineTo(gx, plotBottom);
    ctx.stroke();
  }

  // Horizontal amplitude major & minor gridlines
  const yGrid = computeLinearGrid(minV, maxV, 4, 2);
  for (const val of yGrid.minor) {
    const gy = yOf(val);
    ctx.strokeStyle = GRAPH_PAPER.minor;
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(plotLeft, gy);
    ctx.lineTo(plotRight, gy);
    ctx.stroke();
  }
  ctx.font = '500 9.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const val of yGrid.major) {
    const gy = yOf(val);
    ctx.strokeStyle = val === 0 ? GRAPH_PAPER.axis : GRAPH_PAPER.major;
    ctx.lineWidth = val === 0 ? 1.15 : 0.85;
    ctx.beginPath();
    ctx.moveTo(plotLeft, gy);
    ctx.lineTo(plotRight, gy);
    ctx.stroke();

    ctx.fillStyle = PAPER_TOKENS.muted;
    ctx.fillText(formatTick(val, yGrid.step), plotLeft - 5, gy);
  }

  ctx.strokeStyle = GRAPH_PAPER.frame;
  ctx.lineWidth = 1;
  ctx.strokeRect(plotLeft, plotTop, plotW, plotH);

  // Rolling window time span footer hint
  if (samples.length >= 2) {
    const t0 = samples[0].t;
    const t1 = samples[samples.length - 1].t;
    const spanSec = Math.max(0, t1 - t0);
    ctx.fillStyle = PAPER_TOKENS.muted;
    ctx.font = '500 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`${t0.toFixed(1)}s`, plotLeft, plotBottom + 3);
    ctx.textAlign = 'center';
    ctx.fillText(`Δt = ${spanSec.toFixed(1)}s window`, plotLeft + plotW * 0.5, plotBottom + 3);
    ctx.textAlign = 'right';
    ctx.fillText(`${t1.toFixed(1)}s`, plotRight, plotBottom + 3);
  }

  // Top-left title & inline readout pills for x1 and x2
  const last = samples.length > 0 ? samples[samples.length - 1] : null;
  const x1Val = last ? last.x1 : 0;
  const x2Val = last ? last.x2 : 0;

  ctx.fillStyle = PAPER_TOKENS.ink;
  ctx.font = 'italic 600 12px "STIX Two Text", Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(w < 330 ? 'x₁, x₂' : 'x₁(t) & x₂(t) (m)', cx + 8, cy + 5);

  // Right-aligned live badges
  const badgeText2 = `● x₂ = ${x2Val >= 0 ? '+' : ''}${x2Val.toFixed(3)} m`;
  const badgeText1 = `● x₁ = ${x1Val >= 0 ? '+' : ''}${x1Val.toFixed(3)} m`;
  ctx.font = '500 10.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillStyle = PAPER_TOKENS.slate;
  ctx.fillText(badgeText2, cx + w - 10, cy + 5.5);

  const w2 = ctx.measureText(badgeText2).width;
  ctx.fillStyle = PAPER_TOKENS.crimson;
  ctx.fillText(badgeText1, cx + w - 18 - w2, cy + 5.5);

  if (samples.length >= 2) {
    const startX = plotRight - ((samples.length - 1) / (MAX_SAMPLES - 1)) * plotW;

    const plotSeries = (key: 'x1' | 'x2', color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.85;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      let lastX = plotRight;
      let lastY = yOf(0);
      for (let i = 0; i < samples.length; i++) {
        const px = startX + (i / (MAX_SAMPLES - 1)) * plotW;
        const py = yOf(samples[i][key]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
        lastX = px;
        lastY = py;
      }
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(lastX, lastY, 3.1, 0, Math.PI * 2);
      ctx.fill();
    };

    plotSeries('x2', PAPER_TOKENS.slate);
    plotSeries('x1', PAPER_TOKENS.crimson);
  }
}

export function SparklineGrid({
  historyRef,
  isExpanded = false,
  onToggleExpand,
}: SparklineGridProps) {
  const [viewMode, setViewMode] = useState<'overlay' | 'grid'>('overlay');
  const viewModeRef = useRef<'overlay' | 'grid'>('overlay');
  viewModeRef.current = viewMode;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sizeRef = useRef({ width: 640, height: 220 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      sizeRef.current = {
        width: Math.max(220, Math.floor(rect.width)),
        height: Math.max(96, Math.floor(rect.height)),
      };
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let rafId = 0;

    const draw = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = window.devicePixelRatio || 1;
        const { width, height } = sizeRef.current;
        if (
          canvas.width !== Math.floor(width * dpr) ||
          canvas.height !== Math.floor(height * dpr)
        ) {
          canvas.width = Math.floor(width * dpr);
          canvas.height = Math.floor(height * dpr);
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.fillStyle = PAPER_TOKENS.raised;
          ctx.fillRect(0, 0, width, height);

          const samples = historyRef.current;
          const pad = 7;
          const gap = 7;

          if (viewModeRef.current === 'overlay') {
            if (height >= 155) {
              const auxH = Math.max(52, Math.min(84, Math.floor((height - pad * 2 - gap) * 0.31)));
              const mainH = height - pad * 2 - gap - auxH;
              drawOverlayOscilloscope(ctx, samples, pad, pad, width - pad * 2, mainH);

              const auxY = pad + mainH + gap;
              const auxW = (width - pad * 2 - gap) * 0.5;
              drawSingleChannelCard(ctx, samples, CHANNELS[4], pad, auxY, auxW, auxH);
              drawSingleChannelCard(ctx, samples, CHANNELS[5], pad + auxW + gap, auxY, auxW, auxH);
            } else {
              drawOverlayOscilloscope(ctx, samples, pad, pad, width - pad * 2, height - pad * 2);
            }
          } else {
            let cols = 3;
            if (width < 290 && height > width * 1.45) {
              cols = 1;
            } else if (width / Math.max(1, height) < 1.55 || width < 440) {
              cols = 2;
            }
            const rows = Math.ceil(CHANNELS.length / cols);
            const cellW = (width - pad * 2 - gap * (cols - 1)) / cols;
            const cellH = (height - pad * 2 - gap * (rows - 1)) / rows;

            CHANNELS.forEach((ch, idx) => {
              const col = idx % cols;
              const row = Math.floor(idx / cols);
              const cx = pad + col * (cellW + gap);
              const cy = pad + row * (cellH + gap);
              drawSingleChannelCard(ctx, samples, ch, cx, cy, cellW, cellH);
            });
          }
        }
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [historyRef]);

  return (
    <div className="h-full flex flex-col rounded-lg border border-[#D8D5CC] bg-white overflow-hidden shadow-2xs">
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-[#D8D5CC] bg-[#EFECE4]/65 px-3 py-1.5">
        <div className="flex items-center gap-2">
          <span className="font-exam text-sm font-semibold text-[#1A1A1A]">
            Live Trajectories
          </span>
          <span className="hidden text-[11px] text-[#6E6B63] sm:inline">
            {viewMode === 'overlay' ? 'x₁ & x₂ overlay + E, u' : 'All 6 channels'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded border border-[#D8D5CC] bg-[#F8F7F2] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setViewMode('overlay')}
              className={`rounded px-2 py-0.5 font-medium transition-colors cursor-pointer ${
                viewMode === 'overlay'
                  ? 'bg-[#1A1A1A] text-white'
                  : 'text-[#6E6B63] hover:text-[#1A1A1A]'
              }`}
            >
              Overlay
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`rounded px-2 py-0.5 font-medium transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[#1A1A1A] text-white'
                  : 'text-[#6E6B63] hover:text-[#1A1A1A]'
              }`}
            >
              All 6
            </button>
          </div>

          {onToggleExpand && (
            <button
              type="button"
              onClick={onToggleExpand}
              title={isExpanded ? 'Restore pane split (Esc)' : 'Enlarge Curves pane'}
              className={`rounded border px-1.5 py-0.5 text-[11px] font-ui transition-colors cursor-pointer ${
                isExpanded
                  ? 'border-[#1A1A1A] bg-[#1A1A1A] text-white'
                  : 'border-[#D8D5CC] bg-white text-[#1A1A1A] hover:border-[#1A1A1A]'
              }`}
            >
              {isExpanded ? '⤡' : '⤢'}
            </button>
          )}
        </div>
      </div>

      <div ref={containerRef} className="relative flex-1 min-h-0">
        <canvas ref={canvasRef} className="block w-full h-full" />
      </div>
    </div>
  );
}
