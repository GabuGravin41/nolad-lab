import { useEffect, useRef, useState } from 'react';
import { initWasm } from '../engine/wasmLoader';
import type { FlagshipSample } from '../plots/FlagshipSparklineGrid';
import { computeLockMask, type GearDriveMode, useFlagshipStore } from '../store/useFlagshipStore';
import type { Flagship12DofEngine } from '../wasm-pkg/nolad_engine';
import {
  PAPER_TOKENS,
  type Point,
  drawDamper,
  drawDisk,
  drawForceArrow,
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
  omega6: number;
  tau6: number;
}

export interface FlagshipMechanicsSnapshot {
  t: number;
  x: number;
  vx: number;
  y: number;
  u: number;
  w: number;
  z: number;
  beta: number;
  phi: number;
  fK1: number;
  fC1: number;
  fRackOnPinion: number;
  fToothMesh: number;
  tauPinionMesh: number;
  tauGear6Mesh: number;
  fK2: number;
  tCable: number;
  fK3: number;
  fK4: number;
  fK5: number;
  fStrutL: number;
  fStrutR: number;
  fRoll: number;
  thetaP: number;
  omegaP: number;
  theta6: number;
  omega6: number;
  gearPower: number;
  rPinion: number;
  rGear6: number;
  bEff: number;
  eKin: number;
  ePotSpring: number;
  ePotGrav: number;
  eKinGear: number;
  tau6Input: number;
  gearRatio: number;
}

interface Flagship12DofStageProps {
  historyRef: React.MutableRefObject<FlagshipSample[]>;
  onSnapshot?: (snap: FlagshipLiveSnapshot) => void;
  onMechanics?: (mech: FlagshipMechanicsSnapshot) => void;
  compact?: boolean;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
}

type DragBodyId = 0 | 1 | 2 | 3 | 4 | 5 | 6;

interface HitCircle {
  body: DragBodyId;
  x: number;
  y: number;
  r: number;
}

function encodeGearMode(mode: GearDriveMode): number {
  if (mode === 'step') return 1;
  if (mode === 'sine') return 2;
  return 0;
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

  ctx.fillStyle = PAPER_TOKENS.paper;
  ctx.strokeStyle = PAPER_TOKENS.ink;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(cx, cy, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawCurvedTorqueArrow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  tau: number,
  showLabel: boolean,
) {
  const dir = tau >= 0 ? -1 : 1; // positive tau6 = CCW (negative canvas angle)
  const startA = -Math.PI * 0.72;
  const sweep = Math.min(1.5, Math.max(0.55, Math.abs(tau) * 0.2)) * dir;
  const endA = startA + sweep;

  ctx.save();
  ctx.strokeStyle = PAPER_TOKENS.crimson;
  ctx.fillStyle = PAPER_TOKENS.crimson;
  ctx.lineWidth = 1.65;
  ctx.beginPath();
  ctx.arc(cx, cy, r, startA, endA, dir < 0);
  ctx.stroke();

  const tx = cx + Math.cos(endA) * r;
  const ty = cy + Math.sin(endA) * r;
  const tangentAng = endA + (dir < 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
  const head = 6.5;
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(tx - Math.cos(tangentAng - 0.45) * head, ty - Math.sin(tangentAng - 0.45) * head);
  ctx.lineTo(tx - Math.cos(tangentAng + 0.45) * head, ty - Math.sin(tangentAng + 0.45) * head);
  ctx.closePath();
  ctx.fill();

  if (showLabel) {
    ctx.font = 'italic 600 10.5px "STIX Two Text", Georgia, serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('τ₆', cx - r - 4, cy - r * 0.35);
  }
  ctx.restore();
}

function drawFbdVec(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  fx: number,
  fy: number,
  label: string,
  color: string,
  showText: boolean,
) {
  const mag = Math.hypot(fx, fy);
  if (mag < 0.4) return;
  const len = Math.max(9, Math.min(40, mag * 1.35));
  const ux = fx / mag;
  const uy = fy / mag;
  drawForceArrow(
    ctx,
    { x: ox, y: oy },
    { x: ox + ux * len, y: oy + uy * len },
    showText ? `${label} ${mag.toFixed(1)}N` : '',
    color,
  );
}

export function Flagship12DofStage({
  historyRef,
  onSnapshot,
  onMechanics,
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
  const showLabels = useFlagshipStore((s) => s.showLabels);
  const showTrail = useFlagshipStore((s) => s.showTrail);
  const showForces = useFlagshipStore((s) => s.showForces);
  const resetToken = useFlagshipStore((s) => s.resetToken);
  const perturbToken = useFlagshipStore((s) => s.perturbToken);
  const clearTrailToken = useFlagshipStore((s) => s.clearTrailToken);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const showLabelsRef = useRef(showLabels);
  showLabelsRef.current = showLabels;
  const showTrailRef = useRef(showTrail);
  showTrailRef.current = showTrail;
  const showForcesRef = useRef(showForces);
  showForcesRef.current = showForces;
  const onSnapshotRef = useRef(onSnapshot);
  onSnapshotRef.current = onSnapshot;
  const onMechanicsRef = useRef(onMechanics);
  onMechanicsRef.current = onMechanics;

  const sizeRef = useRef<{ width: number; height: number }>({ width: 720, height: 420 });
  const hitCirclesRef = useRef<HitCircle[]>([]);
  const beamBoxRef = useRef<{ cx: number; cy: number; halfSpan: number; beta: number }>({
    cx: 320,
    cy: 160,
    halfSpan: 120,
    beta: 0,
  });
  const dragRef = useRef<{
    body: DragBodyId | -1;
    hoverBody: DragBodyId | -1;
    px: number;
    py: number;
  }>({
    body: -1,
    hoverBody: -1,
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
      eng.set_params(p.gravity, p.stiffnessScale, p.dampingScale, p.ignoreFriction, p.j6, p.gearRatio);
      eng.set_gear_drive(encodeGearMode(p.gearDriveMode), p.gearTorqueAmp, p.gearTorqueFreq);
      eng.set_locks(computeLockMask(p));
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
    const eng = engineRef.current;
    if (!eng) return;
    eng.set_params(
      params.gravity,
      params.stiffnessScale,
      params.dampingScale,
      params.ignoreFriction,
      params.j6,
      params.gearRatio,
    );
    eng.set_gear_drive(encodeGearMode(params.gearDriveMode), params.gearTorqueAmp, params.gearTorqueFreq);
    eng.set_locks(computeLockMask(params));
  }, [params]);

  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.reset_canonical();
    eng.set_params(
      paramsRef.current.gravity,
      paramsRef.current.stiffnessScale,
      paramsRef.current.dampingScale,
      paramsRef.current.ignoreFriction,
      paramsRef.current.j6,
      paramsRef.current.gearRatio,
    );
    eng.set_gear_drive(
      encodeGearMode(paramsRef.current.gearDriveMode),
      paramsRef.current.gearTorqueAmp,
      paramsRef.current.gearTorqueFreq,
    );
    eng.set_locks(computeLockMask(paramsRef.current));
    historyRef.current = [];
    trailRef.current = [];
  }, [resetToken, historyRef]);

  useEffect(() => {
    if (perturbToken === 0) return;
    engineRef.current?.apply_perturbation();
  }, [perturbToken]);

  useEffect(() => {
    if (clearTrailToken === 0) return;
    trailRef.current = [];
  }, [clearTrailToken]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width < 10 || rect.height < 10) return;
      sizeRef.current = {
        width: Math.max(120, Math.floor(rect.width)),
        height: Math.max(80, Math.floor(rect.height)),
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
        const scale = Math.max(24, Math.min(102, Math.min(width / 7.2, height / 4.3)));

        let dragBody = -1;
        let dragFx = 0;
        let dragFy = 0;
        let activeAnchor: Point | null = null;

        if (dragRef.current.body >= 0) {
          dragBody = dragRef.current.body;
          const anchor = hitCirclesRef.current.find((c) => c.body === dragBody);
          if (anchor) {
            activeAnchor = { x: anchor.x, y: anchor.y };
            const dxPx = dragRef.current.px - anchor.x;
            const dyPx = dragRef.current.py - anchor.y;
            dragFx = Math.max(-45, Math.min(45, (dxPx / scale) * 28));
            dragFy = Math.max(-45, Math.min(45, (-dyPx / scale) * 28));
          }
        }

        if (playingRef.current) {
          eng.step(rawDt * speedRef.current, dragBody, dragFx, dragFy);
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
        const theta7 = st[10];
        const theta8 = st[11];
        const colS = st[12];
        const omega6 = st[13];
        const energy = st[14];
        const tau6 = st.length > 17 ? st[17] : 0;

        const mech =
          onMechanicsRef.current || showForcesRef.current ? eng.get_mechanics() : null;

        if (playingRef.current) {
          const hist = historyRef.current;
          const lastT = hist.length > 0 ? hist[hist.length - 1].t : -1;
          if (t > lastT + 0.015 || hist.length === 0) {
            hist.push({ t, z, beta, phi, x, y, u, theta7, theta8, s: colS });
            if (hist.length > 360) hist.shift();
          }
        }

        if (now - lastTelemetryRef.current > 66) {
          lastTelemetryRef.current = now;
          if (onSnapshotRef.current) {
            onSnapshotRef.current({ t, energy, theta7, theta8, beta, s: colS, omega6, tau6 });
          }
          if (onMechanicsRef.current && mech && mech.length >= 26) {
            onMechanicsRef.current({
              t,
              x,
              vx: mech[15] * mech[19],
              y,
              u,
              w,
              z,
              beta,
              phi,
              fK1: mech[0],
              fC1: mech[1],
              fRackOnPinion: mech[2],
              fToothMesh: mech[3],
              tauPinionMesh: mech[4],
              tauGear6Mesh: mech[5],
              fK2: mech[6],
              tCable: mech[7],
              fK3: mech[8],
              fK4: mech[9],
              fK5: mech[10],
              fStrutL: mech[11],
              fStrutR: mech[12],
              fRoll: mech[13],
              thetaP: mech[14],
              omegaP: mech[15],
              theta6: mech[16],
              omega6: mech[17],
              gearPower: mech[18],
              rPinion: mech[19],
              rGear6: mech[20],
              bEff: mech[21],
              eKin: mech[22],
              ePotSpring: mech[23],
              ePotGrav: mech[24],
              eKinGear: mech[25],
              tau6Input: tau6,
              gearRatio: paramsRef.current.gearRatio,
            });
          }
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

            // Exam paper grid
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

            const labelsVisible = showLabelsRef.current && scale >= 36;
            const forcesVisible = showForcesRef.current && mech !== null;
            const labelFont = 'italic 500 10.5px "STIX Two Text", Georgia, serif';

            // Exam header strip
            ctx.fillStyle = PAPER_TOKENS.muted;
            ctx.font = 'italic 10px "STIX Two Text", Georgia, serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'alphabetic';
            ctx.fillText('Final Exam · Engineering Mechanics II · Problem 7 (12-DOF)', 14, 15);
            ctx.textAlign = 'right';
            ctx.font = '600 10.5px "JetBrains Mono", monospace';
            ctx.fillStyle = PAPER_TOKENS.ink;
            ctx.fillText(`t = ${t.toFixed(2)} s`, width - (onToggleExpand ? 44 : 14), 15);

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

            // World geometry layout
            const cx = width * 0.45;
            const ceilingY = Math.max(42, Math.min(62, height * 0.14));
            const beamSpanPx = 3.55 * scale;
            const halfBeamPx = beamSpanPx * 0.5;
            const beamEquilY = ceilingY + 1.24 * scale;

            const swayPx = 0.65 * scale * Math.sin(phi);
            const beamCx = cx + swayPx;
            const beamCy = beamEquilY + z * scale * 0.85;
            const cosB = Math.cos(beta);
            const sinB = Math.sin(beta);
            const beamToWorld = (lx: number, ly: number): Point => ({
              x: beamCx + lx * cosB - ly * sinB,
              y: beamCy + lx * sinB + ly * cosB,
            });

            beamBoxRef.current = { cx: beamCx, cy: beamCy, halfSpan: halfBeamPx, beta };

            const hingeInset = 10;
            const leftTopAnchor: Point = { x: cx - halfBeamPx + hingeInset, y: ceilingY };
            const rightTopAnchor: Point = { x: cx + halfBeamPx - hingeInset, y: ceilingY };
            const leftHinge = beamToWorld(-halfBeamPx + hingeInset, -4);
            const rightHinge = beamToWorld(halfBeamPx - hingeInset, -4);

            // Ceiling plate
            drawGround(
              ctx,
              { x: leftTopAnchor.x - 42, y: ceilingY },
              { x: rightTopAnchor.x + 68, y: ceilingY },
              'top',
            );

            // Left Suspension Strut: yoke centered on k_phi spiral pin
            const sDirX = leftHinge.x - leftTopAnchor.x;
            const sDirY = leftHinge.y - leftTopAnchor.y;
            const sLen = Math.max(1, Math.hypot(sDirX, sDirY));
            const sUx = sDirX / sLen;
            const sUy = sDirY / sLen;
            const sNormX = -sUy;
            const sNormY = sUx;
            const yokeOff = Math.min(8, sLen * 0.12);
            const yokeHalf = 8;

            const lTopYoke: Point = {
              x: leftTopAnchor.x + sUx * yokeOff,
              y: leftTopAnchor.y + sUy * yokeOff,
            };
            const lBotYoke: Point = {
              x: leftHinge.x - sUx * yokeOff,
              y: leftHinge.y - sUy * yokeOff,
            };

            ctx.strokeStyle = PAPER_TOKENS.ink;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(leftTopAnchor.x, leftTopAnchor.y);
            ctx.lineTo(lTopYoke.x, lTopYoke.y);
            ctx.moveTo(lTopYoke.x - sNormX * yokeHalf, lTopYoke.y - sNormY * yokeHalf);
            ctx.lineTo(lTopYoke.x + sNormX * yokeHalf, lTopYoke.y + sNormY * yokeHalf);
            ctx.moveTo(lBotYoke.x - sNormX * yokeHalf, lBotYoke.y - sNormY * yokeHalf);
            ctx.lineTo(lBotYoke.x + sNormX * yokeHalf, lBotYoke.y + sNormY * yokeHalf);
            ctx.moveTo(lBotYoke.x, lBotYoke.y);
            ctx.lineTo(leftHinge.x, leftHinge.y);
            ctx.stroke();

            drawSpring(
              ctx,
              { x: lTopYoke.x - sNormX * yokeHalf, y: lTopYoke.y - sNormY * yokeHalf },
              { x: lBotYoke.x - sNormX * yokeHalf, y: lBotYoke.y - sNormY * yokeHalf },
              9,
              9.5,
              PAPER_TOKENS.ink,
            );
            drawDamper(
              ctx,
              { x: lTopYoke.x + sNormX * yokeHalf, y: lTopYoke.y + sNormY * yokeHalf },
              { x: lBotYoke.x + sNormX * yokeHalf, y: lBotYoke.y + sNormY * yokeHalf },
              10,
              paramsRef.current.ignoreFriction ? PAPER_TOKENS.muted : PAPER_TOKENS.sage,
            );

            drawTorsionSpiral(
              ctx,
              leftTopAnchor.x,
              leftTopAnchor.y,
              Math.max(7, Math.min(12, 0.13 * scale)),
              phi,
            );

            // Right Suspension Strut: pivot O, dashed vertical, phi arc, yoke
            const rDirX = rightHinge.x - rightTopAnchor.x;
            const rDirY = rightHinge.y - rightTopAnchor.y;
            const rLen = Math.max(1, Math.hypot(rDirX, rDirY));
            const rUx = rDirX / rLen;
            const rUy = rDirY / rLen;
            const rNormX = -rUy;
            const rNormY = rUx;
            const rYokeOff = Math.min(8, rLen * 0.12);

            ctx.save();
            ctx.strokeStyle = PAPER_TOKENS.muted;
            ctx.lineWidth = 0.9;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.moveTo(rightTopAnchor.x, rightTopAnchor.y);
            ctx.lineTo(rightTopAnchor.x, rightTopAnchor.y + Math.min(64, rLen * 0.55));
            ctx.stroke();
            ctx.setLineDash([]);

            const rStrutAngle = Math.atan2(rDirY, rDirX);
            if (Math.abs(rStrutAngle - Math.PI * 0.5) > 0.02) {
              ctx.strokeStyle = PAPER_TOKENS.slate;
              ctx.lineWidth = 1.05;
              ctx.beginPath();
              ctx.arc(
                rightTopAnchor.x,
                rightTopAnchor.y,
                24,
                Math.min(Math.PI * 0.5, rStrutAngle),
                Math.max(Math.PI * 0.5, rStrutAngle),
              );
              ctx.stroke();
            }
            ctx.restore();

            const rTopYoke: Point = {
              x: rightTopAnchor.x + rUx * rYokeOff,
              y: rightTopAnchor.y + rUy * rYokeOff,
            };
            const rBotYoke: Point = {
              x: rightHinge.x - rUx * rYokeOff,
              y: rightHinge.y - rUy * rYokeOff,
            };

            ctx.strokeStyle = PAPER_TOKENS.ink;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(rightTopAnchor.x, rightTopAnchor.y);
            ctx.lineTo(rTopYoke.x, rTopYoke.y);
            ctx.moveTo(rTopYoke.x - rNormX * yokeHalf, rTopYoke.y - rNormY * yokeHalf);
            ctx.lineTo(rTopYoke.x + rNormX * yokeHalf, rTopYoke.y + rNormY * yokeHalf);
            ctx.moveTo(rBotYoke.x - rNormX * yokeHalf, rBotYoke.y - rNormY * yokeHalf);
            ctx.lineTo(rBotYoke.x + rNormX * yokeHalf, rBotYoke.y + rNormY * yokeHalf);
            ctx.moveTo(rBotYoke.x, rBotYoke.y);
            ctx.lineTo(rightHinge.x, rightHinge.y);
            ctx.stroke();

            drawSpring(
              ctx,
              { x: rTopYoke.x + rNormX * yokeHalf, y: rTopYoke.y + rNormY * yokeHalf },
              { x: rBotYoke.x + rNormX * yokeHalf, y: rBotYoke.y + rNormY * yokeHalf },
              10,
              9.5,
              PAPER_TOKENS.slate,
            );
            drawDamper(
              ctx,
              { x: rTopYoke.x - rNormX * yokeHalf, y: rTopYoke.y - rNormY * yokeHalf },
              { x: rBotYoke.x - rNormX * yokeHalf, y: rBotYoke.y - rNormY * yokeHalf },
              10,
              paramsRef.current.ignoreFriction ? PAPER_TOKENS.muted : PAPER_TOKENS.sage,
            );

            ctx.fillStyle = PAPER_TOKENS.paper;
            ctx.strokeStyle = PAPER_TOKENS.ink;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(rightTopAnchor.x, rightTopAnchor.y, 3.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            if (labelsVisible) {
              ctx.fillStyle = PAPER_TOKENS.ink;
              ctx.font = labelFont;
              ctx.textAlign = 'right';
              ctx.fillText('k_φ', leftTopAnchor.x - 15, ceilingY + 17);
              const lMidX = (lTopYoke.x + lBotYoke.x) * 0.5;
              const lMidY = (lTopYoke.y + lBotYoke.y) * 0.5;
              ctx.fillStyle = paramsRef.current.ignoreFriction
                ? PAPER_TOKENS.muted
                : PAPER_TOKENS.sage;
              ctx.fillText('c_L', lMidX + sNormX * 17, lMidY + sNormY * 17 + 3);
              ctx.textAlign = 'left';
              ctx.fillStyle = PAPER_TOKENS.ink;
              ctx.fillText('k_L', lMidX - sNormX * 15, lMidY - sNormY * 15 + 3);

              ctx.fillStyle = PAPER_TOKENS.ink;
              ctx.fillText('O', rightTopAnchor.x + 8, ceilingY + 13);
              ctx.fillStyle = PAPER_TOKENS.slate;
              ctx.fillText('φ', rightTopAnchor.x + 7, ceilingY + 34);
              const rMidX = (rTopYoke.x + rBotYoke.x) * 0.5;
              const rMidY = (rTopYoke.y + rBotYoke.y) * 0.5;
              ctx.fillStyle = PAPER_TOKENS.ink;
              ctx.fillText('k_R', rMidX - rNormX * 16, rMidY - rNormY * 16 + 3);
            }

            if (forcesVisible && mech) {
              drawFbdVec(ctx, leftHinge.x, leftHinge.y, 0, -mech[11], 'F_L', PAPER_TOKENS.sage, scale >= 42);
              drawFbdVec(ctx, rightHinge.x, rightHinge.y, 0, -mech[12], 'F_R', PAPER_TOKENS.slate, scale >= 42);
            }

            // Vertical z(t) double-headed indicator arrow on far left
            const zIndicatorX = Math.max(28, leftTopAnchor.x - 36);
            ctx.save();
            ctx.strokeStyle = PAPER_TOKENS.crimson;
            ctx.fillStyle = PAPER_TOKENS.crimson;
            ctx.lineWidth = 1.1;
            const zTop = beamEquilY - 22;
            const zBot = beamEquilY + 22;
            ctx.beginPath();
            ctx.moveTo(zIndicatorX, zTop);
            ctx.lineTo(zIndicatorX, zBot);
            ctx.stroke();
            for (const [tipY, dir] of [
              [zTop, -1],
              [zBot, 1],
            ] as const) {
              ctx.beginPath();
              ctx.moveTo(zIndicatorX, tipY);
              ctx.lineTo(zIndicatorX - 3, tipY - dir * 5.5);
              ctx.lineTo(zIndicatorX + 3, tipY - dir * 5.5);
              ctx.closePath();
              ctx.fill();
            }
            if (labelsVisible) {
              ctx.font = labelFont;
              ctx.textAlign = 'right';
              ctx.fillText('z(t)', zIndicatorX - 5, beamEquilY + 4);
            }
            ctx.restore();

            // Beam-frame shared-module kinematics
            const trackPxPerM = 0.95 * scale;
            const diskR = Math.max(15, 0.27 * scale);
            const diskRestX = -0.34 * halfBeamPx;
            const diskLocalX = diskRestX + x * trackPxPerM;
            const diskLocalY = -6 - diskR;
            const blockW = Math.max(26, 0.34 * scale);
            const blockH = Math.max(20, 0.24 * scale);
            const m3LocalX = 0.38 * halfBeamPx + y * trackPxPerM;
            const m3LocalY = -6 - blockH;
            const m4LocalW = Math.max(22, 0.24 * scale);
            const m4LocalH = Math.max(18, 0.19 * scale);
            const postTopY = m3LocalY - 0.76 * scale;
            const m4LocalY = Math.max(
              postTopY + 3,
              Math.min(m3LocalY - m4LocalH - 5, m3LocalY - 0.36 * scale - m4LocalH + u * scale * 0.55),
            );
            const pulleyX = halfBeamPx + 8;
            const pulleyY = 0;
            const pulleyR = Math.max(9, 0.14 * scale);

            // Exact shared-module rack, pinion N2=10, gear N1 geometry
            const n2 = 10;
            const n1 = Math.max(8, Math.min(22, Math.round(paramsRef.current.gearRatio * n2)));
            const r_p_px = 0.16 * trackPxPerM;
            const modPx = (2 * r_p_px) / n2;
            const r_6_px = (n1 * modPx) / 2;
            const p_c = Math.PI * modPx;
            const addPx = 0.78 * modPx;
            const dedPx = 0.98 * modPx;

            const rackY = 10;
            const rackBackH = 4.5;
            const yPitch = rackY + rackBackH + dedPx;
            const yRoot = yPitch - dedPx;
            const yTip = yPitch + addPx;
            const rackHalfLen = Math.max(28, 0.5 * scale);

            const g2X = diskRestX;
            const g2Y = yPitch + r_p_px;
            const centerDist = r_p_px + r_6_px;
            const sinAlpha = Math.max(
              0.36,
              Math.min(0.88, (r_6_px - r_p_px + 2 * addPx + 5) / centerDist),
            );
            const alpha = Math.asin(sinAlpha);
            const g1X = g2X - centerDist * Math.cos(alpha);
            const g1Y = g2Y + centerDist * sinAlpha;

            // Phase-locked gear rotation angles (exact zero slip)
            const thetaP = x / 0.16;
            const phi2 = thetaP - Math.PI * 0.5 + Math.PI / n2;
            const beta12 = Math.atan2(g2Y - g1Y, g2X - g1X);
            const beta21 = beta12 + Math.PI;
            const u2 = (n2 / (2 * Math.PI)) * (beta21 - phi2);
            const phi1 = beta12 - ((2 * Math.PI) / n1) * (0.5 - u2);

            const activeDragBody = dragRef.current.body;
            const hoverDragBody = dragRef.current.hoverBody;

            ctx.save();
            ctx.translate(beamCx, beamCy);
            ctx.rotate(beta);

            // Rigid beam body
            const beamHighlight = activeDragBody === 5 || hoverDragBody === 5;
            ctx.fillStyle = PAPER_TOKENS.surface;
            ctx.strokeStyle = beamHighlight ? PAPER_TOKENS.crimson : PAPER_TOKENS.ink;
            ctx.lineWidth = beamHighlight ? 2.2 : 1.75;
            ctx.fillRect(-halfBeamPx, -6, beamSpanPx, 12);
            ctx.strokeRect(-halfBeamPx, -6, beamSpanPx, 12);

            // Guide slot recessed into beam for disk-to-rack clevis pin
            const slotLeft = -0.82 * halfBeamPx;
            const slotRight = 0.04 * halfBeamPx;
            ctx.fillStyle = '#D5D1C7';
            ctx.strokeStyle = PAPER_TOKENS.muted;
            ctx.lineWidth = 0.9;
            ctx.fillRect(slotLeft, -2, slotRight - slotLeft, 4);
            ctx.strokeRect(slotLeft, -2, slotRight - slotLeft, 4);

            // Left upright wall bracket on beam
            const bracketX = -halfBeamPx + 14;
            ctx.strokeStyle = PAPER_TOKENS.ink;
            ctx.lineWidth = 1.75;
            ctx.beginPath();
            ctx.moveTo(bracketX, -6);
            ctx.lineTo(bracketX, -diskR * 2 - 4);
            ctx.stroke();

            // k1 & c1 between left bracket and disk m2
            drawSpring(
              ctx,
              { x: bracketX, y: diskLocalY - 6 },
              { x: diskLocalX - diskR * 0.88, y: diskLocalY - 6 },
              7,
              9.5,
              PAPER_TOKENS.ink,
            );
            drawDamper(
              ctx,
              { x: bracketX, y: diskLocalY + 11 },
              { x: diskLocalX - diskR * 0.88, y: diskLocalY + 11 },
              9.5,
              paramsRef.current.ignoreFriction ? PAPER_TOKENS.muted : PAPER_TOKENS.sage,
            );

            // Spring k2 between disk m2 and block m3
            drawSpring(
              ctx,
              { x: diskLocalX + diskR * 0.9, y: diskLocalY + 6 },
              { x: m3LocalX - blockW * 0.5, y: diskLocalY + 6 },
              6,
              9.5,
              PAPER_TOKENS.slate,
            );

            // Vertical clevis rod linking disk hub through beam slot to rack backing
            ctx.strokeStyle = PAPER_TOKENS.ink;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(diskLocalX, diskLocalY);
            ctx.lineTo(diskLocalX, rackY);
            ctx.stroke();

            // Machined toothed horizontal rack polygon riding below beam
            const rackLeft = diskLocalX - rackHalfLen;
            const rackRight = diskLocalX + rackHalfLen;
            const kMin = Math.ceil((rackLeft + 2 + 0.31 * p_c - diskLocalX) / p_c);
            const kMax = Math.floor((rackRight - 2 - 0.31 * p_c - diskLocalX) / p_c);

            ctx.fillStyle = PAPER_TOKENS.surface;
            ctx.strokeStyle = PAPER_TOKENS.ink;
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(rackLeft, rackY);
            ctx.lineTo(rackRight, rackY);
            ctx.lineTo(rackRight, yRoot);
            for (let k = kMax; k >= kMin; k--) {
              const tx = diskLocalX + k * p_c;
              ctx.lineTo(tx + 0.31 * p_c, yRoot);
              ctx.lineTo(tx + 0.16 * p_c, yTip);
              ctx.lineTo(tx - 0.16 * p_c, yTip);
              ctx.lineTo(tx - 0.31 * p_c, yRoot);
            }
            ctx.lineTo(rackLeft, yRoot);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Faint dashed rack pitch line
            if (labelsVisible || forcesVisible) {
              ctx.save();
              ctx.setLineDash([2.5, 2.5]);
              ctx.strokeStyle = PAPER_TOKENS.faint;
              ctx.lineWidth = 0.8;
              ctx.beginPath();
              ctx.moveTo(rackLeft, yPitch);
              ctx.lineTo(rackRight, yPitch);
              ctx.stroke();
              ctx.restore();
            }

            // Guide rollers cradling rack back
            for (const rx of [g2X - rackHalfLen * 0.34, g2X + rackHalfLen * 0.34]) {
              ctx.fillStyle = PAPER_TOKENS.paper;
              ctx.strokeStyle = PAPER_TOKENS.ink;
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.arc(rx, rackY - 2, 2.0, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }

            // Disk m2, R with eccentric marker dot
            const diskHighlight = activeDragBody === 1 || hoverDragBody === 1;
            drawDisk(
              ctx,
              diskLocalX,
              diskLocalY,
              diskR,
              psi,
              diskHighlight ? PAPER_TOKENS.crimson : PAPER_TOKENS.ink,
              PAPER_TOKENS.crimson,
            );
            ctx.fillStyle = PAPER_TOKENS.paper;
            ctx.strokeStyle = PAPER_TOKENS.ink;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(diskLocalX, diskLocalY, 2.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Block m3 + Vertical guide post + coil k3 + block m4
            const m3Highlight = activeDragBody === 2 || hoverDragBody === 2;
            drawMass(
              ctx,
              m3LocalX - blockW * 0.5,
              m3LocalY,
              blockW,
              blockH,
              'm₃',
              PAPER_TOKENS.slateTint,
              PAPER_TOKENS.ink,
              m3Highlight,
            );

            ctx.strokeStyle = PAPER_TOKENS.muted;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(m3LocalX, m3LocalY);
            ctx.lineTo(m3LocalX, postTopY);
            ctx.moveTo(m3LocalX - 6, postTopY);
            ctx.lineTo(m3LocalX + 6, postTopY);
            ctx.stroke();

            drawSpring(
              ctx,
              { x: m3LocalX, y: m3LocalY },
              { x: m3LocalX, y: m4LocalY + m4LocalH },
              6,
              9.5,
              PAPER_TOKENS.crimson,
            );

            const m4Highlight = activeDragBody === 3 || hoverDragBody === 3;
            drawMass(
              ctx,
              m3LocalX - m4LocalW * 0.5,
              m4LocalY,
              m4LocalW,
              m4LocalH,
              'm₄',
              PAPER_TOKENS.crimsonTint,
              PAPER_TOKENS.crimson,
              m4Highlight,
            );
            ctx.fillStyle = PAPER_TOKENS.ink;
            ctx.fillRect(m3LocalX - 2.5, m4LocalY - 2, 5, 2.5);
            ctx.fillRect(m3LocalX - 2.5, m4LocalY + m4LocalH - 0.5, 5, 2.5);

            // Pulley wheel Rp rotated by exact cable travel (y + w)/(2*0.22)
            const pulleySpin = (y + w) / (2 * 0.22);
            drawDisk(ctx, pulleyX, pulleyY, pulleyR, pulleySpin, PAPER_TOKENS.ink, PAPER_TOKENS.ink);
            ctx.beginPath();
            ctx.moveTo(m3LocalX + blockW * 0.5, m3LocalY + blockH * 0.45);
            ctx.lineTo(pulleyX, pulleyY - pulleyR);
            ctx.strokeStyle = PAPER_TOKENS.ink;
            ctx.lineWidth = 1.25;
            ctx.stroke();

            // Bearing hanger struts from beam bottom down to J6 & pinion centers
            ctx.strokeStyle = PAPER_TOKENS.ink;
            ctx.lineWidth = 1.35;
            ctx.beginPath();
            ctx.moveTo(g1X, 6);
            ctx.lineTo(g1X, g1Y);
            ctx.moveTo(g2X, 6);
            ctx.lineTo(g2X, g2Y);
            ctx.stroke();

            // Exact meshing gears with shared tooth module
            const g1Highlight = activeDragBody === 6 || hoverDragBody === 6;
            drawGear(
              ctx,
              g1X,
              g1Y,
              r_6_px,
              n1,
              phi1,
              g1Highlight ? PAPER_TOKENS.crimson : PAPER_TOKENS.ink,
              PAPER_TOKENS.surface,
              addPx,
              dedPx,
              labelsVisible || forcesVisible,
            );
            drawGear(
              ctx,
              g2X,
              g2Y,
              r_p_px,
              n2,
              phi2,
              PAPER_TOKENS.slate,
              PAPER_TOKENS.slateTint,
              addPx,
              dedPx,
              labelsVisible || forcesVisible,
            );

            // Pitch-point contact markers proving zero tooth slip
            if (labelsVisible || forcesVisible) {
              const gearPitchX = g1X + r_6_px * Math.cos(beta12);
              const gearPitchY = g1Y + r_6_px * Math.sin(beta12);
              ctx.fillStyle = PAPER_TOKENS.crimson;
              for (const pt of [
                { x: g2X, y: yPitch },
                { x: gearPitchX, y: gearPitchY },
              ]) {
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, 2.2, 0, Math.PI * 2);
                ctx.fill();
              }
            }

            if (Math.abs(tau6) > 0.05) {
              drawCurvedTorqueArrow(ctx, g1X, g1Y, r_6_px + addPx + 5, tau6, labelsVisible);
            }

            if (forcesVisible && mech) {
              drawFbdVec(ctx, diskLocalX - diskR, diskLocalY - 6, mech[0], 0, 'k₁', PAPER_TOKENS.ink, scale >= 42);
              drawFbdVec(ctx, g2X, yPitch, mech[2], 0, 'F_rack', PAPER_TOKENS.crimson, scale >= 42);
              drawFbdVec(ctx, m3LocalX - blockW * 0.5, diskLocalY + 6, -mech[6], 0, 'k₂', PAPER_TOKENS.slate, scale >= 42);
              drawFbdVec(ctx, m3LocalX, m4LocalY + m4LocalH, 0, -mech[8], 'k₃', PAPER_TOKENS.crimson, scale >= 42);
            }

            if (labelsVisible) {
              ctx.font = labelFont;
              ctx.textAlign = 'center';
              ctx.fillStyle = PAPER_TOKENS.ink;
              ctx.fillText('k₁', (bracketX + diskLocalX - diskR) * 0.5, diskLocalY - 12);
              ctx.fillStyle = PAPER_TOKENS.muted;
              ctx.fillText('c₁', (bracketX + diskLocalX - diskR) * 0.5, diskLocalY + 23);
              ctx.fillStyle = PAPER_TOKENS.ink;
              ctx.fillText('m₂, R', diskLocalX, diskLocalY - diskR - 6);
              ctx.fillStyle = PAPER_TOKENS.slate;
              ctx.fillText('k₂', (diskLocalX + diskR + m3LocalX - blockW * 0.5) * 0.5, diskLocalY - 2);
              ctx.fillStyle = PAPER_TOKENS.crimson;
              ctx.textAlign = 'left';
              ctx.fillText('k₃', m3LocalX + 8, (m3LocalY + m4LocalY + m4LocalH) * 0.5 + 3);
              ctx.fillStyle = PAPER_TOKENS.ink;
              ctx.fillText('R_p', pulleyX + pulleyR * 0.6, -pulleyR - 5);
              ctx.fillStyle = PAPER_TOKENS.muted;
              ctx.fillText('rack', rackRight + 4, rackY + 5);
              ctx.textAlign = 'right';
              ctx.fillStyle = PAPER_TOKENS.ink;
              ctx.fillText(`J₆ (${n1}T)`, g1X - r_6_px - addPx - 4, g1Y + 2);
              ctx.textAlign = 'left';
              ctx.fillStyle = PAPER_TOKENS.slate;
              ctx.fillText(`J_p (${n2}T)`, g2X + r_p_px + addPx + 4, g2Y + 3);
            }

            ctx.restore();

            // World-frame hanging mass m5 + spring k4 + raised ground support
            const pulleyCenterWorld = beamToWorld(pulleyX, pulleyY);
            const pulleyDropX = pulleyCenterWorld.x + pulleyR;
            const pulleyDropY = pulleyCenterWorld.y;
            const m5W = Math.max(28, 0.3 * scale);
            const m5H = Math.max(22, 0.25 * scale);
            const floorY = Math.min(height - 46, beamEquilY + 1.55 * scale);
            const m5MinY = pulleyDropY + m5H * 0.55 + 8;
            const m5MaxY = Math.max(m5MinY + 6, floorY - m5H * 0.5 - 24);
            const m5CenterY = Math.max(
              m5MinY,
              Math.min(m5MaxY, pulleyDropY + 0.44 * scale + w * scale * 0.65),
            );
            const m5X = pulleyDropX;

            ctx.strokeStyle = PAPER_TOKENS.ink;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(pulleyDropX, pulleyDropY);
            ctx.lineTo(m5X, m5CenterY - m5H * 0.5);
            ctx.stroke();

            const m5Highlight = activeDragBody === 4 || hoverDragBody === 4;
            drawMass(
              ctx,
              m5X - m5W * 0.5,
              m5CenterY - m5H * 0.5,
              m5W,
              m5H,
              'm₅',
              PAPER_TOKENS.surface,
              PAPER_TOKENS.ink,
              m5Highlight,
            );
            drawSpring(
              ctx,
              { x: m5X, y: m5CenterY + m5H * 0.5 },
              { x: m5X, y: floorY },
              7,
              9.5,
              PAPER_TOKENS.sage,
            );
            drawGround(
              ctx,
              { x: m5X - 26, y: floorY },
              { x: m5X + 26, y: floorY },
              'bottom',
            );
            if (labelsVisible) {
              ctx.fillStyle = PAPER_TOKENS.sage;
              ctx.font = labelFont;
              ctx.textAlign = 'left';
              ctx.fillText('k₄', m5X + 9, (m5CenterY + m5H * 0.5 + floorY) * 0.5 + 3);
            }
            if (forcesVisible && mech) {
              drawFbdVec(ctx, m5X, m5CenterY - m5H * 0.5, 0, -mech[7], 'T', PAPER_TOKENS.ink, scale >= 42);
              drawFbdVec(ctx, m5X, m5CenterY + m5H * 0.5, 0, -mech[9], 'k₄', PAPER_TOKENS.sage, scale >= 42);
            }

            // Double Pendulum + Telescoping Spring Collar m9
            const pendPivot = beamToWorld(0.22 * halfBeamPx, 6);
            const l1Px = 0.92 * scale;
            const l2Px = 0.85 * scale;

            const j7x = pendPivot.x + l1Px * Math.sin(theta7);
            const j7y = pendPivot.y + l1Px * Math.cos(theta7);
            const bobX = j7x + l2Px * Math.sin(theta8);
            const bobY = j7y + l2Px * Math.cos(theta8);

            if (playingRef.current) {
              trailRef.current.push({ x: bobX, y: bobY });
              if (trailRef.current.length > 180) trailRef.current.shift();
            }
            if (showTrailRef.current) {
              drawTrail(ctx, trailRef.current, PAPER_TOKENS.crimson);
            }

            // Rod 1 & Rod 2
            ctx.strokeStyle = PAPER_TOKENS.ink;
            ctx.lineWidth = 1.65;
            ctx.beginPath();
            ctx.moveTo(pendPivot.x, pendPivot.y);
            ctx.lineTo(j7x, j7y);
            ctx.lineTo(bobX, bobY);
            ctx.stroke();

            // Collar spring k5 + collar m9
            const sNorm = Math.max(0.18, Math.min(0.84, colS / 1.25));
            const collarCx = pendPivot.x + sNorm * l1Px * Math.sin(theta7);
            const collarCy = pendPivot.y + sNorm * l1Px * Math.cos(theta7);
            drawSpring(ctx, pendPivot, { x: collarCx, y: collarCy }, 6, 8.5, PAPER_TOKENS.sage);

            ctx.save();
            ctx.translate(collarCx, collarCy);
            ctx.rotate(-theta7);
            ctx.fillStyle = PAPER_TOKENS.sageTint;
            ctx.strokeStyle = PAPER_TOKENS.sage;
            ctx.lineWidth = 1.3;
            ctx.fillRect(-6.5, -8.5, 13, 17);
            ctx.strokeRect(-6.5, -8.5, 13, 17);
            ctx.restore();

            if (labelsVisible) {
              ctx.fillStyle = PAPER_TOKENS.sage;
              ctx.font = labelFont;
              ctx.textAlign = 'left';
              ctx.fillText('k₅', (pendPivot.x + collarCx) * 0.5 + 7, (pendPivot.y + collarCy) * 0.5 - 2);
              ctx.fillText('m₉', collarCx + 10, collarCy + 3);
            }

            // Elbow joint theta7
            ctx.fillStyle = '#FFFFFF';
            ctx.strokeStyle = PAPER_TOKENS.ink;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(j7x, j7y, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            if (labelsVisible) {
              ctx.fillStyle = PAPER_TOKENS.ink;
              ctx.font = labelFont;
              ctx.textAlign = 'left';
              ctx.fillText('θ₇', j7x + 7, j7y + 4);
            }

            // Crimson bob m8 (theta8)
            const bobHighlight = activeDragBody === 0 || hoverDragBody === 0;
            ctx.fillStyle = PAPER_TOKENS.crimson;
            ctx.strokeStyle = bobHighlight ? PAPER_TOKENS.crimson : PAPER_TOKENS.ink;
            ctx.lineWidth = bobHighlight ? 2.4 : 1.5;
            ctx.beginPath();
            ctx.arc(bobX, bobY, Math.max(6.5, 8.5 * Math.min(1, scale / 65)), 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            if (labelsVisible) {
              ctx.fillStyle = PAPER_TOKENS.crimson;
              ctx.font = 'italic 500 11px "STIX Two Text", Georgia, serif';
              ctx.textAlign = 'left';
              ctx.fillText('m₈ (θ₈)', bobX + 11, bobY + 4);
            }

            // Update hit-test coordinates for multi-body interaction
            const diskW = beamToWorld(diskLocalX, diskLocalY);
            const m3W = beamToWorld(m3LocalX, m3LocalY + blockH * 0.5);
            const m4W = beamToWorld(m3LocalX, m4LocalY + m4LocalH * 0.5);
            const gearW = beamToWorld(g1X, g1Y);

            hitCirclesRef.current = [
              { body: 0, x: bobX, y: bobY, r: 24 },
              { body: 3, x: m4W.x, y: m4W.y, r: Math.max(18, m4LocalW * 0.72) },
              { body: 1, x: diskW.x, y: diskW.y, r: Math.max(20, diskR + 6) },
              { body: 2, x: m3W.x, y: m3W.y, r: Math.max(20, blockW * 0.68) },
              { body: 4, x: m5X, y: m5CenterY, r: Math.max(20, m5W * 0.72) },
              { body: 6, x: gearW.x, y: gearW.y, r: Math.max(18, r_6_px + addPx + 4) },
              { body: 5, x: beamCx, y: beamCy, r: 22 },
            ];

            if (activeAnchor && dragBody >= 0) {
              drawForceArrow(
                ctx,
                activeAnchor,
                { x: dragRef.current.px, y: dragRef.current.py },
                'F_drag',
                PAPER_TOKENS.crimson,
              );
            }
          }
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [historyRef]);

  const hitTestBody = (px: number, py: number): DragBodyId | -1 => {
    for (const c of hitCirclesRef.current) {
      if (c.body === 5) continue;
      if (Math.hypot(px - c.x, py - c.y) <= c.r) return c.body;
    }
    const b = beamBoxRef.current;
    const dx = px - b.cx;
    const dy = py - b.cy;
    const lx = dx * Math.cos(b.beta) + dy * Math.sin(b.beta);
    const ly = -dx * Math.sin(b.beta) + dy * Math.cos(b.beta);
    if (Math.abs(lx) <= b.halfSpan && Math.abs(ly) <= 18) {
      return 5;
    }
    return -1;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const body = hitTestBody(px, py);
    if (body >= 0) {
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = { body, hoverBody: body, px, py };
      setCursorMode('grabbing');
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    if (dragRef.current.body >= 0) {
      dragRef.current.px = px;
      dragRef.current.py = py;
      return;
    }
    const hover = hitTestBody(px, py);
    dragRef.current.hoverBody = hover;
    setCursorMode(hover >= 0 ? 'grab' : 'default');
  };

  const handlePointerUp = () => {
    dragRef.current.body = -1;
    setCursorMode(dragRef.current.hoverBody >= 0 ? 'grab' : 'default');
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden rounded-lg border border-[#D8D5CC] bg-[#F8F7F2] ${
        compact ? 'h-full min-h-0' : 'h-[340px] sm:h-[430px]'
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
      <div className="pointer-events-none absolute left-3 bottom-2 hidden max-w-[calc(100%-24px)] truncate rounded bg-[#F8F7F2]/90 px-2 py-0.5 font-code text-[10px] text-[#6E6B63] sm:block">
        Drag bob m₈, disk m₂, blocks m₃–m₅, gear J₆, or beam
      </div>
      {onToggleExpand && (
        <button
          type="button"
          onClick={onToggleExpand}
          title={isExpanded ? 'Restore pane size (Esc)' : 'Expand mechanism pane'}
          className="absolute top-2 right-2.5 cursor-pointer rounded border border-[#D8D5CC] bg-white/90 px-2 py-0.5 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A]"
        >
          {isExpanded ? '⤡' : '⤢'}
        </button>
      )}
    </div>
  );
}
