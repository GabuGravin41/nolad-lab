import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CoupledMsdStage } from '../renderer/CoupledMsdStage';
import { SparklineGrid, type TelemetrySample } from '../plots/SparklineGrid';
import { ParameterDock } from '../components/ParameterDock';
import { useParamsQueryString, useSystemStore } from '../store/useSystemStore';

export function LabPage() {
  const historyRef = useRef<TelemetrySample[]>([]);
  const [copied, setCopied] = useState(false);

  const isPlaying = useSystemStore((s) => s.isPlaying);
  const simSpeed = useSystemStore((s) => s.simSpeed);
  const togglePlaying = useSystemStore((s) => s.togglePlaying);
  const triggerReset = useSystemStore((s) => s.triggerReset);
  const triggerImpulse = useSystemStore((s) => s.triggerImpulse);
  const setParam = useSystemStore((s) => s.setParam);
  const qs = useParamsQueryString();

  const copyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#D8D5CC] pb-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#6E6B63]">
            Interactive Mechanics Lab · System 01
          </p>
          <h1 className="font-exam text-2xl font-semibold text-[#1A1A1A] sm:text-3xl">
            2-DOF Coupled Mass-Spring-Damper
          </h1>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <Link
            to={`/systems/coupled-msd/controls?${qs}`}
            className="rounded-md border border-[#D8D5CC] bg-white px-3 py-1.5 font-medium text-[#1A1A1A] hover:border-[#1A1A1A] transition-colors"
          >
            Inspect Bode &amp; Poles →
          </Link>
          <Link
            to={`/systems/coupled-msd/theory?${qs}`}
            className="rounded-md border border-[#D8D5CC] bg-white px-3 py-1.5 font-medium text-[#1A1A1A] hover:border-[#1A1A1A] transition-colors"
          >
            Lagrangian Derivation →
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left ~60% stage + playback + sparklines */}
        <div className="space-y-4 lg:col-span-7 xl:col-span-8">
          <CoupledMsdStage historyRef={historyRef} />

          {/* Playback control strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D8D5CC] bg-[#EFECE4]/65 px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={togglePlaying}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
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
                className="rounded-md border border-[#D8D5CC] bg-white px-3 py-1.5 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A] transition-colors cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={triggerImpulse}
                className="rounded-md border border-[#B83A3A]/40 bg-[#F4DFDD]/60 px-3 py-1.5 text-xs font-medium text-[#B83A3A] hover:border-[#B83A3A] transition-colors cursor-pointer"
              >
                Pluck Impulse
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-medium text-[#6E6B63]">Speed:</span>
              <div className="flex rounded-md border border-[#D8D5CC] bg-white p-0.5">
                {[0.25, 0.5, 1.0, 2.0].map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setParam('simSpeed', sp)}
                    className={`rounded px-2 py-0.5 font-code text-[11px] transition-colors cursor-pointer ${
                      Math.abs(simSpeed - sp) < 0.01
                        ? 'bg-[#1A1A1A] text-white'
                        : 'text-[#6E6B63] hover:text-[#1A1A1A]'
                    }`}
                  >
                    {sp}×
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={copyShareUrl}
                className="rounded-md border border-[#D8D5CC] bg-white px-2.5 py-1 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A] transition-colors cursor-pointer"
              >
                {copied ? 'Copied URL ✓' : 'Share URL'}
              </button>
            </div>
          </div>

          <SparklineGrid historyRef={historyRef} />
        </div>

        {/* Right ~40% parameter & forcing dock */}
        <div className="lg:col-span-5 xl:col-span-4">
          <ParameterDock showForcing showPresets />
        </div>
      </div>
    </div>
  );
}
