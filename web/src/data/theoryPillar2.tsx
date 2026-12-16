import {
  ControlPipelineFlowchartSvg,
  GenericFeedbackDiagramSvg,
  OdeToIntegratorDiagramSvg,
} from '../components/BlockDiagramSvg';
import { DeepSection } from '../components/DeepSection';
import { KatexMath } from '../components/KatexMath';
import type { TheoryModule } from './theoryTypes';

export const PILLAR_2_MODULES: TheoryModule[] = [
  {
    id: 'laplace-transfer-functions',
    number: '04',
    pillar: 'time-domain',
    title: 'Laplace Transforms, Poles, Zeros & Steady-State Theorems',
    summary:
      'Transforms linear constant-coefficient ODEs into rational algebraic transfer functions G(s) = Z(s)/P(s), defining BIBO stability and Final Value validity.',
    readingMin: 6,
    usedInSystems: [
      { id: 'coupled-msd', label: '01 · Coupled MSD', to: '/systems/coupled-msd/model' },
      { id: 'pid-msd', label: '02 · PID MSD', to: '/systems/pid-msd/model' },
    ],
    examples: [
      {
        label: 'System 01: Final Value Theorem & DC Gain',
        description: 'Step load of 5 N producing x₁,ss = x₂,ss = u₀ / k₁ independent of coupling k₂.',
        to: '/systems/coupled-msd/controls?m1=1.5&m2=1&k1=10&k2=8&c1=0.35&c2=0.2&gain=5',
      },
    ],
    renderContent: () => (
      <div className="space-y-4">
        <p className="text-sm leading-relaxed">
          The unilateral Laplace transform converts causal time signals <KatexMath math="f(t)" />{' '}
          (<KatexMath math="t \ge 0" />) into functions of complex frequency{' '}
          <KatexMath math="s = \sigma + j\omega \in \mathbb{C}" />, turning time derivatives into
          multiplication by <KatexMath math="s" />:
        </p>

        <KatexMath
          display
          math={String.raw`F(s) = \int_0^\infty f(t)\,e^{-st}\,dt, \qquad
          \mathscr{L}\!\left\{\frac{d^k f}{dt^k}\right\} = s^k F(s) - \sum_{i=0}^{k-1} s^{k-1-i} f^{(i)}(0^-)`}
        />

        <p className="text-sm leading-relaxed">
          Setting all initial conditions to zero, the ratio of transformed output{' '}
          <KatexMath math="Y(s)" /> to transformed input <KatexMath math="U(s)" /> is the{' '}
          <strong>transfer function</strong> <KatexMath math="G(s)" />, factored into finite zeros{' '}
          <KatexMath math="z_i" /> and poles <KatexMath math="p_k" />:
        </p>

        <KatexMath
          display
          math={String.raw`G(s) = \frac{Y(s)}{U(s)} = K\,\frac{\prod_{i=1}^{m}(s - z_i)}{\prod_{k=1}^{n}(s - p_k)}`}
        />

        <DeepSection
          badge="Partial Fractions"
          title="Pole Locations, Time-Domain Residues & BIBO Stability"
          variant="tf"
        >
          <p className="text-sm leading-relaxed">
            For simple poles <KatexMath math="p_k" />, Heaviside expansion expresses the impulse
            response directly:
          </p>
          <KatexMath
            display
            math={String.raw`G(s) = \sum_{k=1}^{n} \frac{r_k}{s - p_k} \iff g(t) = \sum_{k=1}^{n} r_k e^{\sigma_k t} e^{j\omega_k t}, \qquad r_k = \lim_{s \to p_k} (s - p_k)G(s)`}
          />
          <p className="text-sm leading-relaxed">
            Each pole&apos;s real part <KatexMath math="\sigma_k = \mathrm{Re}(p_k)" /> governs
            exponential growth (<KatexMath math="\sigma_k > 0" />) or decay (<KatexMath math="\sigma_k < 0" />).
            An LTI system is bounded-input bounded-output (BIBO) stable if and only if every pole
            satisfies <KatexMath math="\mathrm{Re}(p_k) < 0" />.
          </p>
        </DeepSection>

        <DeepSection
          badge="Limit Theorem"
          title="Final Value Theorem & DC Gain Conditions"
          variant="math"
        >
          <p className="text-sm leading-relaxed">
            Provided all poles of <KatexMath math="sY(s)" /> lie strictly in the open left
            half-plane <KatexMath math="\mathrm{Re}(s) < 0" /> (meaning <KatexMath math="Y(s)" /> has
            no imaginary-axis poles other than at most one simple pole at the origin):
          </p>
          <KatexMath
            display
            math={String.raw`\lim_{t \to \infty} y(t) = \lim_{s \to 0} s\,Y(s)`}
          />
          <p className="text-sm leading-relaxed">
            Applying a unit step <KatexMath math="U(s) = 1/s" /> to a stable plant gives steady-state
            output <KatexMath math="y_{\text{ss}} = G(0)" />, the system&apos;s DC gain. If{' '}
            <KatexMath math="G(s)" /> has undamped <KatexMath math="\pm j\omega" /> poles or RHP
            poles, <KatexMath math="\lim_{s\to 0} sY(s)" /> exists algebraically but yields a false
            value because <KatexMath math="y(t)" /> never converges.
          </p>
        </DeepSection>
      </div>
    ),
  },
  {
    id: 'block-diagrams-signal-flow',
    number: '05',
    pillar: 'time-domain',
    title: 'From Differential Equations to Block Diagrams & Mason Gain',
    summary:
      'Connects physical mechanisms through ODEs, integrator block diagrams, feedback reduction rules, and Mason Gain Formula.',
    readingMin: 8,
    usedInSystems: [
      { id: 'coupled-msd', label: '01 · Coupled MSD', to: '/systems/coupled-msd/model' },
      { id: 'pid-msd', label: '02 · PID MSD', to: '/systems/pid-msd/model' },
    ],
    examples: [
      {
        label: 'System 01: Coupled Two-Mass Block Diagram',
        description: 'Inspect how mutual spring-damper coupling forms a closed internal feedback loop.',
        to: '/systems/coupled-msd/model',
      },
      {
        label: 'System 02: PID + Derivative-on-Measurement Block Diagram',
        description: 'Inspect inner velocity loop (-Kd s), saturation clamp, and unity outer feedback.',
        to: '/systems/pid-msd/model',
      },
    ],
    renderContent: () => (
      <div className="space-y-4">
        <p className="text-sm leading-relaxed">
          Control analysis connects mechanics to stability diagrams through one ordered pipeline:
          physical observation yields coupled differential equations, Laplace transforms isolate
          integrator and plant blocks, block algebra compresses multi-loop feedback into an overall
          transfer function <KatexMath math="G(s)" />, and frequency or <KatexMath math="s" />-plane
          tools evaluate margins and transient shape.
        </p>

        <ControlPipelineFlowchartSvg />

        <p className="text-sm leading-relaxed">
          Any scalar <KatexMath math="n" />-th order ODE converts mechanically into a block diagram
          by solving for the highest derivative, feeding that acceleration signal through{' '}
          <KatexMath math="n" /> integrators (<KatexMath math="1/s" />), and routing lower-order
          terms back into the input summing junction. For <KatexMath math="m\ddot{x} + c\dot{x} + kx = u(t)" />:
        </p>

        <OdeToIntegratorDiagramSvg />

        <DeepSection
          badge="Reduction Rules"
          title="Cascade, Parallel & Canonical Negative-Feedback Formula"
          variant="detail"
        >
          <GenericFeedbackDiagramSvg />
          <p className="text-sm leading-relaxed">
            For forward controller-plant product <KatexMath math="G(s) = C(s)P(s)" /> and sensor path{' '}
            <KatexMath math="H(s)" /> with negative feedback:
          </p>
          <KatexMath
            display
            math={String.raw`E(s) = R(s) - H(s)Y(s), \qquad Y(s) = G(s)E(s) + P(s)D(s)`}
          />
          <p className="text-sm leading-relaxed">
            Solving for <KatexMath math="Y(s)" /> with <KatexMath math="D(s) = 0" /> yields the
            closed-loop transfer function:
          </p>
          <KatexMath
            display
            math={String.raw`T(s) = \frac{Y(s)}{R(s)} = \frac{G(s)}{1 + G(s)H(s)}`}
          />
          <p className="text-sm text-[#6E6B63]">
            Moving a summing junction past a block <KatexMath math="G" /> scales the shifted branch
            by <KatexMath math="G" /> (when moving upstream) or <KatexMath math="1/G" /> (when moving
            downstream); moving a pickoff node ahead of <KatexMath math="G" /> multiplies by{' '}
            <KatexMath math="G" />.
          </p>
        </DeepSection>

        <DeepSection
          badge="Mason Formula"
          title="Mason's Gain Rule for Coupled Signal-Flow Graphs"
          variant="math"
        >
          <p className="text-sm leading-relaxed">
            When coupled mechanical degrees of freedom (such as <KatexMath math="m_1" /> and{' '}
            <KatexMath math="m_2" />) share bidirectional reaction forces, block-moving rules grow
            tedious. Mason&apos;s formula computes the input-output transfer ratio directly from
            forward paths <KatexMath math="P_k" /> and loop gains <KatexMath math="L_j" />:
          </p>
          <KatexMath
            display
            math={String.raw`T(s) = \frac{1}{\Delta}\sum_{k} P_k \Delta_k, \qquad
            \Delta = 1 - \sum_i L_i + \sum_{i < j} L_i L_j^{\text{nt}} - \cdots`}
          />
          <p className="text-sm leading-relaxed">
            Here <KatexMath math="L_i L_j^{\text{nt}}" /> runs over pairs of non-touching loops (no
            shared nodes), and cofactor <KatexMath math="\Delta_k" /> evaluates <KatexMath math="\Delta" />{' '}
            after deleting all loops touching forward path <KatexMath math="P_k" />. For the 2-DOF
            coupled system (<KatexMath math="P_1 = G_{m_1}" /> to <KatexMath math="X_1" />, single
            coupling loop <KatexMath math="L_1 = G_{m_1} G_{\text{cpl}} G_{\text{cpl}}" /> where{' '}
            <KatexMath math="G_{\text{cpl}}" /> is bidirectional), removing the touching loop gives{' '}
            <KatexMath math="\Delta_1 = 1" />, yielding <KatexMath math="G_1(s)" /> without algebraic
            rearrangement.
          </p>
        </DeepSection>
      </div>
    ),
  },
  {
    id: 'second-order-transients',
    number: '06',
    pillar: 'time-domain',
    title: 'Second-Order Prototype & Transient Performance Metrics',
    summary:
      'Relates pole coordinates (-ζωₙ ± jωd) quantitatively to peak time tp, percent overshoot Mp, 10–90% rise time tr, and 2% settling time ts.',
    readingMin: 6,
    usedInSystems: [
      { id: 'coupled-msd', label: '01 · Coupled MSD', to: '/systems/coupled-msd/problems' },
      { id: 'pid-msd', label: '02 · PID MSD', to: '/systems/pid-msd/controls' },
    ],
    examples: [
      {
        label: 'System 01 Problem 07: ζ = 0.25 Step Metrics',
        description: 'Underdamped 1-DOF limit verifying Mp = 44.4% and tp = 0.811 s.',
        to: '/systems/coupled-msd/lab?m1=1&m2=1&k1=16&k2=0&c1=2&c2=0&drive=step&amp=16',
      },
      {
        label: 'System 02 Problem 05: Added Zero Overshoot on Real Triple Poles',
        description: 'PID zero at -Ki/Kp causes overshoot even with ζ = 1 real-axis poles.',
        to: '/systems/pid-msd/controls?m=1&k=12&c=0.4&kp=36&ki=64&kd=11.6&r=1',
      },
    ],
    renderContent: () => (
      <div className="space-y-4">
        <p className="text-sm leading-relaxed">
          The canonical second-order system is parameterized by undamped natural frequency{' '}
          <KatexMath math="\omega_n > 0" /> (<KatexMath math="\mathrm{rad/s}" />) and dimensionless
          damping ratio <KatexMath math="\zeta \ge 0" />:
        </p>

        <KatexMath
          display
          math={String.raw`T(s) = \frac{\omega_n^2}{s^2 + 2\zeta\omega_n s + \omega_n^2}, \qquad
          s_{1,2} = -\zeta\omega_n \pm \omega_n\sqrt{\zeta^2 - 1}`}
        />

        <DeepSection
          badge="Regimes"
          title="Pole Geometry & Underdamped Step Formulas"
          variant="detail"
        >
          <p className="text-sm leading-relaxed">
            For <KatexMath math="0 < \zeta < 1" />, poles sit at distance <KatexMath math="\omega_n" />{' '}
            from the origin at angle <KatexMath math="\theta = \arccos(\zeta)" /> from the negative
            real axis, oscillating at damped frequency <KatexMath math="\omega_d = \omega_n\sqrt{1-\zeta^2}" />.
            Differentiating the unit step response gives exact time-domain specifications:
          </p>
          <KatexMath
            display
            math={String.raw`t_p = \frac{\pi}{\omega_d}, \qquad
            M_p = 100\,\exp\!\left(\frac{-\pi\zeta}{\sqrt{1-\zeta^2}}\right)\%, \qquad
            t_s(2\%) \approx \frac{4}{\zeta\omega_n}`}
          />
          <p className="text-sm leading-relaxed">
            Constant-<KatexMath math="t_s" /> constraints correspond to vertical lines{' '}
            <KatexMath math="\mathrm{Re}(s) \le -4/t_s" />; constant-<KatexMath math="M_p" />{' '}
            constraints correspond to radial cones <KatexMath math="\zeta \ge \zeta_{\min}" />; and
            constant-<KatexMath math="t_p" /> corresponds to horizontal bounds on{' '}
            <KatexMath math="\omega_d" />.
          </p>
        </DeepSection>

        <DeepSection
          badge="Numerator Zeros"
          title="Why Finite Left-Half-Plane Zeros Increase Overshoot"
          variant="math"
        >
          <p className="text-sm leading-relaxed">
            Adding a zero at <KatexMath math="s = -z" /> yields{' '}
            <KatexMath math="T_z(s) = \frac{s/z + 1}{1}\cdot T(s) = T(s) + \frac{1}{z}\,s\,T(s)" />.
            In the time domain this adds <KatexMath math="\frac{1}{z}\frac{dy_0}{dt}" /> to the
            prototype step response <KatexMath math="y_0(t)" />. Whenever <KatexMath math="z" /> lies
            comparable to or smaller in magnitude than <KatexMath math="\zeta\omega_n" />, the added
            derivative term pushes overshoot above the zero-free <KatexMath math="M_p" /> formula—even
            when all closed-loop poles lie on the negative real axis (<KatexMath math="\zeta \ge 1" />).
          </p>
        </DeepSection>
      </div>
    ),
  },
  {
    id: 'feedback-type-pid',
    number: '07',
    pillar: 'time-domain',
    title: 'Feedback Sensitivity, System Type & PID Control',
    summary:
      'Defines open-loop integrator count (System Type 0/1/2), static error constants, derivative-on-measurement bumpless response, and anti-windup.',
    readingMin: 7,
    usedInSystems: [
      { id: 'pid-msd', label: '02 · PID MSD', to: '/systems/pid-msd/model' },
    ],
    examples: [
      {
        label: 'System 02: Type 0 Droop vs Type 1 Zero Step Error',
        description: 'Pure P control (Ki = 0) stops at 0.60 m on a 1.00 m setpoint; Ki > 0 removes droop.',
        to: '/systems/pid-msd/lab?m=1&k=12&c=0.4&kp=18&ki=0&kd=0&r=1',
      },
      {
        label: 'System 02: Saturation & Conditional Anti-Windup',
        description: 'Actuator capped at 22 N demonstrates integrator windup vs clamped integration.',
        to: '/systems/pid-msd/lab?m=1&k=10&c=0.4&kp=18&ki=40&kd=2&r=1.8&umax=22&aw=0',
      },
    ],
    renderContent: () => (
      <div className="space-y-4">
        <p className="text-sm leading-relaxed">
          In a unity-feedback loop with loop transfer <KatexMath math="L(s) = C(s)P(s)" />,
          reference tracking and load-disturbance rejection are governed by the complementary
          sensitivity <KatexMath math="T(s)" /> and sensitivity function <KatexMath math="S(s)" />:
        </p>

        <KatexMath
          display
          math={String.raw`S(s) = \frac{E(s)}{R(s)} = \frac{1}{1 + L(s)}, \qquad
          T(s) = \frac{Y(s)}{R(s)} = \frac{L(s)}{1 + L(s)}, \qquad S(s) + T(s) \equiv 1`}
        />

        <DeepSection
          badge="System Type"
          title="Error Constants Kp, Kv, Ka & Steady-State Error"
          variant="detail"
        >
          <p className="text-sm leading-relaxed">
            Writing <KatexMath math="L(s) = \frac{N(s)}{s^N D_0(s)}" /> (<KatexMath math="D_0(0) \neq 0" />),
            the integer exponent <KatexMath math="N \in \{0, 1, 2, \dots\}" /> counts free open-loop
            poles at <KatexMath math="s = 0" /> and defines the <strong>System Type</strong>. For
            unit step, ramp, and parabolic commands:
          </p>
          <KatexMath
            display
            math={String.raw`K_{\text{pos}} = \lim_{s\to 0} L(s),\quad K_v = \lim_{s\to 0} s L(s),\quad K_a = \lim_{s\to 0} s^2 L(s)`}
          />
          <KatexMath
            display
            math={String.raw`e_{\text{ss,step}} = \frac{1}{1 + K_{\text{pos}}},\qquad e_{\text{ss,ramp}} = \frac{1}{K_v},\qquad e_{\text{ss,para}} = \frac{1}{K_a}`}
          />
          <p className="text-xs text-[#6E6B63]">
            Adding integral action (<KatexMath math="K_i/s" />) raises System Type from 0 to 1, driving
            steady-state step error and constant load-disturbance error identically to zero whenever
            the closed loop remains stable.
          </p>
        </DeepSection>

        <DeepSection
          badge="Practical PID"
          title="Derivative Kick Avoidance & Conditional Integration Anti-Windup"
          variant="math"
        >
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#6E6B63]">
            <li>
              <strong className="text-[#1A1A1A]">Derivative on measurement:</strong> Differentiating{' '}
              <KatexMath math="e = r - y" /> sends an impulse <KatexMath math="K_d \dot{r}" /> into
              the actuator during setpoint steps. Forming{' '}
              <KatexMath math="u_{\text{raw}} = K_p(r - y) + K_i\int e\,dt - K_d\dot{y}" />{' '}
              retains identical closed-loop poles while eliminating derivative step kick.
            </li>
            <li>
              <strong className="text-[#1A1A1A]">Conditional integration:</strong> Under physical
              actuator saturation <KatexMath math="u = \mathrm{clamp}(u_{\text{raw}}, -u_{\max}, u_{\max})" />,
              integrating error while saturated builds excessive integrator state that delays recovery
              and drives large overshoot. Halting integration when{' '}
              <KatexMath math="u_{\text{raw}} \neq u" /> and <KatexMath math="e\cdot u_{\text{raw}} > 0" />{' '}
              prevents windup cleanly.
            </li>
          </ul>
        </DeepSection>
      </div>
    ),
  },
];
