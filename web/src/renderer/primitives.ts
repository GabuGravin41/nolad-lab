export interface Point {
  x: number;
  y: number;
}

export type HatchSide = 'left' | 'right' | 'top' | 'bottom';

export const PAPER_TOKENS = {
  paper: '#F8F7F2',
  surface: '#EFECE4',
  raised: '#FFFFFF',
  ink: '#1A1A1A',
  muted: '#6E6B63',
  faint: '#9B978C',
  grid: '#D8D5CC',
  crimson: '#B83A3A',
  crimsonTint: '#F4DFDD',
  slate: '#3B6E8C',
  slateTint: '#DFECF2',
  sage: '#4A7C59',
  sageTint: '#E2ECE5',
} as const;

const SERIF_FONT = '"STIX Two Text", "Latin Modern Roman", Georgia, serif';

/**
 * 1. Solid baseline with 45-degree technical drafting hatching.
 */
export function drawGround(
  ctx: CanvasRenderingContext2D,
  p1: Point,
  p2: Point,
  hatchSide: HatchSide = 'bottom',
  color: string = PAPER_TOKENS.ink,
): void {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-3) return;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.75;
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();

  // Hatch direction offset
  const hx = hatchSide === 'left' ? -8 : hatchSide === 'right' ? 8 : -7;
  const hy = hatchSide === 'top' ? -8 : hatchSide === 'bottom' ? 8 : 7;

  ctx.lineWidth = 1.05;
  ctx.strokeStyle = color;
  const spacing = 9;
  const steps = Math.floor(len / spacing);
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = (i * spacing) / len;
    const x = p1.x + dx * t;
    const y = p1.y + dy * t;
    ctx.moveTo(x, y);
    ctx.lineTo(x + hx, y + hy);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * 2. Procedural zig-zag coil spring between two anchor points.
 */
export function drawSpring(
  ctx: CanvasRenderingContext2D,
  p1: Point,
  p2: Point,
  coils: number = 9,
  width: number = 14,
  color: string = PAPER_TOKENS.ink,
): void {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-3) return;

  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  const lead = Math.min(12, len * 0.16);
  const bodyLen = Math.max(4, len - 2 * lead);
  const halfW = width * 0.5;
  const segs = Math.max(2, coils * 2);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.35;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  const startX = p1.x + ux * lead;
  const startY = p1.y + uy * lead;
  ctx.lineTo(startX, startY);

  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const along = lead + t * bodyLen;
    const side = i % 2 === 1 ? halfW : -halfW;
    ctx.lineTo(p1.x + ux * along + nx * side, p1.y + uy * along + ny * side);
  }

  const endX = p2.x - ux * lead;
  const endY = p2.y - uy * lead;
  ctx.lineTo(endX, endY);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();
  ctx.restore();
}

/**
 * 3. Procedural viscous dashpot damper between two anchor points.
 */
export function drawDamper(
  ctx: CanvasRenderingContext2D,
  p1: Point,
  p2: Point,
  width: number = 14,
  color: string = PAPER_TOKENS.sage,
): void {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  if (len < 4) return;

  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  const halfW = width * 0.5;
  const cylLen = Math.min(28, len * 0.42);
  const cylStart = len * 0.5 - cylLen * 0.5;
  const cylEnd = cylStart + cylLen;
  const pistonPos = len * 0.5;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.35;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Left rod to cylinder housing base
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p1.x + ux * cylStart, p1.y + uy * cylStart);
  ctx.stroke();

  // Open-ended cylinder cup facing p2
  const c1x = p1.x + ux * cylStart;
  const c1y = p1.y + uy * cylStart;
  const c2x = p1.x + ux * cylEnd;
  const c2y = p1.y + uy * cylEnd;

  ctx.beginPath();
  ctx.moveTo(c2x + nx * halfW, c2y + ny * halfW);
  ctx.lineTo(c1x + nx * halfW, c1y + ny * halfW);
  ctx.lineTo(c1x - nx * halfW, c1y - ny * halfW);
  ctx.lineTo(c2x - nx * halfW, c2y - ny * halfW);
  ctx.stroke();

  // Piston rod from p2 to piston head inside cylinder
  const px = p1.x + ux * pistonPos;
  const py = p1.y + uy * pistonPos;
  const headHalf = halfW * 0.72;

  ctx.beginPath();
  ctx.moveTo(p2.x, p2.y);
  ctx.lineTo(px, py);
  ctx.moveTo(px + nx * headHalf, py + ny * headHalf);
  ctx.lineTo(px - nx * headHalf, py - ny * headHalf);
  ctx.stroke();

  ctx.restore();
}

/**
 * 4. Rigid mass block with subtle accent tint, crisp ink border, and centered serif label.
 */
export function drawMass(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  fillTint: string,
  borderColor: string = PAPER_TOKENS.ink,
  isHighlighted: boolean = false,
): void {
  ctx.save();
  ctx.fillStyle = fillTint;
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = isHighlighted ? PAPER_TOKENS.crimson : borderColor;
  ctx.lineWidth = isHighlighted ? 2.25 : 1.75;
  ctx.strokeRect(x, y, w, h);

  const fontSize = Math.max(9.5, Math.min(16, Math.floor(Math.min(w * 0.52, h * 0.62))));
  ctx.fillStyle = borderColor;
  ctx.font = `italic 600 ${fontSize}px ${SERIF_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w * 0.5, y + h * 0.5 + 1);
  ctx.restore();
}

/**
 * 5. Rotating disk with crosshairs and eccentric marker dot.
 */
export function drawDisk(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  theta: number,
  color: string = PAPER_TOKENS.ink,
  markerColor: string = PAPER_TOKENS.crimson,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(theta);

  ctx.fillStyle = PAPER_TOKENS.surface;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = color;
  ctx.lineWidth = 1.75;
  ctx.stroke();

  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(-r, 0);
  ctx.lineTo(r, 0);
  ctx.moveTo(0, -r);
  ctx.lineTo(0, r);
  ctx.stroke();

  ctx.fillStyle = markerColor;
  ctx.beginPath();
  ctx.arc(r * 0.62, 0, Math.max(3, r * 0.14), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();
}

/**
 * 6. Procedural gear profile rotated by theta.
 */
export function drawGear(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  teeth: number,
  theta: number,
  color: string = PAPER_TOKENS.ink,
  fill: string = PAPER_TOKENS.surface,
  addendum?: number,
  dedendum?: number,
  showPitchCircle: boolean = false,
): void {
  const add = addendum ?? Math.max(2.5, r * 0.16);
  const ded = dedendum ?? Math.max(3.2, r * 0.20);
  const outerR = r + add;
  const innerR = Math.max(r * 0.42, r - ded);
  const step = (Math.PI * 2) / teeth;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(theta);

  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const aRl = a - step * 0.31;
    const aTl = a - step * 0.16;
    const aTr = a + step * 0.16;
    const aRr = a + step * 0.31;

    if (i === 0) {
      ctx.moveTo(Math.cos(aRl) * innerR, Math.sin(aRl) * innerR);
    } else {
      ctx.lineTo(Math.cos(aRl) * innerR, Math.sin(aRl) * innerR);
    }
    ctx.lineTo(Math.cos(aTl) * outerR, Math.sin(aTl) * outerR);
    ctx.lineTo(Math.cos(aTr) * outerR, Math.sin(aTr) * outerR);
    ctx.lineTo(Math.cos(aRr) * innerR, Math.sin(aRr) * innerR);
  }
  ctx.closePath();

  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.45;
  ctx.stroke();

  if (showPitchCircle) {
    ctx.save();
    ctx.setLineDash([2.5, 2.5]);
    ctx.strokeStyle = PAPER_TOKENS.faint;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Center hub & radial rotation spokes
  const hubR = r * 0.32;
  ctx.beginPath();
  ctx.arc(0, 0, hubR, 0, Math.PI * 2);
  ctx.fillStyle = PAPER_TOKENS.paper;
  ctx.fill();
  ctx.stroke();

  const spokeOuter = Math.max(hubR + 2, innerR * 0.88);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5;
    ctx.moveTo(Math.cos(a) * hubR, Math.sin(a) * hubR);
    ctx.lineTo(Math.cos(a) * spokeOuter, Math.sin(a) * spokeOuter);
  }
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(r * 0.58, 0, Math.max(1.8, r * 0.1), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * 7. Fading polyline motion trail from rolling buffer.
 */
export function drawTrail(
  ctx: CanvasRenderingContext2D,
  points: Point[],
  color: string = PAPER_TOKENS.crimson,
): void {
  if (points.length < 2) return;
  ctx.save();
  ctx.lineWidth = 1.0;
  ctx.lineCap = 'round';

  for (let i = 1; i < points.length; i++) {
    const alpha = (i / points.length) * 0.55;
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(points[i - 1].x, points[i - 1].y);
    ctx.lineTo(points[i].x, points[i].y);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * 8. Vector force arrow with serif label.
 */
export function drawForceArrow(
  ctx: CanvasRenderingContext2D,
  p1: Point,
  p2: Point,
  label: string,
  color: string = PAPER_TOKENS.crimson,
): void {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  if (len < 4) return;

  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const head = Math.min(9, len * 0.35);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.65;
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(p2.x, p2.y);
  ctx.lineTo(p2.x - ux * head + nx * (head * 0.45), p2.y - uy * head + ny * (head * 0.45));
  ctx.lineTo(p2.x - ux * head - nx * (head * 0.45), p2.y - uy * head - ny * (head * 0.45));
  ctx.closePath();
  ctx.fill();

  if (label) {
    ctx.font = `italic 500 13px ${SERIF_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(label, (p1.x + p2.x) * 0.5, Math.min(p1.y, p2.y) - 5);
  }
  ctx.restore();
}

/**
 * 9. Exam-sheet coordinate dimension arrow with dashed equilibrium marker.
 */
export function drawDimensionArrow(
  ctx: CanvasRenderingContext2D,
  xEquil: number,
  xCur: number,
  y: number,
  label: string,
  color: string = PAPER_TOKENS.ink,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.0;

  // Vertical tick at equilibrium
  ctx.beginPath();
  ctx.moveTo(xEquil, y - 5);
  ctx.lineTo(xEquil, y + 5);
  ctx.stroke();

  const dx = xCur - xEquil;
  if (Math.abs(dx) > 4) {
    const dir = Math.sign(dx);
    ctx.beginPath();
    ctx.moveTo(xEquil, y);
    ctx.lineTo(xCur, y);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(xCur, y);
    ctx.lineTo(xCur - dir * 6, y - 3);
    ctx.lineTo(xCur - dir * 6, y + 3);
    ctx.closePath();
    ctx.fill();
  }

  ctx.font = `italic 500 13px ${SERIF_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(label, (xEquil + xCur) * 0.5, y - 5);
  ctx.restore();
}
