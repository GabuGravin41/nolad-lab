import { DeepSection } from '../components/DeepSection';
import { KatexMath } from '../components/KatexMath';
import type { TheoryModule } from './theoryTypes';

export const PILLAR_4_MODULES: TheoryModule[] = [
  {
    id: 'bode-frequency-response',
    number: '10',
    pillar: 'frequency-modern',
    title: 'Bode Diagrams, Asymptotes & Anti-Resonance Zeros',
    summary:
      'Constructs semi-log magnitude (dB) and unwrapped phase plots from elementary factors, explaining resonant peaking and collocated zero interlacing.',
    readingMin: 7,
    usedInSystems: [
      { id: 'coupled-msd', label: '01 · Coupled MSD', to: '/systems/coupled-msd/controls' },
      { id: 'pid-msd', label: '02 · PID MSD', to: '/systems/pid-msd/controls' },
    ],
    examples: [
      {
        label: 'System 01: Collocated Anti-Resonance Notch',
        description: 'Output y = x₁ produces a sharp transmission notch at ωz = √(k₂/m₂).',
        to: '/systems/coupled-msd/controls?m1=2&m2=0.5&k1=18&k2=4.5&c1=0.1&c2=0.01&out=0',
      },
      {
        label: 'System 01: Non-Collocated Phase Lag (-360°)',
        description: 'Switching sensor to m₂ removes the notch zero and drops high-frequency phase.',
        to: '/systems/coupled-msd/controls?m1=1.5&m2=1&k1=10&k2=8&c1=0.35&c2=0.2&out=1',
      },
    ],
    renderContent: () => (
      <div className="space-y-4">
        <p className="text-sm leading-relaxed">
          Driving a stable LTI transfer function <KatexMath math="G(s)" /> with a sinusoid{' '}
          <KatexMath math="u(t) = U_0 \sin(\omega t)" /> yields sinusoidal steady state{' '}
          <KatexMath math="y_{\text{ss}}(t) = U_0 |G(j\omega)|\sin\!\big(\omega t + \angle G(j\omega)\big)" />.
          Factoring <KatexMath math="G(j\omega)" /> turns products into sums in decibel magnitude{' '}
          <KatexMath math="20\log_{10}|G(j\omega)|" /> and unwrapped phase{' '}
          <KatexMath math="\arg G(j\omega)" /> against <KatexMath math="\log_{10}\omega" />.
        </p>

        <KatexMath
          display
          math={String.raw`|G(j\omega)|_{\mathrm{dB}} = 20\log_{10}|K| + \sum_i 20\log_{10}|F_i(j\omega)|, \qquad
          \angle G(j\omega) = \sum_i \angle F_i(j\omega)`}
        />

        <DeepSection
          badge="Asymptotic Table"
          title="Standard Elementary Factor Slopes & Corner Frequencies"
          variant="detail"
        >
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#6E6B63]">
            <li>
              <strong className="text-[#1A1A1A]">Origin pole <KatexMath math="1/(j\omega)" />:</strong>{' '}
              Slope <KatexMath math="-20\text{ dB/dec}" /> crossing <KatexMath math="0\text{ dB}" />{' '}
              at <KatexMath math="\omega = 1" />, constant <KatexMath math="-90^\circ" /> phase.
            </li>
            <li>
              <strong className="text-[#1A1A1A]">Simple real pole <KatexMath math="(1 + j\omega/\omega_c)^{-1}" />:</strong>{' '}
              Break at <KatexMath math="\omega = \omega_c" /> (<KatexMath math="-3.01\text{ dB}" />),
              slope changes by <KatexMath math="-20\text{ dB/dec}" />, phase transitions from{' '}
              <KatexMath math="0^\circ" /> to <KatexMath math="-90^\circ" /> centered around{' '}
              <KatexMath math="-45^\circ" /> at <KatexMath math="\omega_c" />.
            </li>
            <li>
              <strong className="text-[#1A1A1A]">Quadratic pole pair:</strong> Break at{' '}
              <KatexMath math="\omega_n" />, high-frequency slope changes by{' '}
              <KatexMath math="-40\text{ dB/dec}" />, phase drops <KatexMath math="-180^\circ" />.
              Resonant magnitude peak <KatexMath math="M_r = \frac{1}{2\zeta\sqrt{1-\zeta^2}}" />{' '}
              appears whenever <KatexMath math="\zeta < 1/\sqrt{2}" />.
            </li>
          </ul>
        </DeepSection>

        <DeepSection
          badge="Structural Physics"
          title="Collocated Zero-Pole Interlacing vs Non-Collocated Phase Lag"
          variant="math"
        >
          <p className="text-sm leading-relaxed">
            In multi-body mechanical structures, applying actuation and sensing at the same mass
            (collocated output) guarantees alternating poles and transmission zeros along the{' '}
            <KatexMath math="j\omega" /> axis (<KatexMath math="\omega_1 < \omega_z < \omega_2" />).
            Every pole pair phase drop (<KatexMath math="-180^\circ" />) is arrested by a zero
            advance (<KatexMath math="+180^\circ" />), trapping phase strictly inside{' '}
            <KatexMath math="(-180^\circ, 0^\circ]" /> and guaranteeing infinite gain margin.
            Non-collocated sensing loses the zero pair, permitting the phase curve to cross{' '}
            <KatexMath math="-180^\circ" /> and restricting proportional stability margin.
          </p>
        </DeepSection>
      </div>
    ),
  },
  {
    id: 'nyquist-margins',
    number: '11',
    pillar: 'frequency-modern',
    title: 'Nyquist Stability Criterion, Margins & M-Circles',
    summary:
      'Maps Cauchy argument-principle encirclements of (-1, 0) to closed-loop RHP roots, defining Gain Margin, Phase Margin, and constant-M contours.',
    readingMin: 7,
    usedInSystems: [
      { id: 'coupled-msd', label: '01 · Coupled MSD', to: '/systems/coupled-msd/controls' },
      { id: 'pid-msd', label: '02 · PID MSD', to: '/systems/pid-msd/controls' },
    ],
    examples: [
      {
        label: 'System 01 Non-Collocated: Phase Crossover & K_crit',
        description: 'Inspect G₂(jω) crossing the negative real axis at -1/7.577 with GM = 17.59 dB.',
        to: '/systems/coupled-msd/controls?m1=1.5&m2=1&k1=10&k2=8&c1=0.35&c2=0.2&out=1&gain=1',
      },
      {
        label: 'System 02: Critical Encirclement at Ki = 132',
        description: 'Open-loop L(jω) passes directly through (-1, 0) at ω = 5.477 rad/s.',
        to: '/systems/pid-msd/controls?m=1&k=12&c=0.4&kp=18&ki=132&kd=4&r=1',
      },
    ],
    renderContent: () => (
      <div className="space-y-4">
        <p className="text-sm leading-relaxed">
          Let <KatexMath math="F(s) = 1 + L(s)" /> be evaluated along the clockwise right-half-plane
          Nyquist D-contour <KatexMath math="\Gamma_s" /> (taking small semicircular detours into the
          RHP around any open-loop poles on the <KatexMath math="j\omega" /> axis). By Cauchy&apos;s
          Argument Principle:
        </p>

        <KatexMath
          display
          math={String.raw`Z = N + P`}
        />

        <p className="text-sm leading-relaxed">
          Here <KatexMath math="P" /> is the number of open-loop poles of <KatexMath math="L(s)" />{' '}
          inside <KatexMath math="\Gamma_s" />, <KatexMath math="N" /> is the net count of clockwise
          encirclements of the critical point <KatexMath math="(-1, 0)" /> by the image curve{' '}
          <KatexMath math="L(\Gamma_s)" />, and <KatexMath math="Z" /> is the count of unstable
          closed-loop RHP poles. Closed-loop stability requires <KatexMath math="Z = 0" />, i.e.{' '}
          <KatexMath math="N = -P" /> counter-clockwise encirclements.
        </p>

        <DeepSection
          badge="Robustness"
          title="Gain Margin, Phase Margin & M-Circle Contours"
          variant="detail"
        >
          <KatexMath
            display
            math={String.raw`\mathrm{GM} = \frac{1}{|L(j\omega_{pc})|} \quad \big(\angle L(j\omega_{pc}) = -180^\circ\big), \qquad
            \mathrm{PM} = 180^\circ + \angle L(j\omega_{gc}) \quad \big(|L(j\omega_{gc})| = 1\big)`}
          />
          <p className="text-sm leading-relaxed">
            Closed-loop magnitude contours <KatexMath math="\left|\frac{L(j\omega)}{1 + L(j\omega)}\right| = M" />{' '}
            form circles in the <KatexMath math="L" />-plane (vertical line{' '}
            <KatexMath math="\mathrm{Re}(L) = -\tfrac{1}{2}" /> at <KatexMath math="M = 1" />, and
            circles centered at <KatexMath math="-\frac{M^2}{M^2-1} + j0" /> with radius{' '}
            <KatexMath math="\frac{M}{|M^2-1|}" /> for <KatexMath math="M \neq 1" />). The largest{' '}
            <KatexMath math="M" />-circle tangent to <KatexMath math="L(j\omega)" /> gives the
            closed-loop resonant peak <KatexMath math="M_r = \|T\|_\infty" /> directly from the
            open-loop Nyquist chart.
          </p>
        </DeepSection>
      </div>
    ),
  },
  {
    id: 'controllability-observability',
    number: '12',
    pillar: 'frequency-modern',
    title: 'Kalman Controllability, Observability & Structural Rank Loss',
    summary:
      'Establishes rank criteria for arbitrary pole placement and state estimation, linking actuator/sensor placement directly to subspace reachability.',
    readingMin: 7,
    usedInSystems: [
      { id: 'coupled-msd', label: '01 · Coupled MSD', to: '/systems/coupled-msd/problems' },
    ],
    examples: [
      {
        label: 'System 01 Problem 09: Controllability Determinant & Broken Spring',
        description: 'Demonstrates det(C) = k₂²/(m₁⁴ m₂²) and rank collapse to 3 when k₂ = 0.',
        to: '/systems/coupled-msd/problems',
      },
    ],
    renderContent: () => (
      <div className="space-y-4">
        <p className="text-sm leading-relaxed">
          Consider the single-input, single-output LTI system{' '}
          <KatexMath math="\dot{\mathbf{x}} = \mathbf{A}\mathbf{x} + \mathbf{B}u" />,{' '}
          <KatexMath math="y = \mathbf{C}\mathbf{x}" /> with <KatexMath math="\mathbf{x} \in \mathbb{R}^n" />.
          The pair <KatexMath math="(\mathbf{A}, \mathbf{B})" /> is <strong>completely controllable</strong>{' '}
          (any initial state can be steered to any target state in finite time) iff the{' '}
          <KatexMath math="n \times n" /> Kalman controllability matrix has full rank:
        </p>

        <KatexMath
          display
          math={String.raw`\mathcal{C} = \big[\,\mathbf{B},\ \mathbf{A}\mathbf{B},\ \mathbf{A}^2\mathbf{B},\ \dots,\ \mathbf{A}^{n-1}\mathbf{B}\,\big], \qquad
          \operatorname{rank}(\mathcal{C}) = n`}
        />

        <p className="text-sm leading-relaxed">
          Dually, the pair <KatexMath math="(\mathbf{A}, \mathbf{C})" /> is{' '}
          <strong>completely observable</strong> (any initial state <KatexMath math="\mathbf{x}(0)" />{' '}
          can be reconstructed uniquely from finite output measurements <KatexMath math="y(t)" />) iff
          the observability matrix satisfies:
        </p>

        <KatexMath
          display
          math={String.raw`\mathcal{O} = \begin{bmatrix} \mathbf{C} \\ \mathbf{C}\mathbf{A} \\ \vdots \\ \mathbf{C}\mathbf{A}^{n-1} \end{bmatrix}, \qquad
          \operatorname{rank}(\mathcal{O}) = n`}
        />

        <DeepSection
          badge="PBH Test"
          title="Popov–Belevitch–Hautus Test, Invariants & Pole Placement"
          variant="statespace"
        >
          <p className="text-sm leading-relaxed">
            By the PBH eigenvector test, an eigenvalue <KatexMath math="\lambda" /> of{' '}
            <KatexMath math="\mathbf{A}" /> is uncontrollable iff there exists a left eigenvector{' '}
            <KatexMath math="\mathbf{w}^T \mathbf{A} = \lambda \mathbf{w}^T" /> (<KatexMath math="\mathbf{w} \neq \mathbf{0}" />)
            orthogonal to actuation (<KatexMath math="\mathbf{w}^T \mathbf{B} = 0" />). Equivalently:
          </p>
          <KatexMath
            display
            math={String.raw`\operatorname{rank}\!\big[\,\lambda \mathbf{I} - \mathbf{A} \ \ \mathbf{B}\,\big] = n \quad \forall \lambda \in \mathbb{C}`}
          />
          <p className="text-sm leading-relaxed">
            Whenever <KatexMath math="\operatorname{rank}(\mathcal{C}) = n" />, full state
            feedback <KatexMath math="u = -\mathbf{K}_{\mathrm{sf}}\mathbf{x}" /> assigns all{' '}
            <KatexMath math="n" /> closed-loop eigenvalues of <KatexMath math="\mathbf{A} - \mathbf{B}\mathbf{K}_{\mathrm{sf}}" />{' '}
            to arbitrary symmetric locations via Ackermann&apos;s formula. Uncontrollable modes
            correspond to physical invariants (or pole-zero cancellations in <KatexMath math="G(s)" />)
            that no input <KatexMath math="u(t)" /> can alter.
          </p>
        </DeepSection>
      </div>
    ),
  },
];
