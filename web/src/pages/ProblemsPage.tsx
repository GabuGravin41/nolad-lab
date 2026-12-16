import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DeepPlaceKeeper,
  DeepSection,
  DepthControls,
} from '../components/DeepSection';
import { KatexMath } from '../components/KatexMath';
import { useSystemStore } from '../store/useSystemStore';

type LevelFilter = 'all' | 'level1' | 'level2' | 'level3' | 'level4';

interface NumericCheckProps {
  prompt: string;
  unit: string;
  expected: number;
  tolRel?: number;
  tolAbs?: number;
}

function NumericCheck({
  prompt,
  unit,
  expected,
  tolRel = 0.025,
  tolAbs = 0.02,
}: NumericCheckProps) {
  const [raw, setRaw] = useState('');
  const [status, setStatus] = useState<'idle' | 'correct' | 'close' | 'wrong'>('idle');

  const check = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(raw.trim());
    if (!Number.isFinite(val)) {
      setStatus('wrong');
      return;
    }
    const err = Math.abs(val - expected);
    const tol = Math.max(tolAbs, Math.abs(expected) * tolRel);
    if (err <= tol) {
      setStatus('correct');
    } else if (err <= tol * 3) {
      setStatus('close');
    } else {
      setStatus('wrong');
    }
  };

  return (
    <form
      onSubmit={check}
      className="flex flex-wrap items-center gap-2 rounded-md border border-[#D8D5CC] bg-[#F8F7F2] px-3 py-2 text-xs"
    >
      <span className="font-ui font-medium text-[#1A1A1A]">{prompt}</span>
      <div className="flex items-center gap-1.5 ml-auto">
        <input
          type="text"
          inputMode="decimal"
          value={raw}
          onChange={(e) => {
            setRaw(e.target.value);
            setStatus('idle');
          }}
          placeholder="0.00"
          className="w-24 rounded border border-[#C2BEB2] bg-white px-2 py-1 font-code text-xs text-[#1A1A1A] focus:border-[#1A1A1A] focus:outline-none"
        />
        <span className="font-code text-[#6E6B63]">{unit}</span>
        <button
          type="submit"
          className="rounded bg-[#1A1A1A] px-2.5 py-1 font-ui text-[11px] font-medium text-white hover:bg-[#333] cursor-pointer"
        >
          Check
        </button>
        {status === 'correct' && (
          <span className="font-semibold text-[#4A7C59]">Correct</span>
        )}
        {status === 'close' && (
          <span className="font-medium text-[#8A5A2B]">Close (rounding)</span>
        )}
        {status === 'wrong' && (
          <span className="font-medium text-[#B83A3A]">Incorrect</span>
        )}
      </div>
    </form>
  );
}

export function ProblemsPage() {
  const [filter, setFilter] = useState<LevelFilter>('all');
  const applyPreset = useSystemStore((s) => s.applyPreset);

  const show = (lvl: Exclude<LevelFilter, 'all'>) => filter === 'all' || filter === lvl;

  const loadScenario = (
    id: string,
    params: Parameters<typeof applyPreset>[0]['params'],
    initialState?: [number, number, number, number],
  ) => {
    applyPreset({
      id,
      label: id,
      description: '',
      params,
      initialState,
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <DeepPlaceKeeper />

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#D8D5CC] pb-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#6E6B63]">
            System 01 · Problems
          </p>
          <h1 className="font-exam text-2xl font-semibold text-[#1A1A1A] sm:text-3xl">
            Worked problems in mechanics and control
          </h1>
          <p className="mt-1 text-sm text-[#6E6B63]">
            Six exercises ordered from modal basics to absorber damping optimization, with numeric
            self-checks and direct links to the live parameter states.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <DepthControls />
        </div>
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'all', label: 'All (6)' },
            { id: 'level1', label: 'Level 1 · Modal basics' },
            { id: 'level2', label: 'Level 2 · Exam core' },
            { id: 'level3', label: 'Level 3 · Control design' },
            { id: 'level4', label: 'Level 4 · Optimization' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
              filter === item.id
                ? 'border-[#1A1A1A] bg-[#1A1A1A] text-white'
                : 'border-[#D8D5CC] bg-white text-[#6E6B63] hover:border-[#1A1A1A] hover:text-[#1A1A1A]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="space-y-6">
        {/* Problem 1 */}
        {show('level1') && (
          <article className="rounded-xl border border-[#D8D5CC] bg-white p-6 space-y-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE4] pb-3">
              <div className="flex items-center gap-2.5">
                <span className="font-code text-xs font-semibold text-[#6E6B63]">PROBLEM 01</span>
                <span className="rounded-full bg-[#EFECE4] px-2.5 py-0.5 text-[11px] font-semibold text-[#1A1A1A]">
                  Level 1 · Modal basics
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[11px] text-[#6E6B63]">
                <span className="rounded border border-[#D8D5CC] px-2 py-0.5">Beating</span>
                <span className="rounded border border-[#D8D5CC] px-2 py-0.5">Modal superposition</span>
              </div>
            </div>

            <div className="font-exam text-[1.02rem] leading-relaxed space-y-2">
              <p>
                A system has parameters <KatexMath math="m_1 = 5.0\text{ kg}" />,{' '}
                <KatexMath math="m_2 = 0.2\text{ kg}" />,{' '}
                <KatexMath math="k_1 = 19.2\text{ N/m}" />,{' '}
                <KatexMath math="k_2 = 0.8\text{ N/m}" />, and <KatexMath math="c_1 = c_2 = 0" />.
                Mass <KatexMath math="m_1" /> is displaced to{' '}
                <KatexMath math="x_1(0) = 0.28\text{ m}" /> while <KatexMath math="x_2(0) = 0" />,
                and both blocks are released from rest.
              </p>
              <p className="text-sm text-[#6E6B63]">
                Determine the two natural frequencies <KatexMath math="\omega_1, \omega_2" /> and
                the beat envelope period{' '}
                <KatexMath math="T_{\text{beat}} = \frac{2\pi}{\omega_2 - \omega_1}" />.
              </p>
            </div>

            <div className="space-y-2">
              <NumericCheck prompt="Lower modal frequency ω₁:" unit="rad/s" expected={1.789} />
              <NumericCheck prompt="Beat envelope period T_beat:" unit="s" expected={15.63} tolRel={0.03} />
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                to="/systems/coupled-msd/lab?m1=5&m2=0.2&k1=19.2&k2=0.8&c1=0.02&c2=0.005"
                onClick={() =>
                  loadScenario(
                    'p1-beat',
                    {
                      m1: 5.0,
                      m2: 0.2,
                      k1: 19.2,
                      k2: 0.8,
                      c1: 0.02,
                      c2: 0.005,
                      forcingMode: 'none',
                    },
                    [0.28, 0, 0, 0],
                  )
                }
                className="rounded-md bg-[#1A1A1A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#333]"
              >
                Open in Lab →
              </Link>
            </div>

            <DeepSection badge="Hint" title="Uncoupled frequency comparison" variant="hint">
              <p className="text-sm">
                Evaluate <KatexMath math="(k_1 + k_2)/m_1 = 20.0/5.0 = 4.0\text{ s}^{-2}" /> and{' '}
                <KatexMath math="k_2/m_2 = 0.8/0.2 = 4.0\text{ s}^{-2}" />. Because the two
                diagonal entries of <KatexMath math="\mathbf{M}^{-1}\mathbf{K}" /> are equal, the
                characteristic equation reduces to{' '}
                <KatexMath math="(\lambda - 4)^2 = \frac{k_2^2}{m_1 m_2}" />.
              </p>
            </DeepSection>

            <DeepSection badge="Solution" title="Modal frequencies and beat period" variant="solution">
              <KatexMath
                display
                math={String.raw`\lambda^2 - \left(\frac{k_1+k_2}{m_1} + \frac{k_2}{m_2}\right)\lambda + \frac{k_1 k_2}{m_1 m_2} = \lambda^2 - 8\lambda + 15.36 = 0`}
              />
              <KatexMath
                display
                math={String.raw`\lambda = 4 \pm \sqrt{16 - 15.36} = 4 \pm 0.8 \implies \omega_1 = \sqrt{3.2} \approx 1.789\text{ rad/s},\quad \omega_2 = \sqrt{4.8} \approx 2.191\text{ rad/s}`}
              />
              <p className="text-sm">
                The initial condition <KatexMath math="\mathbf{q}(0) = [0.28, 0]^T" /> excites both
                modes with comparable weight. The superposition envelope oscillates at{' '}
                <KatexMath math="|\omega_2 - \omega_1|" />, giving a full energy exchange period of:
              </p>
              <KatexMath
                display
                math={String.raw`T_{\text{beat}} = \frac{2\pi}{\omega_2 - \omega_1} = \frac{2\pi}{2.1909 - 1.7889} \approx 15.63\text{ s}`}
              />
              <p className="text-xs text-[#6E6B63]">
                Halfway through one beat cycle (<KatexMath math="t \approx 7.8\text{ s}" />),
                kinetic and potential energy concentrate in <KatexMath math="m_2" /> while{' '}
                <KatexMath math="x_1(t)" /> reaches its minimum envelope.
              </p>
            </DeepSection>
          </article>
        )}

        {/* Problem 2 */}
        {show('level2') && (
          <article className="rounded-xl border border-[#D8D5CC] bg-white p-6 space-y-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE4] pb-3">
              <div className="flex items-center gap-2.5">
                <span className="font-code text-xs font-semibold text-[#6E6B63]">PROBLEM 02</span>
                <span className="rounded-full bg-[#DFECF2] px-2.5 py-0.5 text-[11px] font-semibold text-[#3B6E8C]">
                  Level 2 · Exam core
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[11px] text-[#6E6B63]">
                <span className="rounded border border-[#D8D5CC] px-2 py-0.5">Eigenproblem</span>
                <span className="rounded border border-[#D8D5CC] px-2 py-0.5">Mode shapes</span>
              </div>
            </div>

            <div className="font-exam text-[1.02rem] leading-relaxed space-y-2">
              <p>
                Given the undamped unit-parameter system <KatexMath math="m_1 = m_2 = 1\text{ kg}" />,{' '}
                <KatexMath math="k_1 = k_2 = 1\text{ N/m}" />, and <KatexMath math="c_1 = c_2 = 0" />,
                find the natural frequencies <KatexMath math="\omega_1 < \omega_2" /> and mode
                shape vectors <KatexMath math="\boldsymbol{\phi}^{(1)}, \boldsymbol{\phi}^{(2)}" />.
              </p>
            </div>

            <div className="space-y-2">
              <NumericCheck prompt="Mode 1 frequency ω₁:" unit="rad/s" expected={0.618} />
              <NumericCheck prompt="Mode 2 frequency ω₂:" unit="rad/s" expected={1.618} />
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                to="/systems/coupled-msd/lab?m1=1&m2=1&k1=1&k2=1&c1=0&c2=0"
                onClick={() =>
                  loadScenario(
                    'p2-golden',
                    { m1: 1, m2: 1, k1: 1, k2: 1, c1: 0, c2: 0, forcingMode: 'none' },
                    [0.5, 0, 0, 0],
                  )
                }
                className="rounded-md bg-[#1A1A1A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#333]"
              >
                Open in Lab →
              </Link>
              <Link
                to="/systems/coupled-msd/controls?m1=1&m2=1&k1=1&k2=1&c1=0&c2=0"
                onClick={() =>
                  loadScenario('p2-golden', { m1: 1, m2: 1, k1: 1, k2: 1, c1: 0, c2: 0 })
                }
                className="rounded-md border border-[#D8D5CC] bg-[#F8F7F2] px-3 py-1.5 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A]"
              >
                Open in Controls →
              </Link>
            </div>

            <DeepSection badge="Hint" title="Characteristic determinant" variant="hint">
              <p className="text-sm">
                Setting <KatexMath math="\lambda = \omega^2" />,{' '}
                <KatexMath math="\det\!\begin{bmatrix} 2-\lambda & -1 \\ -1 & 1-\lambda \end{bmatrix} = 0" />{' '}
                gives <KatexMath math="\lambda^2 - 3\lambda + 1 = 0" />, and{' '}
                <KatexMath math="(\sqrt{5} \pm 1)^2 = 6 \pm 2\sqrt{5}" />.
              </p>
            </DeepSection>

            <DeepSection badge="Solution" title="Natural frequencies, eigenvectors, and orthogonality" variant="solution">
              <KatexMath
                display
                math={String.raw`\lambda = \frac{3 \pm \sqrt{5}}{2} = \left(\frac{\sqrt{5} \pm 1}{2}\right)^2 \implies
                \omega_1 = \frac{\sqrt{5}-1}{2} \approx 0.6180\text{ rad/s},\quad
                \omega_2 = \frac{\sqrt{5}+1}{2} \approx 1.6180\text{ rad/s}`}
              />
              <p className="text-sm">
                Substituting <KatexMath math="\lambda_i" /> into the second row{' '}
                <KatexMath math="-\phi_1 + (1 - \lambda_i)\phi_2 = 0" /> yields:
              </p>
              <KatexMath
                display
                math={String.raw`\boldsymbol{\phi}^{(1)} = \begin{bmatrix} 1 \\ \frac{\sqrt{5}+1}{2} \end{bmatrix} \approx \begin{bmatrix} 1 \\ +1.618 \end{bmatrix},\qquad
                \boldsymbol{\phi}^{(2)} = \begin{bmatrix} 1 \\ \frac{1-\sqrt{5}}{2} \end{bmatrix} \approx \begin{bmatrix} 1 \\ -0.618 \end{bmatrix}`}
              />

              <DeepSection badge="Proof" title="M-orthogonality check" variant="math">
                <p className="text-sm">
                  With <KatexMath math="\varphi = \frac{\sqrt{5}+1}{2}" />, the mass-weighted inner
                  product is{' '}
                  <KatexMath math="(\boldsymbol{\phi}^{(1)})^T \mathbf{M} \boldsymbol{\phi}^{(2)} = 1(1)(1) + 1(\varphi)(-1/\varphi) = 0" />.
                  Initializing <KatexMath math="\mathbf{q}(0)" /> proportional to{' '}
                  <KatexMath math="\boldsymbol{\phi}^{(1)}" /> isolates harmonic oscillation at{' '}
                  <KatexMath math="\omega_1" />.
                </p>
              </DeepSection>
            </DeepSection>
          </article>
        )}

        {/* Problem 3 */}
        {show('level2') && (
          <article className="rounded-xl border border-[#D8D5CC] bg-white p-6 space-y-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE4] pb-3">
              <div className="flex items-center gap-2.5">
                <span className="font-code text-xs font-semibold text-[#6E6B63]">PROBLEM 03</span>
                <span className="rounded-full bg-[#DFECF2] px-2.5 py-0.5 text-[11px] font-semibold text-[#3B6E8C]">
                  Level 2 · Exam core
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[11px] text-[#6E6B63]">
                <span className="rounded border border-[#D8D5CC] px-2 py-0.5">DC gain</span>
                <span className="rounded border border-[#D8D5CC] px-2 py-0.5">Final value theorem</span>
              </div>
            </div>

            <div className="font-exam text-[1.02rem] leading-relaxed space-y-2">
              <p>
                The system with <KatexMath math="m_1=1.5, m_2=1.0, k_1=10\text{ N/m}, k_2=8\text{ N/m}, c_1=0.35, c_2=0.2" />{' '}
                starts from rest and is subjected to a step force <KatexMath math="u(t) = 5\text{ N}" />{' '}
                on <KatexMath math="m_1" />. Find the steady-state displacements{' '}
                <KatexMath math="x_{1,\text{ss}}" /> and <KatexMath math="x_{2,\text{ss}}" />, and
                explain why the result is independent of <KatexMath math="k_2" />.
              </p>
            </div>

            <div className="space-y-2">
              <NumericCheck prompt="Steady-state displacement x₂,ss:" unit="m" expected={0.5} tolAbs={0.01} />
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                to="/systems/coupled-msd/lab?m1=1.5&m2=1&k1=10&k2=8&c1=0.35&c2=0.2&drive=step&amp=5"
                onClick={() =>
                  loadScenario(
                    'p3-step',
                    {
                      m1: 1.5,
                      m2: 1.0,
                      k1: 10.0,
                      k2: 8.0,
                      c1: 0.35,
                      c2: 0.2,
                      forcingMode: 'step',
                      forcingAmp: 5.0,
                    },
                    [0, 0, 0, 0],
                  )
                }
                className="rounded-md bg-[#1A1A1A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#333]"
              >
                Open in Lab →
              </Link>
              <Link
                to="/systems/coupled-msd/controls?m1=1.5&m2=1&k1=10&k2=8&c1=0.35&c2=0.2&gain=5"
                onClick={() =>
                  loadScenario('p3-step', {
                    m1: 1.5,
                    m2: 1.0,
                    k1: 10.0,
                    k2: 8.0,
                    c1: 0.35,
                    c2: 0.2,
                    loopGain: 5.0,
                  })
                }
                className="rounded-md border border-[#D8D5CC] bg-[#F8F7F2] px-3 py-1.5 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A]"
              >
                Open in Controls (K=5) →
              </Link>
            </div>

            <DeepSection badge="Hint" title="Static equilibrium and Final Value Theorem" variant="hint">
              <p className="text-sm">
                At steady state, <KatexMath math="\dot{x}_i = \ddot{x}_i = 0" />, or by the Final
                Value Theorem <KatexMath math="x_{i,\text{ss}} = \lim_{s\to 0} s\, G_i(s)\,\frac{5}{s} = 5\, G_i(0)" />.
              </p>
            </DeepSection>

            <DeepSection badge="Solution" title="Steady-state values" variant="solution">
              <p className="text-sm">
                Because <KatexMath math="c_1 > 0" /> and <KatexMath math="k_1, k_2 > 0" />, all poles
                have negative real parts and the Final Value Theorem holds:
              </p>
              <KatexMath
                display
                math={String.raw`x_{1,\text{ss}} = 5\,G_1(0) = \frac{5}{k_1} = 0.50\text{ m}, \qquad x_{2,\text{ss}} = 5\,G_2(0) = \frac{5}{k_1} = 0.50\text{ m}`}
              />
              <p className="text-sm">
                At equilibrium, no external force acts on <KatexMath math="m_2" />, so the coupling
                force <KatexMath math="k_2(x_{2,\text{ss}} - x_{1,\text{ss}})" /> is zero and{' '}
                <KatexMath math="x_{2,\text{ss}} = x_{1,\text{ss}}" />. Spring{' '}
                <KatexMath math="k_2" /> affects transient settling, while <KatexMath math="k_1" />{' '}
                alone carries the static load.
              </p>
            </DeepSection>
          </article>
        )}

        {/* Problem 4 */}
        {show('level3') && (
          <article className="rounded-xl border border-[#D8D5CC] bg-white p-6 space-y-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE4] pb-3">
              <div className="flex items-center gap-2.5">
                <span className="font-code text-xs font-semibold text-[#6E6B63]">PROBLEM 04</span>
                <span className="rounded-full bg-[#E2ECE5] px-2.5 py-0.5 text-[11px] font-semibold text-[#4A7C59]">
                  Level 3 · Control design
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[11px] text-[#6E6B63]">
                <span className="rounded border border-[#D8D5CC] px-2 py-0.5">Tuned mass damper</span>
                <span className="rounded border border-[#D8D5CC] px-2 py-0.5">Transmission zeros</span>
              </div>
            </div>

            <div className="font-exam text-[1.02rem] leading-relaxed space-y-2">
              <p>
                A primary mass (<KatexMath math="m_1 = 2.0\text{ kg}, k_1 = 18.0\text{ N/m}, c_1 = 0.10" />)
                is excited at its uncoupled resonance by{' '}
                <KatexMath math="u(t) = 3\sin(3.0\, t)\text{ N}" /> (<KatexMath math="\sqrt{k_1/m_1} = 3.0\text{ rad/s}" />).
                An auxiliary absorber mass <KatexMath math="m_2 = 0.5\text{ kg}" /> with{' '}
                <KatexMath math="c_2 = 0.01" /> is attached.
              </p>
              <p className="text-sm text-[#6E6B63]">
                Select the stiffness <KatexMath math="k_2" /> to place the anti-resonance zero at{' '}
                <KatexMath math="\omega_z = 3.0\text{ rad/s}" />, and compute the resulting split
                natural frequencies <KatexMath math="\omega_1, \omega_2" />.
              </p>
            </div>

            <div className="space-y-2">
              <NumericCheck prompt="Absorber stiffness k₂:" unit="N/m" expected={4.5} />
              <NumericCheck prompt="Upper split frequency ω₂:" unit="rad/s" expected={3.842} />
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                to="/systems/coupled-msd/lab?m1=2&m2=0.5&k1=18&k2=4.5&c1=0.1&c2=0.01&drive=sine&amp=3&w=3"
                onClick={() =>
                  loadScenario(
                    'p4-tmd',
                    {
                      m1: 2.0,
                      m2: 0.5,
                      k1: 18.0,
                      k2: 4.5,
                      c1: 0.1,
                      c2: 0.01,
                      forcingMode: 'sine',
                      forcingAmp: 3.0,
                      forcingFreq: 3.0,
                      outputIdx: 0,
                    },
                    [0, 0, 0, 0],
                  )
                }
                className="rounded-md bg-[#4A7C59] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#3B6447]"
              >
                Open in Lab →
              </Link>
              <Link
                to="/systems/coupled-msd/controls?m1=2&m2=0.5&k1=18&k2=4.5&c1=0.1&c2=0.01&out=0"
                onClick={() =>
                  loadScenario('p4-tmd', {
                    m1: 2.0,
                    m2: 0.5,
                    k1: 18.0,
                    k2: 4.5,
                    c1: 0.1,
                    c2: 0.01,
                    outputIdx: 0,
                  })
                }
                className="rounded-md border border-[#D8D5CC] bg-[#F8F7F2] px-3 py-1.5 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A]"
              >
                Open in Controls →
              </Link>
            </div>

            <DeepSection badge="Hint" title="Numerator of G₁(jω)" variant="hint">
              <p className="text-sm">
                For <KatexMath math="G_1(j\omega) \approx 0" />, the undamped numerator{' '}
                <KatexMath math="k_2 - m_2\omega^2" /> must vanish at{' '}
                <KatexMath math="\omega = 3.0\text{ rad/s}" />.
              </p>
            </DeepSection>

            <DeepSection badge="Solution" title="Tuning condition and split resonances" variant="solution">
              <KatexMath
                display
                math={String.raw`\omega_z = \sqrt{\frac{k_2}{m_2}} = 3.0 \implies k_2 = m_2 \omega_z^2 = 0.5 \times 9 = 4.5\text{ N/m}`}
              />
              <p className="text-sm">
                At <KatexMath math="\omega = 3.0\text{ rad/s}" />, steady-state response{' '}
                <KatexMath math="X_2 \approx -U_0/k_2 = -3/4.5 = -0.667\text{ m}" /> produces{' '}
                <KatexMath math="k_2 X_2 = -3\text{ N}" /> on <KatexMath math="m_1" />, canceling
                the harmonic excitation <KatexMath math="U_0 = 3\text{ N}" />. The undamped
                characteristic polynomial <KatexMath math="\lambda^2 - 20.25\lambda + 81 = 0" />{' '}
                yields the two split frequencies:
              </p>
              <KatexMath
                display
                math={String.raw`\omega_1 \approx 2.342\text{ rad/s}, \qquad \omega_2 \approx 3.842\text{ rad/s}`}
              />
            </DeepSection>
          </article>
        )}

        {/* Problem 5 */}
        {show('level3') && (
          <article className="rounded-xl border border-[#D8D5CC] bg-white p-6 space-y-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE4] pb-3">
              <div className="flex items-center gap-2.5">
                <span className="font-code text-xs font-semibold text-[#6E6B63]">PROBLEM 05</span>
                <span className="rounded-full bg-[#E2ECE5] px-2.5 py-0.5 text-[11px] font-semibold text-[#4A7C59]">
                  Level 3 · Control design
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[11px] text-[#6E6B63]">
                <span className="rounded border border-[#D8D5CC] px-2 py-0.5">Nyquist and Routh</span>
                <span className="rounded border border-[#D8D5CC] px-2 py-0.5">Non-collocated control</span>
              </div>
            </div>

            <div className="font-exam text-[1.02rem] leading-relaxed space-y-2">
              <p>
                A proportional unity-feedback loop <KatexMath math="u = K(r - y)" /> is closed
                around the plant with <KatexMath math="m_1=1.5, m_2=1.0, k_1=10, k_2=8, c_1=0.35, c_2=0.2" />.
              </p>
              <ol className="list-decimal pl-5 space-y-1 text-sm text-[#6E6B63]">
                <li>
                  For collocated feedback (<KatexMath math="y = x_1" />), show why{' '}
                  <KatexMath math="\text{GM} = \infty" />.
                </li>
                <li>
                  For non-collocated feedback (<KatexMath math="y = x_2" />), find the phase
                  crossover frequency <KatexMath math="\omega_{pc}" />, the gain margin at{' '}
                  <KatexMath math="K = 1" />, and the critical stability gain{' '}
                  <KatexMath math="K_{\text{crit}}" />.
                </li>
              </ol>
            </div>

            <div className="space-y-2">
              <NumericCheck prompt="Phase crossover ω_pc (y = x₂):" unit="rad/s" expected={2.726} />
              <NumericCheck prompt="Critical proportional gain K_crit:" unit="N/m" expected={7.577} />
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                to="/systems/coupled-msd/controls?m1=1.5&m2=1&k1=10&k2=8&c1=0.35&c2=0.2&out=1&gain=7.5"
                onClick={() =>
                  loadScenario('p5-noncol', {
                    m1: 1.5,
                    m2: 1.0,
                    k1: 10.0,
                    k2: 8.0,
                    c1: 0.35,
                    c2: 0.2,
                    outputIdx: 1,
                    loopGain: 7.5,
                  })
                }
                className="rounded-md bg-[#1A1A1A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#333]"
              >
                Open in Controls (K=7.5) →
              </Link>
            </div>

            <DeepSection badge="Hint" title="Routh–Hurwitz criterion for 1 + K G₂(s) = 0" variant="hint">
              <p className="text-sm">
                Write the closed-loop characteristic polynomial{' '}
                <KatexMath math="a_4 s^4 + a_3 s^3 + a_2 s^2 + (a_1 + K c_2) s + (a_0 + K k_2) = 0" />{' '}
                and solve the Routh row condition <KatexMath math="a_3 a_2 A_1 - a_4 A_1^2 - a_3^2 A_0 = 0" />.
              </p>
            </DeepSection>

            <DeepSection badge="Solution" title="Phase crossover and critical proportional gain" variant="solution">
              <p className="text-sm">
                <strong>Part 1 (<KatexMath math="y = x_1" />):</strong> Because the complex zeros of{' '}
                <KatexMath math="G_1(s)" /> interlace its pole pairs, the phase stays strictly above{' '}
                <KatexMath math="-180^\circ" /> for all finite frequencies, so{' '}
                <KatexMath math="\text{GM} = \infty" />. Proportional feedback{' '}
                <KatexMath math="u = -K x_1" /> increases effective ground stiffness to{' '}
                <KatexMath math="k_1 + K" />.
              </p>
              <p className="text-sm">
                <strong>Part 2 (<KatexMath math="y = x_2" />):</strong> Expanding{' '}
                <KatexMath math="\Delta(s) = a_4 s^4 + a_3 s^3 + a_2 s^2 + a_1 s + a_0" /> gives:
              </p>
              <KatexMath
                display
                math={String.raw`a_4 = 1.5,\quad a_3 = 0.85,\quad a_2 = 30.07,\quad a_1 = 4.80,\quad a_0 = 80.0`}
              />
              <p className="text-sm">
                With <KatexMath math="A_1 = 4.80 + 0.2 K" /> and{' '}
                <KatexMath math="A_0 = 80.0 + 8 K" />, setting the <KatexMath math="s^1" /> Routh
                determinant <KatexMath math="a_3 a_2 A_1 - a_4 A_1^2 - a_3^2 A_0 = 0" /> yields:
              </p>
              <KatexMath
                display
                math={String.raw`K_{\text{crit}} \approx 7.577\text{ N/m}, \qquad \omega_{pc} = \sqrt{\frac{A_1}{a_3}} \approx 2.726\text{ rad/s}`}
              />
              <p className="text-sm">
                At <KatexMath math="K = 1" />, <KatexMath math="|G_2(j\omega_{pc})| = 1 / 7.577 \approx 0.1320" />,
                which corresponds to a gain margin of{' '}
                <KatexMath math="20\log_{10}(7.577) \approx 17.59\text{ dB}" />. For{' '}
                <KatexMath math="K > 7.577" />, the Nyquist contour encircles{' '}
                <KatexMath math="(-1, 0)" /> and two poles enter the right half-plane.
              </p>
            </DeepSection>
          </article>
        )}

        {/* Problem 6 */}
        {show('level4') && (
          <article className="rounded-xl border border-[#B83A3A]/35 bg-white p-6 space-y-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE4] pb-3">
              <div className="flex items-center gap-2.5">
                <span className="font-code text-xs font-semibold text-[#B83A3A]">PROBLEM 06</span>
                <span className="rounded-full bg-[#F4DFDD] px-2.5 py-0.5 text-[11px] font-semibold text-[#B83A3A]">
                  Level 4 · Optimization
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[11px] text-[#6E6B63]">
                <span className="rounded border border-[#D8D5CC] px-2 py-0.5">Den Hartog fixed points</span>
                <span className="rounded border border-[#D8D5CC] px-2 py-0.5">H∞ minimization</span>
              </div>
            </div>

            <div className="font-exam text-[1.02rem] leading-relaxed space-y-2">
              <p>
                Consider the tuned mass damper from Problem 4 (<KatexMath math="m_1=2.0, k_1=18, c_1=0, m_2=0.5, k_2=4.5" />),
                which has mass ratio <KatexMath math="\mu = m_2/m_1 = 0.25" /> and absorber frequency{' '}
                <KatexMath math="\omega_z = 3.0\text{ rad/s}" />.
              </p>
              <p className="text-sm text-[#6E6B63]">
                As <KatexMath math="c_2 \to 0" />, the two split resonances grow unbounded; as{' '}
                <KatexMath math="c_2 \to \infty" />, the masses lock together into a single mode at{' '}
                <KatexMath math="\sqrt{k_1/(m_1 + m_2)}" />. Using Den Hartog&apos;s equal-frequency
                absorber formula for <KatexMath math="\mu = 0.25" />, compute the optimal damping
                ratio <KatexMath math="\zeta_{\text{opt}}" /> and optimal damping constant{' '}
                <KatexMath math="c_{2,\text{opt}}" />.
              </p>
            </div>

            <div className="space-y-2">
              <NumericCheck prompt="Optimal absorber damping ratio ζ_opt:" unit="(dimensionless)" expected={0.219} tolAbs={0.01} />
              <NumericCheck prompt="Optimal damping constant c₂,opt:" unit="N·s/m" expected={0.657} tolAbs={0.02} />
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                to="/systems/coupled-msd/controls?m1=2&m2=0.5&k1=18&k2=4.5&c1=0&c2=0.66&out=0"
                onClick={() =>
                  loadScenario('p6-denhartog', {
                    m1: 2.0,
                    m2: 0.5,
                    k1: 18.0,
                    k2: 4.5,
                    c1: 0.0,
                    c2: 0.66,
                    outputIdx: 0,
                  })
                }
                className="rounded-md bg-[#B83A3A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#9E2F2F]"
              >
                Open in Controls (c₂=0.66) →
              </Link>
            </div>

            <DeepSection badge="Hint" title="Den Hartog optimal damping formula" variant="hint">
              <p className="text-sm">
                For an equal-frequency absorber (<KatexMath math="\omega_z = \sqrt{k_1/m_1}" />),{' '}
                <KatexMath math="\zeta_{\text{opt}} \approx \sqrt{\frac{3\mu}{8(1+\mu)^3}}" /> and{' '}
                <KatexMath math="c_2 = 2\zeta m_2 \omega_z" />.
              </p>
            </DeepSection>

            <DeepSection badge="Solution" title="Optimal damping and fixed-points theorem" variant="solution">
              <p className="text-sm">
                Substituting <KatexMath math="\mu = m_2/m_1 = 0.25" />:
              </p>
              <KatexMath
                display
                math={String.raw`\zeta_{\text{opt}} = \sqrt{\frac{3(0.25)}{8(1.25)^3}} = \sqrt{\frac{0.75}{15.625}} = \sqrt{0.048} \approx 0.2191`}
              />
              <KatexMath
                display
                math={String.raw`c_{2,\text{opt}} = 2\,\zeta_{\text{opt}}\, m_2\, \omega_z = 2(0.2191)(0.5)(3.0) \approx 0.657\text{ N}\cdot\text{s/m}`}
              />
              <DeepSection
                badge="Derivation"
                title="Invariant fixed points of |G₁(jω)|"
                variant="math"
              >
                <p className="text-sm">
                  When <KatexMath math="c_1 = 0" />, expressing <KatexMath math="|G_1(j\omega)|" />{' '}
                  as <KatexMath math="\sqrt{\frac{A + c_2^2 B}{C + c_2^2 D}}" /> shows that
                  magnitude becomes independent of <KatexMath math="c_2" /> whenever{' '}
                  <KatexMath math="A/C = B/D" />. That condition holds at two frequencies (fixed
                  points <KatexMath math="P" /> and <KatexMath math="Q" />). Because every Bode
                  curve passes through <KatexMath math="P" /> and <KatexMath math="Q" />, the worst-case
                  peak <KatexMath math="\|G_1\|_\infty" /> cannot fall below the higher of the two.
                  Equalizing <KatexMath math="P" /> and <KatexMath math="Q" /> via{' '}
                  <KatexMath math="k_2" /> and setting a zero slope at the fixed points via{' '}
                  <KatexMath math="c_{2,\text{opt}}" /> minimizes the <KatexMath math="H_\infty" />{' '}
                  norm of <KatexMath math="G_1" />.
                </p>
              </DeepSection>
            </DeepSection>
          </article>
        )}
      </div>
    </div>
  );
}
