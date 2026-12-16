import { useEffect, useRef, useState } from 'react';
import { PidMsdBlockDiagramSvg } from '../components/BlockDiagramSvg';
import { KatexMath } from '../components/KatexMath';
import { ModelEquationsDrawer } from '../components/ModelEquationsDrawer';
import { PidParameterDock } from '../components/PidParameterDock';
import { PidSparklineGrid, type PidHistorySample } from '../plots/PidSparklineGrid';
import { type PidLiveSnapshot, PidMsdStage } from '../renderer/PidMsdStage';
import { usePidParamsQueryString, usePidStore } from '../store/usePidStore';

type Orientation = 'stacked' | 'side-by-side';
type FocusedPane = 'none' | 'stage' | 'curves';

export function PidLabPage() {
  const historyRef = useRef<PidHistorySample[]>([]);
  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const splitAreaRef = useRef<HTMLDivElement | null>(null);

  const [copied, setCopied] = useState(false);
  const [orientation, setOrientation] = useState<Orientation>('stacked');
  const [splitRatio, setSplitRatio] = useState(0.5);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [inspectorWidth, setInspectorWidth] = useState(350);
  const [focusedPane, setFocusedPane] = useState<FocusedPane>('none');
  const [snap, setSnap] = useState<PidLiveSnapshot | null>(null);
  const [modelDrawerOpen, setModelDrawerOpen] = useState(false);

  const params = usePidStore((s) => s.params);
  const qs = usePidParamsQueryString();
  const playing = usePidStore((s) => s.playing);
  const speed = usePidStore((s) => s.speed);
  const setPlaying = usePidStore((s) => s.setPlaying);
  const setSpeed = usePidStore((s) => s.setSpeed);
  const triggerReset = usePidStore((s) => s.triggerReset);
  const triggerImpulse = usePidStore((s) => s.triggerImpulse);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFocusedPane('none');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const copyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const startPaneDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const area = splitAreaRef.current;
    if (!area) return;
    setFocusedPane('none');

    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);

    const onMove = (ev: PointerEvent) => {
      const rect = area.getBoundingClientRect();
      if (orientation === 'stacked') {
        const next = (ev.clientY - rect.top) / Math.max(1, rect.height);
        setSplitRatio(Math.min(0.82, Math.max(0.18, next)));
      } else {
        const next = (ev.clientX - rect.left) / Math.max(1, rect.width);
        setSplitRatio(Math.min(0.82, Math.max(0.18, next)));
      }
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const startInspectorDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const ws = workspaceRef.current;
    if (!ws) return;

    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);

    const onMove = (ev: PointerEvent) => {
      const rect = ws.getBoundingClientRect();
      const nextWidth = rect.right - ev.clientX;
      setInspectorWidth(Math.min(450, Math.max(270, nextWidth)));
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const toggleStageExpand = () =>
    setFocusedPane((prev) => (prev === 'stage' ? 'none' : 'stage'));
  const toggleCurvesExpand = () =>
    setFocusedPane((prev) => (prev === 'curves' ? 'none' : 'curves'));

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      {/* Compact merged workbench toolbar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D8D5CC] bg-[#EFECE4]/75 px-3 py-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 font-exam text-sm font-semibold text-[#1A1A1A]">
            System 02 · <span className="font-normal text-[#6E6B63]">1-DOF MSD + PID</span>
          </span>

          <button
            type="button"
            onClick={() => setPlaying(!playing)}
            className={`cursor-pointer rounded px-3 py-1 text-xs font-semibold transition-colors ${
              playing
                ? 'bg-[#1A1A1A] text-[#F8F7F2] hover:bg-[#333]'
                : 'bg-[#B83A3A] text-white hover:bg-[#9E2F2F]'
            }`}
          >
            {playing ? 'Pause' : 'Play'}
          </button>

          <button
            type="button"
            onClick={() => triggerReset()}
            className="cursor-pointer rounded border border-[#D8D5CC] bg-white px-2.5 py-1 text-xs font-medium text-[#1A1A1A] transition-colors hover:border-[#1A1A1A]"
          >
            Reset
          </button>

          <button
            type="button"
            onClick={triggerImpulse}
            className="cursor-pointer rounded border border-[#B83A3A]/45 bg-[#F4DFDD]/70 px-2.5 py-1 text-xs font-medium text-[#B83A3A] transition-colors hover:border-[#B83A3A]"
          >
            Impulse
          </button>

          <div className="ml-0.5 flex items-center gap-1 rounded border border-[#D8D5CC] bg-white p-0.5">
            {[0.25, 0.5, 1.0, 2.0].map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSpeed(sp)}
                className={`cursor-pointer rounded px-1.5 py-0.5 font-code text-[11px] transition-colors ${
                  Math.abs(speed - sp) < 0.01
                    ? 'bg-[#1A1A1A] text-white'
                    : 'text-[#6E6B63] hover:text-[#1A1A1A]'
                }`}
              >
                {sp}×
              </button>
            ))}
          </div>

          {snap && (
            <div className="ml-2 hidden items-center gap-2.5 font-code text-[11px] text-[#6E6B63] xl:flex">
              <span>t={snap.t.toFixed(2)}s</span>
              <span className="text-[#1A1A1A]">x={snap.x.toFixed(3)}m</span>
              <span>e={(snap.r - snap.x).toFixed(3)}m</span>
              <span className={snap.saturated ? 'font-semibold text-[#B83A3A]' : 'text-[#4A7C59]'}>
                u={snap.uCtrl.toFixed(1)}N
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center rounded border border-[#D8D5CC] bg-white p-0.5 text-[11px] lg:flex">
            <button
              type="button"
              onClick={() => setOrientation('stacked')}
              className={`cursor-pointer rounded px-2 py-0.5 font-medium transition-colors ${
                orientation === 'stacked'
                  ? 'bg-[#1A1A1A] text-white'
                  : 'text-[#6E6B63] hover:text-[#1A1A1A]'
              }`}
            >
              Stacked
            </button>
            <button
              type="button"
              onClick={() => setOrientation('side-by-side')}
              className={`cursor-pointer rounded px-2 py-0.5 font-medium transition-colors ${
                orientation === 'side-by-side'
                  ? 'bg-[#1A1A1A] text-white'
                  : 'text-[#6E6B63] hover:text-[#1A1A1A]'
              }`}
            >
              Side-by-Side
            </button>
          </div>

          <button
            type="button"
            onClick={() => setModelDrawerOpen(true)}
            className="cursor-pointer rounded border border-[#3B6E8C]/45 bg-[#DFECF2]/70 px-2.5 py-1 text-xs font-medium text-[#3B6E8C] transition-colors hover:border-[#3B6E8C]"
          >
            Model &amp; Block Diagram
          </button>

          <button
            type="button"
            onClick={copyShareUrl}
            className="cursor-pointer rounded border border-[#D8D5CC] bg-white px-2.5 py-1 text-xs font-medium text-[#1A1A1A] transition-colors hover:border-[#1A1A1A]"
          >
            {copied ? 'Copied ✓' : 'Share URL'}
          </button>

          <button
            type="button"
            onClick={() => setInspectorOpen((o) => !o)}
            className="hidden cursor-pointer items-center rounded border border-[#D8D5CC] bg-white px-2.5 py-1 text-xs font-medium text-[#1A1A1A] transition-colors hover:border-[#1A1A1A] lg:inline-flex"
          >
            {inspectorOpen ? 'Hide Controls ⟩' : '⟨ Controls'}
          </button>
        </div>
      </div>

      {/* Desktop zero-scroll resizable split workbench */}
      <div ref={workspaceRef} className="hidden min-h-0 flex-1 lg:flex">
        <div
          ref={splitAreaRef}
          className={`flex min-h-0 min-w-0 flex-1 ${
            orientation === 'stacked' ? 'flex-col' : 'flex-row'
          }`}
        >
          <div
            style={focusedPane === 'none' ? { flexBasis: `${splitRatio * 100}%` } : undefined}
            className={
              focusedPane === 'curves'
                ? 'hidden'
                : focusedPane === 'stage'
                  ? 'min-h-0 min-w-0 flex-1 overflow-hidden'
                  : 'min-h-0 min-w-0 shrink-0 overflow-hidden'
            }
          >
            <PidMsdStage
              historyRef={historyRef}
              onSnapshot={setSnap}
              compact
              isExpanded={focusedPane === 'stage'}
              onToggleExpand={toggleStageExpand}
            />
          </div>

          <div
            role="separator"
            aria-orientation={orientation === 'stacked' ? 'horizontal' : 'vertical'}
            title="Drag to resize · Double-click to reset"
            onPointerDown={startPaneDrag}
            onDoubleClick={() => {
              setFocusedPane('none');
              setSplitRatio(0.5);
            }}
            className={`group flex shrink-0 touch-none select-none items-center justify-center transition-colors hover:bg-[#B83A3A]/15 ${
              focusedPane !== 'none' ? 'hidden ' : ''
            }${
              orientation === 'stacked'
                ? 'h-2.5 w-full cursor-row-resize'
                : 'h-full w-2.5 cursor-col-resize'
            }`}
          >
            <div
              className={`rounded-full bg-[#C2BEB2] transition-colors group-hover:bg-[#B83A3A] ${
                orientation === 'stacked' ? 'h-1 w-10' : 'h-10 w-1'
              }`}
            />
          </div>

          <div
            className={
              focusedPane === 'stage'
                ? 'hidden'
                : 'min-h-0 min-w-0 flex-1 overflow-hidden'
            }
          >
            <PidSparklineGrid
              historyRef={historyRef}
              uMax={params.uMax}
              compact
              isExpanded={focusedPane === 'curves'}
              onToggleExpand={toggleCurvesExpand}
            />
          </div>
        </div>

        {inspectorOpen && (
          <>
            <div
              role="separator"
              aria-orientation="vertical"
              title="Drag to resize controls · Double-click to reset"
              onPointerDown={startInspectorDrag}
              onDoubleClick={() => setInspectorWidth(350)}
              className="group flex w-2.5 shrink-0 cursor-col-resize touch-none select-none items-center justify-center transition-colors hover:bg-[#B83A3A]/15"
            >
              <div className="h-10 w-1 rounded-full bg-[#C2BEB2] transition-colors group-hover:bg-[#B83A3A]" />
            </div>

            <aside
              style={{ width: inspectorWidth }}
              className="h-full shrink-0 overflow-y-auto pr-0.5"
            >
              <PidParameterDock compact showSetpointAndDisturbance showPresets />
            </aside>
          </>
        )}
      </div>

      {/* Mobile & tablet stacked fallback */}
      <div className="flex flex-col gap-3 lg:hidden">
        <div className="h-[260px]">
          <PidMsdStage historyRef={historyRef} onSnapshot={setSnap} compact />
        </div>
        <div className="h-[245px]">
          <PidSparklineGrid historyRef={historyRef} uMax={params.uMax} compact />
        </div>
        <PidParameterDock compact showSetpointAndDisturbance showPresets />
      </div>

      <ModelEquationsDrawer
        open={modelDrawerOpen}
        onClose={() => setModelDrawerOpen(false)}
        title="1-DOF Mass-Spring-Damper + PID"
        subtitle="System 02 · Live Model & Block Diagram"
        modelUrl={`/systems/pid-msd/model?${qs}`}
        foundations={[
          { label: '05 · Block Diagrams', to: '/theory/block-diagrams-signal-flow' },
          { label: '07 · System Type & PID', to: '/theory/feedback-type-pid' },
          { label: '08 · Routh–Hurwitz', to: '/theory/routh-hurwitz' },
          { label: '09 · Root Locus', to: '/theory/root-locus' },
        ]}
      >
        <section className="rounded-lg border border-[#D8D5CC] bg-white p-3.5 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6B63]">
            Closed-Loop Plant &amp; PID Law
          </div>
          <KatexMath
            display
            math={String.raw`${params.m.toFixed(2)}\ddot{x} + ${params.c.toFixed(2)}\dot{x} + ${params.k.toFixed(2)}x = \mathrm{sat}_{${params.uMax.toFixed(0)}}\!\Big(${params.kp.toFixed(1)}(r - x) + ${params.ki.toFixed(1)}\!\int\!(r - x)\,dt - ${params.kd.toFixed(1)}\dot{x}\Big)`}
          />
          <div className="font-code text-[11px] text-[#6E6B63]">
            Routh critical bound: K_i,crit = {(((params.c + params.kd) * (params.k + params.kp)) / params.m).toFixed(2)} N/(m·s)
          </div>
        </section>

        <section className="rounded-lg border border-[#D8D5CC] bg-white p-3.5 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6B63]">
            Feedback Control Block Diagram
          </div>
          <PidMsdBlockDiagramSvg
            m={params.m}
            k={params.k}
            c={params.c}
            kp={params.kp}
            ki={params.ki}
            kd={params.kd}
            uMax={params.uMax}
            antiWindup={params.antiWindup}
          />
        </section>
      </ModelEquationsDrawer>
    </div>
  );
}
