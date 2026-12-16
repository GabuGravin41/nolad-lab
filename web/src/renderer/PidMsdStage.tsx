import { useEffect, useRef, useState } from 'react';
import { initWasm } from '../engine/wasmLoader';
import type { PidMsdEngine } from '../wasm-pkg/nolad_engine';
import type { PidHistorySample } from '../plots/PidSparklineGrid';
import { usePidStore } from '../store/usePidStore';
import {
  PAPER_TOKENS,
  type Point,
  drawDamper,
  drawDimensionArrow,
  drawForceArrow,
  drawGround,
  drawMass,
  drawSpring,
  drawTrail,
} from './primitives';

const TRACK_LEN_M = 6.0;
const MASS_WIDTH_M = 0.5;
const X_EQ_M = 2.25;
const X_MIN = -1.75;
const X_MAX = 3.5;

export interface PidLiveSnapshot {
  t: number;
  x: number;
  v: number;
  integral: number;
  uCtrl: number;
  r: number;
  energy: number;
  contactMask: number;
  saturated: boolean;
}

interface PidMsdStageProps {
  historyRef: React.MutableRefObject<PidHistorySample[]>;
  onSnapshot?: (snap: PidLiveSnapshot) => void;
  compact?: boolean;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
}

type DragTarget = 'none' | 'mass' | 'setpoint';

export function PidMsdStage({
  historyRef,
  onSnapshot,
  compact = false,
  isExpanded = false,
  onToggleExpand,
}: PidMsdStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<PidMsdEngine | null>(null);
  const trailRef = useRef<Point[]>([]);
  const lastTelemetryRef = useRef<number>(0);

  const params = usePidStore((s) => s.params);
  const playing = usePidStore((s) => s.playing);
  const speed = usePidStore((s) => s.speed);
  const initialState = usePidStore((s) => s.initialState);
  const resetToken = usePidStore((s) => s.resetToken);
  const impulseRequest = usePidStore((s) => s.impulseRequest);
  const setParam = usePidStore((s) => s.setParam);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const onSnapshotRef = useRef(onSnapshot);
  onSnapshotRef.current = onSnapshot;

  const dragRef = useRef<{
    target: DragTarget;
    cursorXm: number;
  }>({ target: 'none', cursorXm: 0 });
  const [cursorMode, setCursorMode] = useState<'default' | 'grab' | 'grabbing'>('default');

  const sizeRef = useRef<{ width: number; height: number }>({ width: 700, height: 320 });

  // Geometry helper kept consistent between pointer interaction and renderer
  const getGeom = (width: number, height: number) => {
    const marginL = 44;
    const marginR = 28;
    const trackPx = Math.max(120, width - marginL - marginR);
    const pxPerM = trackPx / TRACK_LEN_M;
    const mToPx = (mFromWall: number) => marginL + mFromWall * pxPerM;
    const pxToDispM = (px: number) => (px - marginL) / pxPerM - X_EQ_M;

    const trackY = height * 0.58;
    const blockW = Math.max(36, Math.min(76, MASS_WIDTH_M * pxPerM));
    const blockH = Math.max(44, Math.min(68, blockW * 0.92));
    const setpointHandleY = Math.max(32, trackY - blockH - 22);

    return {
      marginL,
      marginR,
      pxPerM,
      mToPx,
      pxToDispM,
      trackY,
      blockW,
      blockH,
      setpointHandleY,
    };
  };

  // Initialize WASM engine once
  useEffect(() => {
    let alive = true;
    initWasm().then(({ PidMsdEngine }) => {
      if (!alive) return;
      const p = paramsRef.current;
      const eng = new PidMsdEngine(
        p.m,
        p.k,
        p.c,
        p.kp,
        p.ki,
        p.kd,
        p.r,
        p.uMax,
        p.antiWindup,
      );
      eng.reset(initialState[0], initialState[1], initialState[2]);
      engineRef.current = eng;
      historyRef.current = [];
      trailRef.current = [];
    });

    return () => {
      alive = false;
      if (engineRef.current) {
        engineRef.current.free();
        engineRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Push live parameter updates to WASM without resetting state
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.set_params(
      params.m,
      params.k,
      params.c,
      params.kp,
      params.ki,
      params.kd,
      params.r,
      params.uMax,
      params.antiWindup,
    );
  }, [params]);

  // Reset simulation on Reset button / preset change
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.reset(initialState[0], initialState[1], initialState[2]);
    historyRef.current = [];
    trailRef.current = [];
  }, [resetToken, initialState, historyRef]);

  // Apply impulse
  useEffect(() => {
    if (impulseRequest === 0) return;
    engineRef.current?.apply_impulse(2.8);
  }, [impulseRequest]);

  // HiDPI canvas size observer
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

  // Main simulation + rendering animation loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const eng = engineRef.current;
      const canvas = canvasRef.current;
      const { width, height } = sizeRef.current;

      if (eng) {
        const p = paramsRef.current;
        const snapshotBefore = eng.get_state();
        const tSim = snapshotBefore[0];
        const xCur = snapshotBefore[1];
        const vCur = snapshotBefore[2];

        let dExt = 0;
        if (p.disturbanceMode === 'step') {
          dExt = p.distAmp;
        } else if (p.disturbanceMode === 'sine') {
          dExt = p.distAmp * Math.sin(p.distFreq * tSim);
        }

        let fDrag = 0;
        if (dragRef.current.target === 'mass') {
          fDrag = 45.0 * (dragRef.current.cursorXm - xCur) - 5.0 * vCur;
          fDrag = Math.max(-180, Math.min(180, fDrag));
        }

        if (playingRef.current) {
          eng.step(rawDt * speedRef.current, dExt, fDrag);
        }

        const st = eng.get_state();
        const t = st[0];
        const x = st[1];
        const v = st[2];
        const integral = st[3];
        const uCtrl = st[4];
        const r = st[5];
        const energy = st[6];
        const contactMask = Math.round(st[7]);
        const saturated = st[8] > 0.5;

        if (playingRef.current) {
          const hist = historyRef.current;
          const lastT = hist.length > 0 ? hist[hist.length - 1].t : -1;
          if (t > lastT + 0.005 || hist.length === 0) {
            hist.push({ t, x, v, r, uCtrl });
            if (hist.length > 650) hist.shift();
          }
        }

        if (onSnapshotRef.current && now - lastTelemetryRef.current > 75) {
          lastTelemetryRef.current = now;
          onSnapshotRef.current({
            t,
            x,
            v,
            integral,
            uCtrl,
            r,
            energy,
            contactMask,
            saturated,
          });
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

            // Subtle exam paper gridlines
            ctx.strokeStyle = '#ECE9E0';
            ctx.lineWidth = 0.75;
            const gridStep = 28;
            ctx.beginPath();
            for (let gx = 0; gx <= width; gx += gridStep) {
              ctx.moveTo(gx, 0);
              ctx.lineTo(gx, height);
            }
            for (let gy = 0; gy <= height; gy += gridStep) {
              ctx.moveTo(0, gy);
              ctx.lineTo(width, gy);
            }
            ctx.stroke();

            const g = getGeom(width, height);
            const leftWallX = g.mToPx(0);
            const rightWallX = g.mToPx(TRACK_LEN_M);
            const eqPx = g.mToPx(X_EQ_M);
            const massCenterPx = g.mToPx(X_EQ_M + x);
            const massLeftPx = massCenterPx - g.blockW * 0.5;
            const blockTopY = g.trackY - g.blockH;
            const rPx = g.mToPx(X_EQ_M + r);

            // Ground rail & end walls
            drawGround(
              ctx,
              { x: leftWallX, y: g.trackY - g.blockH - 26 },
              { x: leftWallX, y: g.trackY },
              'left',
            );
            drawGround(
              ctx,
              { x: leftWallX, y: g.trackY },
              { x: rightWallX, y: g.trackY },
              'bottom',
            );
            drawGround(
              ctx,
              { x: rightWallX, y: g.trackY - g.blockH - 12 },
              { x: rightWallX, y: g.trackY },
              'right',
            );

            // Equilibrium dashed vertical guide x = 0
            ctx.save();
            ctx.strokeStyle = PAPER_TOKENS.faint;
            ctx.setLineDash([4, 4]);
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(eqPx, blockTopY - 10);
            ctx.lineTo(eqPx, g.trackY + 12);
            ctx.stroke();
            ctx.restore();

            ctx.fillStyle = PAPER_TOKENS.muted;
            ctx.font = '10px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText('x = 0', eqPx, g.trackY + 23);

            // Draggable Setpoint vertical guide & handle r
            ctx.save();
            ctx.strokeStyle = PAPER_TOKENS.sage;
            ctx.setLineDash([5, 3]);
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(rPx, g.setpointHandleY + 9);
            ctx.lineTo(rPx, g.trackY + 12);
            ctx.stroke();
            ctx.restore();

            // Diamond setpoint handle
            ctx.save();
            ctx.fillStyle = PAPER_TOKENS.sage;
            ctx.strokeStyle = PAPER_TOKENS.ink;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(rPx, g.setpointHandleY - 8);
            ctx.lineTo(rPx + 8, g.setpointHandleY);
            ctx.lineTo(rPx, g.setpointHandleY + 8);
            ctx.lineTo(rPx - 8, g.setpointHandleY);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = PAPER_TOKENS.sage;
            ctx.font = '600 11px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`r = ${r.toFixed(2)} m`, rPx, g.setpointHandleY - 13);
            ctx.restore();

            // Parallel Spring k & Damper c
            const springY = blockTopY + g.blockH * 0.28;
            const damperY = blockTopY + g.blockH * 0.72;
            drawSpring(
              ctx,
              { x: leftWallX, y: springY },
              { x: massLeftPx, y: springY },
              9,
              14,
              PAPER_TOKENS.ink,
            );
            drawDamper(
              ctx,
              { x: leftWallX, y: damperY },
              { x: massLeftPx, y: damperY },
              13,
              PAPER_TOKENS.sage,
            );

            // Spring / damper labels near mid-span
            ctx.save();
            ctx.fillStyle = PAPER_TOKENS.muted;
            ctx.font = 'italic 12px "STIX Two Text", Georgia, serif';
            ctx.textAlign = 'center';
            const midSpringX = (leftWallX + massLeftPx) * 0.5;
            if (massLeftPx - leftWallX > 44) {
              ctx.fillText('k', midSpringX, springY - 11);
              ctx.fillStyle = PAPER_TOKENS.sage;
              ctx.fillText('c', midSpringX, damperY + 18);
            }
            ctx.restore();

            // Fading motion trail at block center
            if (playingRef.current) {
              trailRef.current.push({ x: massCenterPx, y: g.trackY - g.blockH * 0.5 });
              if (trailRef.current.length > 75) trailRef.current.shift();
            }
            drawTrail(ctx, trailRef.current, PAPER_TOKENS.crimson);

            // Rigid mass block
            drawMass(
              ctx,
              massLeftPx,
              blockTopY,
              g.blockW,
              g.blockH,
              'm',
              PAPER_TOKENS.crimsonTint,
              PAPER_TOKENS.ink,
              contactMask > 0 || dragRef.current.target === 'mass',
            );

            // Dimension arrow for displacement x(t)
            drawDimensionArrow(
              ctx,
              eqPx,
              massCenterPx,
              g.trackY + 38,
              `x = ${x >= 0 ? '+' : ''}${x.toFixed(2)} m`,
              PAPER_TOKENS.ink,
            );

            // PID actuator force arrow u(t)
            if (Math.abs(uCtrl) > 0.25) {
              const arrowLen = Math.min(72, Math.max(18, Math.abs(uCtrl) * 1.4));
              const dir = Math.sign(uCtrl);
              const startX = dir > 0 ? massLeftPx + g.blockW : massLeftPx;
              const fy = g.trackY - g.blockH * 0.5;
              drawForceArrow(
                ctx,
                { x: startX, y: fy },
                { x: startX + dir * arrowLen, y: fy },
                `u = ${uCtrl.toFixed(1)} N`,
                PAPER_TOKENS.crimson,
              );
            }

            // Disturbance force arrow d(t) if active
            if (Math.abs(dExt) > 0.25) {
              const arrowLen = Math.min(54, Math.max(16, Math.abs(dExt) * 2.5));
              const dir = Math.sign(dExt);
              const topForceY = blockTopY - 6;
              drawForceArrow(
                ctx,
                { x: massCenterPx, y: topForceY },
                { x: massCenterPx + dir * arrowLen, y: topForceY },
                `d = ${dExt.toFixed(1)} N`,
                PAPER_TOKENS.slate,
              );
            }

            // Status callouts top-left inside Canvas
            let badgeX = 12;
            const badgeY = 12;
            if (saturated) {
              ctx.save();
              ctx.fillStyle = PAPER_TOKENS.crimsonTint;
              ctx.strokeStyle = PAPER_TOKENS.crimson;
              ctx.lineWidth = 1;
              ctx.fillRect(badgeX, badgeY, 96, 20);
              ctx.strokeRect(badgeX, badgeY, 96, 20);
              ctx.fillStyle = PAPER_TOKENS.crimson;
              ctx.font = '600 10px "JetBrains Mono", monospace';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('ACTUATOR SAT', badgeX + 48, badgeY + 10);
              ctx.restore();
              badgeX += 104;
            }
            if (contactMask > 0) {
              ctx.save();
              ctx.fillStyle = PAPER_TOKENS.surface;
              ctx.strokeStyle = PAPER_TOKENS.ink;
              ctx.lineWidth = 1;
              ctx.fillRect(badgeX, badgeY, 108, 20);
              ctx.strokeRect(badgeX, badgeY, 108, 20);
              ctx.fillStyle = PAPER_TOKENS.ink;
              ctx.font = '600 10px "JetBrains Mono", monospace';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(
                contactMask === 1 ? 'COIL-BIND STOP' : 'RIGHT BUMPER',
                badgeX + 54,
                badgeY + 10,
              );
              ctx.restore();
            }
          }
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [historyRef]);

  // Pointer interaction: drag setpoint diamond or pluck mass block
  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      px: e.clientX - rect.left,
      py: e.clientY - rect.top,
      width: rect.width,
      height: rect.height,
    };
  };

  const hitTest = (px: number, py: number, width: number, height: number): DragTarget => {
    const eng = engineRef.current;
    if (!eng) return 'none';
    const g = getGeom(width, height);
    const st = eng.get_state();
    const xCur = st[1];
    const rCur = st[5];

    const rPx = g.mToPx(X_EQ_M + rCur);
    if (Math.hypot(px - rPx, py - g.setpointHandleY) <= 18) {
      return 'setpoint';
    }

    const massCenterPx = g.mToPx(X_EQ_M + xCur);
    const massLeft = massCenterPx - g.blockW * 0.5;
    const blockTop = g.trackY - g.blockH;
    if (
      px >= massLeft - 8 &&
      px <= massLeft + g.blockW + 8 &&
      py >= blockTop - 8 &&
      py <= g.trackY + 8
    ) {
      return 'mass';
    }
    return 'none';
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { px, py, width, height } = getCanvasCoords(e);
    const target = hitTest(px, py, width, height);
    if (target === 'none') return;

    e.currentTarget.setPointerCapture(e.pointerId);
    const g = getGeom(width, height);
    const dispM = g.pxToDispM(px);
    dragRef.current = { target, cursorXm: dispM };
    setCursorMode('grabbing');

    if (target === 'setpoint') {
      const clampedR = Math.min(X_MAX - 0.15, Math.max(X_MIN + 0.15, dispM));
      setParam('r', Number(clampedR.toFixed(2)));
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { px, py, width, height } = getCanvasCoords(e);
    const g = getGeom(width, height);
    const dispM = g.pxToDispM(px);

    if (dragRef.current.target === 'mass') {
      dragRef.current.cursorXm = Math.min(X_MAX, Math.max(X_MIN, dispM));
      return;
    }
    if (dragRef.current.target === 'setpoint') {
      const clampedR = Math.min(X_MAX - 0.15, Math.max(X_MIN + 0.15, dispM));
      setParam('r', Number(clampedR.toFixed(2)));
      return;
    }

    const hover = hitTest(px, py, width, height);
    setCursorMode(hover === 'none' ? 'default' : 'grab');
  };

  const handlePointerUp = () => {
    dragRef.current.target = 'none';
    setCursorMode('default');
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden rounded-lg border border-[#D8D5CC] bg-[#F8F7F2] ${
        compact ? 'h-full min-h-0' : 'h-[300px] sm:h-[360px]'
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
      <div className="pointer-events-none absolute right-3 bottom-2 rounded bg-[#F8F7F2]/85 px-2 py-0.5 font-code text-[10px] text-[#6E6B63]">
        Drag diamond r to move setpoint · Drag block m to apply force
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
