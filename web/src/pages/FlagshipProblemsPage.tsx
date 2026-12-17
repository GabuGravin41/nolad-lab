import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DeepPlaceKeeper,
  DeepSection,
  DepthControls,
} from '../components/DeepSection';
import { KatexMath } from '../components/KatexMath';
import { useFlagshipQueryString, useFlagshipStore } from '../store/useFlagshipStore';

type Difficulty = 'easy' | 'moderate' | 'difficult';
type DiffFilter = 'all' | Difficulty;
type Track = 'Exam Prep' | 'Mechanics' | 'Nonlinear';

const DIFF_META: Record<Difficulty, { label: string; badgeClass: string }> = {
  easy: { label: 'Easy', badgeClass: 'bg-[#E2ECE5] text-[#4A7C59]' },
  moderate: { label: 'Moderate', badgeClass: 'bg-[#DFECF2] text-[#3B6E8C]' },
  difficult: { label: 'Difficult', badgeClass: 'bg-[#F4DFDD] text-[#B83A3A]' },
};

function NumericCheck({
  prompt,
  unit,
  expected,
  tolRel = 0.025,
  tolAbs = 0.02,
}: {
  prompt: string;
  unit: string;
  expected: number;
  tolRel?: number;
  tolAbs?: number;
}) {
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
    if (err <= tol) setStatus('correct');
    else if (err <= tol * 3) setStatus('close');
    else setStatus('wrong');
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
        {status === 'correct' && <span className="font-semibold text-[#4A7C59]">Correct</span>}
        {status === 'close' && <span className="font-medium text-[#8A5A2B]">Close</span>}
        {status === 'wrong' && <span className="font-medium text-[#B83A3A]">Incorrect</span>}
      </div>
    </form>
  );
}

function ProblemHeader({
  num,
  diff,
  track,
  topics,
}: {
  num: string;
  diff: Difficulty;
  track: Track;
  topics: string[];
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE4] pb-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-code text-xs font-semibold text-[#6E6B63]">PROBLEM {num}</span>
        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${DIFF_META[diff].badgeClass}`}>
          {DIFF_META[diff].label}
        </span>
        <span className="rounded border border-[#D8D5CC] bg-[#F8F7F2] px-2 py-0.5 text-[11px] font-medium text-[#1A1A1A]">
          {track}
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5 text-[11px] text-[#6E6B63]">
        {topics.map((t) => (
          <span key={t} className="rounded border border-[#D8D5CC] px-2 py-0.5">
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

export function FlagshipProblemsPage() {
  const [filter, setFilter] = useState<DiffFilter>('all');
  const setParams = useFlagshipStore((s) => s.setParams);
  const triggerReset = useFlagshipStore((s) => s.triggerReset);
  const qs = useFlagshipQueryString();

  const show = (d: Difficulty) => filter === 'all' || filter === d;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <DeepPlaceKeeper />

      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#D8D5CC] pb-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#6E6B63]">
            System 03 · Flagship Problems
          </p>
          <h1 className="font-exam text-2xl font-semibold text-[#1A1A1A] sm:text-3xl">
            Multi-Body Lagrangian &amp; Problem 7 Exercises
          </h1>
          <p className="mt-1 text-sm text-[#6E6B63]">
            Four analytical problems decomposing the 12-DOF mechanism into configuration counting,
            reflected gear and eccentric-disk inertia, decoupled beam modes, and rotating-collar
            centrifugal extension.
          </p>
        </div>
        <DepthControls />
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'all', label: 'All (4)' },
            { id: 'easy', label: 'Easy (1)' },
            { id: 'moderate', label: 'Moderate (2)' },
            { id: 'difficult', label: 'Difficult (1)' },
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
        {/* P01 */}
        {show('easy') && (
          <article className="min-w-0 overflow-x-clip space-y-4 rounded-xl border border-[#D8D5CC] bg-white p-4 sm:p-6 shadow-2xs">
            <ProblemHeader
              num="01"
              diff="easy"
              track="Exam Prep"
              topics={['Generalized coordinates', 'State dimension']}
            />
            <div className="font-exam space-y-2 text-[1.02rem] leading-relaxed">
              <p>The configuration vector listed on the exam figure is:</p>
              <KatexMath
                display
                math={String.raw`\mathbf{q}(t) = [z,\ \beta,\ \varphi,\ x,\ \psi,\ y,\ u,\ w,\ \theta_6,\ \theta_7,\ \theta_8,\ s]^T \in \mathbb{R}^{12}`}
              />
              <p>
                Suppose one pure kinematic meshing relation{' '}
                <KatexMath math="\theta_p = (N_1/N_2)\theta_6" /> eliminates the pinion angle while
                all other springs deform freely. Determine the number of independent second-order
                DOFs and the dimension of the first-order state vector used by RK4.
              </p>
            </div>
            <div className="space-y-2">
              <NumericCheck prompt="Independent mechanical degrees of freedom:" unit="DOF" expected={12} tolAbs={0.1} />
              <NumericCheck prompt="First-order state-space dimension n:" unit="states" expected={24} tolAbs={0.1} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to={`/systems/flagship-12dof/lab?${qs}`}
                onClick={() => triggerReset()}
                className="rounded-md bg-[#1A1A1A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#333]"
              >
                Open 12-DOF Workbench →
              </Link>
            </div>
            <DeepSection badge="Solution" title="Degrees of freedom vs. state dimension" variant="solution">
              <p className="text-sm leading-relaxed">
                With only the single pinion meshing relation eliminating <KatexMath math="\theta_p" />,
                each of the <KatexMath math="N = 12" /> coordinates in <KatexMath math="\mathbf{q}(t)" /> requires
                two first-order state variables <KatexMath math="(q_i, \dot{q}_i)" />, yielding{' '}
                <KatexMath math="12" /> independent DOFs and <KatexMath math="n = 2N = 24" /> first-order
                ODE states.
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#6E6B63]">
                When the rigid no-slip rack–pinion constraints{' '}
                <KatexMath math="\theta_p = x / r_p" /> (<KatexMath math="r_p = 0.16\text{ m}" />) and{' '}
                <KatexMath math="\theta_6 = x / R_6" /> (<KatexMath math="R_6 = r_p N_1/N_2" />) are
                enforced in the live integrator, <KatexMath math="\theta_6" /> becomes holonomically
                coupled to <KatexMath math="x" />, leaving <KatexMath math="11" /> independent
                second-order DOFs while <KatexMath math="(\theta_6, \omega_6)" /> are carried as tracked
                kinematic states in the 24-element state array.
              </p>
            </DeepSection>
          </article>
        )}

        {/* P02 */}
        {show('moderate') && (
          <article className="min-w-0 overflow-x-clip space-y-4 rounded-xl border border-[#D8D5CC] bg-white p-4 sm:p-6 shadow-2xs">
            <ProblemHeader
              num="02"
              diff="moderate"
              track="Mechanics"
              topics={['Reflected gear inertia', 'Parallel-axis kinetic energy']}
            />
            <div className="font-exam space-y-2 text-[1.02rem] leading-relaxed">
              <p>
                Using the canonical engine parameters (<KatexMath math="J_6 = 0.45\text{ kg}\cdot\text{m}^2" />,{' '}
                <KatexMath math="J_p = 0.14\text{ kg}\cdot\text{m}^2" />, tooth ratio{' '}
                <KatexMath math="N_1 : N_2 = 15 : 10" /> with pinion pitch radius{' '}
                <KatexMath math="r_p = 0.16\text{ m}" />, and disk <KatexMath math="m_2 = 1.6\text{ kg}" />,{' '}
                <KatexMath math="R = 0.42\text{ m}" />, eccentricity <KatexMath math="e = 0.20\text{ m}" />),
                compute the reflected gear-train inertia <KatexMath math="J_{\text{eq}}" /> referred
                to shaft 6 and the effective rotational inertia <KatexMath math="I_\psi" /> in{' '}
                <KatexMath math="T_2" />.
              </p>
            </div>
            <div className="space-y-2">
              <NumericCheck prompt="Reflected gear inertia J_eq:" unit="kg·m²" expected={0.765} tolAbs={0.01} />
              <NumericCheck prompt="Disk rotational coefficient I_psi:" unit="kg·m²" expected={0.205} tolAbs={0.005} />
            </div>
            <DeepSection badge="Solution" title="Kinetic energy factorization & linear inertance" variant="solution">
              <KatexMath
                display
                math={String.raw`J_{\text{eq}} = J_6 + J_p\left(\frac{N_1}{N_2}\right)^2 = 0.45 + 0.14(1.5)^2 = 0.765\text{ kg}\cdot\text{m}^2`}
              />
              <KatexMath
                display
                math={String.raw`I_\psi = \frac{1}{2}m_2 R^2 + m_2 e^2 = 0.8(0.42)^2 + 1.6(0.20)^2 = 0.14112 + 0.064 = 0.20512\text{ kg}\cdot\text{m}^2`}
              />
              <p className="text-sm leading-relaxed text-[#6E6B63]">
                From the shared rack tooth pitch, gear 6 has pitch radius{' '}
                <KatexMath math="R_6 = r_p(N_1/N_2) = 0.16(1.5) = 0.24\text{ m}" />. Referred to
                rack translation <KatexMath math="x" />, the reflected rotational inertia behaves as a
                linear inerter of effective mass{' '}
                <KatexMath math="b_{\text{eff}} = J_{\text{eq}}/R_6^2 = 0.765/(0.24)^2 \approx 13.3\text{ kg}" />.
              </p>
            </DeepSection>
          </article>
        )}

        {/* P03 */}
        {show('moderate') && (
          <article className="min-w-0 overflow-x-clip space-y-4 rounded-xl border border-[#D8D5CC] bg-white p-4 sm:p-6 shadow-2xs">
            <ProblemHeader
              num="03"
              diff="moderate"
              track="Mechanics"
              topics={['Beam heave & pitch', 'Modal decoupling']}
            />
            <div className="font-exam space-y-2 text-[1.02rem] leading-relaxed">
              <p>
                Isolate the rigid beam heave (<KatexMath math="z" />) and small-angle pitch (<KatexMath math="\beta" />)
                with symmetric strut stiffnesses <KatexMath math="k_L = k_R = 40.0\text{ N/m}" />,
                beam span <KatexMath math="L = 3.60\text{ m}" />, total vertical mass{' '}
                <KatexMath math="M_z = 9.0\text{ kg}" />, and beam inertia{' '}
                <KatexMath math="I_b = 3.40\text{ kg}\cdot\text{m}^2" /> (ignoring cable tension).
                Evaluate the uncoupled heave natural frequency <KatexMath math="\omega_z" /> and
                pitch natural frequency <KatexMath math="\omega_\beta" />.
              </p>
            </div>
            <div className="space-y-2">
              <NumericCheck prompt="Heave frequency ω_z:" unit="rad/s" expected={2.981} />
              <NumericCheck prompt="Pitch frequency ω_β:" unit="rad/s" expected={8.731} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/systems/flagship-12dof/lab?g=9.81&kscale=2.0&dscale=0.35&fric=0"
                onClick={() => setParams({ gravity: 9.81, stiffnessScale: 2.0, dampingScale: 0.35, ignoreFriction: true })}
                className="rounded-md bg-[#1A1A1A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#333]"
              >
                Open Stiff Strut Mode in Lab →
              </Link>
            </div>
            <DeepSection badge="Solution" title="Symmetric suspension decoupling" variant="solution">
              <p className="text-sm leading-relaxed">
                With <KatexMath math="k_L = k_R = k_s" />, potential energy{' '}
                <KatexMath math="\tfrac{1}{2}k_L(z - \tfrac{L}{2}\beta)^2 + \tfrac{1}{2}k_R(z + \tfrac{L}{2}\beta)^2" />{' '}
                reduces to <KatexMath math="k_s z^2 + k_s(\tfrac{L}{2})^2\beta^2" />, cancelling the
                cross term:
              </p>
              <KatexMath
                display
                math={String.raw`\omega_z = \sqrt{\frac{80}{9}} \approx 2.981\text{ rad/s}, \qquad
                \omega_\beta = \sqrt{\frac{80(1.8)^2}{3.4}} = \sqrt{\frac{259.2}{3.4}} \approx 8.731\text{ rad/s}`}
              />
            </DeepSection>
          </article>
        )}

        {/* P04 */}
        {show('difficult') && (
          <article className="min-w-0 overflow-x-clip space-y-4 rounded-xl border border-[#B83A3A]/35 bg-white p-4 sm:p-6 shadow-2xs">
            <ProblemHeader
              num="04"
              diff="difficult"
              track="Nonlinear"
              topics={['Centrifugal force', 'Sliding collar equilibrium']}
            />
            <div className="font-exam space-y-2 text-[1.02rem] leading-relaxed">
              <p>
                Consider the sliding spring-collar <KatexMath math="m_9 = 0.50\text{ kg}" /> with
                spring rate <KatexMath math="k_5 = 28.0\text{ N/m}" /> and unstretched equilibrium{' '}
                <KatexMath math="s_0 = 0.55\text{ m}" /> rotating along the upper link near{' '}
                <KatexMath math="\theta_7 \approx 0" /> at steady spin rate{' '}
                <KatexMath math="\dot{\theta}_7 = 4.0\text{ rad/s}" />. Compute the stretched
                radial equilibrium <KatexMath math="s_{\text{eq}}" /> and the critical angular rate{' '}
                <KatexMath math="\omega_{\text{crit}}" /> above which centrifugal pull overcomes the
                spring.
              </p>
            </div>
            <div className="space-y-2">
              <NumericCheck prompt="Stretched collar position s_eq:" unit="m" expected={0.77} tolAbs={0.015} />
              <NumericCheck prompt="Critical radial instability spin rate ω_crit:" unit="rad/s" expected={7.483} />
            </div>
            <DeepSection badge="Solution" title="Radial force balance & centrifugal runaway" variant="solution">
              <KatexMath
                display
                math={String.raw`m_9 s_{\text{eq}} \dot{\theta}_7^2 = k_5 (s_{\text{eq}} - s_0) \implies
                s_{\text{eq}} = \frac{k_5 s_0}{k_5 - m_9 \dot{\theta}_7^2} = \frac{28(0.55)}{28 - 0.5(16)} = 0.770\text{ m}`}
              />
              <KatexMath
                display
                math={String.raw`\omega_{\text{crit}} = \sqrt{\frac{k_5}{m_9}} = \sqrt{\frac{28}{0.5}} = \sqrt{56} \approx 7.483\text{ rad/s}`}
              />
            </DeepSection>
          </article>
        )}
      </div>
    </div>
  );
}
