import { useEffect, useRef, useState } from 'react';
import { CoupledMsdBlockDiagramSvg } from '../components/BlockDiagramSvg';
import { KatexMath } from '../components/KatexMath';
import { ModelEquationsDrawer } from '../components/ModelEquationsDrawer';
import { CoupledMsdStage } from '../renderer/CoupledMsdStage';
import { SparklineGrid, type TelemetrySample } from '../plots/SparklineGrid';
import { ParameterDock } from '../components/ParameterDock';
import { useParamsQueryString, useSystemStore } from '../store/useSystemStore';

type Orientation = 'stacked' | 'side-by-side';
type FocusedPane = 'none' | 'stage' | 'curves';

export function LabPage() {
  const historyRef = useRef<TelemetrySample[]>([]);
  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const splitAreaRef = useRef<HTMLDivElement | null>(null);

  const [copied, setCopied] = useState(false);
  const [orientation, setOrientation] = useState<Orientation>('stacked');
  const [splitRatio, setSplitRatio] = useState(0.52);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [inspectorWidth, setInspectorWidth] = useState(340);
  const [focusedPane, setFocusedPane] = useState<FocusedPane>('none');
  const [modelDrawerOpen, setModelDrawerOpen] = useState(false);

  const m1 = useSystemStore((s) => s.m1);
  const m2 = useSystemStore((s) => s.m2);
  const k1 = useSystemStore((s) => s.k1);
  const k2 = useSystemStore((s) => s.k2);
  const c1 = useSystemStore((s) => s.c1);
  const c2 = useSystemStore((s) => s.c2);
  const outputIdx = useSystemStore((s) => s.outputIdx);
  const qs = useParamsQueryString();
  const isPlaying = useSystemStore((s) => s.isPlaying);
  const simSpeed = useSystemStore((s) => s.simSpeed);
  const togglePlaying = useSystemStore((s) => s.togglePlaying);
  const triggerReset = useSystemStore((s) => s.triggerReset);
  const triggerImpulse = useSystemStore((s) => s.triggerImpulse);
  const setParam = useSystemStore((s) => s.setParam);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFocusedPane('none');
      }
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
      setInspectorWidth(Math.min(440, Math.max(270, nextWidth)));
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
    <div className="flex-1 min-h-0 flex flex-col gap-2">
      {/* Compact merged workbench toolbar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D8D5CC] bg-[#EFECE4]/75 px-3 py-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-exam text-sm font-semibold text-[#1A1A1A] mr-1">
            System 01 · <span className="font-normal text-[#6E6B63]">2-DOF MSD</span>
          </span>

          <button
            type="button"
            onClick={togglePlaying}
            className={`rounded px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              isPlaying
                ? 'bg-[#1A1A1A] text-[#F8F7F2] hover:bg-[#333]'
                : 'bg-[#B83A3A] text-white hover:bg-[#9E2F2F]'
            }`}
          >
            {isPlaying ? 'Pause' : 'Play'}
          </button>

          <button
            type="button"
            onClick={() => triggerReset()}
            className="rounded border border-[#D8D5CC] bg-white px-2.5 py-1 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A] transition-colors cursor-pointer"
          >
            Reset
          </button>

          <button
            type="button"
            onClick={triggerImpulse}
            className="rounded border border-[#B83A3A]/45 bg-[#F4DFDD]/70 px-2.5 py-1 text-xs font-medium text-[#B83A3A] hover:border-[#B83A3A] transition-colors cursor-pointer"
          >
            Pluck
          </button>

          <div className="ml-0.5 flex items-center gap-1 rounded border border-[#D8D5CC] bg-white p-0.5">
            {[0.25, 0.5, 1.0, 2.0].map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setParam('simSpeed', sp)}
                className={`rounded px-1.5 py-0.5 font-code text-[11px] transition-colors cursor-pointer ${
                  Math.abs(simSpeed - sp) < 0.01
                    ? 'bg-[#1A1A1A] text-white'
                    : 'text-[#6E6B63] hover:text-[#1A1A1A]'
                }`}
              >
                {sp}×
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Desktop orientation switcher */}
          <div className="hidden lg:flex items-center rounded border border-[#D8D5CC] bg-white p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setOrientation('stacked')}
              title="Mechanism above Curves"
              className={`rounded px-2 py-0.5 font-medium transition-colors cursor-pointer ${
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
              title="Mechanism beside Curves"
              className={`rounded px-2 py-0.5 font-medium transition-colors cursor-pointer ${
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
            className="rounded border border-[#3B6E8C]/45 bg-[#DFECF2]/70 px-2.5 py-1 text-xs font-medium text-[#3B6E8C] hover:border-[#3B6E8C] transition-colors cursor-pointer"
          >
            Model &amp; Block Diagram
          </button>

          <button
            type="button"
            onClick={copyShareUrl}
            className="rounded border border-[#D8D5CC] bg-white px-2.5 py-1 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A] transition-colors cursor-pointer"
          >
            {copied ? 'Copied ✓' : 'Share URL'}
          </button>

          <button
            type="button"
            onClick={() => setInspectorOpen((o) => !o)}
            className="hidden lg:inline-flex items-center rounded border border-[#D8D5CC] bg-white px-2.5 py-1 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A] transition-colors cursor-pointer"
          >
            {inspectorOpen ? 'Hide Controls ⟩' : '⟨ Controls'}
          </button>
        </div>
      </div>

      {/* Desktop zero-scroll resizable split workbench */}
      <div ref={workspaceRef} className="hidden lg:flex flex-1 min-h-0">
        {/* Left Mechanism + Curves split area */}
        <div
          ref={splitAreaRef}
          className={`flex-1 min-w-0 min-h-0 flex ${
            orientation === 'stacked' ? 'flex-col' : 'flex-row'
          }`}
        >
          <div
            style={focusedPane === 'none' ? { flexBasis: `${splitRatio * 100}%` } : undefined}
            className={
              focusedPane === 'curves'
                ? 'hidden'
                : focusedPane === 'stage'
                  ? 'flex-1 min-h-0 min-w-0 overflow-hidden'
                  : 'shrink-0 min-h-0 min-w-0 overflow-hidden'
            }
          >
            <CoupledMsdStage
              historyRef={historyRef}
              isExpanded={focusedPane === 'stage'}
              onToggleExpand={toggleStageExpand}
            />
          </div>

          {/* Draggable splitter between Mechanism and Curves */}
          <div
            role="separator"
            aria-orientation={orientation === 'stacked' ? 'horizontal' : 'vertical'}
            title="Drag to resize · Double-click to reset"
            onPointerDown={startPaneDrag}
            onDoubleClick={() => {
              setFocusedPane('none');
              setSplitRatio(0.52);
            }}
            className={`group shrink-0 flex items-center justify-center select-none touch-none transition-colors hover:bg-[#B83A3A]/15 ${
              focusedPane !== 'none' ? 'hidden ' : ''
            }${
              orientation === 'stacked'
                ? 'h-2.5 w-full cursor-row-resize'
                : 'w-2.5 h-full cursor-col-resize'
            }`}
          >
            <div
              className={`rounded-full bg-[#C2BEB2] group-hover:bg-[#B83A3A] transition-colors ${
                orientation === 'stacked' ? 'h-1 w-10' : 'w-1 h-10'
              }`}
            />
          </div>

          <div
            className={
              focusedPane === 'stage'
                ? 'hidden'
                : 'flex-1 min-h-0 min-w-0 overflow-hidden'
            }
          >
            <SparklineGrid
              historyRef={historyRef}
              isExpanded={focusedPane === 'curves'}
              onToggleExpand={toggleCurvesExpand}
            />
          </div>
        </div>

        {/* Right Inspector Splitter + Dock */}
        {inspectorOpen && (
          <>
            <div
              role="separator"
              aria-orientation="vertical"
              title="Drag to resize controls · Double-click to reset"
              onPointerDown={startInspectorDrag}
              onDoubleClick={() => setInspectorWidth(340)}
              className="group w-2.5 shrink-0 flex items-center justify-center cursor-col-resize select-none touch-none hover:bg-[#B83A3A]/15 transition-colors"
            >
              <div className="w-1 h-10 rounded-full bg-[#C2BEB2] group-hover:bg-[#B83A3A] transition-colors" />
            </div>

            <aside
              style={{ width: inspectorWidth }}
              className="h-full shrink-0 overflow-y-auto pr-0.5"
            >
              <ParameterDock compact showForcing showPresets />
            </aside>
          </>
        )}
      </div>

      {/* Mobile & tablet stacked fallback */}
      <div className="flex flex-col gap-3 lg:hidden">
        <div className="h-[270px]">
          <CoupledMsdStage historyRef={historyRef} />
        </div>
        <div className="h-[245px]">
          <SparklineGrid historyRef={historyRef} />
        </div>
        <ParameterDock compact showForcing showPresets />
      </div>

      <ModelEquationsDrawer
        open={modelDrawerOpen}
        onClose={() => setModelDrawerOpen(false)}
        title="2-DOF Coupled Mass-Spring-Damper"
        subtitle="System 01 · Live Model & Block Diagram"
        modelUrl={`/systems/coupled-msd/model?${qs}`}
        foundations={[
          { label: '01 · Euler–Lagrange', to: '/theory/lagrangian-mechanics' },
          { label: '03 · Normal Modes', to: '/theory/normal-modes-damping' },
          { label: '05 · Block Diagrams', to: '/theory/block-diagrams-signal-flow' },
          { label: '10 · Bode & Zeros', to: '/theory/bode-frequency-response' },
        ]}
      >
        <section className="rounded-lg border border-[#D8D5CC] bg-white p-3.5 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6B63]">
            Coupled Equations of Motion
          </div>
          <KatexMath
            display
            math={String.raw`\begin{aligned}
              ${m1.toFixed(2)}\ddot{x}_1 + ${(c1 + c2).toFixed(2)}\dot{x}_1 - ${c2.toFixed(2)}\dot{x}_2 + ${(k1 + k2).toFixed(2)}x_1 - ${k2.toFixed(2)}x_2 &= u(t) \\
              ${m2.toFixed(2)}\ddot{x}_2 - ${c2.toFixed(2)}\dot{x}_1 + ${c2.toFixed(2)}\dot{x}_2 - ${k2.toFixed(2)}x_1 + ${k2.toFixed(2)}x_2 &= 0
            \end{aligned}`}
          />
        </section>

        <section className="rounded-lg border border-[#D8D5CC] bg-white p-3.5 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6B63]">
            Laplace Signal-Flow Block Diagram
          </div>
          <CoupledMsdBlockDiagramSvg
            m1={m1}
            m2={m2}
            k1={k1}
            k2={k2}
            c1={c1}
            c2={c2}
            outputIdx={outputIdx}
          />
        </section>
      </ModelEquationsDrawer>
    </div>
  );
}
