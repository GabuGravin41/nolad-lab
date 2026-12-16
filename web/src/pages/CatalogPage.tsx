import { Link } from 'react-router-dom';
import { CoupledMsdPreviewSvg, PlannedPreviewSvg } from '../renderer/SystemPreviewSvg';
import { usePidParamsQueryString } from '../store/usePidStore';
import { useParamsQueryString } from '../store/useSystemStore';

const ROADMAP_SYSTEMS = [
  {
    id: 'inverted-pendulum',
    num: '03',
    title: 'Inverted Pendulum on Cart',
    tags: ['Nonlinear', 'Jacobian Linearization', 'RHP Pole'],
    kind: 'pendulum' as const,
    summary: 'Linearization around the upright equilibrium and stabilization via state feedback.',
  },
  {
    id: 'dc-motor-gear',
    num: '04',
    title: 'DC Motor + Gear Train + Inertial Load',
    tags: ['Electromechanical', 'Gear Ratio N', 'Bode/Nyquist'],
    kind: 'motor' as const,
    summary: 'Reflected rotational inertia across gear ratios and electromechanical time constants.',
  },
  {
    id: 'eccentric-disk',
    num: '05',
    title: 'Rolling Disk with Eccentric Mass & Spring',
    tags: ['Coupled Translation-Rotation', 'No-Slip Constraint'],
    kind: 'disk' as const,
    summary: 'Coupled translational-rotational Lagrangian dynamics with no-slip constraints.',
  },
];

export function CatalogPage() {
  const qs = useParamsQueryString();
  const pidQs = usePidParamsQueryString();

  return (
    <div className="space-y-10">
      {/* Hero section */}
      <section className="rounded-xl border border-[#D8D5CC] bg-white p-6 sm:p-8 shadow-2xs">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#D8D5CC] bg-[#F8F7F2] px-3 py-1 text-xs font-medium text-[#6E6B63]">
            <span className="inline-block h-2 w-2 rounded-full bg-[#B83A3A]" />
            Hausdorff Space · Rust + WebAssembly
          </div>
          <h1 className="font-exam text-3xl font-semibold tracking-tight text-[#1A1A1A] sm:text-4xl">
            Engineering Mechanics &amp; Control Systems
          </h1>
          <p className="text-sm leading-relaxed text-[#6E6B63] sm:text-base">
            Client-side numerical simulation and linear control analysis. Adjust physical
            parameters, inspect time trajectories, Bode, Nyquist, and pole-zero plots, and read
            progressive-depth Lagrangian derivations alongside worked undergraduate problems.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to={`/systems/coupled-msd/lab?${qs}`}
              className="rounded-md bg-[#1A1A1A] px-4 py-2 text-sm font-medium text-[#F8F7F2] hover:bg-[#333] transition-colors"
            >
              Open System 01 Lab →
            </Link>
            <Link
              to={`/systems/pid-msd/lab?${pidQs}`}
              className="rounded-md border border-[#1A1A1A] bg-white px-4 py-2 text-sm font-medium text-[#1A1A1A] hover:bg-[#EFECE4] transition-colors"
            >
              Open System 02 PID →
            </Link>
            <Link
              to={`/systems/pid-msd/controls?${pidQs}`}
              className="rounded-md border border-[#D8D5CC] bg-[#F8F7F2] px-4 py-2 text-sm font-medium text-[#1A1A1A] hover:border-[#1A1A1A] transition-colors"
            >
              Root Locus &amp; Bode
            </Link>
            <Link
              to={`/systems/coupled-msd/problems?${qs}`}
              className="rounded-md border border-[#D8D5CC] bg-[#F8F7F2] px-4 py-2 text-sm font-medium text-[#1A1A1A] hover:border-[#1A1A1A] transition-colors"
            >
              Worked Problems
            </Link>
          </div>
        </div>
      </section>

      {/* Active + Roadmap catalog */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-[#D8D5CC] pb-2">
          <h2 className="font-exam text-xl font-semibold text-[#1A1A1A]">
            Canonical Systems
          </h2>
          <span className="text-xs text-[#6E6B63]">2 implemented · 3 planned</span>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {/* System 01 Live Card */}
          <article className="flex flex-col justify-between rounded-xl border-2 border-[#1A1A1A] bg-white p-5 shadow-xs">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-code text-xs font-semibold text-[#6E6B63]">SYSTEM 01</span>
                <span className="rounded-full bg-[#E2ECE5] px-2.5 py-0.5 text-[11px] font-semibold text-[#4A7C59]">
                  LIVE · WASM
                </span>
              </div>
              <CoupledMsdPreviewSvg />
              <h3 className="font-exam text-lg font-semibold text-[#1A1A1A]">
                2-DOF Coupled Mass-Spring-Damper
              </h3>
              <p className="text-xs leading-relaxed text-[#6E6B63]">
                Normal modes, beating energy transfer, collocated transmission zeros, and
                non-collocated phase rolloff with rigid boundary stops and direct pointer forces.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {['4th-Order LTI', 'Normal Modes', 'Anti-Resonance', 'RK4 + nalgebra'].map((tag) => (
                  <span
                    key={tag}
                    className="rounded border border-[#D8D5CC] bg-[#F8F7F2] px-2 py-0.5 text-[11px] text-[#6E6B63]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-4 gap-1.5 border-t border-[#EFECE4] pt-3 text-center text-xs font-medium">
              <Link
                to={`/systems/coupled-msd/lab?${qs}`}
                className="rounded bg-[#1A1A1A] py-1.5 text-white hover:bg-[#333]"
              >
                Lab
              </Link>
              <Link
                to={`/systems/coupled-msd/controls?${qs}`}
                className="rounded border border-[#D8D5CC] bg-[#F8F7F2] py-1.5 text-[#1A1A1A] hover:border-[#1A1A1A]"
              >
                Controls
              </Link>
              <Link
                to={`/systems/coupled-msd/theory?${qs}`}
                className="rounded border border-[#D8D5CC] bg-[#F8F7F2] py-1.5 text-[#1A1A1A] hover:border-[#1A1A1A]"
              >
                Theory
              </Link>
              <Link
                to={`/systems/coupled-msd/problems?${qs}`}
                className="rounded border border-[#D8D5CC] bg-[#F8F7F2] py-1.5 text-[#1A1A1A] hover:border-[#1A1A1A]"
              >
                Problems
              </Link>
            </div>
          </article>

          {/* System 02 Live Card */}
          <article className="flex flex-col justify-between rounded-xl border-2 border-[#1A1A1A] bg-white p-5 shadow-xs">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-code text-xs font-semibold text-[#6E6B63]">SYSTEM 02</span>
                <span className="rounded-full bg-[#E2ECE5] px-2.5 py-0.5 text-[11px] font-semibold text-[#4A7C59]">
                  LIVE · WASM
                </span>
              </div>
              <PlannedPreviewSvg kind="pid" />
              <h3 className="font-exam text-lg font-semibold text-[#1A1A1A]">
                1-DOF Mass-Spring-Damper + PID
              </h3>
              <p className="text-xs leading-relaxed text-[#6E6B63]">
                Closed-loop PID tracking with draggable setpoint, actuator saturation and
                anti-windup, Evans Root Locus, Routh–Hurwitz margin, and design-target checker.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {['Closed-Loop PID', 'Root Locus', 'Routh–Hurwitz', 'Anti-Windup'].map((tag) => (
                  <span
                    key={tag}
                    className="rounded border border-[#D8D5CC] bg-[#F8F7F2] px-2 py-0.5 text-[11px] text-[#6E6B63]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-4 gap-1.5 border-t border-[#EFECE4] pt-3 text-center text-xs font-medium">
              <Link
                to={`/systems/pid-msd/lab?${pidQs}`}
                className="rounded bg-[#1A1A1A] py-1.5 text-white hover:bg-[#333]"
              >
                Lab
              </Link>
              <Link
                to={`/systems/pid-msd/controls?${pidQs}`}
                className="rounded border border-[#D8D5CC] bg-[#F8F7F2] py-1.5 text-[#1A1A1A] hover:border-[#1A1A1A]"
              >
                Controls
              </Link>
              <Link
                to={`/systems/pid-msd/theory?${pidQs}`}
                className="rounded border border-[#D8D5CC] bg-[#F8F7F2] py-1.5 text-[#1A1A1A] hover:border-[#1A1A1A]"
              >
                Theory
              </Link>
              <Link
                to={`/systems/pid-msd/problems?${pidQs}`}
                className="rounded border border-[#D8D5CC] bg-[#F8F7F2] py-1.5 text-[#1A1A1A] hover:border-[#1A1A1A]"
              >
                Problems
              </Link>
            </div>
          </article>

          {/* Planned v1 cards */}
          {ROADMAP_SYSTEMS.map((sys) => (
            <article
              key={sys.id}
              className="flex flex-col justify-between rounded-xl border border-[#D8D5CC] bg-[#EFECE4]/35 p-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-code text-xs font-semibold text-[#6E6B63]">
                    SYSTEM {sys.num}
                  </span>
                  <span className="rounded-full border border-[#D8D5CC] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#6E6B63]">
                    Planned
                  </span>
                </div>
                <PlannedPreviewSvg kind={sys.kind} />
                <h3 className="font-exam text-lg font-semibold text-[#1A1A1A]">{sys.title}</h3>
                <p className="text-xs leading-relaxed text-[#6E6B63]">{sys.summary}</p>
                <div className="flex flex-wrap gap-1.5">
                  {sys.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded border border-[#D8D5CC] bg-white px-2 py-0.5 text-[11px] text-[#6E6B63]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Phase 2 Examiner Authoring */}
      <section className="rounded-xl border border-dashed border-[#C2BEB2] bg-[#EFECE4]/50 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl space-y-1.5">
            <span className="font-code text-xs font-semibold uppercase tracking-wider text-[#B83A3A]">
              Phase 2 · Authoring Pipeline
            </span>
            <h2 className="font-exam text-xl font-semibold text-[#1A1A1A]">
              Declarative Mechanism Compiler
            </h2>
            <p className="text-xs leading-relaxed text-[#6E6B63] sm:text-sm">
              Planned support for multi-DOF mechanisms specified via JSON descriptors (
              <code className="font-code text-[#1A1A1A]">nodes</code>,{' '}
              <code className="font-code text-[#1A1A1A]">bodies</code>,{' '}
              <code className="font-code text-[#1A1A1A]">springs</code>,{' '}
              <code className="font-code text-[#1A1A1A]">dampers</code>,{' '}
              <code className="font-code text-[#1A1A1A]">joints</code>) and compiled offline with
              SymPy into equations of motion, LaTeX solutions, and shareable parameter URLs.
            </p>
          </div>
        </div>
      </section>

      {/* Hausdorff Space Ecosystem */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-[#D8D5CC] pb-2">
          <h2 className="font-exam text-xl font-semibold text-[#1A1A1A]">
            Hausdorff Space Projects
          </h2>
          <a
            href="https://hausdorff-space.vercel.app"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-medium text-[#B83A3A] hover:underline underline-offset-2"
          >
            hausdorff-space.vercel.app ↗
          </a>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-[#D8D5CC] bg-white p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-code text-[11px] font-semibold uppercase tracking-wider text-[#3B6E8C]">
                Machine Learning
              </span>
              <a
                href="https://nolad-sigma.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="font-code text-xs text-[#1A1A1A] underline underline-offset-2"
              >
                nolad-sigma.vercel.app ↗
              </a>
            </div>
            <h3 className="font-exam text-lg font-semibold text-[#1A1A1A]">
              Nolad — Nothing Lost After Deadline
            </h3>
            <p className="text-xs leading-relaxed text-[#6E6B63]">
              Documents deployable solutions from competitive machine learning from their
              mathematical foundations, linking directly to competition datasets and author
              repositories.
            </p>
          </div>

          <div className="rounded-xl border border-[#D8D5CC] bg-white p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-code text-[11px] font-semibold uppercase tracking-wider text-[#B83A3A]">
                Mechanics &amp; Control
              </span>
              <a
                href="https://github.com/GabuGravin41/nolad-lab"
                target="_blank"
                rel="noopener noreferrer"
                className="font-code text-xs text-[#1A1A1A] underline underline-offset-2"
              >
                GitHub ↗
              </a>
            </div>
            <h3 className="font-exam text-lg font-semibold text-[#1A1A1A]">
              Nolad Lab
            </h3>
            <p className="text-xs leading-relaxed text-[#6E6B63]">
              Rust/WASM simulation, frequency-domain analysis, layered derivations, and worked
              problem sets for engineering mechanics and control systems.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
