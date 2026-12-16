import { useState } from 'react';
import { Link } from 'react-router-dom';

const GITHUB_REPO = 'https://github.com/GabuGravin41/nolad-lab';

const CLASSROOM_SCENARIOS = [
  {
    id: 'anti-resonance',
    system: 'System 01 · 2-DOF Coupled MSD',
    title: 'Dynamic Absorber & Anti-Resonance Cancellation',
    summary:
      'Excitation at ω = √(k₂/m₂) = 3.00 rad/s with m₁ = 2.0 kg, m₂ = 0.5 kg cancels primary mass displacement x₁(t).',
    to: '/systems/coupled-msd/lab?m1=2&m2=0.5&k1=18&k2=4.5&c1=0.15&c2=0.05&out=0&gain=1&drive=sine&amp=3&w=3',
  },
  {
    id: 'routh-boundary',
    system: 'System 02 · 1-DOF MSD + PID',
    title: 'Third-Order Routh–Hurwitz Stability Limit',
    summary:
      'Marginal closed-loop poles with K_p = 18.0, K_d = 0, and K_i = 11.5 just below K_i,crit = 12.0 N/(m·s).',
    to: '/systems/pid-msd/controls?m=1&k=12&c=0.4&kp=18&ki=11.5&kd=0&r=1&umax=80&aw=1',
  },
  {
    id: 'gear-inerter',
    system: 'System 03 · 12-DOF Flagship',
    title: 'Gear-Rack Mechanical Inerter & Torque Drive',
    summary:
      'Sinusoidal torque τ₆(t) drives flywheel J₆ and pinion-rack coupling into the beam-mounted disk and pendulum.',
    to: '/systems/flagship-12dof/lab?g=9.81&kscale=1.00&dscale=0.45&fric=1&j6=0.45&gr=1.50&gmode=sine&gtau=4.50&gw=2.40&locks=0',
  },
];

const STARTER_TASKS = [
  {
    code: 'SYSTEM 04',
    title: 'Inverted Pendulum on Cart',
    scope: 'Rust ODEs + WASM + Canvas 2D + LQR / PID Stabilization',
    description:
      'Nonlinear cart-pole equations, upward equilibrium Jacobian matrices, right-half-plane pole linearization, and interactive stabilization.',
    issueUrl: `${GITHUB_REPO}/issues/new?template=new-system.md`,
    cta: 'Claim or propose System 04',
  },
  {
    code: 'SYSTEM 05',
    title: 'DC Motor + Gear Train + Inertial Load',
    scope: 'Rust ODEs + WASM + Bode / Nyquist Suite',
    description:
      'Armature circuit coupled to reflected rotor-load inertia across gear ratio N, step speed regulation, and bandwidth margins.',
    issueUrl: `${GITHUB_REPO}/issues/new?template=new-system.md`,
    cta: 'Claim or propose System 05',
  },
  {
    code: 'SYSTEM 06',
    title: 'Rolling Disk with Eccentric Mass & Spring',
    scope: 'Rust ODEs + WASM + Phase Trail Renderer',
    description:
      'Coupled translation-rotation dynamics under variable surface traction and no-slip limits.',
    issueUrl: `${GITHUB_REPO}/issues/new?template=new-system.md`,
    cta: 'Claim or propose System 06',
  },
  {
    code: 'CURRICULUM',
    title: 'Worked Exam & Assignment Problems',
    scope: 'TypeScript + KaTeX + Numeric Verification',
    description:
      'University mechanics or controls exam questions with complete derivations, SI-unit numeric checks, and pre-configured lab URLs.',
    issueUrl: `${GITHUB_REPO}/issues/new?template=new-problem.md`,
    cta: 'Submit a worked problem',
  },
  {
    code: 'THEORY',
    title: 'General Theory Modules & Block Diagrams',
    scope: 'TypeScript + SVG + KaTeX (No Rust Required)',
    description:
      'Expand progressive-depth foundational notes or vector signal-flow diagrams under strict neutral scientific style rules.',
    issueUrl: `${GITHUB_REPO}/issues/new`,
    cta: 'Propose theory improvement',
  },
  {
    code: 'PHASE 2',
    title: 'Declarative SymPy-to-WASM Mechanism Compiler',
    scope: 'Python (SymPy) + Code Generation + Schema',
    description:
      'Offline compiler transforming declarative JSON descriptors into Rust state equations, KaTeX derivations, and Canvas metadata.',
    issueUrl: `${GITHUB_REPO}/issues/new?template=new-system.md`,
    cta: 'Discuss compiler schema',
  },
];

const BIBTEX_CITATION = `@misc{noladlab2026,
  author       = {Omondi, Dalton and {Hausdorff Space}},
  title        = {Nolad Lab: Client-Side Rust/WebAssembly Mechanics and Control Systems Simulator},
  year         = {2026},
  url          = {https://github.com/GabuGravin41/nolad-lab},
  note         = {Noncommercial open-educational resource (PolyForm-Noncommercial-1.0.0 / CC BY-NC-ND 4.0)}
}`;

export function ContributePage() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Header */}
      <section className="rounded-xl border border-[#D8D5CC] bg-white p-4 sm:p-8 shadow-2xs space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#D8D5CC] bg-[#F8F7F2] px-3 py-1 font-code text-[11px] font-medium text-[#6E6B63]">
          Hausdorff Space · Open Academic Collaboration
        </div>
        <h1 className="font-exam text-2xl font-semibold text-[#1A1A1A] sm:text-3xl">
          Classroom Adoption &amp; Contributor Guide
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#6E6B63]">
          Nolad Lab runs all physics integration and linear control computations locally in the
          browser via Rust and WebAssembly, requiring no user accounts or external servers.
          Lecturers, teaching assistants, students, and engineers may embed pre-configured links
          directly in coursework or contribute new mechanisms, derivations, and exam problems on
          GitHub.
        </p>
        <div className="flex flex-wrap gap-2.5 pt-1">
          <a
            href={GITHUB_REPO}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-md bg-[#1A1A1A] px-3.5 py-2 text-xs font-medium text-[#F8F7F2] hover:bg-[#333] transition-colors"
          >
            GitHub Repository ↗
          </a>
          <a
            href={`${GITHUB_REPO}/blob/main/CONTRIBUTING.md`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-md border border-[#D8D5CC] bg-[#F8F7F2] px-3.5 py-2 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A] transition-colors"
          >
            CONTRIBUTING.md ↗
          </a>
          <Link
            to="/terms"
            className="rounded-md border border-[#D8D5CC] bg-white px-3.5 py-2 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A] transition-colors"
          >
            Academic Licence Terms →
          </Link>
        </div>
      </section>

      {/* Section 1: Classroom Adoption & Shareable Parameter URLs */}
      <section className="rounded-xl border border-[#D8D5CC] bg-white p-4 sm:p-6 shadow-2xs space-y-4">
        <div className="border-b border-[#EFECE4] pb-2.5">
          <span className="font-code text-[11px] font-semibold uppercase tracking-wider text-[#B83A3A]">
            For Lecturers &amp; Teaching Assistants
          </span>
          <h2 className="font-exam text-xl font-semibold text-[#1A1A1A]">
            Using Nolad Lab in Lectures, Assignments, and Exams
          </h2>
        </div>

        <p className="text-sm leading-relaxed text-[#6E6B63]">
          Every parameter slider, controller gain, damping flag, and subsystem lock is synchronized
          with the page URL query string. Setting a configuration in the interface and copying the
          browser URL fixes the initial scenario for students opening the link in lecture slides,
          course notes, or tutorial sheets.
        </p>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {CLASSROOM_SCENARIOS.map((sc) => {
            const fullUrl =
              typeof window !== 'undefined' ? `${window.location.origin}${sc.to}` : sc.to;
            return (
              <div
                key={sc.id}
                className="flex min-w-0 flex-col justify-between rounded-lg border border-[#D8D5CC] bg-[#F8F7F2] p-3.5 space-y-3"
              >
                <div className="space-y-1">
                  <div className="font-code text-[10.5px] font-semibold text-[#3B6E8C]">
                    {sc.system}
                  </div>
                  <h3 className="font-exam text-sm font-semibold text-[#1A1A1A]">
                    {sc.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#6E6B63]">{sc.summary}</p>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <Link
                    to={sc.to}
                    className="rounded bg-[#1A1A1A] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#333]"
                  >
                    Open Scenario →
                  </Link>
                  <button
                    type="button"
                    onClick={() => copyText(sc.id, fullUrl)}
                    className="cursor-pointer rounded border border-[#D8D5CC] bg-white px-2.5 py-1 text-[11px] font-medium text-[#1A1A1A] hover:border-[#1A1A1A]"
                  >
                    {copiedId === sc.id ? 'Copied ✓' : 'Copy Link'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* BibTeX Citation */}
        <div className="space-y-2 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1A1A1A]">
              Course Syllabus &amp; Citation Reference (BibTeX)
            </span>
            <button
              type="button"
              onClick={() => copyText('bibtex', BIBTEX_CITATION)}
              className="cursor-pointer rounded border border-[#D8D5CC] bg-[#F8F7F2] px-2.5 py-1 text-[11px] font-medium text-[#1A1A1A] hover:border-[#1A1A1A]"
            >
              {copiedId === 'bibtex' ? 'Copied BibTeX ✓' : 'Copy BibTeX'}
            </button>
          </div>
          <pre className="overflow-x-auto rounded-lg border border-[#D8D5CC] bg-[#EFECE4]/55 p-3 font-code text-[11px] leading-relaxed text-[#1A1A1A]">
            {BIBTEX_CITATION}
          </pre>
        </div>
      </section>

      {/* Section 2: Open Roadmap & Starter Contribution Tasks */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#D8D5CC] pb-2">
          <div>
            <span className="font-code text-[11px] font-semibold uppercase tracking-wider text-[#4A7C59]">
              Open Source Collaboration
            </span>
            <h2 className="font-exam text-xl font-semibold text-[#1A1A1A]">
              Open Tasks &amp; Contributor Tracks
            </h2>
          </div>
          <a
            href={`${GITHUB_REPO}/issues`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-medium text-[#3B6E8C] underline underline-offset-2"
          >
            Browse all GitHub Issues ↗
          </a>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {STARTER_TASKS.map((task) => (
            <article
              key={task.title}
              className="flex min-w-0 flex-col justify-between rounded-xl border border-[#D8D5CC] bg-white p-4 space-y-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 font-code text-[10.5px]">
                  <span className="font-semibold text-[#B83A3A]">{task.code}</span>
                  <span className="truncate text-[#6E6B63]">{task.scope}</span>
                </div>
                <h3 className="font-exam text-base font-semibold text-[#1A1A1A]">
                  {task.title}
                </h3>
                <p className="text-xs leading-relaxed text-[#6E6B63]">{task.description}</p>
              </div>
              <a
                href={task.issueUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-between rounded border border-[#D8D5CC] bg-[#F8F7F2] px-3 py-1.5 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A]"
              >
                <span>{task.cta}</span>
                <span>↗</span>
              </a>
            </article>
          ))}
        </div>
      </section>

      {/* Section 3: Local Setup Quick Reference */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="min-w-0 rounded-xl border border-[#D8D5CC] bg-white p-4 sm:p-5 space-y-2.5">
          <span className="font-code text-[10.5px] font-semibold uppercase tracking-wider text-[#3B6E8C]">
            UI · Theory · Problems Track
          </span>
          <h3 className="font-exam text-base font-semibold text-[#1A1A1A]">
            Frontend Setup (No Rust Toolchain Needed)
          </h3>
          <p className="text-xs leading-relaxed text-[#6E6B63]">
            Pre-compiled WASM binaries are committed in <code className="font-code">web/src/wasm-pkg/</code>.
            Contributors editing React components, plots, theory modules, or problem sets can run Vite directly:
          </p>
          <pre className="overflow-x-auto rounded border border-[#D8D5CC] bg-[#F8F7F2] p-2.5 font-code text-[11px] text-[#1A1A1A]">
            {`git clone ${GITHUB_REPO}.git\ncd nolad-lab/web\nnpm install\nnpm run dev`}
          </pre>
        </div>

        <div className="min-w-0 rounded-xl border border-[#D8D5CC] bg-white p-4 sm:p-5 space-y-2.5">
          <span className="font-code text-[10.5px] font-semibold uppercase tracking-wider text-[#B83A3A]">
            Physics · ODEs · Controls Engine Track
          </span>
          <h3 className="font-exam text-base font-semibold text-[#1A1A1A]">
            Full Rust / WebAssembly Workflow
          </h3>
          <p className="text-xs leading-relaxed text-[#6E6B63]">
            Requires Rust stable, <code className="font-code">wasm32-unknown-unknown</code>, and{' '}
            <code className="font-code">wasm-pack</code>. Verify unit tests before rebuilding WASM:
          </p>
          <pre className="overflow-x-auto rounded border border-[#D8D5CC] bg-[#F8F7F2] p-2.5 font-code text-[11px] text-[#1A1A1A]">
            {`cd nolad-lab/engine\ncargo test -- --nocapture\nwasm-pack build --target web --release --out-dir ../web/src/wasm-pkg\nrm -f ../web/src/wasm-pkg/.gitignore`}
          </pre>
        </div>
      </section>

      {/* Contact strip */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D8D5CC] bg-[#EFECE4]/60 p-4 text-xs text-[#6E6B63]">
        <div>
          <span className="font-semibold text-[#1A1A1A]">Collaboration &amp; Curriculum Contact:</span>{' '}
          <a href="mailto:hausdorffspace2@gmail.com" className="text-[#1A1A1A] underline underline-offset-2">
            hausdorffspace2@gmail.com
          </a>{' '}
          ·{' '}
          <a href="mailto:daltonomondi588@gmail.com" className="text-[#1A1A1A] underline underline-offset-2">
            daltonomondi588@gmail.com
          </a>
        </div>
        <div className="flex flex-wrap gap-3">
          <a
            href={`${GITHUB_REPO}/blob/main/CODE_OF_CONDUCT.md`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#1A1A1A] underline underline-offset-2"
          >
            Code of Conduct ↗
          </a>
          <Link to="/terms" className="text-[#1A1A1A] underline underline-offset-2">
            Terms
          </Link>
          <Link to="/privacy" className="text-[#1A1A1A] underline underline-offset-2">
            Privacy
          </Link>
        </div>
      </section>
    </div>
  );
}
