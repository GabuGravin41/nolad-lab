import { useEffect, useRef } from 'react';
import { PAPER_TOKENS } from '../renderer/primitives';
import { GRAPH_PAPER } from './gridUtils';

export interface FlagshipSample {
  t: number;
  z: number;
  beta: number;
  phi: number;
  x: number;
  y: number;
  u: number;
  theta7: number;
  theta8: number;
  s: number;
}

type CoordKey = Exclude<keyof FlagshipSample, 't'>;

interface CellMeta {
  key: CoordKey;
  label: string;
  unit: string;
  color: string;
  minSpan: number;
}

const CELLS: CellMeta[] = [
  { key: 'z', label: 'z(t)', unit: 'm', color: PAPER_TOKENS.ink, minSpan: 0.22 },
  { key: 'beta', label: 'β(t)', unit: 'rad', color: PAPER_TOKENS.slate, minSpan: 0.14 },
  { key: 'phi', label: 'φ(t)', unit: 'rad', color: PAPER_TOKENS.ink, minSpan: 0.15 },
  { key: 'x', label: 'x(t)', unit: 'm', color: PAPER_TOKENS.crimson, minSpan: 0.35 },
  { key: 'y', label: 'y(t)', unit: 'm', color: PAPER_TOKENS.sage, minSpan: 0.28 },
  { key: 'u', label: 'u(t)', unit: 'm', color: PAPER_TOKENS.crimson, minSpan: 0.25 },
  { key: 'theta7', label: 'θ₇(t)', unit: 'rad', color: PAPER_TOKENS.crimson, minSpan: 0.6 },
  { key: 'theta8', label: 'θ₈(t)', unit: 'rad', color: PAPER_TOKENS.crimson, minSpan: 0.8 },
  { key: 's', label: 's(t)', unit: 'm', color: PAPER_TOKENS.sage, minSpan: 0.2 },
];

interface FlagshipSparklineGridProps {
  historyRef: React.MutableRefObject<FlagshipSample[]>;
  compact?: boolean;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
}

export function FlagshipSparklineGrid({
  historyRef,
  compact = false,
  isExpanded = false,
  onToggleExpand,
}: FlagshipSparklineGridProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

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
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);

          const samples = historyRef.current;
          const cols = 3;
          const rows = 3;
          const gap = 6;
          const cw = (width - gap * (cols - 1)) / cols;
          const ch = (height - gap * (rows - 1)) / rows;

          CELLS.forEach((cell, idx) => {
            const col = idx % cols;
            const row = Math.floor(idx / cols);
            const ox = col * (cw + gap);
            const oy = row * (ch + gap);

            ctx.save();
            ctx.fillStyle = GRAPH_PAPER.bg;
            ctx.fillRect(ox, oy, cw, ch);
            ctx.strokeStyle = PAPER_TOKENS.grid;
            ctx.lineWidth = 1;
            ctx.strokeRect(ox + 0.5, oy + 0.5, cw - 1, ch - 1);

            const padX = 6;
            const padT = 17;
            const padB = 5;
            const pw = Math.max(10, cw - 2 * padX);
            const ph = Math.max(10, ch - padT - padB);

            // Subtle quadrant gridlines
            ctx.strokeStyle = GRAPH_PAPER.minor;
            ctx.lineWidth = 0.65;
            for (let k = 1; k < 4; k++) {
              const gx = ox + padX + (k / 4) * pw;
              ctx.beginPath();
              ctx.moveTo(gx, oy + padT);
              ctx.lineTo(gx, oy + padT + ph);
              ctx.stroke();
            }

            let minV = Infinity;
            let maxV = -Infinity;
            for (let i = 0; i < samples.length; i++) {
              const val = samples[i][cell.key];
              if (val < minV) minV = val;
              if (val > maxV) maxV = val;
            }
            if (!Number.isFinite(minV)) {
              minV = -cell.minSpan;
              maxV = cell.minSpan;
            }
            const mid = cell.key === 's' ? 0.5 * (minV + maxV) : 0;
            const halfSpan = Math.max(
              cell.minSpan,
              Math.abs(maxV - mid) * 1.15,
              Math.abs(minV - mid) * 1.15,
            );
            const lo = mid - halfSpan;
            const hi = mid + halfSpan;

            const zeroY = oy + padT + ph * (1 - (mid - lo) / (hi - lo));
            ctx.strokeStyle = GRAPH_PAPER.axis;
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(ox + padX, zeroY);
            ctx.lineTo(ox + padX + pw, zeroY);
            ctx.stroke();

            const compactCell = cw < 130;
            ctx.fillStyle = cell.color;
            ctx.font = compactCell
              ? 'italic 600 9.5px "STIX Two Text", Georgia, serif'
              : 'italic 600 10.5px "STIX Two Text", Georgia, serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(cell.label, ox + padX, oy + 3);

            if (samples.length > 0) {
              const latest = samples[samples.length - 1][cell.key];
              ctx.fillStyle = PAPER_TOKENS.muted;
              ctx.font = compactCell
                ? '500 8.5px "JetBrains Mono", monospace'
                : '500 9.5px "JetBrains Mono", monospace';
              ctx.textAlign = 'right';
              const valueStr = compactCell
                ? latest.toFixed(2)
                : `${latest.toFixed(2)} ${cell.unit}`;
              ctx.fillText(valueStr, ox + cw - padX, oy + 3.5);
            }

            if (samples.length >= 2) {
              const t0 = samples[0].t;
              const tSpan = Math.max(0.5, samples[samples.length - 1].t - t0);
              ctx.strokeStyle = cell.color;
              ctx.lineWidth = 1.45;
              ctx.lineJoin = 'round';
              ctx.beginPath();
              let lx = ox + padX + pw;
              let ly = zeroY;
              for (let i = 0; i < samples.length; i++) {
                const px = ox + padX + ((samples[i].t - t0) / tSpan) * pw;
                const py = oy + padT + ph * (1 - (samples[i][cell.key] - lo) / (hi - lo));
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
                lx = px;
                ly = py;
              }
              ctx.stroke();

              ctx.fillStyle = cell.color;
              ctx.beginPath();
              ctx.arc(lx, ly, 2.3, 0, Math.PI * 2);
              ctx.fill();
            }

            ctx.restore();
          });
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
            Generalized Coordinate Trajectories q(t)
          </span>
          <span className="font-code text-[10px] text-[#6E6B63]">9 of 12 DOFs</span>
        </div>

        {onToggleExpand && (
          <button
            type="button"
            onClick={onToggleExpand}
            title={isExpanded ? 'Restore pane size (Esc)' : 'Expand trajectories pane'}
            className="cursor-pointer rounded border border-[#D8D5CC] bg-white px-2 py-0.5 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A]"
          >
            {isExpanded ? '⤡' : '⤢'}
          </button>
        )}
      </div>

      <div className={compact ? 'min-h-0 flex-1 p-1.5' : 'h-80 p-2'}>
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>
    </div>
  );
}
