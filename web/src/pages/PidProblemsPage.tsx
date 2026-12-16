import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DeepPlaceKeeper,
  DeepSection,
  DepthControls,
} from '../components/DeepSection';
import { KatexMath } from '../components/KatexMath';
import { type PidParams, usePidStore } from '../store/usePidStore';

type Difficulty = 'easy' | 'moderate' | 'difficult';
type DiffFilter = 'all' | Difficulty;
type Track = 'Exam Prep' | 'Control Design' | 'Research';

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

export function PidProblemsPage() {
  const [filter, setFilter] = useState<DiffFilter>('all');
  const applyPreset = usePidStore((s) => s.applyPreset);

  const show = (d: Difficulty) => filter === 'all' || filter === d;

  const loadScenario = (id: string, params: Partial<PidParams>, init?: [number, number, number]) => {
    applyPreset({
      id,
      label: id,
      description: '',
      params,
      initialState: init ?? [0, 0, 0],
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <DeepPlaceKeeper />

      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#D8D5CC] pb-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#6E6B63]">
            System 02 · Problems
          </p>
          <h1 className="font-exam text-2xl font-semibold text-[#1A1A1A] sm:text-3xl">
            PID tuning, Root Locus, and Routh stability problems
          </h1>
          <p className="mt-1 text-sm text-[#6E6B63]">
            Six graded closed-loop exercises spanning steady-state error, PD pole placement,
            third-order Routh limits, Root Locus breakaway calculation, triple-pole synthesis, and
            disturbance rejection sensitivity.
          </p>
        </div>
        <DepthControls />
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'all', label: 'All (6)' },
            { id: 'easy', label: 'Easy (2)' },
            { id: 'moderate', label: 'Moderate (2)' },
            { id: 'difficult', label: 'Difficult (2)' },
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
              topics={['System Type 0', 'Steady-state error']}
            />
            <div className="font-exam space-y-2 text-[1.02rem] leading-relaxed">
              <p>
                A plant (<KatexMath math="m=1.0\text{ kg}, k=12.0\text{ N/m}, c=0.4\text{ N}\cdot\text{s/m}" />)
                uses pure proportional control <KatexMath math="K_p = 18.0\text{ N/m}" /> (<KatexMath math="K_i = K_d = 0" />)
                to track a step reference <KatexMath math="r = 1.0\text{ m}" />. Compute the static
                position error constant <KatexMath math="K_{\text{pos}}" />, the steady-state
                displacement <KatexMath math="x_{\text{ss}}" />, and the steady-state tracking error{' '}
                <KatexMath math="e_{\text{ss}}" />.
              </p>
            </div>
            <div className="space-y-2">
              <NumericCheck prompt="Steady-state displacement x_ss:" unit="m" expected={0.6} tolAbs={0.01} />
              <NumericCheck prompt="Steady-state error e_ss:" unit="m" expected={0.4} tolAbs={0.01} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/systems/pid-msd/lab?m=1&k=12&c=0.4&kp=18&ki=0&kd=0&r=1&umax=60&aw=1"
                onClick={() => loadScenario('p1-droop', { m: 1, k: 12, c: 0.4, kp: 18, ki: 0, kd: 0, r: 1, disturbanceMode: 'none' })}
                className="rounded-md bg-[#1A1A1A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#333]"
              >
                Open in Lab →
              </Link>
              <Link
                to="/systems/pid-msd/controls?m=1&k=12&c=0.4&kp=18&ki=0&kd=0&r=1"
                onClick={() => loadScenario('p1-droop', { m: 1, k: 12, c: 0.4, kp: 18, ki: 0, kd: 0, r: 1 })}
                className="rounded-md border border-[#D8D5CC] bg-[#F8F7F2] px-3 py-1.5 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A]"
              >
                Open in Controls →
              </Link>
            </div>
            <DeepSection badge="Solution" title="Type-0 DC balance" variant="solution">
              <KatexMath
                display
                math={String.raw`K_{\text{pos}} = \lim_{s\to 0} L(s) = \frac{K_p}{k} = \frac{18}{12} = 1.5, \qquad
                x_{\text{ss}} = \frac{K_p}{k + K_p} r = \frac{18}{30} = 0.600\text{ m}, \qquad
                e_{\text{ss}} = r - x_{\text{ss}} = 0.400\text{ m}`}
              />
            </DeepSection>
          </article>
        )}

        {/* P02 */}
        {show('easy') && (
          <article className="min-w-0 overflow-x-clip space-y-4 rounded-xl border border-[#D8D5CC] bg-white p-4 sm:p-6 shadow-2xs">
            <ProblemHeader
              num="02"
              diff="easy"
              track="Exam Prep"
              topics={['PD controller', 'Pole placement']}
            />
            <div className="font-exam space-y-2 text-[1.02rem] leading-relaxed">
              <p>
                Using a PD controller (<KatexMath math="K_i = 0" />) on the same plant (<KatexMath math="m=1.0, k=12.0, c=0.4" />),
                assign the closed-loop poles to natural frequency <KatexMath math="\omega_n = 5.0\text{ rad/s}" /> and
                damping ratio <KatexMath math="\zeta = \frac{1}{\sqrt{2}} \approx 0.7071" />. Determine{' '}
                <KatexMath math="K_p" /> and <KatexMath math="K_d" />.
              </p>
            </div>
            <div className="space-y-2">
              <NumericCheck prompt="Proportional gain Kp:" unit="N/m" expected={13.0} tolAbs={0.05} />
              <NumericCheck prompt="Derivative gain Kd:" unit="N·s/m" expected={6.671} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/systems/pid-msd/controls?m=1&k=12&c=0.4&kp=13&ki=0&kd=6.67&r=1"
                onClick={() => loadScenario('p2-pd', { m: 1, k: 12, c: 0.4, kp: 13, ki: 0, kd: 6.67, r: 1 })}
                className="rounded-md bg-[#1A1A1A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#333]"
              >
                Verify in Controls →
              </Link>
            </div>
            <DeepSection badge="Solution" title="Coefficient matching" variant="solution">
              <KatexMath
                display
                math={String.raw`m s^2 + (c + K_d)s + (k + K_p) = s^2 + 2\zeta\omega_n s + \omega_n^2 = s^2 + 5\sqrt{2}\, s + 25`}
              />
              <KatexMath
                display
                math={String.raw`K_p = 25 - 12 = 13.0\text{ N/m}, \qquad K_d = 5\sqrt{2} - 0.4 \approx 6.671\text{ N}\cdot\text{s/m}`}
              />
            </DeepSection>
          </article>
        )}

        {/* P03 */}
        {show('moderate') && (
          <article className="min-w-0 overflow-x-clip space-y-4 rounded-xl border border-[#D8D5CC] bg-white p-4 sm:p-6 shadow-2xs">
            <ProblemHeader
              num="03"
              diff="moderate"
              track="Exam Prep"
              topics={['Routh–Hurwitz', 'Marginal stability']}
            />
            <div className="font-exam space-y-2 text-[1.02rem] leading-relaxed">
              <p>
                Given <KatexMath math="m=1.0, k=12.0, c=0.4, K_p=18.0, K_d=4.0" />, find the
                critical integral gain <KatexMath math="K_{i,\text{crit}}" /> at which the
                closed-loop system enters sustained oscillation, and the oscillation frequency{' '}
                <KatexMath math="\omega_{\text{crit}}" />.
              </p>
            </div>
            <div className="space-y-2">
              <NumericCheck prompt="Critical integral gain Ki,crit:" unit="N/(m·s)" expected={132.0} tolAbs={0.2} />
              <NumericCheck prompt="Imaginary-axis frequency ω_crit:" unit="rad/s" expected={5.477} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/systems/pid-msd/lab?m=1&k=12&c=0.4&kp=18&ki=132&kd=4&r=1&umax=120"
                onClick={() => loadScenario('p3-routh', { m: 1, k: 12, c: 0.4, kp: 18, ki: 132, kd: 4, r: 1, uMax: 120 })}
                className="rounded-md bg-[#1A1A1A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#333]"
              >
                Open Limit Cycle in Lab →
              </Link>
              <Link
                to="/systems/pid-msd/controls?m=1&k=12&c=0.4&kp=18&ki=132&kd=4&r=1"
                onClick={() => loadScenario('p3-routh', { m: 1, k: 12, c: 0.4, kp: 18, ki: 132, kd: 4, r: 1, uMax: 120 })}
                className="rounded-md border border-[#D8D5CC] bg-[#F8F7F2] px-3 py-1.5 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A]"
              >
                Inspect in Controls →
              </Link>
            </div>
            <DeepSection badge="Solution" title="3rd-order Routh row and auxiliary polynomial" variant="solution">
              <KatexMath
                display
                math={String.raw`K_{i,\text{crit}} = \frac{(c+K_d)(k+K_p)}{m} = \frac{(0.4+4.0)(12+18)}{1.0} = 4.4 \times 30 = 132.0`}
              />
              <KatexMath
                display
                math={String.raw`4.4 s^2 + 132.0 = 0 \implies \omega_{\text{crit}} = \sqrt{30} \approx 5.477\text{ rad/s}`}
              />
            </DeepSection>
          </article>
        )}

        {/* P04 */}
        {show('moderate') && (
          <article className="min-w-0 overflow-x-clip space-y-4 rounded-xl border border-[#D8D5CC] bg-white p-4 sm:p-6 shadow-2xs">
            <ProblemHeader
              num="04"
              diff="moderate"
              track="Control Design"
              topics={['Root Locus', 'Breakaway point', 'Asymptotes']}
            />
            <div className="font-exam space-y-2 text-[1.02rem] leading-relaxed">
              <p>
                An overdamped plant (<KatexMath math="m=1.0, c=6.0, k=5.0" />, poles at{' '}
                <KatexMath math="-1, -5" />) is driven by pure integral control (<KatexMath math="K_p = K_d = 0" />),
                giving open-loop transfer function <KatexMath math="L(s) = \frac{K_i}{s(s+1)(s+5)}" />.
                Find the asymptote centroid <KatexMath math="\sigma_a" />, the real-axis breakaway
                point <KatexMath math="\sigma_{\text{ba}}" /> in <KatexMath math="(-1, 0)" />, and
                the integral gain <KatexMath math="K_{i,\text{ba}}" /> at breakaway.
              </p>
            </div>
            <div className="space-y-2">
              <NumericCheck prompt="Asymptote centroid σ_a:" unit="s⁻¹" expected={-2.0} tolAbs={0.05} />
              <NumericCheck prompt="Real-axis breakaway point σ_ba:" unit="s⁻¹" expected={-0.472} />
              <NumericCheck prompt="Gain at breakaway Ki,ba:" unit="N/(m·s)" expected={1.128} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/systems/pid-msd/controls?m=1&k=5&c=6&kp=0&ki=1.13&kd=0&r=1"
                onClick={() => loadScenario('p4-rl', { m: 1, k: 5, c: 6, kp: 0, ki: 1.13, kd: 0, r: 1 })}
                className="rounded-md bg-[#1A1A1A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#333]"
              >
                Inspect Root Locus →
              </Link>
            </div>
            <DeepSection badge="Solution" title="Asymptotes and dKi/ds = 0" variant="solution">
              <KatexMath
                display
                math={String.raw`\sigma_a = \frac{0 - 1 - 5}{3} = -2.0\text{ s}^{-1}`}
              />
              <KatexMath
                display
                math={String.raw`K_i(s) = -(s^3 + 6s^2 + 5s), \qquad \frac{dK_i}{ds} = -(3s^2 + 12s + 5) = 0 \implies \sigma_{\text{ba}} = \frac{-12 + \sqrt{84}}{6} \approx -0.4725\text{ s}^{-1}`}
              />
              <KatexMath display math={String.raw`K_{i,\text{ba}} = K_i(-0.4725) \approx 1.128`} />
            </DeepSection>
          </article>
        )}

        {/* P05 */}
        {show('difficult') && (
          <article className="min-w-0 overflow-x-clip space-y-4 rounded-xl border border-[#B83A3A]/35 bg-white p-4 sm:p-6 shadow-2xs">
            <ProblemHeader
              num="05"
              diff="difficult"
              track="Control Design"
              topics={['Triple pole assignment', 'Zero overshoot design']}
            />
            <div className="font-exam space-y-2 text-[1.02rem] leading-relaxed">
              <p>
                Synthesize a full PID controller for <KatexMath math="m=1.0, k=12.0, c=0.4" />{' '}
                that places all three closed-loop poles at <KatexMath math="s = -4.0\text{ s}^{-1}" />.
                Compute the exact gains <KatexMath math="K_d, K_p, K_i" /> and test whether
                derivative-on-measurement still produces step overshoot due to its left-half-plane
                zero at <KatexMath math="s = -K_i/K_p" />.
              </p>
            </div>
            <div className="space-y-2">
              <NumericCheck prompt="Derivative gain Kd:" unit="N·s/m" expected={11.6} tolAbs={0.05} />
              <NumericCheck prompt="Proportional gain Kp:" unit="N/m" expected={36.0} tolAbs={0.05} />
              <NumericCheck prompt="Integral gain Ki:" unit="N/(m·s)" expected={64.0} tolAbs={0.05} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/systems/pid-msd/controls?m=1&k=12&c=0.4&kp=36&ki=64&kd=11.6&r=1"
                onClick={() => loadScenario('p5-triple', { m: 1, k: 12, c: 0.4, kp: 36, ki: 64, kd: 11.6, r: 1 })}
                className="rounded-md bg-[#B83A3A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#9E2F2F]"
              >
                Inspect Zero Overshoot Effect →
              </Link>
            </div>
            <DeepSection badge="Solution" title="Cubic binomial matching & zero overshoot" variant="solution">
              <KatexMath
                display
                math={String.raw`(s+4)^3 = s^3 + 12 s^2 + 48 s + 64 \implies K_d = 12 - 0.4 = 11.6, \quad K_p = 48 - 12 = 36.0, \quad K_i = 64.0`}
              />
              <p className="text-xs text-[#6E6B63]">
                Although all three poles are real (<KatexMath math="s = -4" />), the numerator zero at{' '}
                <KatexMath math="-K_i/K_p \approx -1.778" /> lies closer to the origin than the
                poles, causing mild positive step overshoot despite real-axis pole placement.
              </p>
            </DeepSection>
          </article>
        )}

        {/* P06 */}
        {show('difficult') && (
          <article className="min-w-0 overflow-x-clip space-y-4 rounded-xl border border-[#B83A3A]/35 bg-white p-4 sm:p-6 shadow-2xs">
            <ProblemHeader
              num="06"
              diff="difficult"
              track="Research"
              topics={['Disturbance sensitivity', 'Internal model principle']}
            />
            <div className="font-exam space-y-2 text-[1.02rem] leading-relaxed">
              <p>
                Consider the well-damped loop (<KatexMath math="m=1.0" />, <KatexMath math="k=12.0" />,{' '}
                <KatexMath math="c=0.4" />, <KatexMath math="K_p=18.0" />,{' '}
                <KatexMath math="K_i=30.0" />, <KatexMath math="K_d=4.0" />). Derive the load
                disturbance transfer function{' '}
                <KatexMath math="T_d(s) = \frac{X(s)}{D(s)} = \frac{P(s)}{1 + L(s)}" />, evaluate the
                Type-1 velocity constant <KatexMath math="K_v" />, and compute the sinusoidal
                disturbance sensitivity magnitude <KatexMath math="|T_d(j1.0)|" /> at{' '}
                <KatexMath math="\omega = 1.0\text{ rad/s}" />.
              </p>
            </div>
            <div className="space-y-2">
              <NumericCheck prompt="Velocity error constant Kv:" unit="s⁻¹" expected={2.5} tolAbs={0.02} />
              <NumericCheck prompt="Disturbance sensitivity |X(j1)/D(j1)|:" unit="m/N" expected={0.0259} tolAbs={0.002} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/systems/pid-msd/lab?m=1&k=12&c=0.4&kp=18&ki=30&kd=4&r=0&dmode=sine&damp=10&dfreq=1"
                onClick={() =>
                  loadScenario('p6-dist', {
                    m: 1,
                    k: 12,
                    c: 0.4,
                    kp: 18,
                    ki: 30,
                    kd: 4,
                    r: 0,
                    disturbanceMode: 'sine',
                    distAmp: 10,
                    distFreq: 1.0,
                  })
                }
                className="rounded-md bg-[#B83A3A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#9E2F2F]"
              >
                Drive d(t) = 10 sin(t) in Lab →
              </Link>
            </div>
            <DeepSection badge="Solution" title="Blocking zero at s = 0" variant="solution">
              <KatexMath
                display
                math={String.raw`T_d(s) = \frac{s}{s^3 + 4.4 s^2 + 30.0 s + 30.0}, \qquad K_v = \lim_{s\to 0} s L(s) = \frac{K_i}{k} = \frac{30}{12} = 2.50\text{ s}^{-1}`}
              />
              <KatexMath
                display
                math={String.raw`|T_d(j1.0)| = \frac{1}{|25.6 + j 29.0|} = \frac{1}{38.68} \approx 0.02585\text{ m/N}`}
              />
            </DeepSection>
          </article>
        )}
      </div>
    </div>
  );
}
