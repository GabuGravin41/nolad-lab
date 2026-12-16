import { useEffect, useRef } from 'react';
import { PAPER_TOKENS } from '../renderer/primitives';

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

export function SparklineGrid({ historyRef }: SparklineGridProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef({ width: 640, height: 220 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(280, Math.floor(entry.contentRect.width));
      const h = 228;
      sizeRef.current = { width: w, height: h };
    });
    observer.observe(canvas.parentElement ?? canvas);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let rafId = 0;

    const draw = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = window.devicePixelRatio || 1;
        const { width, height } = sizeRef.current;
        if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
          canvas.width = Math.floor(width * dpr);
          canvas.height = Math.floor(height * dpr);
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.fillStyle = PAPER_TOKENS.raised;
          ctx.fillRect(0, 0, width, height);

          const cols = width < 480 ? 2 : 3;
          const rows = Math.ceil(CHANNELS.length / cols);
          const pad = 8;
          const gap = 8;
          const cellW = (width - pad * 2 - gap * (cols - 1)) / cols;
          const cellH = (height - pad * 2 - gap * (rows - 1)) / rows;

          const samples = historyRef.current;

          CHANNELS.forEach((ch, idx) => {
            const col = idx % cols;
            const row = Math.floor(idx / cols);
            const cx = pad + col * (cellW + gap);
            const cy = pad + row * (cellH + gap);

            // Card border and background
            ctx.fillStyle = '#FCFBF8';
            ctx.fillRect(cx, cy, cellW, cellH);
            ctx.strokeStyle = PAPER_TOKENS.grid;
            ctx.lineWidth = 1;
            ctx.strokeRect(cx, cy, cellW, cellH);

            // Compute min/max over window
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

            const plotTop = cy + 22;
            const plotBottom = cy + cellH - 8;
            const plotLeft = cx + 6;
            const plotRight = cx + cellW - 8;
            const plotH = Math.max(10, plotBottom - plotTop);
            const plotW = Math.max(10, plotRight - plotLeft);

            // Zero axis line
            if (minV <= 0 && maxV >= 0) {
              const yZero = plotBottom - ((0 - minV) / (maxV - minV)) * plotH;
              ctx.strokeStyle = '#E6E2D8';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(plotLeft, yZero);
              ctx.lineTo(plotRight, yZero);
              ctx.stroke();
            }

            // Label & current value
            const latestVal = samples.length > 0 ? samples[samples.length - 1][ch.key] : 0;
            ctx.fillStyle = ch.color;
            ctx.font = 'italic 600 12px "STIX Two Text", Georgia, serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(ch.label, cx + 8, cy + 5);

            ctx.fillStyle = PAPER_TOKENS.muted;
            ctx.font = '500 11px "JetBrains Mono", monospace';
            ctx.textAlign = 'right';
            ctx.fillText(`${latestVal.toFixed(2)} ${ch.unit}`, cx + cellW - 8, cy + 6);

            // Polyline trace + leading dot
            if (samples.length >= 2) {
              const maxSamples = 260;
              const startX = plotRight - ((samples.length - 1) / (maxSamples - 1)) * plotW;

              ctx.strokeStyle = ch.color;
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              let lastX = plotRight;
              let lastY = plotBottom;
              for (let i = 0; i < samples.length; i++) {
                const px = startX + (i / (maxSamples - 1)) * plotW;
                const norm = (samples[i][ch.key] - minV) / (maxV - minV);
                const py = plotBottom - Math.max(0, Math.min(1, norm)) * plotH;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
                lastX = px;
                lastY = py;
              }
              ctx.stroke();

              // Leading live dot
              ctx.fillStyle = ch.color;
              ctx.beginPath();
              ctx.arc(lastX, lastY, 2.75, 0, Math.PI * 2);
              ctx.fill();
            }
          });
        }
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [historyRef]);

  return (
    <div className="rounded-lg border border-[#D8D5CC] bg-white overflow-hidden">
      <div className="flex items-center justify-between border-b border-[#D8D5CC] bg-[#EFECE4]/60 px-3.5 py-2">
        <span className="font-exam text-sm font-semibold text-[#1A1A1A]">
          Step 3. Live Generalized Coordinates <span className="italic font-normal text-[#6E6B63]">q(t) &amp; Energy</span>
        </span>
        <span className="font-code text-[11px] text-[#6E6B63]">60 fps · rolling window</span>
      </div>
      <canvas ref={canvasRef} className="block w-full h-[228px]" />
    </div>
  );
}
