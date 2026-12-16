import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { initWasm } from '../engine/wasmLoader';
import type { CoupledMsdEngine } from '../wasm-pkg/nolad_engine';
import { useParamsQueryString, useSystemStore } from '../store/useSystemStore';
import { BodePlot, type FreqPoint } from '../plots/BodePlot';
import { NyquistPlot } from '../plots/NyquistPlot';
import { PoleZeroPlot, type ComplexPoint } from '../plots/PoleZeroPlot';
import { StepResponsePlot } from '../plots/StepResponsePlot';
import { ParameterDock, SliderRow } from '../components/ParameterDock';
import { KatexMath } from '../components/KatexMath';

export function ControlsPage() {
  const engineRef = useRef<CoupledMsdEngine | null>(null);
  const [wasmReady, setWasmReady] = useState(false);
  const [wasmError, setWasmError] = useState<string | null>(null);

  const m1 = useSystemStore((s) => s.m1);
  const m2 = useSystemStore((s) => s.m2);
  const k1 = useSystemStore((s) => s.k1);
  const k2 = useSystemStore((s) => s.k2);
  const c1 = useSystemStore((s) => s.c1);
  const c2 = useSystemStore((s) => s.c2);
  const outputIdx = useSystemStore((s) => s.outputIdx);
  const loopGain = useSystemStore((s) => s.loopGain);
  const setParam = useSystemStore((s) => s.setParam);
  const qs = useParamsQueryString();

  useEffect(() => {
    let cancelled = false;
    let localEngine: CoupledMsdEngine | null = null;

    initWasm()
      .then((mod) => {
        if (cancelled) return;
        const s = useSystemStore.getState();
        localEngine = new mod.CoupledMsdEngine(s.m1, s.m2, s.k1, s.k2, s.c1, s.c2);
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

    engine.set_params(m1, m2, k1, k2, c1, c2);

    const wMin = 0.05;
    const wMax = 60.0;
    const nFreq = 320;

    const rawFreq = engine.compute_frequency_response(wMin, wMax, nFreq, outputIdx, loopGain);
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

    const rawPoles = engine.get_poles();
    const poles: ComplexPoint[] = [];
    for (let i = 0; i < rawPoles.length; i += 2) {
      poles.push({ re: rawPoles[i], im: rawPoles[i + 1] });
    }

    const rawZeros = engine.get_zeros(outputIdx);
    const zeros: ComplexPoint[] = [];
    for (let i = 0; i < rawZeros.length; i += 2) {
      zeros.push({ re: rawZeros[i], im: rawZeros[i + 1] });
    }

    const margins = engine.get_margins(wMin, wMax, nFreq, outputIdx, loopGain);
    const tEnd = Math.max(12, Math.min(30, 10 / Math.max(0.1, Math.min(c1, 2))));
    const rawStep = engine.compute_step_response(tEnd, 240, outputIdx, loopGain);
    const stepPoints: { t: number; y: number }[] = [];
    for (let i = 0; i < rawStep.length; i += 2) {
      stepPoints.push({ t: rawStep[i], y: rawStep[i + 1] });
    }
    const stepMetrics = engine.get_step_metrics(tEnd, 240, outputIdx, loopGain);

    // Extract unique modal frequencies (wn, zeta) from upper-half or real poles
    const modes: { wn: number; zeta: number }[] = [];
    for (const p of poles) {
      if (p.im >= 0) {
        const wn = Math.hypot(p.re, p.im);
        const zeta = wn > 1e-9 ? -p.re / wn : 0;
        modes.push({ wn, zeta });
      }
    }
    modes.sort((a, b) => a.wn - b.wn);

    const zeroFreq = outputIdx === 0 ? Math.sqrt(k2 / m2) : null;

    return {
      freqPoints,
      poles,
      zeros,
      modes,
      zeroFreq,
      gmDb: margins[0],
      wPc: margins[1],
      pmDeg: margins[2],
      wGc: margins[3],
      stepPoints,
      dcVal: stepMetrics[0],
      peakVal: stepMetrics[1],
      overshootPct: stepMetrics[2],
      riseTime: stepMetrics[3],
      settlingTime: stepMetrics[4],
    };
  }, [wasmReady, m1, m2, k1, k2, c1, c2, outputIdx, loopGain]);

  const fmtMargin = (val: number, unit: string) =>
    Number.isFinite(val) ? `${val.toFixed(1)} ${unit}` : '∞';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#D8D5CC] pb-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#6E6B63]">
            Linear Control Analysis · System 01
          </p>
          <h1 className="font-exam text-2xl font-semibold text-[#1A1A1A] sm:text-3xl">
            Frequency Response, Pole-Zero &amp; Step Metrics
          </h1>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <Link
            to={`/systems/coupled-msd/lab?${qs}`}
            className="rounded-md border border-[#D8D5CC] bg-white px-3 py-1.5 font-medium text-[#1A1A1A] hover:border-[#1A1A1A] transition-colors"
          >
            ← Back to /lab
          </Link>
          <Link
            to={`/systems/coupled-msd/model?${qs}`}
            className="rounded-md border border-[#D8D5CC] bg-white px-3 py-1.5 font-medium text-[#1A1A1A] hover:border-[#1A1A1A] transition-colors"
          >
            Model &amp; Equations →
          </Link>
          <Link
            to={`/systems/coupled-msd/problems?${qs}`}
            className="rounded-md border border-[#D8D5CC] bg-white px-3 py-1.5 font-medium text-[#1A1A1A] hover:border-[#1A1A1A] transition-colors"
          >
            Problems →
          </Link>
        </div>
      </div>

      {/* Top Output Sensor + Loop Gain control strip */}
      <div className="grid grid-cols-1 gap-4 rounded-lg border border-[#D8D5CC] bg-[#EFECE4]/60 p-4 md:grid-cols-12 md:items-center">
        <div className="md:col-span-6 space-y-1.5">
          <div className="text-xs font-medium text-[#6E6B63]">
            Measured Output Channel <KatexMath math="G(s) = Y(s) / U(s)" />
          </div>
          <div className="grid grid-cols-1 gap-1.5 rounded-md bg-[#D8D5CC]/60 p-1 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setParam('outputIdx', 0)}
              className={`rounded py-1.5 px-3 text-xs font-medium transition-colors cursor-pointer ${
                outputIdx === 0
                  ? 'bg-white text-[#1A1A1A] shadow-2xs'
                  : 'text-[#6E6B63] hover:text-[#1A1A1A]'
              }`}
            >
              Collocated (<KatexMath math="y = x_1" />)
            </button>
            <button
              type="button"
              onClick={() => setParam('outputIdx', 1)}
              className={`rounded py-1.5 px-3 text-xs font-medium transition-colors cursor-pointer ${
                outputIdx === 1
                  ? 'bg-white text-[#1A1A1A] shadow-2xs'
                  : 'text-[#6E6B63] hover:text-[#1A1A1A]'
              }`}
            >
              Non-collocated (<KatexMath math="y = x_2" />)
            </button>
          </div>
        </div>

        <div className="md:col-span-6">
          <SliderRow
            labelTex="K\;\text{(Loop Gain)}"
            value={loopGain}
            min={0.5}
            max={40.0}
            step={0.5}
            unit="×"
            accent="#B83A3A"
            onChange={(val) => setParam('loopGain', val)}
          />
        </div>
      </div>

      {/* Live metrics readout bar */}
      {analysis && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-lg border border-[#D8D5CC] bg-white px-3 py-2">
            <div className="text-[11px] text-[#6E6B63]">Mode 1 (ωₙ₁, ζ₁)</div>
            <div className="font-code text-sm font-semibold text-[#1A1A1A] tabular-nums">
              {analysis.modes[0]
                ? `${analysis.modes[0].wn.toFixed(2)} · ${analysis.modes[0].zeta.toFixed(3)}`
                : '—'}
            </div>
          </div>
          <div className="rounded-lg border border-[#D8D5CC] bg-white px-3 py-2">
            <div className="text-[11px] text-[#6E6B63]">Mode 2 (ωₙ₂, ζ₂)</div>
            <div className="font-code text-sm font-semibold text-[#1A1A1A] tabular-nums">
              {analysis.modes[1]
                ? `${analysis.modes[1].wn.toFixed(2)} · ${analysis.modes[1].zeta.toFixed(3)}`
                : '—'}
            </div>
          </div>
          <div className="rounded-lg border border-[#D8D5CC] bg-white px-3 py-2">
            <div className="text-[11px] text-[#6E6B63]">Anti-Resonance ω_z</div>
            <div className="font-code text-sm font-semibold text-[#4A7C59] tabular-nums">
              {analysis.zeroFreq ? `${analysis.zeroFreq.toFixed(3)} rad/s` : 'None (x₂)'}
            </div>
          </div>
          <div className="rounded-lg border border-[#D8D5CC] bg-white px-3 py-2">
            <div className="text-[11px] text-[#6E6B63]">Gain Margin</div>
            <div className="font-code text-sm font-semibold text-[#3B6E8C] tabular-nums">
              {fmtMargin(analysis.gmDb, 'dB')}
            </div>
          </div>
          <div className="rounded-lg border border-[#D8D5CC] bg-white px-3 py-2">
            <div className="text-[11px] text-[#6E6B63]">Phase Margin</div>
            <div className="font-code text-sm font-semibold text-[#B83A3A] tabular-nums">
              {fmtMargin(analysis.pmDeg, '°')}
            </div>
          </div>
          <div className="rounded-lg border border-[#D8D5CC] bg-white px-3 py-2">
            <div className="text-[11px] text-[#6E6B63]">DC Gain K/k₁</div>
            <div className="font-code text-sm font-semibold text-[#1A1A1A] tabular-nums">
              {(loopGain / k1).toFixed(3)} m/N
            </div>
          </div>
        </div>
      )}

      {wasmError && (
        <div className="rounded-lg border border-[#B83A3A] bg-[#F4DFDD] p-4 text-sm text-[#B83A3A]">
          {wasmError}
        </div>
      )}

      {analysis && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="min-w-0 space-y-5 lg:col-span-8 xl:col-span-9">
            <BodePlot
              points={analysis.freqPoints}
              wnList={analysis.modes.map((m) => m.wn)}
              zeroFreq={analysis.zeroFreq}
            />

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <NyquistPlot points={analysis.freqPoints} />
              <PoleZeroPlot poles={analysis.poles} zeros={analysis.zeros} />
            </div>

            <StepResponsePlot
              points={analysis.stepPoints}
              dcVal={analysis.dcVal}
              peakVal={analysis.peakVal}
              overshootPct={analysis.overshootPct}
              settlingTime={analysis.settlingTime}
            />
          </div>

          <div className="min-w-0 lg:col-span-4 xl:col-span-3">
            <ParameterDock showForcing={false} showPresets />
          </div>
        </div>
      )}
    </div>
  );
}
