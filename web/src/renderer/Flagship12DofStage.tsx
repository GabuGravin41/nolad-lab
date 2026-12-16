import { useEffect, useRef, useState } from 'react';
import { initWasm } from '../engine/wasmLoader';
import type { FlagshipSample } from '../plots/FlagshipSparklineGrid';
import { useFlagshipStore } from '../store/useFlagshipStore';
import type { Flagship12DofEngine } from '../wasm-pkg/nolad_engine';
import {
  PAPER_TOKENS,
  type Point,
  drawDamper,
  drawDisk,
  drawGear,
  drawGround,
  drawMass,
  drawSpring,
  drawTrail,
} from './primitives';

export interface FlagshipLiveSnapshot {
  t: number;
  energy: number;
  theta7: number;
  theta8: number;
  beta: number;
  s: number;
}

interface Flagship12DofStageProps {
  historyRef: React.MutableRefObject<FlagshipSample[]>;
  onSnapshot?: (snap: FlagshipLiveSnapshot) => void;
  compact?: boolean;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
}

function drawTorsionSpiral(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  maxR: number,
  twist: number,
) {
  ctx.save();
  ctx.strokeStyle = PAPER_TOKENS.ink;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  const turns = 2.6;
  const pts = 48;
  for (let i = 0; i <= pts; i++) {
    const f = i / pts;
    const ang = f * turns * Math.PI * 2 + twist * 1.5;
    const r = f * maxR;
    const x = cx + Math.cos(ang) * r;
    const y = cy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

export function Flagship12DofStage({
  historyRef,
  onSnapshot,
  compact = false,
  isExpanded = false,
  onToggleExpand,
}: Flagship12DofStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<Flagship12DofEngine | null>(null);
  const trailRef = useRef<Point[]>([]);
  const lastTelemetryRef = useRef<number>(0);

  const params = useFlagshipStore((s) => s.params);
  const playing = useFlagshipStore((s) => s.playing);
  const speed = useFlagshipStore((s) => s.speed);
  const resetToken = useFlagshipStore((s) => s.resetToken);
  const perturbToken = useFlagshipStore((s) => s.perturbToken);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const onSnapshotRef = useRef(onSnapshot);
  onSnapshotRef.current = onSnapshot;

  const sizeRef = useRef<{ width: number; height: number }>({ width: 720, height: 420 });
  const bobScreenRef = useRef<Point>({ x: 360, y: 310 });
  const dragRef = useRef<{ active: boolean; px: number; py: number }>({
    active: false,
    px: 0,
    py: 0,
  });
  const [cursorMode, setCursorMode] = useState<'default' | 'grab' | 'grabbing'>('default');

  // Engine initialization
  useEffect(() => {
    let alive = true;
    initWasm().then(({ Flagship12DofEngine }) => {
      if (!alive) return;
      const p = paramsRef.current;
      const eng = new Flagship12DofEngine();
      eng.set_params(p.gravity, p.stiffnessScale, p.dampingScale, p.ignoreFriction);
      engineRef.current = eng;
      historyRef.current = [];
      trailRef.current = [];
    });
    return () => {
      alive = false;
      engineRef.current?.free();
      engineRef.current = null;
    };
  }, [historyRef]);

  useEffect(() => {
    engineRef.current?.set_params(
      params.gravity,
      params.stiffnessScale,
      params.dampingScale,
      params.ignoreFriction,
    );
  }, [params]);

  useEffect(() => {
    if (resetToken === 0) return;
    engineRef.current?.reset_canonical();
    historyRef.current = [];
    trailRef.current = [];
  }, [resetToken, historyRef]);

  useEffect(() => {
    if (perturbToken === 0) return;
    engineRef.current?.apply_perturbation();
  }, [perturbToken]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      sizeRef.current = {
        width: Math.max(280, Math.floor(rect.width)),
        height: Math.max(220, Math.floor(rect.height)),
      };
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const rawDt = Math.min(0.04, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const eng = engineRef.current;
      const canvas = canvasRef.current;
      const { width, height } = sizeRef.current;

      if (eng) {
        const scale = Math.max(54, Math.min(102, Math.min(width / 7.2, height / 4.4)));

        let dragFx = 0;
        let dragFy = 0;
        if (dragRef.current.active) {
          const dxPx = dragRef.current.px - bobScreenRef.current.x;
          const dyPx = dragRef.current.py - bobScreenRef.current.y;
          dragFx = Math.max(-45, Math.min(45, (dxPx / scale) * 28));
          // World Y for bob_world_xy is upward positive, Canvas Y is downward positive
          dragFy = Math.max(-45, Math.min(45, (-dyPx / scale) * 28));
        }

        if (playingRef.current) {
          eng.step(rawDt * speedRef.current, dragFx, dragFy);
        }

        const st = eng.get_state();
        const t = st[0];
        const z = st[1];
        const beta = st[2];
        const phi = st[3];
        const x = st[4];
        const psi = st[5];
        const y = st[6];
        const u = st[7];
        const w = st[8];
        const theta6 = st[9];
        const theta7 = st[10];
        const theta8 = st[11];
        const colS = st[12];
        const energy = st[14];

        if (playingRef.current) {
          const hist = historyRef.current;
          const lastT = hist.length > 0 ? hist[hist.length - 1].t : -1;
          if (t > lastT + 0.015 || hist.length === 0) {
            hist.push({ t, z, beta, phi, x, y, u, theta7, theta8, s: colS });
            if (hist.length > 360) hist.shift();
          }
        }

        if (onSnapshotRef.current && now - lastTelemetryRef.current > 80) {
          lastTelemetryRef.current = now;
          onSnapshotRef.current({ t, energy, theta7, theta8, beta, s: colS });
        }

        if (canvas) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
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
            ctx.fillStyle = PAPER_TOKENS.paper;
            ctx.fillRect(0, 0, width, height);

            // Subtle exam paper grid
            ctx.strokeStyle = '#ECE9DF';
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            for (let gx = 0; gx <= width; gx += 28) {
              ctx.moveTo(gx, 0);
              ctx.lineTo(gx, height);
            }
            for (let gy = 0; gy <= height; gy += 28) {
              ctx.moveTo(0, gy);
              ctx.lineTo(width, gy);
            }
            ctx.stroke();

            // Exam header strip mirroring screenshots
            ctx.fillStyle = PAPER_TOKENS.muted;
            ctx.font = 'italic 10px "STIX Two Text", Georgia, serif';
            ctx.textAlign = 'left';
            ctx.fillText('Final Exam · Engineering Mechanics II · Problem 7 (12-DOF)', 14, 15);
            ctx.textAlign = 'right';
            ctx.font = '600 10.5px "JetBrains Mono", monospace';
            ctx.fillStyle = PAPER_TOKENS.ink;
            ctx.fillText(`t = ${t.toFixed(2)} s`, width - 44, 15);

            // Struck-through frictionless line when ignoreFriction is active
            ctx.textAlign = 'left';
            ctx.font = 'italic 10px "STIX Two Text", Georgia, serif';
            if (paramsRef.current.ignoreFriction) {
              ctx.fillStyle = PAPER_TOKENS.slate;
              ctx.fillText('Good news: we can ignore friction!', 14, 29);
              const fricText = 'c₁ = 0,  μ₁ = 0,  μ₆ = 0,  c_L = 0';
              ctx.fillStyle = PAPER_TOKENS.crimson;
              ctx.fillText(fricText, 190, 29);
              const tw = ctx.measureText(fricText).width;
              ctx.strokeStyle = PAPER_TOKENS.crimson;
              ctx.lineWidth = 0.9;
              ctx.beginPath();
              ctx.moveTo(190, 26);
              ctx.lineTo(190 + tw, 26);
              ctx.stroke();
            } else {
              ctx.fillStyle = PAPER_TOKENS.sage;
              ctx.fillText(
                `Viscous damping active (scale = ${paramsRef.current.dampingScale.toFixed(2)}×)`,
                14,
                29,
              );
            }

            // World geometry layout in pixels
            const cx = width * 0.46;
            const ceilingY = Math.max(48, height * 0.14);
            const beamSpanPx = 3.55 * scale;
            const halfBeamPx = beamSpanPx * 0.5;
            const beamEquilY = ceilingY + 1.28 * scale;

            const leftTopAnchor: Point = { x: cx - halfBeamPx - 14, y: ceilingY };
            const rightTopAnchor: Point = { x: cx + halfBeamPx + 6, y: ceilingY };

            // Ceiling plate
            drawGround(
              ctx,
              { x: cx - halfBeamPx - 58, y: ceilingY },
              { x: cx + halfBeamPx + 84, y: ceilingY },
              'top',
            );

            // Top-left spiral spring k_phi & right pivot O
            drawTorsionSpiral(ctx, leftTopAnchor.x, leftTopAnchor.y, 11, phi);
            ctx.fillStyle = PAPER_TOKENS.ink;
            ctx.font = 'italic 11px "STIX Two Text", Georgia, serif';
            ctx.textAlign = 'right';
            ctx.fillText('k_φ', leftTopAnchor.x - 14, ceilingY + 18);

            // Beam center with heave z and sway phi
            const swayPx = 0.65 * scale * Math.sin(phi);
            const beamCx = cx + swayPx;
            const beamCy = beamEquilY + z * scale * 0.85;

            const cosB = Math.cos(beta);
            const sinB = Math.sin(beta);
            const beamToWorld = (lx: number, ly: number): Point => ({
              x: beamCx + lx * cosB - ly * sinB,
              y: beamCy + lx * sinB + ly * cosB,
            });

            const leftHinge = beamToWorld(-halfBeamPx + 10, -4);
            const rightHinge = beamToWorld(halfBeamPx - 10, -4);

            // Left suspension strut: spring kL + parallel damper cL
            const strutDirX = leftHinge.x - leftTopAnchor.x;
            const strutDirY = leftHinge.y - leftTopAnchor.y;
            const strutLen = Math.max(1, Math.hypot(strutDirX, strutDirY));
            const pNormX = -strutDirY / strutLen;
            const pNormY = strutDirX / strutLen;
            drawSpring(
              ctx,
              { x: leftTopAnchor.x + pNormX * 8, y: leftTopAnchor.y + pNormY * 8 },
              { x: leftHinge.x + pNormX * 8, y: leftHinge.y + pNormY * 8 },
              10,
              11,
              PAPER_TOKENS.ink,
            );
            drawDamper(
              ctx,
              { x: leftTopAnchor.x - pNormX * 9, y: leftTopAnchor.y - pNormY * 9 },
              { x: leftHinge.x - pNormX * 9, y: leftHinge.y - pNormY * 9 },
              11,
              PAPER_TOKENS.muted,
            );

            // Right suspension strut: blue spring + kR damper
            const rDirX = rightHinge.x - rightTopAnchor.x;
            const rDirY = rightHinge.y - rightTopAnchor.y;
            const rLen = Math.max(1, Math.hypot(rDirX, rDirY));
            const rNormX = -rDirY / rLen;
            const rNormY = rDirX / rLen;
            drawSpring(
              ctx,
              { x: rightTopAnchor.x - rNormX * 8, y: rightTopAnchor.y - rNormY * 8 },
              { x: rightHinge.x - rNormX * 8, y: rightHinge.y - rNormY * 8 },
              11,
              11,
              PAPER_TOKENS.slate,
            );
            drawDamper(
              ctx,
              { x: rightTopAnchor.x + rNormX * 9, y: rightTopAnchor.y + rNormY * 9 },
              { x: rightHinge.x + rNormX * 9, y: rightHinge.y + rNormY * 9 },
              11,
              PAPER_TOKENS.muted,
            );

            // Vertical z(t) double arrow indicator on far left
            const zIndicatorX = Math.max(32, leftTopAnchor.x - 42);
            ctx.save();
            ctx.strokeStyle = PAPER_TOKENS.crimson;
            ctx.fillStyle = PAPER_TOKENS.crimson;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(zIndicatorX, beamEquilY - 22);
            ctx.lineTo(zIndicatorX, beamEquilY + 22);
            ctx.stroke();
            ctx.font = 'italic 11px "STIX Two Text", Georgia, serif';
            ctx.textAlign = 'right';
            ctx.fillText('z(t)', zIndicatorX - 5, beamEquilY + 4);
            ctx.restore();

            // Draw Beam-mounted upper assemblies inside rotated frame
            const diskR = 0.28 * scale;
            const diskLocalX = -0.34 * halfBeamPx + x * scale * 0.72;
            const diskLocalY = -6 - diskR;
            const blockW = 0.34 * scale;
            const blockH = 0.24 * scale;
            const m3LocalX = 0.38 * halfBeamPx + y * scale * 0.72;
            const m3LocalY = -6 - blockH;
            const m4LocalW = 0.24 * scale;
            const m4LocalH = 0.19 * scale;
            const m4LocalY = m3LocalY - 0.36 * scale - m4LocalH + u * scale * 0.55;

            ctx.save();
            ctx.translate(beamCx, beamCy);
            ctx.rotate(beta);

            // Rigid beam body
            ctx.fillStyle = PAPER_TOKENS.surface;
            ctx.strokeStyle = PAPER_TOKENS.ink;
            ctx.lineWidth = 1.75;
            ctx.fillRect(-halfBeamPx, -6, beamSpanPx, 12);
            ctx.strokeRect(-halfBeamPx, -6, beamSpanPx, 12);

            // Left upright wall bracket on beam
            const bracketX = -halfBeamPx + 14;
            ctx.beginPath();
            ctx.moveTo(bracketX, -6);
            ctx.lineTo(bracketX, -diskR * 2 - 4);
            ctx.stroke();

            // k1 & c1 between left bracket and rolling disk m2
            drawSpring(
              ctx,
              { x: bracketX, y: diskLocalY - 6 },
              { x: diskLocalX - diskR * 0.85, y: diskLocalY - 6 },
              7,
              10,
              PAPER_TOKENS.ink,
            );
            drawDamper(
              ctx,
              { x: bracketX, y: diskLocalY + 11 },
              { x: diskLocalX - diskR * 0.85, y: diskLocalY + 11 },
              10,
              PAPER_TOKENS.muted,
            );

            // Spring k2 between disk m2 and block m3
            drawSpring(
              ctx,
              { x: diskLocalX + diskR * 0.9, y: diskLocalY + 6 },
              { x: m3LocalX - blockW * 0.5, y: diskLocalY + 6 },
              6,
              10,
              PAPER_TOKENS.slate,
            );

            // Disk m2, R with eccentric marker dot
            drawDisk(ctx, diskLocalX, diskLocalY, diskR, psi, PAPER_TOKENS.ink, PAPER_TOKENS.crimson);
            ctx.fillStyle = PAPER_TOKENS.ink;
            ctx.font = 'italic 11px "STIX Two Text", Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('m₂, R', diskLocalX, diskLocalY - diskR - 6);

            // Mass m3 & vertical spring k3 + red mass m4
            drawMass(
              ctx,
              m3LocalX - blockW * 0.5,
              m3LocalY,
              blockW,
              blockH,
              'm₃',
              PAPER_TOKENS.slateTint,
              PAPER_TOKENS.ink,
            );
            drawSpring(
              ctx,
              { x: m3LocalX, y: m3LocalY },
              { x: m3LocalX, y: m4LocalY + m4LocalH },
              6,
              10,
              PAPER_TOKENS.crimson,
            );
            drawMass(
              ctx,
              m3LocalX - m4LocalW * 0.5,
              m4LocalY,
              m4LocalW,
              m4LocalH,
              'm₄',
              PAPER_TOKENS.crimsonTint,
              PAPER_TOKENS.crimson,
            );

            // Pulley wheel Rp at right end of beam
            const pulleyX = halfBeamPx + 8;
            const pulleyY = 0;
            const pulleyR = 0.14 * scale;
            drawDisk(ctx, pulleyX, pulleyY, pulleyR, y * 2.5, PAPER_TOKENS.ink, PAPER_TOKENS.ink);
            ctx.beginPath();
            ctx.moveTo(m3LocalX + blockW * 0.5, m3LocalY + blockH * 0.45);
            ctx.lineTo(pulleyX, pulleyY - pulleyR);
            ctx.strokeStyle = PAPER_TOKENS.ink;
            ctx.lineWidth = 1.25;
            ctx.stroke();

            // Meshing Gears J6 & Pinion below left-center of beam
            const g1X = -halfBeamPx * 0.54;
            const g1Y = 0.28 * scale;
            const g1R = 0.18 * scale;
            const g2R = 0.12 * scale;
            const g2X = g1X + g1R + g2R + 2;
            const g2Y = g1Y;
            ctx.strokeStyle = PAPER_TOKENS.ink;
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(g1X, 6);
            ctx.lineTo(g1X, g1Y);
            ctx.moveTo(g2X, 6);
            ctx.lineTo(g2X, g2Y);
            ctx.stroke();
            drawGear(ctx, g1X, g1Y, g1R, 14, theta6, PAPER_TOKENS.ink, PAPER_TOKENS.surface);
            drawGear(ctx, g2X, g2Y, g2R, 10, -theta6 * 1.5 + 0.15, PAPER_TOKENS.slate, PAPER_TOKENS.slateTint);

            ctx.restore();

            // Hanging mass m5 + spring k4 on right (world vertical frame)
            const pulleyEdgeWorld = beamToWorld(halfBeamPx + 8 + pulleyR, 0);
            const m5W = 0.25 * scale;
            const m5H = 0.23 * scale;
            const m5CenterY = Math.min(
              height - 62,
              pulleyEdgeWorld.y + 0.55 * scale + w * scale * 0.75,
            );
            const m5X = pulleyEdgeWorld.x;
            const floorY = height - 18;

            ctx.strokeStyle = PAPER_TOKENS.ink;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(pulleyEdgeWorld.x, pulleyEdgeWorld.y);
            ctx.lineTo(m5X, m5CenterY - m5H * 0.5);
            ctx.stroke();

            drawMass(
              ctx,
              m5X - m5W * 0.5,
              m5CenterY - m5H * 0.5,
              m5W,
              m5H,
              'm₅',
              PAPER_TOKENS.surface,
              PAPER_TOKENS.ink,
            );
            drawSpring(
              ctx,
              { x: m5X, y: m5CenterY + m5H * 0.5 },
              { x: m5X, y: floorY },
              8,
              10,
              PAPER_TOKENS.sage,
            );
            drawGround(
              ctx,
              { x: m5X - 24, y: floorY },
              { x: m5X + 24, y: floorY },
              'bottom',
            );

            // Double Pendulum + Telescoping Spring Collar m9 (theta7, theta8, s)
            const pendPivot = beamToWorld(0.06 * halfBeamPx, 6);
            const l1Px = 0.92 * scale;
            const l2Px = 0.85 * scale;

            const j7x = pendPivot.x + l1Px * Math.sin(theta7);
            const j7y = pendPivot.y + l1Px * Math.cos(theta7);
            const bobX = j7x + l2Px * Math.sin(theta8);
            const bobY = j7y + l2Px * Math.cos(theta8);
            bobScreenRef.current = { x: bobX, y: bobY };

            if (playingRef.current) {
              trailRef.current.push({ x: bobX, y: bobY });
              if (trailRef.current.length > 180) trailRef.current.shift();
            }
            drawTrail(ctx, trailRef.current, PAPER_TOKENS.crimson);

            // Rod 1 & Rod 2
            ctx.strokeStyle = PAPER_TOKENS.ink;
            ctx.lineWidth = 1.65;
            ctx.beginPath();
            ctx.moveTo(pendPivot.x, pendPivot.y);
            ctx.lineTo(j7x, j7y);
            ctx.lineTo(bobX, bobY);
            ctx.stroke();

            // Telescoping collar spring k5 + collar mass m9
            const sNorm = Math.max(0.18, Math.min(0.84, colS / 1.25));
            const collarCx = pendPivot.x + sNorm * l1Px * Math.sin(theta7);
            const collarCy = pendPivot.y + sNorm * l1Px * Math.cos(theta7);
            drawSpring(ctx, pendPivot, { x: collarCx, y: collarCy }, 6, 9, PAPER_TOKENS.sage);

            ctx.save();
            ctx.translate(collarCx, collarCy);
            ctx.rotate(-theta7);
            ctx.fillStyle = PAPER_TOKENS.sageTint;
            ctx.strokeStyle = PAPER_TOKENS.sage;
            ctx.lineWidth = 1.3;
            ctx.fillRect(-7, -9, 14, 18);
            ctx.strokeRect(-7, -9, 14, 18);
            ctx.restore();

            ctx.fillStyle = PAPER_TOKENS.sage;
            ctx.font = 'italic 10.5px "STIX Two Text", Georgia, serif';
            ctx.textAlign = 'left';
            ctx.fillText('m₉', collarCx + 11, collarCy + 3);

            // Elbow joint theta7
            ctx.fillStyle = '#FFFFFF';
            ctx.strokeStyle = PAPER_TOKENS.ink;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(j7x, j7y, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = PAPER_TOKENS.ink;
            ctx.fillText('θ₇', j7x + 7, j7y + 4);

            // Crimson bob m8 (theta8)
            ctx.fillStyle = PAPER_TOKENS.crimson;
            ctx.strokeStyle = dragRef.current.active ? PAPER_TOKENS.crimson : PAPER_TOKENS.ink;
            ctx.lineWidth = dragRef.current.active ? 2.4 : 1.5;
            ctx.beginPath();
            ctx.arc(bobX, bobY, 8.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = PAPER_TOKENS.crimson;
            ctx.font = 'italic 11px "STIX Two Text", Georgia, serif';
            ctx.fillText('m₈ (θ₈)', bobX + 12, bobY + 4);
          }
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [historyRef]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    if (Math.hypot(px - bobScreenRef.current.x, py - bobScreenRef.current.y) <= 28) {
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = { active: true, px, py };
      setCursorMode('grabbing');
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    if (dragRef.current.active) {
      dragRef.current.px = px;
      dragRef.current.py = py;
      return;
    }
    const nearBob =
      Math.hypot(px - bobScreenRef.current.x, py - bobScreenRef.current.y) <= 24;
    setCursorMode(nearBob ? 'grab' : 'default');
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
    setCursorMode('default');
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden rounded-lg border border-[#D8D5CC] bg-[#F8F7F2] ${
        compact ? 'h-full min-h-[240px]' : 'h-[390px] sm:h-[440px]'
      }`}
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ cursor: cursorMode, touchAction: 'none' }}
        className="block h-full w-full"
      />
      <div className="pointer-events-none absolute right-3 bottom-2 rounded bg-[#F8F7F2]/90 px-2 py-0.5 font-code text-[10px] text-[#6E6B63]">
        Drag crimson bob m₈ to perturb the 12-DOF pendulum
      </div>
      {onToggleExpand && (
        <button
          type="button"
          onClick={onToggleExpand}
          title={isExpanded ? 'Restore pane size (Esc)' : 'Expand mechanism pane'}
          className="absolute top-2.5 right-2.5 cursor-pointer rounded border border-[#D8D5CC] bg-white/90 px-2 py-0.5 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A]"
        >
          {isExpanded ? '⤡' : '⤢'}
        </button>
      )}
    </div>
  );
}
