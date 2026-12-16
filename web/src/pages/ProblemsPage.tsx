import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DeepPlaceKeeper,
  DeepSection,
  DepthControls,
} from '../components/DeepSection';
import { KatexMath } from '../components/KatexMath';
import { useSystemStore } from '../store/useSystemStore';

type Difficulty = 'easy' | 'moderate' | 'difficult';
type DiffFilter = 'all' | Difficulty;
type Track = 'Exam Prep' | 'Control Design' | 'Research';

const DIFF_META: Record<
  Difficulty,
  { label: string; badgeClass: string; borderAccent?: string }
> = {
  easy: {
    label: 'Easy',
    badgeClass: 'bg-[#E2ECE5] text-[#4A7C59]',
  },
  moderate: {
    label: 'Moderate',
    badgeClass: 'bg-[#DFECF2] text-[#3B6E8C]',
  },
  difficult: {
    label: 'Difficult',
    badgeClass: 'bg-[#F4DFDD] text-[#B83A3A]',
    borderAccent: 'border-[#B83A3A]/35',
  },
};

interface P3Drill {
  seed: number;
  m1: number;
  m2: number;
  k1: number;
  k2: number;
  c1: number;
  c2: number;
  u0: number;
}

const P3_CANON: P3Drill = {
  seed: 0,
  m1: 1.5,
  m2: 1.0,
  k1: 10.0,
  k2: 8.0,
  c1: 0.35,
  c2: 0.2,
  u0: 5.0,
};

function nextP3Drill(prevSeed: number): P3Drill {
  const k1Choices = [4, 5, 8, 10, 12, 16, 20];
  const k2Choices = [3, 4, 6, 8, 12];
  const uChoices = [2, 4, 5, 6, 8, 10];
  const m1Choices = [1.0, 1.5, 2.0, 2.5];
  const m2Choices = [0.5, 1.0, 1.5];
  const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
  const k1 = pick(k1Choices);
  const k2 = pick(k2Choices);
  const u0 = pick(uChoices);
  return {
    seed: prevSeed + 1,
    m1: pick(m1Choices),
    m2: pick(m2Choices),
    k1,
    k2,
    c1: 0.35,
    c2: 0.2,
    u0,
  };
}

interface P4Drill {
  seed: number;
  m1: number;
  m2: number;
  omegaZ: number;
  k1: number;
  k2: number;
  u0: number;
  w1: number;
  w2: number;
}

function solveP4Modes(m1: number, m2: number, k1: number, k2: number): [number, number] {
  const b = (k1 + k2) / m1 + k2 / m2;
  const c = (k1 * k2) / (m1 * m2);
  const disc = Math.sqrt(Math.max(0, b * b - 4 * c));
  const w1 = Math.sqrt(Math.max(0, (b - disc) / 2));
  const w2 = Math.sqrt(Math.max(0, (b + disc) / 2));
  return [w1, w2];
}

const P4_CANON: P4Drill = (() => {
  const m1 = 2.0;
  const m2 = 0.5;
  const omegaZ = 3.0;
  const k1 = 18.0;
  const k2 = 4.5;
  const [w1, w2] = solveP4Modes(m1, m2, k1, k2);
  return { seed: 0, m1, m2, omegaZ, k1, k2, u0: 3.0, w1, w2 };
})();

function nextP4Drill(prevSeed: number): P4Drill {
  const m1Choices = [1.0, 2.0, 2.5, 4.0];
  const m2Choices = [0.25, 0.4, 0.5, 1.0];
  const wzChoices = [2.0, 3.0, 4.0];
  const uChoices = [2.0, 3.0, 4.0];
  const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
  const m1 = pick(m1Choices);
  const m2 = pick(m2Choices);
  const omegaZ = pick(wzChoices);
  const k1 = Number((m1 * omegaZ * omegaZ).toFixed(3));
  const k2 = Number((m2 * omegaZ * omegaZ).toFixed(3));
  const u0 = pick(uChoices);
  const [w1, w2] = solveP4Modes(m1, m2, k1, k2);
  return { seed: prevSeed + 1, m1, m2, omegaZ, k1, k2, u0, w1, w2 };
}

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
      className="flex flex-col items-stretch gap-2 rounded-md border border-[#D8D5CC] bg-[#F8F7F2] px-3 py-2 text-xs sm:flex-row sm:flex-wrap sm:items-center"
    >
      <span className="font-ui font-medium text-[#1A1A1A]">{prompt}</span>
      <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto">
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
          className="cursor-pointer rounded bg-[#1A1A1A] px-2.5 py-1 font-ui text-[11px] font-medium text-white hover:bg-[#333]"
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

function ProblemBadgeRow({
  number,
  difficulty,
  track,
  topics,
}: {
  number: string;
  difficulty: Difficulty;
  track: Track;
  topics: string[];
}) {
  const diff = DIFF_META[difficulty];
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE4] pb-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-code text-xs font-semibold text-[#6E6B63]">
          PROBLEM {number}
        </span>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${diff.badgeClass}`}
        >
          {diff.label}
        </span>
        <span className="rounded border border-[#D8D5CC] bg-[#F8F7F2] px-2 py-0.5 text-[11px] font-medium text-[#1A1A1A]">
          {track}
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5 text-[11px] text-[#6E6B63]">
        {topics.map((topic) => (
          <span key={topic} className="rounded border border-[#D8D5CC] px-2 py-0.5">
            {topic}
          </span>
        ))}
      </div>
    </div>
  );
}

export function ProblemsPage() {
  const [filter, setFilter] = useState<DiffFilter>('all');
  const [p3, setP3] = useState<P3Drill>(P3_CANON);
  const [p4, setP4] = useState<P4Drill>(P4_CANON);
  const applyPreset = useSystemStore((s) => s.applyPreset);

  const show = (diff: Difficulty) => filter === 'all' || filter === diff;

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

  const p3Xss = Number((p3.u0 / p3.k1).toFixed(4));
  const p8_a4 = 1.5;
  const p8_a3 = 0.975;
  const p8_a2 = 27.0875;
  const p8_a1 = 5.1;
  const p8_a0 = 72.0;
  const p8_b1 = (p8_a3 * p8_a2 - p8_a4 * p8_a1) / p8_a3;
  const p8_c1 = (p8_b1 * p8_a1 - p8_a3 * p8_a0) / p8_b1;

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
            Ten graded exercises ordered across Easy, Moderate, and Difficult tiers covering
            undergraduate exam analysis, tuned-absorber design, Routh–Hurwitz arrays, Kalman
            controllability, and non-proportional modal damping.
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
            { id: 'all', label: 'All (10)' },
            { id: 'easy', label: 'Easy (3)' },
            { id: 'moderate', label: 'Moderate (4)' },
            { id: 'difficult', label: 'Difficult (3)' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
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
        {/* Problem 1 — Easy */}
        {show('easy') && (
          <article className="min-w-0 overflow-x-clip space-y-4 rounded-xl border border-[#D8D5CC] bg-white p-4 sm:p-6 shadow-2xs">
            <ProblemBadgeRow
              number="01"
              difficulty="easy"
              track="Exam Prep"
              topics={['Beating', 'Modal superposition']}
            />

            <div className="font-exam space-y-2 text-[1.02rem] leading-relaxed">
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

        {/* Problem 2 — Moderate */}
        {show('moderate') && (
          <article className="min-w-0 overflow-x-clip space-y-4 rounded-xl border border-[#D8D5CC] bg-white p-4 sm:p-6 shadow-2xs">
            <ProblemBadgeRow
              number="02"
              difficulty="moderate"
              track="Exam Prep"
              topics={['Eigenproblem', 'Mode shapes']}
            />

            <div className="font-exam space-y-2 text-[1.02rem] leading-relaxed">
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

        {/* Problem 3 — Easy (with randomized drill generator) */}
        {show('easy') && (
          <article className="min-w-0 overflow-x-clip space-y-4 rounded-xl border border-[#D8D5CC] bg-white p-4 sm:p-6 shadow-2xs">
            <ProblemBadgeRow
              number="03"
              difficulty="easy"
              track="Exam Prep"
              topics={['DC gain', 'Final value theorem', 'Parameter drill']}
            />

            <div className="font-exam space-y-2 text-[1.02rem] leading-relaxed">
              <p>
                The system with{' '}
                <KatexMath
                  math={`m_1=${p3.m1},\\ m_2=${p3.m2},\\ k_1=${p3.k1}\\text{ N/m},\\ k_2=${p3.k2}\\text{ N/m},\\ c_1=${p3.c1},\\ c_2=${p3.c2}`}
                />{' '}
                starts from rest and is subjected to a step force{' '}
                <KatexMath math={`u(t) = ${p3.u0}\\text{ N}`} /> on <KatexMath math="m_1" />. Find
                the steady-state displacements <KatexMath math="x_{1,\text{ss}}" /> and{' '}
                <KatexMath math="x_{2,\text{ss}}" />, and explain why the result is independent of{' '}
                <KatexMath math="k_2" />.
              </p>
            </div>

            <div className="space-y-2">
              <NumericCheck
                key={`p3-${p3.seed}`}
                prompt="Steady-state displacement x₂,ss:"
                unit="m"
                expected={p3Xss}
                tolAbs={0.01}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/systems/coupled-msd/lab?m1=${p3.m1}&m2=${p3.m2}&k1=${p3.k1}&k2=${p3.k2}&c1=${p3.c1}&c2=${p3.c2}&drive=step&amp=${p3.u0}`}
                onClick={() =>
                  loadScenario(
                    'p3-step',
                    {
                      m1: p3.m1,
                      m2: p3.m2,
                      k1: p3.k1,
                      k2: p3.k2,
                      c1: p3.c1,
                      c2: p3.c2,
                      forcingMode: 'step',
                      forcingAmp: p3.u0,
                    },
                    [0, 0, 0, 0],
                  )
                }
                className="rounded-md bg-[#1A1A1A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#333]"
              >
                Open in Lab →
              </Link>
              <Link
                to={`/systems/coupled-msd/controls?m1=${p3.m1}&m2=${p3.m2}&k1=${p3.k1}&k2=${p3.k2}&c1=${p3.c1}&c2=${p3.c2}&gain=${p3.u0}`}
                onClick={() =>
                  loadScenario('p3-step', {
                    m1: p3.m1,
                    m2: p3.m2,
                    k1: p3.k1,
                    k2: p3.k2,
                    c1: p3.c1,
                    c2: p3.c2,
                    loopGain: p3.u0,
                  })
                }
                className="rounded-md border border-[#D8D5CC] bg-[#F8F7F2] px-3 py-1.5 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A]"
              >
                Open in Controls (K={p3.u0}) →
              </Link>

              <div className="ml-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setP3((prev) => nextP3Drill(prev.seed))}
                  className="cursor-pointer rounded-md border border-[#D8D5CC] bg-white px-2.5 py-1.5 text-xs font-medium text-[#3B6E8C] hover:border-[#3B6E8C]"
                >
                  New Random Values
                </button>
                {p3.seed > 0 && (
                  <button
                    type="button"
                    onClick={() => setP3(P3_CANON)}
                    className="cursor-pointer rounded-md border border-[#D8D5CC] bg-[#F8F7F2] px-2 py-1.5 text-xs text-[#6E6B63] hover:text-[#1A1A1A]"
                  >
                    Canon
                  </button>
                )}
              </div>
            </div>

            <DeepSection badge="Hint" title="Static equilibrium and Final Value Theorem" variant="hint">
              <p className="text-sm">
                At steady state, <KatexMath math="\dot{x}_i = \ddot{x}_i = 0" />, or by the Final
                Value Theorem{' '}
                <KatexMath math={`x_{i,\\text{ss}} = \\lim_{s\\to 0} s\\, G_i(s)\\,\\frac{${p3.u0}}{s} = ${p3.u0}\\, G_i(0)`} />.
              </p>
            </DeepSection>

            <DeepSection badge="Solution" title="Steady-state values" variant="solution">
              <p className="text-sm">
                Because <KatexMath math="c_1 > 0" /> and <KatexMath math="k_1, k_2 > 0" />, all poles
                have negative real parts and the Final Value Theorem holds:
              </p>
              <KatexMath
                display
                math={String.raw`x_{1,\text{ss}} = ${p3.u0}\,G_1(0) = \frac{${p3.u0}}{${p3.k1}} = ${p3Xss.toFixed(3)}\text{ m}, \qquad x_{2,\text{ss}} = ${p3.u0}\,G_2(0) = \frac{${p3.u0}}{${p3.k1}} = ${p3Xss.toFixed(3)}\text{ m}`}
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

        {/* Problem 4 — Moderate (with randomized drill generator) */}
        {show('moderate') && (
          <article className="min-w-0 overflow-x-clip space-y-4 rounded-xl border border-[#D8D5CC] bg-white p-4 sm:p-6 shadow-2xs">
            <ProblemBadgeRow
              number="04"
              difficulty="moderate"
              track="Control Design"
              topics={['Tuned mass damper', 'Transmission zeros', 'Parameter drill']}
            />

            <div className="font-exam space-y-2 text-[1.02rem] leading-relaxed">
              <p>
                A primary mass (
                <KatexMath
                  math={`m_1 = ${p4.m1}\\text{ kg},\\ k_1 = ${p4.k1}\\text{ N/m},\\ c_1 = 0.10`}
                />
                ) is excited at its uncoupled resonance by{' '}
                <KatexMath math={`u(t) = ${p4.u0}\\sin(${p4.omegaZ.toFixed(1)}\\, t)\\text{ N}`} /> (
                <KatexMath math={`\\sqrt{k_1/m_1} = ${p4.omegaZ.toFixed(1)}\\text{ rad/s}`} />
                ). An auxiliary absorber mass <KatexMath math={`m_2 = ${p4.m2}\\text{ kg}`} />{' '}
                with <KatexMath math="c_2 = 0.01" /> is attached.
              </p>
              <p className="text-sm text-[#6E6B63]">
                Select the stiffness <KatexMath math="k_2" /> to place the anti-resonance zero at{' '}
                <KatexMath math={`\\omega_z = ${p4.omegaZ.toFixed(1)}\\text{ rad/s}`} />, and compute
                the resulting split natural frequencies <KatexMath math="\omega_1, \omega_2" />.
              </p>
            </div>

            <div className="space-y-2">
              <NumericCheck
                key={`p4-k2-${p4.seed}`}
                prompt="Absorber stiffness k₂:"
                unit="N/m"
                expected={p4.k2}
              />
              <NumericCheck
                key={`p4-w2-${p4.seed}`}
                prompt="Upper split frequency ω₂:"
                unit="rad/s"
                expected={Number(p4.w2.toFixed(3))}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/systems/coupled-msd/lab?m1=${p4.m1}&m2=${p4.m2}&k1=${p4.k1}&k2=${p4.k2}&c1=0.1&c2=0.01&drive=sine&amp=${p4.u0}&w=${p4.omegaZ}`}
                onClick={() =>
                  loadScenario(
                    'p4-tmd',
                    {
                      m1: p4.m1,
                      m2: p4.m2,
                      k1: p4.k1,
                      k2: p4.k2,
                      c1: 0.1,
                      c2: 0.01,
                      forcingMode: 'sine',
                      forcingAmp: p4.u0,
                      forcingFreq: p4.omegaZ,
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
                to={`/systems/coupled-msd/controls?m1=${p4.m1}&m2=${p4.m2}&k1=${p4.k1}&k2=${p4.k2}&c1=0.1&c2=0.01&out=0`}
                onClick={() =>
                  loadScenario('p4-tmd', {
                    m1: p4.m1,
                    m2: p4.m2,
                    k1: p4.k1,
                    k2: p4.k2,
                    c1: 0.1,
                    c2: 0.01,
                    outputIdx: 0,
                  })
                }
                className="rounded-md border border-[#D8D5CC] bg-[#F8F7F2] px-3 py-1.5 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A]"
              >
                Open in Controls →
              </Link>

              <div className="ml-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setP4((prev) => nextP4Drill(prev.seed))}
                  className="cursor-pointer rounded-md border border-[#D8D5CC] bg-white px-2.5 py-1.5 text-xs font-medium text-[#3B6E8C] hover:border-[#3B6E8C]"
                >
                  New Random Values
                </button>
                {p4.seed > 0 && (
                  <button
                    type="button"
                    onClick={() => setP4(P4_CANON)}
                    className="cursor-pointer rounded-md border border-[#D8D5CC] bg-[#F8F7F2] px-2 py-1.5 text-xs text-[#6E6B63] hover:text-[#1A1A1A]"
                  >
                    Canon
                  </button>
                )}
              </div>
            </div>

            <DeepSection badge="Hint" title="Numerator of G₁(jω)" variant="hint">
              <p className="text-sm">
                For <KatexMath math="G_1(j\omega) \approx 0" />, the undamped numerator{' '}
                <KatexMath math="k_2 - m_2\omega^2" /> must vanish at{' '}
                <KatexMath math={`\\omega = ${p4.omegaZ.toFixed(1)}\\text{ rad/s}`} />.
              </p>
            </DeepSection>

            <DeepSection badge="Solution" title="Tuning condition and split resonances" variant="solution">
              <KatexMath
                display
                math={String.raw`\omega_z = \sqrt{\frac{k_2}{m_2}} = ${p4.omegaZ.toFixed(1)} \implies k_2 = m_2 \omega_z^2 = ${p4.m2} \times ${(p4.omegaZ * p4.omegaZ).toFixed(1)} = ${p4.k2}\text{ N/m}`}
              />
              <p className="text-sm">
                At <KatexMath math={`\\omega = ${p4.omegaZ.toFixed(1)}\\text{ rad/s}`} />, steady-state
                response{' '}
                <KatexMath
                  math={`X_2 \\approx -U_0/k_2 = -${p4.u0}/${p4.k2} = ${(-p4.u0 / p4.k2).toFixed(3)}\\text{ m}`}
                />{' '}
                produces <KatexMath math={`k_2 X_2 = -${p4.u0}\\text{ N}`} /> on{' '}
                <KatexMath math="m_1" />, canceling the harmonic excitation{' '}
                <KatexMath math={`U_0 = ${p4.u0}\\text{ N}`} />. Solving the undamped
                characteristic polynomial gives:
              </p>
              <KatexMath
                display
                math={String.raw`\omega_1 \approx ${p4.w1.toFixed(3)}\text{ rad/s}, \qquad \omega_2 \approx ${p4.w2.toFixed(3)}\text{ rad/s}`}
              />
            </DeepSection>
          </article>
        )}

        {/* Problem 5 — Moderate */}
        {show('moderate') && (
          <article className="min-w-0 overflow-x-clip space-y-4 rounded-xl border border-[#D8D5CC] bg-white p-4 sm:p-6 shadow-2xs">
            <ProblemBadgeRow
              number="05"
              difficulty="moderate"
              track="Control Design"
              topics={['Nyquist and Routh', 'Non-collocated control']}
            />

            <div className="font-exam space-y-2 text-[1.02rem] leading-relaxed">
              <p>
                A proportional unity-feedback loop <KatexMath math="u = K(r - y)" /> is closed
                around the plant with <KatexMath math="m_1=1.5, m_2=1.0, k_1=10, k_2=8, c_1=0.35, c_2=0.2" />.
              </p>
              <ol className="list-decimal space-y-1 pl-5 text-sm text-[#6E6B63]">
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

        {/* Problem 6 — Difficult */}
        {show('difficult') && (
          <article className="min-w-0 overflow-x-clip space-y-4 rounded-xl border border-[#B83A3A]/35 bg-white p-4 sm:p-6 shadow-2xs">
            <ProblemBadgeRow
              number="06"
              difficulty="difficult"
              track="Control Design"
              topics={['Den Hartog fixed points', 'H∞ minimization']}
            />

            <div className="font-exam space-y-2 text-[1.02rem] leading-relaxed">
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

        {/* Problem 7 — Easy */}
        {show('easy') && (
          <article className="min-w-0 overflow-x-clip space-y-4 rounded-xl border border-[#D8D5CC] bg-white p-4 sm:p-6 shadow-2xs">
            <ProblemBadgeRow
              number="07"
              difficulty="easy"
              track="Exam Prep"
              topics={['Damping ratio', 'Step response specs']}
            />

            <div className="font-exam space-y-2 text-[1.02rem] leading-relaxed">
              <p>
                Decouple the secondary mass by setting <KatexMath math="k_2 = 0" /> and{' '}
                <KatexMath math="c_2 = 0" /> so that <KatexMath math="m_1 = 1.0\text{ kg}" /> and{' '}
                <KatexMath math="k_1 = 16.0\text{ N/m}" /> form an isolated 1-DOF oscillator
                governed by <KatexMath math="m_1\ddot{x}_1 + c_1\dot{x}_1 + k_1 x_1 = u(t)" />.
              </p>
              <ol className="list-decimal space-y-1 pl-5 text-sm text-[#6E6B63]">
                <li>
                  Compute the critical damping coefficient <KatexMath math="c_{\text{crit}}" />{' '}
                  (<KatexMath math="\zeta = 1" />).
                </li>
                <li>
                  With <KatexMath math="c_1 = 2.0\text{ N}\cdot\text{s/m}" /> and a step input{' '}
                  <KatexMath math="u(t) = 16\text{ N}" />, calculate the percentage overshoot{' '}
                  <KatexMath math="M_p" /> and peak time <KatexMath math="t_p" />.
                </li>
              </ol>
            </div>

            <div className="space-y-2">
              <NumericCheck prompt="Critical damping c_crit:" unit="N·s/m" expected={8.0} tolAbs={0.05} />
              <NumericCheck prompt="Percent overshoot M_p (at c₁ = 2.0):" unit="%" expected={44.43} tolRel={0.03} />
              <NumericCheck prompt="Peak time t_p:" unit="s" expected={0.811} />
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                to="/systems/coupled-msd/lab?m1=1&m2=1&k1=16&k2=0&c1=2&c2=0&drive=step&amp=16"
                onClick={() =>
                  loadScenario(
                    'p7-1dof-step',
                    {
                      m1: 1.0,
                      m2: 1.0,
                      k1: 16.0,
                      k2: 0.0,
                      c1: 2.0,
                      c2: 0.0,
                      forcingMode: 'step',
                      forcingAmp: 16.0,
                    },
                    [0, 0, 0, 0],
                  )
                }
                className="rounded-md bg-[#1A1A1A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#333]"
              >
                Open Step in Lab →
              </Link>
            </div>

            <DeepSection badge="Hint" title="Standard second-order relations" variant="hint">
              <p className="text-sm">
                <KatexMath math="\omega_n = \sqrt{k_1/m_1}" />,{' '}
                <KatexMath math="c_{\text{crit}} = 2\sqrt{k_1 m_1}" />,{' '}
                <KatexMath math="M_p = 100\exp\!\left(\frac{-\pi\zeta}{\sqrt{1-\zeta^2}}\right)" />, and{' '}
                <KatexMath math="t_p = \frac{\pi}{\omega_n\sqrt{1-\zeta^2}}" />.
              </p>
            </DeepSection>

            <DeepSection badge="Solution" title="Damping classification and transient metrics" variant="solution">
              <KatexMath
                display
                math={String.raw`\omega_n = \sqrt{\frac{16}{1}} = 4.0\text{ rad/s}, \qquad c_{\text{crit}} = 2\sqrt{16 \cdot 1} = 8.0\text{ N}\cdot\text{s/m}`}
              />
              <KatexMath
                display
                math={String.raw`\zeta = \frac{c_1}{c_{\text{crit}}} = \frac{2.0}{8.0} = 0.25, \qquad \omega_d = \omega_n\sqrt{1 - \zeta^2} = 4\sqrt{0.9375} \approx 3.873\text{ rad/s}`}
              />
              <KatexMath
                display
                math={String.raw`M_p = 100\,\exp\!\left(\frac{-0.25\pi}{\sqrt{0.9375}}\right) \approx 44.43\%, \qquad t_p = \frac{\pi}{3.873} \approx 0.811\text{ s}`}
              />
              <p className="text-xs text-[#6E6B63]">
                Steady-state displacement is <KatexMath math="x_{1,\text{ss}} = 16 / 16 = 1.00\text{ m}" />,
                reaching a first peak near <KatexMath math="1.444\text{ m}" /> at <KatexMath math="0.81\text{ s}" />{' '}
                and settling within <KatexMath math="\pm 2\%" /> after <KatexMath math="t_s \approx 4 / (\zeta\omega_n) = 4.0\text{ s}" />.
              </p>
            </DeepSection>
          </article>
        )}

        {/* Problem 8 — Moderate */}
        {show('moderate') && (
          <article className="min-w-0 overflow-x-clip space-y-4 rounded-xl border border-[#D8D5CC] bg-white p-4 sm:p-6 shadow-2xs">
            <ProblemBadgeRow
              number="08"
              difficulty="moderate"
              track="Exam Prep"
              topics={['Routh–Hurwitz array', 'Row of zeros']}
            />

            <div className="font-exam space-y-2 text-[1.02rem] leading-relaxed">
              <p>
                Construct the full Routh–Hurwitz stability array for the open-loop 2-DOF plant
                with <KatexMath math="m_1 = 1.5\text{ kg}" />,{' '}
                <KatexMath math="m_2 = 1.0\text{ kg}" />, <KatexMath math="k_1 = 12.0\text{ N/m}" />,{' '}
                <KatexMath math="k_2 = 6.0\text{ N/m}" />,{' '}
                <KatexMath math="c_1 = 0.35\text{ N}\cdot\text{s/m}" />, and{' '}
                <KatexMath math="c_2 = 0.25\text{ N}\cdot\text{s/m}" />.
              </p>
              <ol className="list-decimal space-y-1 pl-5 text-sm text-[#6E6B63]">
                <li>
                  Compute the first-column pivots <KatexMath math="b_1" /> (the{' '}
                  <KatexMath math="s^2" /> row) and <KatexMath math="c_1" /> (the{' '}
                  <KatexMath math="s^1" /> row) and confirm asymptotic stability.
                </li>
                <li>
                  Identify the Routh singularity when damping is removed (<KatexMath math="c_1 = c_2 = 0" />).
                </li>
              </ol>
            </div>

            <div className="space-y-2">
              <NumericCheck prompt="Routh entry b₁ (s² row):" unit="" expected={Number(p8_b1.toFixed(3))} />
              <NumericCheck prompt="Routh entry c₁ (s¹ row):" unit="" expected={Number(p8_c1.toFixed(3))} tolAbs={0.03} />
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                to="/systems/coupled-msd/controls?m1=1.5&m2=1&k1=12&k2=6&c1=0.35&c2=0.25"
                onClick={() =>
                  loadScenario('p8-routh', {
                    m1: 1.5,
                    m2: 1.0,
                    k1: 12.0,
                    k2: 6.0,
                    c1: 0.35,
                    c2: 0.25,
                  })
                }
                className="rounded-md bg-[#1A1A1A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#333]"
              >
                Inspect Poles in Controls →
              </Link>
            </div>

            <DeepSection badge="Hint" title="Fourth-order coefficients from det(M s² + C s + K)" variant="hint">
              <p className="text-sm">
                <KatexMath math="a_4 = m_1 m_2" />,{' '}
                <KatexMath math="a_3 = m_1 c_2 + m_2(c_1+c_2)" />,{' '}
                <KatexMath math="a_2 = m_1 k_2 + m_2(k_1+k_2) + c_1 c_2" />,{' '}
                <KatexMath math="a_1 = c_1 k_2 + c_2 k_1" />, <KatexMath math="a_0 = k_1 k_2" />.
              </p>
            </DeepSection>

            <DeepSection badge="Solution" title="Routh table and auxiliary polynomial" variant="solution">
              <KatexMath
                display
                math={String.raw`\Delta(s) = 1.5 s^4 + 0.975 s^3 + 27.0875 s^2 + 5.10 s + 72.0`}
              />
              <KatexMath
                display
                math={String.raw`b_1 = \frac{a_3 a_2 - a_4 a_1}{a_3} = \frac{(0.975)(27.0875) - (1.5)(5.10)}{0.975} \approx 19.241, \qquad b_2 = a_0 = 72.0`}
              />
              <KatexMath
                display
                math={String.raw`c_1 = \frac{b_1 a_1 - a_3 b_2}{b_1} = \frac{(19.241)(5.10) - (0.975)(72.0)}{19.241} \approx 1.452`}
              />
              <p className="text-sm">
                The first column is <KatexMath math="[1.5,\ 0.975,\ 19.241,\ 1.452,\ 72.0]^T" />.
                Zero sign changes indicate all four poles lie in the open left half-plane.
              </p>
              <p className="text-sm text-[#6E6B63]">
                <strong>Undamped special case (<KatexMath math="c_1 = c_2 = 0" />):</strong> Both{' '}
                <KatexMath math="a_3" /> and <KatexMath math="a_1" /> vanish, creating a premature row
                of zeros in the <KatexMath math="s^3" /> row. Differentiating the auxiliary
                polynomial <KatexMath math="A(s) = 1.5 s^4 + 27.0 s^2 + 72.0 = 0" /> yields symmetric
                imaginary-axis pairs <KatexMath math="s = \pm j 1.804,\ \pm j 3.840" />.
              </p>
            </DeepSection>
          </article>
        )}

        {/* Problem 9 — Difficult */}
        {show('difficult') && (
          <article className="min-w-0 overflow-x-clip space-y-4 rounded-xl border border-[#B83A3A]/35 bg-white p-4 sm:p-6 shadow-2xs">
            <ProblemBadgeRow
              number="09"
              difficulty="difficult"
              track="Research"
              topics={['Kalman controllability', 'Structural rank drop']}
            />

            <div className="font-exam space-y-2 text-[1.02rem] leading-relaxed">
              <p>
                Consider the state vector <KatexMath math="\mathbf{x} = [x_1, \dot{x}_1, x_2, \dot{x}_2]^T" />{' '}
                with single force input <KatexMath math="u(t)" /> applied to <KatexMath math="m_1" />{' '}
                (<KatexMath math="\mathbf{B} = [0, 1/m_1, 0, 0]^T" />). Set{' '}
                <KatexMath math="m_1 = m_2 = 1.0\text{ kg}" />,{' '}
                <KatexMath math="k_1 = 4.0\text{ N/m}" />, <KatexMath math="c_1 = 0.4" />, and{' '}
                <KatexMath math="c_2 = 0.5\text{ N}\cdot\text{s/m}" />.
              </p>
              <ol className="list-decimal space-y-1 pl-5 text-sm text-[#6E6B63]">
                <li>
                  For <KatexMath math="k_2 = 3.0\text{ N/m}" />, compute the determinant of the
                  Kalman controllability matrix{' '}
                  <KatexMath math="\mathcal{C} = [\mathbf{B},\ \mathbf{A}\mathbf{B},\ \mathbf{A}^2\mathbf{B},\ \mathbf{A}^3\mathbf{B}]" />.
                </li>
                <li>
                  Suppose the coupling spring snaps (<KatexMath math="k_2 = 0" />) while the dashpot{' '}
                  <KatexMath math="c_2 = 0.5" /> remains connected. Find{' '}
                  <KatexMath math="\operatorname{rank}(\mathcal{C})" /> and identify the unreachable
                  invariant.
                </li>
              </ol>
            </div>

            <div className="space-y-2">
              <NumericCheck prompt="Controllability determinant det(C) (k₂ = 3.0):" unit="" expected={9.0} tolAbs={0.05} />
              <NumericCheck prompt="Kalman matrix rank when k₂ = 0, c₂ = 0.5:" unit="(rank)" expected={3} tolAbs={0.1} tolRel={0.01} />
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                to="/systems/coupled-msd/lab?m1=1&m2=1&k1=4&k2=3&c1=0.4&c2=0.5&drive=impulse"
                onClick={() =>
                  loadScenario(
                    'p9-ctrl-rank',
                    {
                      m1: 1.0,
                      m2: 1.0,
                      k1: 4.0,
                      k2: 3.0,
                      c1: 0.4,
                      c2: 0.5,
                      forcingMode: 'none',
                    },
                    [0, 0, 0, 0],
                  )
                }
                className="rounded-md bg-[#1A1A1A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#333]"
              >
                Open in Lab →
              </Link>
            </div>

            <DeepSection badge="Hint" title="Integrating the second equation when k₂ = 0" variant="hint">
              <p className="text-sm">
                Column operations cancel <KatexMath math="c_1, c_2, k_1" /> in{' '}
                <KatexMath math="\det(\mathcal{C})" /> cleanly. When <KatexMath math="k_2 = 0" />,
                integrate <KatexMath math="m_2\ddot{x}_2 = c_2(\dot{x}_1 - \dot{x}_2)" /> once
                with respect to time.
              </p>
            </DeepSection>

            <DeepSection badge="Solution" title="Exact determinant and uncontrollable rigid-body invariant" variant="solution">
              <p className="text-sm">
                Factoring the determinant of{' '}
                <KatexMath math="\mathcal{C} = [\mathbf{B},\ \mathbf{A}\mathbf{B},\ \mathbf{A}^2\mathbf{B},\ \mathbf{A}^3\mathbf{B}]" />{' '}
                shows exact independence from <KatexMath math="k_1, c_1" />, and even{' '}
                <KatexMath math="c_2" />:
              </p>
              <KatexMath
                display
                math={String.raw`\det(\mathcal{C}) = \frac{k_2^2}{m_1^4 m_2^2} = \frac{3.0^2}{1^4 \cdot 1^2} = 9.0`}
              />
              <p className="text-sm">
                Setting <KatexMath math="k_2 = 0" /> with <KatexMath math="c_2 = 0.5 > 0" />:
                the <KatexMath math="x_2" /> column of <KatexMath math="\mathbf{A}" /> is zero, so{' '}
                <KatexMath math="\det(\mathcal{C}) = 0" />, yet the leading <KatexMath math="3\times 3" />{' '}
                minor satisfies <KatexMath math="-c_2/(m_1^3 m_2) \neq 0" />, giving{' '}
                <KatexMath math="\operatorname{rank}(\mathcal{C}) = 3" />. Integrating{' '}
                <KatexMath math="m_2\ddot{x}_2 = c_2(\dot{x}_1 - \dot{x}_2)" /> shows:
              </p>
              <KatexMath
                display
                math={String.raw`m_2\dot{x}_2(t) + c_2\big(x_2(t) - x_1(t)\big) = \text{const}`}
              />
              <p className="text-xs text-[#6E6B63]">
                No actuation <KatexMath math="u(t)" /> on <KatexMath math="m_1" /> can steer that
                constant independently once the spring fails. Removing both{' '}
                <KatexMath math="k_2 = 0" /> and <KatexMath math="c_2 = 0" /> drops{' '}
                <KatexMath math="\operatorname{rank}(\mathcal{C})" /> further to <KatexMath math="2" />.
              </p>
            </DeepSection>
          </article>
        )}

        {/* Problem 10 — Difficult */}
        {show('difficult') && (
          <article className="min-w-0 overflow-x-clip space-y-4 rounded-xl border border-[#B83A3A]/35 bg-white p-4 sm:p-6 shadow-2xs">
            <ProblemBadgeRow
              number="10"
              difficulty="difficult"
              track="Research"
              topics={['Caughey condition', 'Complex modes']}
            />

            <div className="font-exam space-y-2 text-[1.02rem] leading-relaxed">
              <p>
                A 2-DOF system has <KatexMath math="\mathbf{M} = \operatorname{diag}(1, 1)\text{ kg}" /> and{' '}
                <KatexMath math="k_1 = 10\text{ N/m}, k_2 = 5\text{ N/m}" />, giving{' '}
                <KatexMath math="\mathbf{K} = \begin{bmatrix} 15 & -5 \\ -5 & 5 \end{bmatrix}" />.
                By Caughey&apos;s theorem, classical real normal modes diagonalize{' '}
                <KatexMath math="(\mathbf{M}, \mathbf{C}, \mathbf{K})" /> simultaneously if and
                only if <KatexMath math="[\mathbf{M}^{-1}\mathbf{C},\ \mathbf{M}^{-1}\mathbf{K}] = \mathbf{0}" />.
              </p>
              <ol className="list-decimal space-y-1 pl-5 text-sm text-[#6E6B63]">
                <li>
                  Given <KatexMath math="c_1 = 2.0\text{ N}\cdot\text{s/m}" />, find the unique
                  absorber damping <KatexMath math="c_2" /> that makes{' '}
                  <KatexMath math="[\mathbf{M}^{-1}\mathbf{C},\ \mathbf{M}^{-1}\mathbf{K}] = \mathbf{0}" />.
                </li>
                <li>
                  For non-proportional absorber damping (<KatexMath math="c_1 = 2.0,\ c_2 = 0.1" />),
                  compute the Frobenius norm{' '}
                  <KatexMath math="\|[\mathbf{M}^{-1}\mathbf{C},\ \mathbf{M}^{-1}\mathbf{K}]\|_F" />{' '}
                  measuring non-classical modal coupling.
                </li>
              </ol>
            </div>

            <div className="space-y-2">
              <NumericCheck prompt="Proportional damping value c₂:" unit="N·s/m" expected={1.0} tolAbs={0.02} />
              <NumericCheck prompt="Commutator Frobenius norm ||[M⁻¹C, M⁻¹K]||_F:" unit="s⁻³" expected={12.728} />
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                to="/systems/coupled-msd/lab?m1=1&m2=1&k1=10&k2=5&c1=2&c2=0.1"
                onClick={() =>
                  loadScenario(
                    'p10-nonprop',
                    {
                      m1: 1.0,
                      m2: 1.0,
                      k1: 10.0,
                      k2: 5.0,
                      c1: 2.0,
                      c2: 0.1,
                      forcingMode: 'none',
                    },
                    [0.5, 0, -0.3, 0],
                  )
                }
                className="rounded-md bg-[#B83A3A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#9E2F2F]"
              >
                Compare Non-Proportional in Lab →
              </Link>
              <Link
                to="/systems/coupled-msd/controls?m1=1&m2=1&k1=10&k2=5&c1=2&c2=0.1"
                onClick={() =>
                  loadScenario('p10-nonprop', {
                    m1: 1.0,
                    m2: 1.0,
                    k1: 10.0,
                    k2: 5.0,
                    c1: 2.0,
                    c2: 0.1,
                  })
                }
                className="rounded-md border border-[#D8D5CC] bg-[#F8F7F2] px-3 py-1.5 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A]"
              >
                Open in Controls →
              </Link>
            </div>

            <DeepSection badge="Hint" title="Evaluating the 2×2 matrix commutator" variant="hint">
              <p className="text-sm">
                With <KatexMath math="\mathbf{M} = \mathbf{I}" />, expand{' '}
                <KatexMath math="\mathbf{C}\mathbf{K} - \mathbf{K}\mathbf{C}" /> using{' '}
                <KatexMath math="\mathbf{C} = \begin{bmatrix} c_1+c_2 & -c_2 \\ -c_2 & c_2 \end{bmatrix}" />.
                Because <KatexMath math="\mathbf{C}" /> and <KatexMath math="\mathbf{K}" /> are
                symmetric, their commutator is skew-symmetric.
              </p>
            </DeepSection>

            <DeepSection badge="Solution" title="Stiffness proportionality and modal phase lag" variant="solution">
              <KatexMath
                display
                math={String.raw`\mathbf{C}\mathbf{K} - \mathbf{K}\mathbf{C} = \begin{bmatrix} 0 & -5(c_1 - 2c_2) \\ 5(c_1 - 2c_2) & 0 \end{bmatrix}`}
              />
              <p className="text-sm">
                The commutator vanishes if and only if <KatexMath math="c_1 = 2 c_2" />, i.e.,{' '}
                <KatexMath math="c_2 = 1.0\text{ N}\cdot\text{s/m}" /> (making{' '}
                <KatexMath math="\mathbf{C} = 0.2\,\mathbf{K}" /> strictly stiffness-proportional).
              </p>
              <p className="text-sm">
                At <KatexMath math="c_1 = 2.0,\ c_2 = 0.1" />, the off-diagonal commutator entry is{' '}
                <KatexMath math="\pm 5(2.0 - 0.2) = \pm 9.0\text{ s}^{-3}" />, yielding:
              </p>
              <KatexMath
                display
                math={String.raw`\|[\mathbf{M}^{-1}\mathbf{C},\ \mathbf{M}^{-1}\mathbf{K}]\|_F = \sqrt{(-9)^2 + 9^2} = \sqrt{162} \approx 12.728\text{ s}^{-3}`}
              />
              <p className="text-xs text-[#6E6B63]">
                In this non-proportional regime, state-space eigenvectors of{' '}
                <KatexMath math="\mathbf{A}" /> are inherently complex: <KatexMath math="m_1" />{' '}
                and <KatexMath math="m_2" /> cross zero at different phases rather than swinging in
                synchronous standing waves.
              </p>
            </DeepSection>
          </article>
        )}
      </div>
    </div>
  );
}
