import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  OdeToIntegratorDiagramSvg,
  PidMsdBlockDiagramSvg,
} from '../components/BlockDiagramSvg';
import {
  DeepPlaceKeeper,
  DeepSection,
  DepthControls,
} from '../components/DeepSection';
import { KatexMath } from '../components/KatexMath';
import { initWasm } from '../engine/wasmLoader';
import { usePidParamsQueryString, usePidStore } from '../store/usePidStore';

export function PidTheoryPage() {
  const params = usePidStore((s) => s.params);
  const qs = usePidParamsQueryString();
  const [livePoles, setLivePoles] = useState<[number, number][]>([]);
  const [kiCrit, setKiCrit] = useState<number>(0);

  useEffect(() => {
    let alive = true;
    initWasm().then(({ PidMsdEngine }) => {
      if (!alive) return;
      const eng = new PidMsdEngine(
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
      const raw = eng.get_closed_loop_poles();
      const parsed: [number, number][] = [];
      for (let i = 0; i < raw.length; i += 2) {
        parsed.push([raw[i], raw[i + 1]]);
      }
      setLivePoles(parsed);
      setKiCrit(eng.get_routh_critical_ki());
      eng.free();
    });
    return () => {
      alive = false;
    };
  }, [params]);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <DeepPlaceKeeper />

      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#D8D5CC] pb-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#6E6B63]">
            System 02 · Specific Model &amp; Equations
          </p>
          <h1 className="font-exam text-2xl font-semibold text-[#1A1A1A] sm:text-3xl">
            1-DOF Mass-Spring-Damper under PID Feedback
          </h1>
          <p className="mt-1 text-sm text-[#6E6B63]">
            Specific closed-loop equations, parameter-reactive PID block diagram, integrator
            signal-flow conversion, and live closed-loop poles.
          </p>
        </div>
        <DepthControls />
      </div>

      {/* Section 1 */}
      <DeepSection
        badge="1 · Physical Model"
        title="Plant Equation & Derivative-on-Measurement Control"
        variant="model"
        defaultOpen
      >
        <p className="text-sm leading-relaxed">
          A rigid cart of mass <KatexMath math="m" /> slides along a single translational coordinate{' '}
          <KatexMath math="x(t)" /> restrained by a wall-grounded spring <KatexMath math="k" /> and
          viscous dashpot <KatexMath math="c" />, driven by an actuator force{' '}
          <KatexMath math="u(t)" /> and external load disturbance <KatexMath math="d(t)" />:
        </p>
        <KatexMath display math={String.raw`m\ddot{x} + c\dot{x} + k x = u(t) + d(t)`} />
        <p className="text-sm leading-relaxed">
          With tracking error <KatexMath math="e(t) = r(t) - x(t)" /> and integral state{' '}
          <KatexMath math="z(t) = \int_0^t e(\tau)\,d\tau" />, the implemented controller uses{' '}
          <strong>derivative on measurement</strong> so discontinuous setpoint steps do not produce
          impulsive derivative kicks in <KatexMath math="u(t)" />:
        </p>
        <KatexMath
          display
          math={String.raw`u_{\text{raw}}(t) = K_p\big(r(t) - x(t)\big) + K_i z(t) - K_d \dot{x}(t)`}
        />

        <DeepSection
          badge="2 · State Space"
          title="Closed-Loop State Matrix & Live Eigenvalues"
          variant="statespace"
        >
          <p className="text-sm">
            Choosing <KatexMath math="\mathbf{x} = [x,\ \dot{x},\ z]^T" /> with reference input{' '}
            <KatexMath math="r" /> yields the linear closed-loop state model:
          </p>
          <KatexMath
            display
            math={String.raw`\dot{\mathbf{x}} = \begin{bmatrix} 0 & 1 & 0 \\ -\frac{k+K_p}{m} & -\frac{c+K_d}{m} & \frac{K_i}{m} \\ -1 & 0 & 0 \end{bmatrix}\mathbf{x} + \begin{bmatrix} 0 \\ \frac{K_p}{m} \\ 1 \end{bmatrix} r`}
          />
          {livePoles.length > 0 && (
            <div className="rounded border border-[#D8D5CC] bg-[#F8F7F2] p-3 font-code text-xs">
              <div className="font-semibold text-[#1A1A1A]">
                Current WASM Closed-Loop Eigenvalues ({params.ki > 0 ? '3rd Order' : '2nd Order'}):
              </div>
              <div className="mt-1 flex flex-wrap gap-3 text-[#3B6E8C]">
                {livePoles.map(([re, im], i) => (
                  <span key={i}>
                    λ_{i + 1} = {re.toFixed(3)} {im >= 0 ? '+' : '-'} {Math.abs(im).toFixed(3)}j
                  </span>
                ))}
              </div>
            </div>
          )}
        </DeepSection>
      </DeepSection>

      {/* Section 2 */}
      <DeepSection
        badge="3 · Transfer Functions"
        title="Loop Transfer, System Type & Steady-State Error"
        variant="tf"
      >
        <p className="text-sm leading-relaxed">
          Taking Laplace transforms with zero initial conditions gives the plant{' '}
          <KatexMath math="P(s)" /> and parallel PID compensator <KatexMath math="C(s)" />:
        </p>
        <KatexMath
          display
          math={String.raw`P(s) = \frac{1}{m s^2 + c s + k}, \qquad C(s) = K_p + \frac{K_i}{s} + K_d s = \frac{K_d s^2 + K_p s + K_i}{s}`}
        />
        <p className="text-sm leading-relaxed">
          The open-loop transfer function <KatexMath math="L(s) = C(s)P(s)" /> governs Nyquist
          encirclements, Bode margins, and root locus branches:
        </p>
        <KatexMath
          display
          math={String.raw`L(s) = \frac{K_d s^2 + K_p s + K_i}{s(m s^2 + c s + k)}`}
        />
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#6E6B63]">
          <li>
            <strong className="text-[#1A1A1A]">When <KatexMath math="K_i = 0" /> (Type 0):</strong>{' '}
            The open-loop gain lacks a free pole at <KatexMath math="s = 0" />. The static position
            constant is <KatexMath math="K_{\text{pos}} = K_p / k" />, leaving steady-state step
            error <KatexMath math="e_{\text{ss}} = \frac{k}{k + K_p} r" />.
          </li>
          <li>
            <strong className="text-[#1A1A1A]">When <KatexMath math="K_i > 0" /> (Type 1):</strong>{' '}
            The integrator pole at the origin makes{' '}
            <KatexMath math="K_{\text{pos}} = \infty" /> (<KatexMath math="e_{\text{ss,step}} = 0" />)
            and sets velocity error constant <KatexMath math="K_v = K_i / k" />.
          </li>
        </ul>
      </DeepSection>

      {/* Section 3 */}
      <DeepSection
        badge="4 · Routh–Hurwitz"
        title="Third-Order Stability Criterion & Critical Integral Gain"
        variant="math"
      >
        <p className="text-sm leading-relaxed">
          Both derivative-on-error and derivative-on-measurement share the identical closed-loop
          characteristic polynomial:
        </p>
        <KatexMath
          display
          math={String.raw`\Delta_{\text{cl}}(s) = m s^3 + (c + K_d)s^2 + (k + K_p)s + K_i = 0`}
        />
        <p className="text-sm leading-relaxed">
          All physical parameters and gains being positive, the Routh array gives one necessary and
          sufficient non-oscillatory bound on integral gain:
        </p>
        <KatexMath
          display
          math={String.raw`K_i < K_{i,\text{crit}} = \frac{(c + K_d)(k + K_p)}{m}, \qquad \omega_{\text{crit}} = \sqrt{\frac{k + K_p}{m}}`}
        />
        <p className="text-xs font-code text-[#6E6B63]">
          Current live bound: K_i = {params.ki.toFixed(1)} vs K_i,crit = {kiCrit.toFixed(2)} N/(m·s).
        </p>
      </DeepSection>

      {/* Section 4 */}
      <DeepSection
        badge="5 · Root Locus"
        title="Evans Root Locus Rules for 1 + κ L(s) = 0"
        variant="detail"
      >
        <p className="text-sm leading-relaxed">
          Varying the dimensionless scalar <KatexMath math="\kappa \in [0, \infty)" /> in{' '}
          <KatexMath math="1 + \kappa L(s) = 0" /> traces closed-loop pole migration across the
          complex plane:
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#6E6B63]">
          <li>
            <strong className="text-[#1A1A1A]">Endpoints:</strong> Three branches start at open-loop
            poles (<KatexMath math="0" /> and the roots of <KatexMath math="m s^2 + c s + k = 0" />)
            at <KatexMath math="\kappa = 0" />; two terminate at the PID zeros{' '}
            <KatexMath math="K_d s^2 + K_p s + K_i = 0" /> while the excess branch (<KatexMath math="n - m = 1" />)
            diverges along the negative real axis (<KatexMath math="180^\circ" /> asymptote).
          </li>
          <li>
            <strong className="text-[#1A1A1A]">Breakaway points:</strong> Real-axis roots satisfy{' '}
            <KatexMath math="\frac{d\kappa}{ds} = 0" />, governing where conjugate branches coalesce
            or split.
          </li>
          <li>
            <strong className="text-[#1A1A1A]">Left-half-plane zeros:</strong> Adding{' '}
            <KatexMath math="K_d > 0" /> pulls complex zeros into the LHP, bending unstable root
            locus branches leftward to stabilize high-gain loops.
          </li>
        </ul>
      </DeepSection>

      {/* Section 5 */}
      <DeepSection
        badge="6 · Anti-Windup"
        title="Actuator Saturation & Conditional Integration"
        variant="detail"
      >
        <p className="text-sm leading-relaxed">
          Physical actuators enforce amplitude limits{' '}
          <KatexMath math="|u(t)| \le u_{\max}" />. During large setpoint steps while the actuator is
          clamped, a standard integrator continues accumulating tracking error (<KatexMath math="z(t)" />{' '}
          grows monotonically), delaying desaturation and producing large overshoot once the mass
          nears <KatexMath math="r" />. Conditional integration pauses integrator accumulation
          whenever <KatexMath math="u_{\text{raw}} \neq \operatorname{sat}(u_{\text{raw}})" /> and{' '}
          <KatexMath math="e \cdot u_{\text{raw}} > 0" />.
        </p>
      </DeepSection>

      {/* References & Foundations */}
      <section className="min-w-0 overflow-x-clip rounded-xl border border-[#D8D5CC] bg-white p-4 sm:p-5 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-code text-[11px] font-semibold uppercase tracking-wider text-[#3B6E8C]">
              Signal-Flow Architecture
            </span>
            <h2 className="font-exam text-xl font-semibold text-[#1A1A1A]">
              Live Closed-Loop &amp; Integrator Block Diagrams
            </h2>
          </div>
          <Link
            to="/theory/block-diagrams-signal-flow"
            className="text-xs font-medium text-[#3B6E8C] underline underline-offset-2"
          >
            Block Diagram Rules →
          </Link>
        </div>
        <PidMsdBlockDiagramSvg
          m={params.m}
          k={params.k}
          c={params.c}
          kp={params.kp}
          ki={params.ki}
          kd={params.kd}
          uMax={params.uMax}
          antiWindup={params.antiWindup}
        />
        <div className="pt-1 space-y-1.5">
          <div className="text-xs font-medium text-[#6E6B63]">
            All-integrator realization of the underlying second-order plant{' '}
            <KatexMath math="m\ddot{x} + c\dot{x} + kx = u" />:
          </div>
          <OdeToIntegratorDiagramSvg />
        </div>
      </section>

      <section className="rounded-xl border border-[#D8D5CC] bg-white p-5 space-y-3">
        <h2 className="font-exam text-base font-semibold text-[#1A1A1A]">
          General Theory Foundations Used by System 02
        </h2>
        <div className="flex flex-wrap gap-2">
          {[
            { label: '05 · Block Diagrams & Mason', to: '/theory/block-diagrams-signal-flow' },
            { label: '06 · Second-Order Transients', to: '/theory/second-order-transients' },
            { label: '07 · System Type & PID Control', to: '/theory/feedback-type-pid' },
            { label: '08 · Routh–Hurwitz Criterion', to: '/theory/routh-hurwitz' },
            { label: '09 · Evans Root Locus', to: '/theory/root-locus' },
            { label: '11 · Nyquist & M-Circles', to: '/theory/nyquist-margins' },
          ].map((f) => (
            <Link
              key={f.to}
              to={f.to}
              className="rounded border border-[#D8D5CC] bg-[#F8F7F2] px-3 py-1.5 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A]"
            >
              {f.label} →
            </Link>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#D8D5CC] bg-[#EFECE4]/60 p-4 text-xs text-[#6E6B63]">
        <div>
          <span className="font-semibold text-[#1A1A1A]">Standard References:</span> Ogata,{' '}
          <em>Modern Control Engineering</em>; Nise, <em>Control Systems Engineering</em>; Åström &amp;
          Murray, <em>Feedback Systems</em>.
        </div>
        <div className="flex gap-2">
          <Link
            to={`/systems/pid-msd/lab?${qs}`}
            className="rounded bg-[#1A1A1A] px-3 py-1.5 font-medium text-white hover:bg-[#333]"
          >
            Open Lab →
          </Link>
          <Link
            to={`/systems/pid-msd/problems?${qs}`}
            className="rounded border border-[#D8D5CC] bg-white px-3 py-1.5 font-medium text-[#1A1A1A] hover:border-[#1A1A1A]"
          >
            Problems (6) →
          </Link>
        </div>
      </div>
    </div>
  );
}
