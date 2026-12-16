import { DeepSection } from '../components/DeepSection';
import { KatexMath } from '../components/KatexMath';
import type { TheoryModule } from './theoryTypes';

export const PILLAR_3_MODULES: TheoryModule[] = [
  {
    id: 'routh-hurwitz',
    number: '08',
    pillar: 'stability',
    title: 'Routh–Hurwitz Stability Criterion & Singular Rows',
    summary:
      'Determines exact right-half-plane root counts from polynomial coefficients without factoring roots, including epsilon perturbation and auxiliary jω polynomials.',
    readingMin: 6,
    usedInSystems: [
      { id: 'coupled-msd', label: '01 · Coupled MSD', to: '/systems/coupled-msd/problems' },
      { id: 'pid-msd', label: '02 · PID MSD', to: '/systems/pid-msd/model' },
    ],
    examples: [
      {
        label: 'System 02: Marginal Stability at Ki = 132',
        description: 'Auxiliary quadratic equation places conjugate poles on the imaginary axis.',
        to: '/systems/pid-msd/controls?m=1&k=12&c=0.4&kp=18&ki=132&kd=4&r=1',
      },
      {
        label: 'System 01 Problem 08: 4th-Order Routh Array',
        description: 'Open-loop stability array and undamped s³ row-of-zeros analysis.',
        to: '/systems/coupled-msd/controls?m1=1.5&m2=1&k1=12&k2=6&c1=0.35&c2=0.25',
      },
    ],
    renderContent: () => (
      <div className="space-y-4">
        <p className="text-sm leading-relaxed">
          For a real closed-loop characteristic polynomial{' '}
          <KatexMath math="\Delta(s) = a_n s^n + a_{n-1} s^{n-1} + \cdots + a_1 s + a_0 = 0" />{' '}
          with <KatexMath math="a_n > 0" />, asymptotic stability requires every root to satisfy{' '}
          <KatexMath math="\mathrm{Re}(s) < 0" />. A necessary condition is that every coefficient{' '}
          <KatexMath math="a_k > 0" /> be strictly positive and present. The{' '}
          <strong>Routh–Hurwitz array</strong> supplies both necessary and sufficient conditions by
          testing sign changes down the first column.
        </p>

        <KatexMath
          display
          math={String.raw`\begin{array}{c|ccc}
          s^n & a_n & a_{n-2} & a_{n-4} \\
          s^{n-1} & a_{n-1} & a_{n-3} & a_{n-5} \\ \hline
          s^{n-2} & b_1 & b_2 & b_3 \\
          s^{n-3} & c_1 & c_2 & c_3
          \end{array}, \qquad
          b_1 = \frac{a_{n-1}a_{n-2} - a_n a_{n-3}}{a_{n-1}}`}
        />

        <DeepSection
          badge="Theorem"
          title="First-Column Sign Changes & Third/Fourth-Order Formulae"
          variant="math"
        >
          <p className="text-sm leading-relaxed">
            Provided no entry in column 1 vanishes prematurely, the number of poles in the open right
            half-plane (<KatexMath math="\mathrm{Re}(s) > 0" />) equals the number of sign changes
            in column 1 of the completed table.
          </p>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#6E6B63]">
            <li>
              <strong className="text-[#1A1A1A]">Third-order PID criterion:</strong> For{' '}
              <KatexMath math="a_3 s^3 + a_2 s^2 + a_1 s + a_0 = 0" /> with <KatexMath math="a_i > 0" />,
              necessary and sufficient stability is <KatexMath math="a_2 a_1 > a_3 a_0" />.
            </li>
            <li>
              <strong className="text-[#1A1A1A]">Fourth-order system criterion:</strong> For{' '}
              <KatexMath math="a_4 s^4 + a_3 s^3 + a_2 s^2 + a_1 s + a_0 = 0" /> with{' '}
              <KatexMath math="a_i > 0" />, stability requires <KatexMath math="a_3 a_2 > a_4 a_1" />{' '}
              and <KatexMath math="a_3 a_2 a_1 - a_4 a_1^2 - a_3^2 a_0 > 0" />.
            </li>
          </ul>
        </DeepSection>

        <DeepSection
          badge="Singular Cases"
          title="Case 1 (Single Zero Pivot) & Case 2 (Entire Row of Zeros)"
          variant="detail"
        >
          <ol className="list-decimal space-y-2 pl-5 text-sm text-[#6E6B63]">
            <li>
              <strong className="text-[#1A1A1A]">Case 1 (Zero in column 1, non-zero tail):</strong>{' '}
              Replace the zero pivot by <KatexMath math="\epsilon > 0" />, complete the table as a
              function of <KatexMath math="\epsilon" />, and inspect first-column signs as{' '}
              <KatexMath math="\epsilon \to 0^+" />. Sign changes reveal RHP roots.
            </li>
            <li>
              <strong className="text-[#1A1A1A]">Case 2 (Entire row vanishes):</strong> Indicates
              roots symmetric about the origin (such as pure imaginary pairs{' '}
              <KatexMath math="\pm j\omega" />). Form the even <strong>auxiliary polynomial</strong>{' '}
              <KatexMath math="A(s)" /> from the row immediately above the zero row, differentiate{' '}
              <KatexMath math="\frac{dA}{ds}" />, use its coefficients to replace the zero row, and
              solve <KatexMath math="A(s) = 0" /> directly for the symmetric roots.
            </li>
          </ol>
        </DeepSection>
      </div>
    ),
  },
  {
    id: 'root-locus',
    number: '09',
    pillar: 'stability',
    title: 'Evans Root Locus Method & Design Rules',
    summary:
      'Traces closed-loop pole trajectories of 1 + κ L(s) = 0 as loop gain κ varies from 0 to ∞ via magnitude and angle conditions.',
    readingMin: 7,
    usedInSystems: [
      { id: 'pid-msd', label: '02 · PID MSD', to: '/systems/pid-msd/controls' },
    ],
    examples: [
      {
        label: 'System 02: PID Breakaway & Zero Attraction',
        description: 'Interactive Root Locus plotting 3 closed-loop branches from OL poles toward PID zeros.',
        to: '/systems/pid-msd/controls?m=1&k=12&c=0.4&kp=18&ki=30&kd=4&r=1',
      },
      {
        label: 'Problem 04: Pure Integral s(s+1)(s+5) Breakaway',
        description: 'Real-axis breakaway at σ = -0.472 and centroid σₐ = -2.0.',
        to: '/systems/pid-msd/controls?m=1&k=5&c=6&kp=0&ki=1.13&kd=0&r=1',
      },
    ],
    renderContent: () => (
      <div className="space-y-4">
        <p className="text-sm leading-relaxed">
          A point <KatexMath math="s \in \mathbb{C}" /> belongs to the closed-loop{' '}
          <strong>Root Locus</strong> of <KatexMath math="1 + \kappa L(s) = 0" /> for{' '}
          <KatexMath math="\kappa \ge 0" /> if and only if <KatexMath math="\kappa L(s) = -1" />.
          Separating magnitude and argument produces two scalar equations:
        </p>

        <KatexMath
          display
          math={String.raw`|L(s)| = \frac{1}{\kappa}, \qquad
          \angle L(s) = \sum_{i=1}^{m}\angle(s - z_i) - \sum_{j=1}^{n}\angle(s - p_j) = (2\ell + 1)\cdot 180^\circ\quad (\ell \in \mathbb{Z})`}
        />

        <DeepSection
          badge="Construction Rules"
          title="Seven Classical Evans Sketching Rules"
          variant="detail"
        >
          <ol className="list-decimal space-y-1.5 pl-5 text-sm text-[#6E6B63]">
            <li>
              <strong className="text-[#1A1A1A]">Symmetry &amp; endpoints:</strong> Branches are
              symmetric about the real axis, begin at open-loop poles <KatexMath math="p_j" /> at{' '}
              <KatexMath math="\kappa = 0" />, and terminate at finite zeros <KatexMath math="z_i" />{' '}
              (<KatexMath math="m" /> branches) or infinity (<KatexMath math="n - m" /> branches) as{' '}
              <KatexMath math="\kappa \to \infty" />.
            </li>
            <li>
              <strong className="text-[#1A1A1A]">Real-axis rule:</strong> A point on the real axis
              lies on the locus (<KatexMath math="\kappa > 0" />) iff an odd total count of finite
              real poles and zeros lies strictly to its right.
            </li>
            <li>
              <strong className="text-[#1A1A1A]">Asymptotes:</strong> Excess{' '}
              <KatexMath math="q = n - m" /> branches approach straight asymptotes centered at{' '}
              <KatexMath math="\sigma_a" /> with angles <KatexMath math="\theta_\ell" />:
              <KatexMath
                display
                math={String.raw`\sigma_a = \frac{\sum_{j=1}^n p_j - \sum_{i=1}^m z_i}{n - m}, \qquad
                \theta_\ell = \frac{(2\ell + 1)180^\circ}{n - m}\quad (\ell = 0, \dots, q-1)`}
              />
            </li>
            <li>
              <strong className="text-[#1A1A1A]">Breakaway &amp; break-in:</strong> Multi-root points
              along segments satisfy <KatexMath math="\frac{d}{ds}\big(1/L(s)\big) = 0" />.
            </li>
            <li>
              <strong className="text-[#1A1A1A]">Departure &amp; arrival angles:</strong> Evaluated by
              summing angles from all remaining poles and zeros at an infinitesimal offset from a
              complex pole or zero using <KatexMath math="\angle L(s) = \pm 180^\circ" />.
            </li>
          </ol>
        </DeepSection>

        <DeepSection
          badge="Compensation"
          title="Effect of Left-Half-Plane Zeros on Asymptote Centroid"
          variant="math"
        >
          <p className="text-sm leading-relaxed">
            Subtracting negative zeros <KatexMath math="z_i < 0" /> in{' '}
            <KatexMath math="\sigma_a" /> shifts the asymptote centroid left whenever{' '}
            <KatexMath math="|z_i|" /> is placed near the origin, while decreasing excess pole-zero
            degree <KatexMath math="n - m" /> rotates high-gain asymptotes away from the right
            half-plane (for PID on a 2nd-order plant, <KatexMath math="n - m = 3 - 2 = 1" />, leaving
            a single asymptote along <KatexMath math="180^\circ" />).
          </p>
        </DeepSection>
      </div>
    ),
  },
];
