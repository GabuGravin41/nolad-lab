import { useEffect, useRef, useState } from 'react';
import { initWasm } from '../engine/wasmLoader';
import type { CoupledMsdEngine } from '../wasm-pkg/nolad_engine';
import { useSystemStore } from '../store/useSystemStore';
import {
  drawDamper,
  drawDimensionArrow,
  drawForceArrow,
  drawGround,
  drawMass,
  drawSpring,
  PAPER_TOKENS,
} from './primitives';
import type { TelemetrySample } from '../plots/SparklineGrid';

interface CoupledMsdStageProps {
  historyRef: React.MutableRefObject<TelemetrySample[]>;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
}

const MAX_HISTORY = 260;

// Must match Rust physical constants in engine/src/systems/coupled_msd.rs
const TRACK_LEN_M = 7.50;
const MASS_W_M = 0.50;
const X1_EQ_M = 2.25;
const X2_EQ_M = 4.75;
const X1_MIN = -1.75;
const X2_MAX = 2.50;

export function CoupledMsdStage({
  historyRef,
  isExpanded = false,
  onToggleExpand,
}: CoupledMsdStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CoupledMsdEngine | null>(null);
  const sizeRef = useRef({ width: 680, height: 320 });
  const fontReadyRef = useRef(false);
  const contactFlashRef = useRef<{ mask: number; until: number }>({ mask: 0, until: 0 });

  const [hudState, setHudState] = useState({ t: 0, energy: 0, x1: 0, x2: 0 });
  const [contactLabel, setContactLabel] = useState<string | null>(null);
  const [wasmError, setWasmError] = useState<string | null>(null);
  const [draggingIdx, setDraggingIdx] = useState<0 | 1 | null>(null);

  const dragRef = useRef<{
    activeIdx: 0 | 1 | null;
    targetDispMeters: number;
    hoverIdx: 0 | 1 | null;
  }>({ activeIdx: null, targetDispMeters: 0, hoverIdx: null });

  const geomRef = useRef({
    m1X: 0,
    m2X: 0,
    eq1X: 0,
    eq2X: 0,
    massY: 0,
    massW: 58,
    massH: 52,
    pxPerMeter: 110,
  });

  const m1 = useSystemStore((s) => s.m1);
  const m2 = useSystemStore((s) => s.m2);
  const k1 = useSystemStore((s) => s.k1);
  const k2 = useSystemStore((s) => s.k2);
  const c1 = useSystemStore((s) => s.c1);
  const c2 = useSystemStore((s) => s.c2);
  const forcingMode = useSystemStore((s) => s.forcingMode);
  const forcingAmp = useSystemStore((s) => s.forcingAmp);
  const forcingFreq = useSystemStore((s) => s.forcingFreq);
  const simSpeed = useSystemStore((s) => s.simSpeed);
  const isPlaying = useSystemStore((s) => s.isPlaying);
  const resetSignal = useSystemStore((s) => s.resetSignal);
  const impulseSignal = useSystemStore((s) => s.impulseSignal);
  const pendingResetState = useSystemStore((s) => s.pendingResetState);

  const paramsRef = useRef({
    m1,
    m2,
    k1,
    k2,
    c1,
    c2,
    forcingMode,
    forcingAmp,
    forcingFreq,
    simSpeed,
    isPlaying,
  });
  paramsRef.current = {
    m1,
    m2,
    k1,
    k2,
    c1,
    c2,
    forcingMode,
    forcingAmp,
    forcingFreq,
    simSpeed,
    isPlaying,
  };

  useEffect(() => {
    document.fonts?.ready.then(() => {
      fontReadyRef.current = true;
    });
  }, []);

  // Resize observer for crisp DPR canvas sizing
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width < 10 || rect.height < 10) return;
      sizeRef.current = {
        width: Math.max(120, Math.floor(rect.width)),
        height: Math.max(80, Math.floor(rect.height)),
      };
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Initialize WASM engine once
  useEffect(() => {
    let cancelled = false;
    let localEngine: CoupledMsdEngine | null = null;

    initWasm()
      .then((mod) => {
        if (cancelled) return;
        const p = paramsRef.current;
        localEngine = new mod.CoupledMsdEngine(p.m1, p.m2, p.k1, p.k2, p.c1, p.c2);
        const initVec = useSystemStore.getState().pendingResetState;
        localEngine.reset(initVec[0], initVec[1], initVec[2], initVec[3]);
        engineRef.current = localEngine;
        historyRef.current = [];
      })
      .catch((err) => {
        if (!cancelled) {
          setWasmError(err instanceof Error ? err.message : 'Failed to load Rust/WASM engine');
        }
      });

    return () => {
      cancelled = true;
      if (localEngine) {
        localEngine.free();
      }
      engineRef.current = null;
    };
  }, [historyRef]);

  // Live update parameters without resetting state
  useEffect(() => {
    engineRef.current?.set_params(m1, m2, k1, k2, c1, c2);
  }, [m1, m2, k1, k2, c1, c2]);

  // Reset handler
  useEffect(() => {
    if (!engineRef.current) return;
    engineRef.current.reset(
      pendingResetState[0],
      pendingResetState[1],
      pendingResetState[2],
      pendingResetState[3],
    );
    historyRef.current = [];
  }, [resetSignal, pendingResetState, historyRef]);

  // Impulse handler
  useEffect(() => {
    if (impulseSignal === 0 || !engineRef.current) return;
    engineRef.current.apply_impulse(1.8, -0.4);
  }, [impulseSignal]);

  // Main animation & simulation loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let frameCount = 0;

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const clampedDt = Math.min(Math.max(rawDt, 0), 0.05);

      const engine = engineRef.current;
      const p = paramsRef.current;
      let stateArr = [0, 0, 0, 0, 0, 0];
      let currentU = 0;

      if (engine) {
        const pre = engine.get_state();
        const tNow = pre[0];
        const x1Now = pre[1];
        const v1Now = pre[2];
        const x2Now = pre[3];
        const v2Now = pre[4];

        if (p.forcingMode === 'step') {
          currentU = p.forcingAmp;
        } else if (p.forcingMode === 'sine') {
          currentU = p.forcingAmp * Math.sin(p.forcingFreq * tNow);
        }

        // Virtual spring-damper drag force for smooth mouse plucking
        let fDrag1 = 0;
        let fDrag2 = 0;
        const kMouse = 42.0;
        const cMouse = 5.5;
        if (dragRef.current.activeIdx === 0) {
          fDrag1 = Math.max(
            -80,
            Math.min(80, kMouse * (dragRef.current.targetDispMeters - x1Now) - cMouse * v1Now),
          );
        } else if (dragRef.current.activeIdx === 1) {
          fDrag2 = Math.max(
            -80,
            Math.min(80, kMouse * (dragRef.current.targetDispMeters - x2Now) - cMouse * v2Now),
          );
        }

        if (p.isPlaying && clampedDt > 0) {
          engine.step(clampedDt * p.simSpeed, currentU, fDrag1, fDrag2);
        }

        const post = engine.get_state();
        stateArr = [post[0], post[1], post[2], post[3], post[4], post[5]];
        const rawContactMask = Math.round(post[6] ?? 0);
        if (rawContactMask > 0) {
          contactFlashRef.current = { mask: rawContactMask, until: now + 260 };
        }
        const activeMask = now <= contactFlashRef.current.until ? contactFlashRef.current.mask : 0;

        if (p.isPlaying || historyRef.current.length === 0) {
          historyRef.current.push({
            t: stateArr[0],
            x1: stateArr[1],
            v1: stateArr[2],
            x2: stateArr[3],
            v2: stateArr[4],
            energy: stateArr[5],
            u: currentU,
          });
          if (historyRef.current.length > MAX_HISTORY) {
            historyRef.current.shift();
          }
        }

        frameCount++;
        if (frameCount % 3 === 0) {
          setHudState({
            t: stateArr[0],
            energy: stateArr[5],
            x1: stateArr[1],
            x2: stateArr[3],
          });
          if ((activeMask & 2) !== 0) {
            setContactLabel('Coil-bind stop');
          } else if ((activeMask & 1) !== 0) {
            setContactLabel('Wall stop');
          } else if ((activeMask & 4) !== 0) {
            setContactLabel('Rail bumper');
          } else {
            setContactLabel(null);
          }
        }

        // Draw Canvas 2D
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

            // Warm exam paper background + subtle gridlines
            ctx.fillStyle = PAPER_TOKENS.paper;
            ctx.fillRect(0, 0, width, height);

            ctx.strokeStyle = 'rgba(216, 213, 204, 0.45)';
            ctx.lineWidth = 0.75;
            const stepPx = 28;
            ctx.beginPath();
            for (let gx = stepPx; gx < width; gx += stepPx) {
              ctx.moveTo(gx, 0);
              ctx.lineTo(gx, height);
            }
            for (let gy = stepPx; gy < height; gy += stepPx) {
              ctx.moveTo(0, gy);
              ctx.lineTo(width, gy);
            }
            ctx.stroke();

            // 1-to-1 physical metric coordinate mapping matching Rust constants
            const wallX = Math.max(26, width * 0.055);
            const rightWallX = width - Math.max(22, width * 0.045);
            const pxPerMeter = (rightWallX - wallX) / TRACK_LEN_M;

            const massH = Math.min(60, Math.max(28, height * 0.24));
            const massW = Math.max(18, MASS_W_M * pxPerMeter);
            const railY = Math.min(height - 20, Math.max(massH + 40, height * 0.68));
            const wheelR = Math.max(2.2, Math.min(3.2, massH * 0.06));
            const massY = railY - massH - wheelR * 2;
            const wallTop = Math.max(10, railY - Math.max(massH * 2.05, 64));
            const elemW = Math.min(14, Math.max(8, massH * 0.24));

            const eq1X = wallX + X1_EQ_M * pxPerMeter;
            const eq2X = wallX + X2_EQ_M * pxPerMeter;

            const m1CenterX = wallX + (X1_EQ_M + stateArr[1]) * pxPerMeter;
            const m2CenterX = wallX + (X2_EQ_M + stateArr[3]) * pxPerMeter;

            const m1X = m1CenterX - massW * 0.5;
            const m2X = m2CenterX - massW * 0.5;

            geomRef.current = {
              m1X,
              m2X,
              eq1X,
              eq2X,
              massY,
              massW,
              massH,
              pxPerMeter,
            };

            // Dashed equilibrium lines
            const eqTop = Math.max(6, massY - Math.min(34, massH * 0.62));
            ctx.save();
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = PAPER_TOKENS.faint;
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(eq1X, eqTop);
            ctx.lineTo(eq1X, railY + 10);
            ctx.moveTo(eq2X, eqTop);
            ctx.lineTo(eq2X, railY + 10);
            ctx.stroke();
            ctx.restore();

            // Fixed left wall, bottom rail, and right bumper stop
            drawGround(
              ctx,
              { x: wallX, y: wallTop },
              { x: wallX, y: railY },
              'left',
              PAPER_TOKENS.ink,
            );
            drawGround(
              ctx,
              { x: wallX, y: railY },
              { x: rightWallX, y: railY },
              'bottom',
              PAPER_TOKENS.ink,
            );
            drawGround(
              ctx,
              { x: rightWallX, y: railY - Math.max(26, massH * 1.15) },
              { x: rightWallX, y: railY },
              'right',
              PAPER_TOKENS.ink,
            );

            // Visual contact flash markers
            if (activeMask > 0) {
              ctx.save();
              ctx.strokeStyle = PAPER_TOKENS.crimson;
              ctx.lineWidth = 2.5;
              if ((activeMask & 1) !== 0) {
                const bx = (wallX + m1X) * 0.5;
                ctx.beginPath();
                ctx.moveTo(bx, massY + 4);
                ctx.lineTo(bx, massY + massH - 4);
                ctx.stroke();
              }
              if ((activeMask & 2) !== 0) {
                const bx = (m1X + massW + m2X) * 0.5;
                ctx.beginPath();
                ctx.moveTo(bx, massY + 4);
                ctx.lineTo(bx, massY + massH - 4);
                ctx.stroke();
              }
              if ((activeMask & 4) !== 0) {
                const bx = rightWallX - 2;
                ctx.beginPath();
                ctx.moveTo(bx, massY + 4);
                ctx.lineTo(bx, massY + massH - 4);
                ctx.stroke();
              }
              ctx.restore();
            }

            // Spring k1 & Damper c1 (wall -> m1)
            const k1Y = massY + massH * 0.32;
            const c1Y = massY + massH * 0.72;
            drawSpring(
              ctx,
              { x: wallX, y: k1Y },
              { x: m1X, y: k1Y },
              9,
              elemW,
              PAPER_TOKENS.ink,
            );
            drawDamper(
              ctx,
              { x: wallX, y: c1Y },
              { x: m1X, y: c1Y },
              elemW * 0.92,
              PAPER_TOKENS.sage,
            );

            // Labels for k1, c1
            const labelFontPx = massH < 36 ? 12 : 14;
            const labelGap = Math.max(6, elemW * 0.68);
            ctx.fillStyle = PAPER_TOKENS.ink;
            ctx.font = `italic 500 ${labelFontPx}px "STIX Two Text", Georgia, serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.fillText('k₁', (wallX + m1X) * 0.5, k1Y - labelGap);
            ctx.fillStyle = PAPER_TOKENS.sage;
            ctx.textBaseline = 'top';
            ctx.fillText('c₁', (wallX + m1X) * 0.5, c1Y + labelGap);

            // Spring k2 & Damper c2 (m1 -> m2)
            drawSpring(
              ctx,
              { x: m1X + massW, y: k1Y },
              { x: m2X, y: k1Y },
              8,
              elemW,
              PAPER_TOKENS.slate,
            );
            drawDamper(
              ctx,
              { x: m1X + massW, y: c1Y },
              { x: m2X, y: c1Y },
              elemW * 0.92,
              PAPER_TOKENS.sage,
            );

            ctx.fillStyle = PAPER_TOKENS.slate;
            ctx.textBaseline = 'bottom';
            ctx.fillText('k₂', (m1X + massW + m2X) * 0.5, k1Y - labelGap);
            ctx.fillStyle = PAPER_TOKENS.sage;
            ctx.textBaseline = 'top';
            ctx.fillText('c₂', (m1X + massW + m2X) * 0.5, c1Y + labelGap);

            // Caster wheels under m1 and m2
            const drawCasters = (bx: number) => {
              const cy = railY - wheelR;
              ctx.save();
              ctx.fillStyle = PAPER_TOKENS.surface;
              ctx.strokeStyle = PAPER_TOKENS.ink;
              ctx.lineWidth = 1.2;
              const inset = Math.min(12, massW * 0.24);
              for (const wx of [bx + inset, bx + massW - inset]) {
                ctx.beginPath();
                ctx.arc(wx, cy, wheelR, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
              }
              ctx.restore();
            };
            drawCasters(m1X);
            drawCasters(m2X);

            // Mass m1 & m2
            const m1Active =
              dragRef.current.activeIdx === 0 || dragRef.current.hoverIdx === 0;
            const m2Active =
              dragRef.current.activeIdx === 1 || dragRef.current.hoverIdx === 1;

            drawMass(
              ctx,
              m1X,
              massY,
              massW,
              massH,
              'm₁',
              PAPER_TOKENS.crimsonTint,
              PAPER_TOKENS.ink,
              m1Active,
            );
            drawMass(
              ctx,
              m2X,
              massY,
              massW,
              massH,
              'm₂',
              PAPER_TOKENS.slateTint,
              PAPER_TOKENS.ink,
              m2Active,
            );

            // Coordinate dimension arrows x1(t) and x2(t)
            const dimY = massY - Math.min(20, Math.max(10, massH * 0.36));
            drawDimensionArrow(
              ctx,
              eq1X,
              m1X + massW * 0.5,
              dimY,
              'x₁(t)',
              PAPER_TOKENS.crimson,
            );
            drawDimensionArrow(
              ctx,
              eq2X,
              m2X + massW * 0.5,
              dimY,
              'x₂(t)',
              PAPER_TOKENS.slate,
            );

            // External forcing arrow u(t)
            if (Math.abs(currentU) > 0.05) {
              const arrowLen = Math.min(54, Math.max(16, Math.abs(currentU) * 7));
              const dir = Math.sign(currentU);
              const startX = m1X + massW * 0.5;
              const startY =
                height - railY >= 28 ? railY + 20 : Math.max(16, massY - 8);
              drawForceArrow(
                ctx,
                { x: startX, y: startY },
                { x: startX + dir * arrowLen, y: startY },
                `u(t) = ${currentU.toFixed(1)} N`,
                PAPER_TOKENS.crimson,
              );
            }

            // Mouse-drag tether feedback
            if (dragRef.current.activeIdx !== null) {
              const idx = dragRef.current.activeIdx;
              const massCenter =
                idx === 0 ? m1X + massW * 0.5 : m2X + massW * 0.5;
              const eqBase = idx === 0 ? eq1X : eq2X;
              const cursorX = eqBase + dragRef.current.targetDispMeters * pxPerMeter;
              const cy = massY + massH * 0.5;
              drawForceArrow(
                ctx,
                { x: massCenter, y: cy },
                { x: cursorX, y: cy },
                'F_drag',
                PAPER_TOKENS.crimson,
              );
            }

            // Bottom subtle instruction hint (only when ample room)
            if (height >= 150) {
              ctx.fillStyle = PAPER_TOKENS.muted;
              ctx.font = '400 11px "Inter", system-ui, sans-serif';
              ctx.textAlign = 'left';
              ctx.textBaseline = 'bottom';
              ctx.fillText(
                'Drag m₁ or m₂ directly to pluck · Dashed lines mark static equilibrium',
                14,
                height - 8,
              );
            }
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [historyRef]);

  const toCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const hitTestMass = (x: number, y: number): 0 | 1 | null => {
    const g = geomRef.current;
    const pad = 8;
    if (y >= g.massY - pad && y <= g.massY + g.massH + pad) {
      if (x >= g.m1X - pad && x <= g.m1X + g.massW + pad) return 0;
      if (x >= g.m2X - pad && x <= g.m2X + g.massW + pad) return 1;
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = toCanvasCoords(e);
    const hit = hitTestMass(pt.x, pt.y);
    if (hit !== null) {
      e.currentTarget.setPointerCapture(e.pointerId);
      const g = geomRef.current;
      const eqX = hit === 0 ? g.eq1X : g.eq2X;
      dragRef.current.activeIdx = hit;
      dragRef.current.targetDispMeters = (pt.x - eqX) / g.pxPerMeter;
      setDraggingIdx(hit);
      if (!useSystemStore.getState().isPlaying) {
        useSystemStore.getState().setIsPlaying(true);
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = toCanvasCoords(e);
    const g = geomRef.current;
    if (dragRef.current.activeIdx !== null) {
      const idx = dragRef.current.activeIdx;
      const eqX = idx === 0 ? g.eq1X : g.eq2X;
      dragRef.current.targetDispMeters = Math.max(
        X1_MIN,
        Math.min(X2_MAX, (pt.x - eqX) / g.pxPerMeter),
      );
    } else {
      dragRef.current.hoverIdx = hitTestMass(pt.x, pt.y);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current.activeIdx !== null) {
      dragRef.current.activeIdx = null;
      setDraggingIdx(null);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  return (
    <div className="h-full flex flex-col rounded-lg border border-[#D8D5CC] bg-[#F8F7F2] overflow-hidden shadow-2xs">
      {/* Compact exam-sheet strip header */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-[#D8D5CC] bg-[#EFECE4]/75 px-3 py-1.5">
        <div className="flex items-center gap-2">
          <span className="font-exam text-sm font-semibold text-[#1A1A1A]">
            Problem 01 · Mechanism
          </span>
          <span className="hidden text-[11px] text-[#6E6B63] sm:inline">
            2-DOF Mass-Spring-Damper
          </span>
        </div>
        <div className="flex items-center gap-3 font-code text-xs tabular-nums">
          {contactLabel && (
            <span className="rounded bg-[#F4DFDD] px-2 py-0.5 font-ui text-[10.5px] font-semibold text-[#B83A3A]">
              {contactLabel}
            </span>
          )}
          <span className="text-[#6E6B63]">
            E = <strong className="text-[#4A7C59]">{hudState.energy.toFixed(3)} J</strong>
          </span>
          <span className="text-[#1A1A1A]">
            t = <strong>{hudState.t.toFixed(2)} s</strong>
          </span>
          {onToggleExpand && (
            <button
              type="button"
              onClick={onToggleExpand}
              title={isExpanded ? 'Restore pane split (Esc)' : 'Enlarge Mechanism pane'}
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

      {wasmError ? (
        <div className="p-6 text-center text-sm text-[#B83A3A]">
          Failed to initialize Rust/WASM physics engine: {wasmError}
        </div>
      ) : (
        <div ref={containerRef} className="relative flex-1 min-h-0">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`block w-full h-full touch-none ${
              draggingIdx !== null ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          />
        </div>
      )}
    </div>
  );
}
