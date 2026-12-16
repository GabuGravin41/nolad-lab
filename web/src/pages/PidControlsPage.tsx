import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { KatexMath } from '../components/KatexMath';
import { PidParameterDock } from '../components/PidParameterDock';
import { initWasm } from '../engine/wasmLoader';
import { BodePlot, type FreqPoint } from '../plots/BodePlot';
import { NyquistPlot } from '../plots/NyquistPlot';
import type { ComplexPoint } from '../plots/PoleZeroPlot';
import { RootLocusPlot, type RootLocusSample } from '../plots/RootLocusPlot';
import { StepResponsePlot } from '../plots/StepResponsePlot';
import { usePidParamsQueryString, usePidStore } from '../store/usePidStore';
import type { PidMsdEngine } from '../wasm-pkg/nolad_engine';

export function PidControlsPage() {
  const engineRef = useRef<PidMsdEngine | null>(null);
  const [wasmReady, setWasmReady] = useState(false);
  const [wasmError, setWasmError] = useState<string | null>(null);
  const [kMax, setKMax] = useState(6.0);

  // Interactive Design Target Checker specs
  const [maxOvershootSpec, setMaxOvershootSpec] = useState(15.0);
  const [maxSettlingSpec, setMaxSettlingSpec] = useState(2.5);
  const [maxEssSpec, setMaxEssSpec] = useState(0.02);

  const params = usePidStore((s) => s.params);
  const qs = usePidParamsQueryString();

  useEffect(() => {
    let cancelled = false;
    let localEngine: PidMsdEngine | null = null;

    initWasm()
      .then((mod) => {
        if (cancelled) return;
        const p = usePidStore.getState().params;
        localEngine = new mod.PidMsdEngine(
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
        engineRef.current = localEngine;
        setWasmReady(true);
      })
      .catch((err) => {
        if (!cancelled) {
          setWasmError(err instanceof Error ? err.message : 'Failed to load WASM engine');
        }
      });

    return () => {
      cancelled = true;
      localEngine?.free();
      engineRef.current = null;
    };
  }, []);

  const analysis = useMemo(() => {
    const engine = engineRef.current;
    if (!wasmReady || !engine) return null;

    engine.set_params(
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

    const wMin = 0.05;
    const wMax = 80.0;
    const nFreq = 280;

    const rawFreq = engine.compute_open_loop_freq_resp(wMin, wMax, nFreq);
    const freqPoints: FreqPoint[] = [];
    for (let i = 0; i < rawFreq.length; i += 5) {
      freqPoints.push({
        w: rawFreq[i],
        magDb: rawFreq[i + 1],
        phaseDeg: rawFreq[i + 2],
        re: rawFreq[i + 3],
        im: rawFreq[i + 4],
      });
    }

    const toComplex = (raw: Float64Array): ComplexPoint[] => {
      const out: ComplexPoint[] = [];
      for (let i = 0; i < raw.length; i += 2) {
        out.push({ re: raw[i], im: raw[i + 1] });
      }
      return out;
    };

    const openLoopPoles = toComplex(engine.get_open_loop_poles());
    const openLoopZeros = toComplex(engine.get_open_loop_zeros());
    const closedLoopPoles = toComplex(engine.get_closed_loop_poles());
    const routhCriticalKi = engine.get_routh_critical_ki();

    const margins = engine.get_margins(wMin, wMax, nFreq);

    const tEnd = 8.0;
    const rawStep = engine.compute_closed_loop_step(tEnd, 240);
    const stepPoints: { t: number; y: number }[] = [];
    for (let i = 0; i < rawStep.length; i += 2) {
      stepPoints.push({ t: rawStep[i], y: rawStep[i + 1] });
    }
    const stepMetrics = engine.get_closed_loop_metrics(tEnd, 240);

    const nRlSteps = 110;
    const rawRl = engine.compute_root_locus(kMax, nRlSteps);
    const stride = nRlSteps > 0 ? Math.floor(rawRl.length / nRlSteps) : 0;
    const rootLocusSamples: RootLocusSample[] = [];
    if (stride >= 3) {
      for (let i = 0; i < rawRl.length; i += stride) {
        const kappa = rawRl[i];
        const pts: ComplexPoint[] = [];
        for (let j = i + 1; j < i + stride; j += 2) {
          pts.push({ re: rawRl[j], im: rawRl[j + 1] });
        }
        rootLocusSamples.push({ kappa, poles: pts });
      }
    }

    const maxReal = closedLoopPoles.reduce((mx, p) => Math.max(mx, p.re), -Infinity);
    const stabilityStatus: 'STABLE' | 'MARGINAL' | 'UNSTABLE' =
      maxReal > 1e-3 ? 'UNSTABLE' : maxReal >= -1e-3 ? 'MARGINAL' : 'STABLE';

    const wnList: number[] = [];
    for (const p of closedLoopPoles) {
      const wn = Math.hypot(p.re, p.im);
      if (wn > 0.08 && !wnList.some((v) => Math.abs(v - wn) < 0.08)) {
        wnList.push(wn);
      }
    }

    const systemType = params.ki > 1e-9 ? 'Type 1' : 'Type 0';
    const dcVal = stepMetrics[0];
    const peakVal = stepMetrics[1];
    const overshootPct = stepMetrics[2];
    const riseTime = stepMetrics[3];
    const settlingTime = stepMetrics[4];
    const steadyStateError =
      stabilityStatus === 'UNSTABLE' ? Infinity : Math.abs(1.0 - dcVal);

    return {
      freqPoints,
      openLoopPoles,
      openLoopZeros,
      closedLoopPoles,
      rootLocusSamples,
      routhCriticalKi,
      stabilityStatus,
      wnList,
      systemType,
      gmDb: margins[0],
      wPc: margins[1],
      pmDeg: margins[2],
      wGc: margins[3],
      stepPoints,
      dcVal,
      peakVal,
      overshootPct,
      riseTime,
      settlingTime,
      steadyStateError,
    };
  }, [wasmReady, params, kMax]);

  const fmtMargin = (val: number, unit: string) =>
    Number.isFinite(val) ? `${val.toFixed(1)} ${unit}` : '∞';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#D8D5CC] pb-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#6E6B63]">
            Closed-Loop Control Analysis · System 02
          </p>
          <h1 className="font-exam text-2xl font-semibold text-[#1A1A1A] sm:text-3xl">
            Root Locus, Bode, Nyquist &amp; Closed-Loop Specs
          </h1>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <Link
            to={`/systems/pid-msd/lab?${qs}`}
            className="rounded-md border border-[#D8D5CC] bg-white px-3 py-1.5 font-medium text-[#1A1A1A] transition-colors hover:border-[#1A1A1A]"
          >
            ← Back to /lab
          </Link>
          <Link
            to={`/systems/pid-msd/model?${qs}`}
            className="rounded-md border border-[#D8D5CC] bg-white px-3 py-1.5 font-medium text-[#1A1A1A] transition-colors hover:border-[#1A1A1A]"
          >
            Model &amp; Equations →
          </Link>
        </div>
      </div>

      {wasmError && (
        <div className="rounded-lg border border-[#B83A3A] bg-[#F4DFDD] p-4 text-sm text-[#B83A3A]">
          {wasmError}
        </div>
      )}

      {/* Telemetry summary strip */}
      {analysis && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-lg border border-[#D8D5CC] bg-white p-3">
            <div className="text-[11px] uppercase tracking-wider text-[#6E6B63]">
              Loop Type &amp; Error
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-code text-base font-semibold text-[#1A1A1A]">
                {analysis.systemType}
              </span>
              <span className="font-code text-xs text-[#6E6B63]">
                e_ss ={' '}
                {Number.isFinite(analysis.steadyStateError)
                  ? analysis.steadyStateError.toFixed(3)
                  : '∞'}
              </span>
            </div>
            <div className="mt-1 text-[11px] text-[#6E6B63]">
              {params.ki > 1e-9
                ? 'Integrator enforces zero step error'
                : 'No integrator (PD / P static droop)'}
            </div>
          </div>

          <div className="rounded-lg border border-[#D8D5CC] bg-white p-3">
            <div className="text-[11px] uppercase tracking-wider text-[#6E6B63]">
              Routh–Hurwitz Stability
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span
                className={`rounded-full px-2 py-0.5 font-code text-[11px] font-semibold ${
                  analysis.stabilityStatus === 'STABLE'
                    ? 'bg-[#E2ECE5] text-[#4A7C59]'
                    : analysis.stabilityStatus === 'MARGINAL'
                      ? 'bg-[#EFECE4] text-[#8A5A2B]'
                      : 'bg-[#F4DFDD] text-[#B83A3A]'
                }`}
              >
                {analysis.stabilityStatus}
              </span>
              <span className="font-code text-xs text-[#1A1A1A]">
                K_i = {params.ki.toFixed(1)}
              </span>
            </div>
            <div className="mt-1 font-code text-[11px] text-[#6E6B63]">
              K_i,crit = {analysis.routhCriticalKi.toFixed(2)} N/(m·s)
            </div>
          </div>

          <div className="rounded-lg border border-[#D8D5CC] bg-white p-3">
            <div className="text-[11px] uppercase tracking-wider text-[#6E6B63]">
              Loop Margins (L = CP)
            </div>
            <div className="mt-1 font-code text-sm font-semibold text-[#1A1A1A]">
              GM {fmtMargin(analysis.gmDb, 'dB')} · PM {fmtMargin(analysis.pmDeg, '°')}
            </div>
            <div className="mt-1 font-code text-[11px] text-[#6E6B63]">
              ω_pc={Number.isFinite(analysis.wPc) ? analysis.wPc.toFixed(2) : '—'} · ω_gc=
              {Number.isFinite(analysis.wGc) ? analysis.wGc.toFixed(2) : '—'}
            </div>
          </div>

          <div className="rounded-lg border border-[#D8D5CC] bg-white p-3">
            <div className="text-[11px] uppercase tracking-wider text-[#6E6B63]">
              Unit Step Response
            </div>
            <div className="mt-1 font-code text-sm font-semibold text-[#1A1A1A]">
              M_p={Number.isFinite(analysis.overshootPct) ? analysis.overshootPct.toFixed(1) : '—'}%
              {' · '}t_s={Number.isFinite(analysis.settlingTime) ? analysis.settlingTime.toFixed(2) : '—'}s
            </div>
            <div className="mt-1 font-code text-[11px] text-[#6E6B63]">
              t_r={Number.isFinite(analysis.riseTime) ? analysis.riseTime.toFixed(2) : '—'}s · x_ss=
              {analysis.dcVal.toFixed(3)}
            </div>
          </div>
        </div>
      )}

      {/* Design Target Checker */}
      {analysis && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#D8D5CC] bg-white px-4 py-2.5 text-xs">
          <span className="font-exam font-semibold text-[#1A1A1A]">
            Design Target Checker:
          </span>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-1.5">
              <span className="text-[#6E6B63]">M_p ≤</span>
              <input
                type="number"
                value={maxOvershootSpec}
                min={0}
                max={100}
                step={1}
                onChange={(e) => setMaxOvershootSpec(Math.max(0, Number(e.target.value)))}
                className="w-14 rounded border border-[#C2BEB2] px-1.5 py-0.5 font-code text-xs"
              />
              <span className="text-[#6E6B63]">%</span>
              <span
                className={`rounded px-1.5 py-0.5 font-code text-[10px] font-semibold ${
                  analysis.stabilityStatus === 'STABLE' &&
                  Number.isFinite(analysis.overshootPct) &&
                  analysis.overshootPct <= maxOvershootSpec
                    ? 'bg-[#E2ECE5] text-[#4A7C59]'
                    : 'bg-[#F4DFDD] text-[#B83A3A]'
                }`}
              >
                {analysis.stabilityStatus === 'STABLE' &&
                Number.isFinite(analysis.overshootPct) &&
                analysis.overshootPct <= maxOvershootSpec
                  ? 'PASS'
                  : 'FAIL'}
              </span>
            </label>

            <label className="flex items-center gap-1.5">
              <span className="text-[#6E6B63]">t_s ≤</span>
              <input
                type="number"
                value={maxSettlingSpec}
                min={0.2}
                max={20}
                step={0.1}
                onChange={(e) => setMaxSettlingSpec(Math.max(0.1, Number(e.target.value)))}
                className="w-14 rounded border border-[#C2BEB2] px-1.5 py-0.5 font-code text-xs"
              />
              <span className="text-[#6E6B63]">s</span>
              <span
                className={`rounded px-1.5 py-0.5 font-code text-[10px] font-semibold ${
                  analysis.stabilityStatus === 'STABLE' &&
                  Number.isFinite(analysis.settlingTime) &&
                  analysis.settlingTime <= maxSettlingSpec
                    ? 'bg-[#E2ECE5] text-[#4A7C59]'
                    : 'bg-[#F4DFDD] text-[#B83A3A]'
                }`}
              >
                {analysis.stabilityStatus === 'STABLE' &&
                Number.isFinite(analysis.settlingTime) &&
                analysis.settlingTime <= maxSettlingSpec
                  ? 'PASS'
                  : 'FAIL'}
              </span>
            </label>

            <label className="flex items-center gap-1.5">
              <span className="text-[#6E6B63]">|e_ss| ≤</span>
              <input
                type="number"
                value={maxEssSpec}
                min={0}
                max={1}
                step={0.01}
                onChange={(e) => setMaxEssSpec(Math.max(0, Number(e.target.value)))}
                className="w-16 rounded border border-[#C2BEB2] px-1.5 py-0.5 font-code text-xs"
              />
              <span className="text-[#6E6B63]">m</span>
              <span
                className={`rounded px-1.5 py-0.5 font-code text-[10px] font-semibold ${
                  analysis.stabilityStatus === 'STABLE' &&
                  analysis.steadyStateError <= maxEssSpec
                    ? 'bg-[#E2ECE5] text-[#4A7C59]'
                    : 'bg-[#F4DFDD] text-[#B83A3A]'
                }`}
              >
                {analysis.stabilityStatus === 'STABLE' &&
                analysis.steadyStateError <= maxEssSpec
                  ? 'PASS'
                  : 'FAIL'}
              </span>
            </label>
          </div>
        </div>
      )}

      {/* Plots + Parameter Inspector Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="min-w-0 space-y-5 lg:col-span-8">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="space-y-2">
              {analysis && (
                <RootLocusPlot
                  openLoopPoles={analysis.openLoopPoles}
                  openLoopZeros={analysis.openLoopZeros}
                  closedLoopPoles={analysis.closedLoopPoles}
                  samples={analysis.rootLocusSamples}
                  kMax={kMax}
                />
              )}
              <div className="flex items-center justify-between gap-3 rounded-md border border-[#D8D5CC] bg-white px-3 py-1.5 text-xs">
                <span className="text-[#6E6B63]">
                  Locus Sweep Ceiling <KatexMath math="\kappa_{\max}" />
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={2}
                    max={14}
                    step={0.5}
                    value={kMax}
                    onChange={(e) => setKMax(parseFloat(e.target.value))}
                    className="exam-slider w-28"
                  />
                  <span className="w-8 text-right font-code font-semibold text-[#1A1A1A]">
                    {kMax.toFixed(1)}
                  </span>
                </div>
              </div>
            </div>

            {analysis && (
              <StepResponsePlot
                points={analysis.stepPoints}
                dcVal={analysis.dcVal}
                peakVal={analysis.peakVal}
                overshootPct={analysis.overshootPct}
                settlingTime={analysis.settlingTime}
              />
            )}
          </div>

          {analysis && (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              <BodePlot
                points={analysis.freqPoints}
                wnList={analysis.wnList}
                zeroFreq={null}
              />
              <NyquistPlot points={analysis.freqPoints} />
            </div>
          )}
        </div>

        <div className="min-w-0 lg:col-span-4">
          <PidParameterDock showSetpointAndDisturbance={false} showPresets compact />
        </div>
      </div>
    </div>
  );
}
