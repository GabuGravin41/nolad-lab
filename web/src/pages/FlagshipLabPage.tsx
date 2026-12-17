import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlagshipMechanicsPanel,
  accumulatePeaks,
  createEmptyPeaks,
  type MechanicsPeaks,
} from '../components/FlagshipMechanicsPanel';
import { FlagshipParameterDock } from '../components/FlagshipParameterDock';
import { KatexMath } from '../components/KatexMath';
import { ModelEquationsDrawer } from '../components/ModelEquationsDrawer';
import { FlagshipSparklineGrid, type FlagshipSample } from '../plots/FlagshipSparklineGrid';
import {
  Flagship12DofStage,
  type FlagshipLiveSnapshot,
  type FlagshipMechanicsSnapshot,
} from '../renderer/Flagship12DofStage';
import { useFlagshipQueryString, useFlagshipStore } from '../store/useFlagshipStore';

type Orientation = 'side-by-side' | 'stacked';
type FocusedPane = 'none' | 'stage' | 'curves';
type AnalysisTab = 'curves' | 'mechanics';

export function FlagshipLabPage() {
  const historyRef = useRef<FlagshipSample[]>([]);
  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const splitAreaRef = useRef<HTMLDivElement | null>(null);
  const mechRef = useRef<FlagshipMechanicsSnapshot | null>(null);
  const mechPeaksRef = useRef<MechanicsPeaks>(createEmptyPeaks());
  const lastMechUiRef = useRef(0);
  const prevMechTRef = useRef(0);

  const [copied, setCopied] = useState(false);
  const [orientation, setOrientation] = useState<Orientation>('side-by-side');
  const [splitRatio, setSplitRatio] = useState(0.56);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [inspectorWidth, setInspectorWidth] = useState(320);
  const [focusedPane, setFocusedPane] = useState<FocusedPane>('none');
  const [analysisTab, setAnalysisTab] = useState<AnalysisTab>('curves');
  const analysisTabRef = useRef<AnalysisTab>(analysisTab);
  analysisTabRef.current = analysisTab;

  const [snap, setSnap] = useState<FlagshipLiveSnapshot | null>(null);
  const [mech, setMech] = useState<FlagshipMechanicsSnapshot | null>(null);
  const [mechPeaks, setMechPeaks] = useState<MechanicsPeaks>(() => createEmptyPeaks());
  const [modelDrawerOpen, setModelDrawerOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true,
  );

  const params = useFlagshipStore((s) => s.params);
  const playing = useFlagshipStore((s) => s.playing);
  const speed = useFlagshipStore((s) => s.speed);
  const showLabels = useFlagshipStore((s) => s.showLabels);
  const showTrail = useFlagshipStore((s) => s.showTrail);
  const showForces = useFlagshipStore((s) => s.showForces);
  const setPlaying = useFlagshipStore((s) => s.setPlaying);
  const setSpeed = useFlagshipStore((s) => s.setSpeed);
  const setShowLabels = useFlagshipStore((s) => s.setShowLabels);
  const setShowTrail = useFlagshipStore((s) => s.setShowTrail);
  const setShowForces = useFlagshipStore((s) => s.setShowForces);
  const triggerReset = useFlagshipStore((s) => s.triggerReset);
  const triggerPerturb = useFlagshipStore((s) => s.triggerPerturb);
  const triggerClearTrail = useFlagshipStore((s) => s.triggerClearTrail);
  const qs = useFlagshipQueryString();

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFocusedPane('none');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleResetPeaks = useCallback(() => {
    const empty = createEmptyPeaks();
    mechPeaksRef.current = empty;
    setMechPeaks(empty);
  }, []);

  const handleResetAll = useCallback(() => {
    triggerReset();
    const empty = createEmptyPeaks();
    mechPeaksRef.current = empty;
    prevMechTRef.current = 0;
    setMechPeaks(empty);
  }, [triggerReset]);

  const handleMechanics = useCallback((next: FlagshipMechanicsSnapshot) => {
    if (next.t + 1e-6 < prevMechTRef.current) {
      mechPeaksRef.current = createEmptyPeaks();
    }
    prevMechTRef.current = next.t;
    mechRef.current = next;
    accumulatePeaks(mechPeaksRef.current, next);

    if (analysisTabRef.current === 'mechanics') {
      const now = performance.now();
      if (now - lastMechUiRef.current >= 50) {
        lastMechUiRef.current = now;
        setMech(next);
        setMechPeaks({ ...mechPeaksRef.current });
      }
    }
  }, []);

  const selectAnalysisTab = useCallback((tab: AnalysisTab) => {
    setAnalysisTab(tab);
    analysisTabRef.current = tab;
    if (tab === 'mechanics') {
      lastMechUiRef.current = performance.now();
      if (mechRef.current) setMech(mechRef.current);
      setMechPeaks({ ...mechPeaksRef.current });
    }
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
      setInspectorWidth(Math.min(420, Math.max(260, nextWidth)));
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
      {/* Toolbar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D8D5CC] bg-[#EFECE4]/75 px-3 py-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 font-exam text-sm font-semibold text-[#1A1A1A]">
            System 03 · <span className="font-normal text-[#6E6B63]">12-DOF Problem 7</span>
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
            onClick={handleResetAll}
            className="cursor-pointer rounded border border-[#D8D5CC] bg-white px-2.5 py-1 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A]"
          >
            Reset
          </button>

          <button
            type="button"
            onClick={triggerPerturb}
            className="cursor-pointer rounded border border-[#B83A3A]/45 bg-[#F4DFDD]/70 px-2.5 py-1 text-xs font-medium text-[#B83A3A] hover:border-[#B83A3A]"
          >
            Perturb
          </button>

          <div className="ml-0.5 flex items-center gap-0.5 rounded border border-[#D8D5CC] bg-white p-0.5">
            {[0.1, 0.25, 0.5, 1.0, 2.0].map((sp) => (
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

          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-pressed={showLabels}
              onClick={() => setShowLabels(!showLabels)}
              className={`cursor-pointer rounded border px-2 py-1 text-[11px] font-medium transition-colors ${
                showLabels
                  ? 'border-[#1A1A1A] bg-[#1A1A1A] text-white'
                  : 'border-[#D8D5CC] bg-white text-[#6E6B63] hover:text-[#1A1A1A]'
              }`}
            >
              Labels
            </button>
            <button
              type="button"
              aria-pressed={showForces}
              onClick={() => setShowForces(!showForces)}
              title="Toggle free-body force and torque vectors on canvas"
              className={`cursor-pointer rounded border px-2 py-1 text-[11px] font-medium transition-colors ${
                showForces
                  ? 'border-[#3B6E8C] bg-[#DFECF2]/80 text-[#3B6E8C]'
                  : 'border-[#D8D5CC] bg-white text-[#6E6B63] hover:text-[#1A1A1A]'
              }`}
            >
              Forces
            </button>
            <button
              type="button"
              aria-pressed={showTrail}
              onClick={() => setShowTrail(!showTrail)}
              className={`cursor-pointer rounded border px-2 py-1 text-[11px] font-medium transition-colors ${
                showTrail
                  ? 'border-[#B83A3A] bg-[#F4DFDD]/80 text-[#B83A3A]'
                  : 'border-[#D8D5CC] bg-white text-[#6E6B63] hover:text-[#1A1A1A]'
              }`}
            >
              Trail
            </button>
            <button
              type="button"
              onClick={triggerClearTrail}
              title="Clear pendulum motion trail"
              className="cursor-pointer rounded border border-[#D8D5CC] bg-white px-2 py-1 text-[11px] font-medium text-[#6E6B63] hover:border-[#1A1A1A] hover:text-[#1A1A1A]"
            >
              Clear
            </button>
          </div>

          {snap && (
            <div className="ml-1 hidden items-center gap-2.5 font-code text-[11px] text-[#6E6B63] xl:flex">
              <span>t={snap.t.toFixed(2)}s</span>
              <span className="text-[#1A1A1A]">E={snap.energy.toFixed(2)}J</span>
              <span>ω₆={snap.omega6.toFixed(2)}</span>
              <span>θ₇={snap.theta7.toFixed(2)}</span>
              <span>θ₈={snap.theta8.toFixed(2)}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center rounded border border-[#D8D5CC] bg-white p-0.5 text-[11px] lg:flex">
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
          </div>

          <button
            type="button"
            onClick={() => setModelDrawerOpen(true)}
            className="cursor-pointer rounded border border-[#3B6E8C]/45 bg-[#DFECF2]/70 px-2.5 py-1 text-xs font-medium text-[#3B6E8C] hover:border-[#3B6E8C]"
          >
            Lagrangian &amp; Model
          </button>

          <button
            type="button"
            onClick={copyShareUrl}
            className="cursor-pointer rounded border border-[#D8D5CC] bg-white px-2.5 py-1 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A]"
          >
            {copied ? 'Copied ✓' : 'Share URL'}
          </button>

          <button
            type="button"
            onClick={() => setInspectorOpen((o) => !o)}
            className="hidden cursor-pointer items-center rounded border border-[#D8D5CC] bg-white px-2.5 py-1 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A] lg:inline-flex"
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
            <Flagship12DofStage
              historyRef={historyRef}
              onSnapshot={isDesktop ? setSnap : undefined}
              onMechanics={isDesktop ? handleMechanics : undefined}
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
              setSplitRatio(0.56);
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
                : 'flex min-h-0 min-w-0 flex-1 flex-col gap-1.5 overflow-hidden'
            }
          >
            <div className="flex shrink-0 items-center justify-between gap-2 rounded-lg border border-[#D8D5CC] bg-[#EFECE4]/70 px-2 py-1">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => selectAnalysisTab('curves')}
                  className={`cursor-pointer rounded px-2.5 py-0.5 text-xs font-medium transition-colors ${
                    analysisTab === 'curves'
                      ? 'bg-[#1A1A1A] text-white'
                      : 'text-[#6E6B63] hover:text-[#1A1A1A]'
                  }`}
                >
                  Trajectories q(t)
                </button>
                <button
                  type="button"
                  onClick={() => selectAnalysisTab('mechanics')}
                  className={`cursor-pointer rounded px-2.5 py-0.5 text-xs font-medium transition-colors ${
                    analysisTab === 'mechanics'
                      ? 'bg-[#3B6E8C] text-white'
                      : 'text-[#6E6B63] hover:text-[#1A1A1A]'
                  }`}
                >
                  Mechanics &amp; Forces
                </button>
              </div>
              <span className="font-code text-[10px] text-[#6E6B63]">
                {analysisTab === 'curves' ? '9 coordinate traces' : 'Gear ratios & load path'}
              </span>
            </div>

            <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
              {analysisTab === 'curves' ? (
                <FlagshipSparklineGrid
                  historyRef={historyRef}
                  compact
                  isExpanded={focusedPane === 'curves'}
                  onToggleExpand={toggleCurvesExpand}
                />
              ) : (
                <FlagshipMechanicsPanel
                  mech={mech}
                  peaks={mechPeaks}
                  onResetPeaks={handleResetPeaks}
                  compact
                  isExpanded={focusedPane === 'curves'}
                  onToggleExpand={toggleCurvesExpand}
                />
              )}
            </div>
          </div>
        </div>

        {inspectorOpen && (
          <>
            <div
              role="separator"
              aria-orientation="vertical"
              title="Drag to resize controls · Double-click to reset"
              onPointerDown={startInspectorDrag}
              onDoubleClick={() => setInspectorWidth(320)}
              className="group flex w-2.5 shrink-0 cursor-col-resize touch-none select-none items-center justify-center transition-colors hover:bg-[#B83A3A]/15"
            >
              <div className="h-10 w-1 rounded-full bg-[#C2BEB2] transition-colors group-hover:bg-[#B83A3A]" />
            </div>

            <aside
              style={{ width: inspectorWidth }}
              className="h-full shrink-0 overflow-y-auto pr-0.5"
            >
              <FlagshipParameterDock compact />
            </aside>
          </>
        )}
      </div>

      {/* Mobile stacked fallback */}
      <div className="flex flex-col gap-3 lg:hidden">
        <div className="h-[310px] sm:h-[380px]">
          <Flagship12DofStage
            historyRef={historyRef}
            onSnapshot={!isDesktop ? setSnap : undefined}
            onMechanics={!isDesktop ? handleMechanics : undefined}
            compact
          />
        </div>
        <div className="flex items-center justify-between gap-2 rounded-lg border border-[#D8D5CC] bg-[#EFECE4]/70 px-2 py-1">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => selectAnalysisTab('curves')}
              className={`cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                analysisTab === 'curves'
                  ? 'bg-[#1A1A1A] text-white'
                  : 'text-[#6E6B63] hover:text-[#1A1A1A]'
              }`}
            >
              Trajectories q(t)
            </button>
            <button
              type="button"
              onClick={() => selectAnalysisTab('mechanics')}
              className={`cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                analysisTab === 'mechanics'
                  ? 'bg-[#3B6E8C] text-white'
                  : 'text-[#6E6B63] hover:text-[#1A1A1A]'
              }`}
            >
              Mechanics &amp; Forces
            </button>
          </div>
        </div>
        <div className={analysisTab === 'curves' ? 'h-[330px] sm:h-[360px]' : 'min-h-[360px]'}>
          {analysisTab === 'curves' ? (
            <FlagshipSparklineGrid historyRef={historyRef} compact />
          ) : (
            <FlagshipMechanicsPanel
              mech={mech}
              peaks={mechPeaks}
              onResetPeaks={handleResetPeaks}
              compact
            />
          )}
        </div>
        <FlagshipParameterDock compact />
      </div>

      <ModelEquationsDrawer
        open={modelDrawerOpen}
        onClose={() => setModelDrawerOpen(false)}
        title="12-DOF Coupled Exam Mechanism"
        subtitle="System 03 · Live Lagrangian Formulation"
        modelUrl={`/systems/flagship-12dof/model?${qs}`}
        foundations={[
          { label: '01 · Euler–Lagrange', to: '/theory/lagrangian-mechanics' },
          { label: '02 · State Space', to: '/theory/state-space-linearization' },
          { label: '03 · Normal Modes', to: '/theory/normal-modes-damping' },
        ]}
      >
        <section className="rounded-lg border border-[#D8D5CC] bg-white p-3.5 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6B63]">
            Configuration Vector q(t) &amp; Rigid Rack–Pinion Constraint
          </div>
          <KatexMath
            display
            math={String.raw`\mathbf{q}(t) = [z, \beta, \varphi, x, \psi, y, u, w, \theta_6, \theta_7, \theta_8, s]^T`}
          />
          <KatexMath
            display
            math={String.raw`\mathcal{L} = T - V, \qquad \theta_p = \frac{x}{r_p}, \quad \theta_6 = \frac{x}{R_6}, \quad b_{\text{eff}} = \frac{J_{\text{eq}}}{R_6^2}`}
          />
          <p className="text-xs leading-relaxed text-[#6E6B63]">
            Pinion pitch radius <KatexMath math="r_p = 0.16\text{ m}" /> (<KatexMath math="N_2 = 10" />)
            meshes without slip with gear radius <KatexMath math="R_6 = r_p(N_1/N_2)" />, leaving 11
            independent mechanical DOFs plus tracked gear angles inside the 24-element state array.
          </p>
          <div className="font-code text-[11px] text-[#6E6B63]">
            g = {params.gravity.toFixed(2)} m/s² · α_k = {params.stiffnessScale.toFixed(2)}× ·{' '}
            J₆ = {params.j6.toFixed(2)} kg·m² · N₁/N₂ = {params.gearRatio.toFixed(2)} ·{' '}
            {params.ignoreFriction ? 'frictionless' : `damping = ${params.dampingScale.toFixed(2)}×`}
          </div>
        </section>
      </ModelEquationsDrawer>
    </div>
  );
}
