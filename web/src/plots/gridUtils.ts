export const GRAPH_PAPER = {
  bg: '#FCFBF8',
  minor: '#EAE6DC',
  major: '#D2CCC0',
  axis: '#8E897D',
  frame: '#9B968A',
} as const;

/**
 * Selects a human-readable engineering step size from 1, 2, 2.5, 5 × 10^n.
 */
export function computeNiceStep(span: number, targetMajor: number = 5): number {
  if (!Number.isFinite(span) || span <= 0) return 1;
  const raw = span / Math.max(1, targetMajor);
  const exp = Math.floor(Math.log10(raw));
  const pow = Math.pow(10, exp);
  const norm = raw / pow;

  let niceNorm = 10;
  if (norm <= 1.2) niceNorm = 1;
  else if (norm <= 2.2) niceNorm = 2;
  else if (norm <= 3.2) niceNorm = 2.5;
  else if (norm <= 6.2) niceNorm = 5;

  return niceNorm * pow;
}

export interface LinearGrid {
  major: number[];
  minor: number[];
  step: number;
}

function normalizeZero(v: number, eps: number): number {
  return Math.abs(v) < eps ? 0 : v;
}

/**
 * Generates snapped major ticks and interior minor subdivision coordinates inside [min, max].
 */
export function computeLinearGrid(
  min: number,
  max: number,
  targetMajor: number = 5,
  minorSubdivs: number = 4,
): LinearGrid {
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) {
    return { major: [], minor: [], step: 1 };
  }

  const step = computeNiceStep(max - min, targetMajor);
  const eps = 1e-9 * Math.max(1, Math.abs(step));

  const major: number[] = [];
  const iStart = Math.ceil((min - 1e-9 * step) / step);
  const iEnd = Math.floor((max + 1e-9 * step) / step);
  for (let i = iStart; i <= iEnd; i++) {
    const val = normalizeZero(Number((i * step).toPrecision(12)), eps);
    if (val >= min - 1e-9 * step && val <= max + 1e-9 * step) {
      major.push(val);
    }
  }

  const minor: number[] = [];
  const sub = Math.max(1, minorSubdivs);
  const minorStep = step / sub;
  const kStart = Math.ceil((min - 1e-9 * minorStep) / minorStep);
  const kEnd = Math.floor((max + 1e-9 * minorStep) / minorStep);
  for (let k = kStart; k <= kEnd; k++) {
    const val = normalizeZero(Number((k * minorStep).toPrecision(12)), eps);
    if (val < min - 1e-9 * minorStep || val > max + 1e-9 * minorStep) continue;
    // Skip coordinates that coincide with a major gridline
    const ratio = val / step;
    if (Math.abs(ratio - Math.round(ratio)) < 1e-5) continue;
    minor.push(val);
  }

  return { major, minor, step };
}

/**
 * Formats an axis tick value cleanly according to its step resolution.
 */
export function formatTick(val: number, step: number): string {
  if (Math.abs(val) < 1e-9 * Math.max(1, step)) return '0';
  let decimals = 0;
  if (step < 0.01 - 1e-9) decimals = 3;
  else if (step < 0.1 - 1e-9) decimals = 2;
  else if (step < 1 - 1e-9) {
    decimals = Math.abs(step * 4 - Math.round(step * 4)) < 1e-6 &&
      Math.abs(step * 2 - Math.round(step * 2)) > 1e-6
      ? 2
      : 1;
  }
  const num = Number(val.toFixed(decimals));
  return Object.is(num, -0) || num === 0 ? '0' : String(num);
}
