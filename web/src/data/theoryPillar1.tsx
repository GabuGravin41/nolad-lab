import { DeepSection } from '../components/DeepSection';
import { KatexMath } from '../components/KatexMath';
import type { TheoryModule } from './theoryTypes';

export const PILLAR_1_MODULES: TheoryModule[] = [
  {
    id: 'lagrangian-mechanics',
    number: '01',
    pillar: 'mechanics',
    title: 'Generalized Coordinates & Euler–Lagrange Equations',
    summary:
      'Formulates equations of motion from scalar kinetic energy T, potential energy V, and Rayleigh dissipation F instead of free-body reaction vectors.',
    readingMin: 6,
    usedInSystems: [
      { id: 'coupled-msd', label: '01 · Coupled MSD', to: '/systems/coupled-msd/model' },
      { id: 'pid-msd', label: '02 · PID MSD', to: '/systems/pid-msd/model' },
      { id: 'flagship-12dof', label: '03 · 12-DOF Flagship', to: '/systems/flagship-12dof/model' },
    ],
    examples: [
      {
        label: 'System 01: Coupled 2-DOF Energy Exchange',
        description: 'Undamped normal-mode exchange showing conservation of total T + V.',
        to: '/systems/coupled-msd/lab?m1=5&m2=0.2&k1=19.2&k2=0.8&c1=0.02&c2=0.005',
      },
      {
        label: 'System 03 (Flagship): 12-DOF Problem 7 Mechanism',
        description: 'Full 12-coordinate multi-body Lagrangian simulation in frictionless mode.',
        to: '/systems/flagship-12dof/lab?g=9.81&kscale=1.00&dscale=0.35&fric=0',
      },
    ],
    renderContent: () => (
      <div className="space-y-4">
        <p className="text-sm leading-relaxed">
          A rigid mechanical assembly with <KatexMath math="N" /> holonomic configuration variables
          uses a minimal vector of independent <strong>generalized coordinates</strong>{' '}
          <KatexMath math="\mathbf{q} = [q_1, q_2, \dots, q_N]^T \in \mathbb{R}^N" /> (displacements
          in <KatexMath math="\mathrm{m}" /> or rotations in <KatexMath math="\mathrm{rad}" />).
          Minimal coordinates eliminate unknown ideal reaction forces at sliding guides, pins, and
          rolling contacts automatically through Hamilton&apos;s stationary-action principle.
        </p>

        <KatexMath
          display
          math={String.raw`\mathcal{L}(\mathbf{q}, \dot{\mathbf{q}}) = T(\mathbf{q}, \dot{\mathbf{q}}) - V(\mathbf{q})`}
        />

        <p className="text-sm leading-relaxed">
          Here <KatexMath math="\mathcal{L}" /> denotes the scalar Lagrangian (<KatexMath math="\mathrm{J}" />),{' '}
          <KatexMath math="T" /> is total kinetic energy of all translating and rotating rigid
          bodies, and <KatexMath math="V" /> is conservative gravitational and elastic potential
          energy. Linear viscous dashpots <KatexMath math="c_j" /> enter via the{' '}
          <strong>Rayleigh dissipation function</strong> <KatexMath math="\mathcal{F}" /> (<KatexMath math="\mathrm{W}" />),
          and non-conservative actuator forces produce generalized inputs <KatexMath math="Q_i" />{' '}
          determined by virtual work <KatexMath math="\delta W = \sum_i Q_i\,\delta q_i" />:
        </p>

        <KatexMath
          display
          math={String.raw`\frac{d}{dt}\!\left(\frac{\partial \mathcal{L}}{\partial \dot{q}_i}\right) - \frac{\partial \mathcal{L}}{\partial q_i} + \frac{\partial \mathcal{F}}{\partial \dot{q}_i} = Q_i, \qquad i = 1, \dots, N`}
        />

        <DeepSection
          badge="Derivation"
          title="Matrix Assembly for Small-Amplitude Linear Systems"
          variant="lagrangian"
        >
          <p className="text-sm leading-relaxed">
            Around a static equilibrium <KatexMath math="\mathbf{q} = \mathbf{0}" />, quadratic
            expansions take the symmetric matrix form:
          </p>
          <KatexMath
            display
            math={String.raw`T = \frac{1}{2}\dot{\mathbf{q}}^T \mathbf{M}\dot{\mathbf{q}}, \qquad
            V = \frac{1}{2}\mathbf{q}^T \mathbf{K}\mathbf{q}, \qquad
            \mathcal{F} = \frac{1}{2}\dot{\mathbf{q}}^T \mathbf{C}\dot{\mathbf{q}}`}
          />
          <p className="text-sm leading-relaxed">
            Taking partial derivatives with respect to <KatexMath math="\dot{\mathbf{q}}" /> and{' '}
            <KatexMath math="\mathbf{q}" /> yields <KatexMath math="\partial T/\partial \dot{\mathbf{q}} = \mathbf{M}\dot{\mathbf{q}}" />,{' '}
            <KatexMath math="\partial V/\partial \mathbf{q} = \mathbf{K}\mathbf{q}" />, and{' '}
            <KatexMath math="\partial \mathcal{F}/\partial \dot{\mathbf{q}} = \mathbf{C}\dot{\mathbf{q}}" />.
            Substituting into Euler–Lagrange gives the coupled second-order system:
          </p>
          <KatexMath
            display
            math={String.raw`\mathbf{M}\ddot{\mathbf{q}} + \mathbf{C}\dot{\mathbf{q}} + \mathbf{K}\mathbf{q} = \mathbf{B}_u \mathbf{u}(t)`}
          />
          <p className="text-xs text-[#6E6B63]">
            Because <KatexMath math="T \ge 0" /> is strictly positive for non-zero motion, the inertia
            matrix <KatexMath math="\mathbf{M} = \mathbf{M}^T \succ 0" /> is symmetric positive
            definite and therefore invertible everywhere.
          </p>
        </DeepSection>

        <DeepSection
          badge="Kinetic Terms"
          title="Moving Anchors, Rolling Contacts & Gear Reflection"
          variant="math"
        >
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#6E6B63]">
            <li>
              <strong className="text-[#1A1A1A]">Coupled body velocities:</strong> When body{' '}
              <KatexMath math="m_2" /> slides along or pivots from a moving frame <KatexMath math="q_1" />,{' '}
              <KatexMath math="T_2 = \tfrac{1}{2}m_2 \|\mathbf{v}_2(\mathbf{q}, \dot{\mathbf{q}})\|^2" />{' '}
              produces off-diagonal inertia entries (<KatexMath math="M_{12} \neq 0" />) and
              configuration-dependent Coriolis/centripetal accelerations automatically.
            </li>
            <li>
              <strong className="text-[#1A1A1A]">Reflected rotational inertia:</strong> A gear mesh
              of ratio <KatexMath math="\omega_p / \omega_6 = N_1 / N_2" /> satisfies{' '}
              <KatexMath math="T_{\text{gear}} = \tfrac{1}{2}\big[J_6 + J_p(N_1/N_2)^2\big]\omega_6^2" />,
              reflecting secondary rotor inertia by the square of the gear ratio.
            </li>
          </ul>
        </DeepSection>
      </div>
    ),
  },
  {
    id: 'state-space-linearization',
    number: '02',
    pillar: 'mechanics',
    title: 'State-Space Form & Jacobian Linearization',
    summary:
      'Converts arbitrary nth-order coupled nonlinear ODEs into first-order matrix form dx/dt = Ax + Bu and bridges time-domain matrices to G(s).',
    readingMin: 6,
    usedInSystems: [
      { id: 'coupled-msd', label: '01 · Coupled MSD', to: '/systems/coupled-msd/model' },
      { id: 'pid-msd', label: '02 · PID MSD', to: '/systems/pid-msd/model' },
    ],
    examples: [
      {
        label: 'System 01: Live Numerical (A, B) & Poles',
        description: 'Inspect state matrices updated live from physical sliders.',
        to: '/systems/coupled-msd/controls?m1=1.5&m2=1&k1=10&k2=8&c1=0.35&c2=0.2',
      },
    ],
    renderContent: () => (
      <div className="space-y-4">
        <p className="text-sm leading-relaxed">
          An <KatexMath math="N" />-DOF mechanical system governed by second-order ODEs requires{' '}
          <KatexMath math="n = 2N" /> initial conditions <KatexMath math="(\mathbf{q}(0), \dot{\mathbf{q}}(0))" />{' '}
          to specify future evolution uniquely. Defining the <strong>state vector</strong>{' '}
          <KatexMath math="\mathbf{x}(t) \in \mathbb{R}^n" /> reduces high-order dynamics to a
          coupled first-order vector differential equation suited to fixed-step RK4 integration and
          eigenvalue analysis:
        </p>

        <KatexMath
          display
          math={String.raw`\dot{\mathbf{x}}(t) = \mathbf{f}\big(\mathbf{x}(t), \mathbf{u}(t)\big), \qquad \mathbf{y}(t) = \mathbf{h}\big(\mathbf{x}(t), \mathbf{u}(t)\big)`}
        />

        <DeepSection
          badge="Linearization"
          title="Jacobian Linearization & Block Companion Form"
          variant="statespace"
        >
          <p className="text-sm leading-relaxed">
            At an equilibrium pair <KatexMath math="(\mathbf{x}_e, \mathbf{u}_e)" /> satisfying{' '}
            <KatexMath math="\mathbf{f}(\mathbf{x}_e, \mathbf{u}_e) = \mathbf{0}" />, first-order
            Taylor expansion in perturbations <KatexMath math="\delta \mathbf{x} = \mathbf{x} - \mathbf{x}_e" />{' '}
            and <KatexMath math="\delta \mathbf{u} = \mathbf{u} - \mathbf{u}_e" /> yields the LTI
            matrices <KatexMath math="(\mathbf{A}, \mathbf{B}, \mathbf{C}, \mathbf{D})" />:
          </p>
          <KatexMath
            display
            math={String.raw`\mathbf{A} = \left.\frac{\partial \mathbf{f}}{\partial \mathbf{x}}\right|_{(\mathbf{x}_e, \mathbf{u}_e)}, \qquad
            \mathbf{B} = \left.\frac{\partial \mathbf{f}}{\partial \mathbf{u}}\right|_{(\mathbf{x}_e, \mathbf{u}_e)}, \qquad
            \mathbf{C} = \left.\frac{\partial \mathbf{h}}{\partial \mathbf{x}}\right|_{(\mathbf{x}_e, \mathbf{u}_e)}, \qquad
            \mathbf{D} = \left.\frac{\partial \mathbf{h}}{\partial \mathbf{u}}\right|_{(\mathbf{x}_e, \mathbf{u}_e)}`}
          />
          <p className="text-sm leading-relaxed">
            For the linear matrix mechanical model{' '}
            <KatexMath math="\mathbf{M}\ddot{\mathbf{q}} + \mathbf{C}_d\dot{\mathbf{q}} + \mathbf{K}\mathbf{q} = \mathbf{B}_u \mathbf{u}" />{' '}
            with state <KatexMath math="\mathbf{x} = [\mathbf{q}^T, \dot{\mathbf{q}}^T]^T" />:
          </p>
          <KatexMath
            display
            math={String.raw`\mathbf{A} = \begin{bmatrix} \mathbf{0} & \mathbf{I} \\ -\mathbf{M}^{-1}\mathbf{K} & -\mathbf{M}^{-1}\mathbf{C}_d \end{bmatrix}, \qquad
            \mathbf{B} = \begin{bmatrix} \mathbf{0} \\ \mathbf{M}^{-1}\mathbf{B}_u \end{bmatrix}`}
          />
        </DeepSection>

        <DeepSection
          badge="Resolvents"
          title="Solution Trajectory & Conversion to G(s)"
          variant="math"
        >
          <p className="text-sm leading-relaxed">
            Using the matrix exponential <KatexMath math="e^{\mathbf{A}t}" />, the closed-form
            solution from initial state <KatexMath math="\mathbf{x}(0)" /> is:
          </p>
          <KatexMath
            display
            math={String.raw`\mathbf{x}(t) = e^{\mathbf{A}t}\mathbf{x}(0) + \int_0^t e^{\mathbf{A}(t-\tau)}\mathbf{B}\,\mathbf{u}(\tau)\,d\tau`}
          />
          <p className="text-sm leading-relaxed">
            Taking the Laplace transform with <KatexMath math="\mathbf{x}(0) = \mathbf{0}" /> yields{' '}
            <KatexMath math="s\mathbf{X}(s) = \mathbf{A}\mathbf{X}(s) + \mathbf{B}\mathbf{U}(s)" />,
            from which the transfer matrix follows directly:
          </p>
          <KatexMath
            display
            math={String.raw`\mathbf{G}(s) = \mathbf{C}(s\mathbf{I} - \mathbf{A})^{-1}\mathbf{B} + \mathbf{D} = \frac{\mathbf{C}\,\mathrm{adj}(s\mathbf{I} - \mathbf{A})\mathbf{B}}{\det(s\mathbf{I} - \mathbf{A})} + \mathbf{D}`}
          />
        </DeepSection>
      </div>
    ),
  },
  {
    id: 'normal-modes-damping',
    number: '03',
    pillar: 'mechanics',
    title: 'Normal Modes, Orthogonality & Damping Structure',
    summary:
      'Establishes real standing modes via the generalized eigenproblem, energy beating, and Caughey commutativity separating classical from complex modes.',
    readingMin: 7,
    usedInSystems: [
      { id: 'coupled-msd', label: '01 · Coupled MSD', to: '/systems/coupled-msd/model' },
    ],
    examples: [
      {
        label: 'Problem 02: Golden-Ratio Normal Modes',
        description: 'Equal unit masses and springs producing ω₁ = (√5−1)/2 and ω₂ = (√5+1)/2.',
        to: '/systems/coupled-msd/lab?m1=1&m2=1&k1=1&k2=1&c1=0&c2=0',
      },
      {
        label: 'Problem 10: Non-Proportional Complex Modes',
        description: 'Localized damping violating [M⁻¹C, M⁻¹K] = 0 introduces inter-mass phase lag.',
        to: '/systems/coupled-msd/lab?m1=1&m2=1&k1=10&k2=5&c1=2&c2=0.1',
      },
    ],
    renderContent: () => (
      <div className="space-y-4">
        <p className="text-sm leading-relaxed">
          An undamped linear system <KatexMath math="\mathbf{M}\ddot{\mathbf{q}} + \mathbf{K}\mathbf{q} = \mathbf{0}" />{' '}
          admits synchronous harmonic solutions{' '}
          <KatexMath math="\mathbf{q}(t) = \boldsymbol{\phi}\,e^{j\omega t}" /> where every
          coordinate reaches peaks and zero crossings simultaneously. Substituting this ansatz yields
          the generalized eigenvalue problem:
        </p>

        <KatexMath
          display
          math={String.raw`\big(\mathbf{K} - \omega_r^2 \mathbf{M}\big)\boldsymbol{\phi}^{(r)} = \mathbf{0}, \qquad \det(\mathbf{K} - \lambda\mathbf{M}) = 0 \quad (\lambda = \omega^2)`}
        />

        <DeepSection
          badge="Orthogonality"
          title="M- and K-Orthogonality & Modal Decoupling"
          variant="math"
        >
          <p className="text-sm leading-relaxed">
            For symmetric <KatexMath math="\mathbf{M}, \mathbf{K}" /> with distinct eigenvalues{' '}
            <KatexMath math="\omega_r^2 \neq \omega_s^2" />, eigenvectors satisfy exact
            weighted orthogonality:
          </p>
          <KatexMath
            display
            math={String.raw`(\boldsymbol{\phi}^{(r)})^T \mathbf{M}\,\boldsymbol{\phi}^{(s)} = 0, \qquad
            (\boldsymbol{\phi}^{(r)})^T \mathbf{K}\,\boldsymbol{\phi}^{(s)} = 0 \qquad (r \neq s)`}
          />
          <p className="text-sm leading-relaxed">
            Collecting eigenvectors column-wise into the modal matrix{' '}
            <KatexMath math="\boldsymbol{\Phi} = [\boldsymbol{\phi}^{(1)}, \dots, \boldsymbol{\phi}^{(N)}]" />{' '}
            and substituting <KatexMath math="\mathbf{q}(t) = \boldsymbol{\Phi}\boldsymbol{\eta}(t)" />{' '}
            reduces the coupled <KatexMath math="N" />-DOF system into <KatexMath math="N" />{' '}
            independent 1-DOF modal oscillators <KatexMath math="m_{r}\ddot{\eta}_r + k_r\eta_r = \tilde{Q}_r" />.
          </p>
        </DeepSection>

        <DeepSection
          badge="Damping Theory"
          title="Caughey Commutativity & Complex Modes"
          variant="detail"
        >
          <p className="text-sm leading-relaxed">
            The same real modal transformation <KatexMath math="\boldsymbol{\Phi}" /> diagonalizes{' '}
            <KatexMath math="\mathbf{C}" /> simultaneously (classical normal modes) if and only if{' '}
            <KatexMath math="\mathbf{M}^{-1}\mathbf{C}" /> and{' '}
            <KatexMath math="\mathbf{M}^{-1}\mathbf{K}" /> commute (Caughey&apos;s theorem):
          </p>
          <KatexMath
            display
            math={String.raw`\big[\mathbf{M}^{-1}\mathbf{C},\ \mathbf{M}^{-1}\mathbf{K}\big] = \mathbf{M}^{-1}\mathbf{C}\mathbf{M}^{-1}\mathbf{K} - \mathbf{M}^{-1}\mathbf{K}\mathbf{M}^{-1}\mathbf{C} = \mathbf{0}`}
          />
          <p className="text-sm leading-relaxed">
            Rayleigh proportional damping <KatexMath math="\mathbf{C} = \alpha\mathbf{M} + \beta\mathbf{K}" />{' '}
            satisfies this identity identically and gives each mode independent damping ratio{' '}
            <KatexMath math="\zeta_r = \tfrac{1}{2}(\alpha/\omega_r + \beta\omega_r)" />. When
            dampers sit locally on individual absorbers, the commutator is non-zero and eigenvectors of
            the state matrix <KatexMath math="\mathbf{A}" /> become complex, introducing travelling
            phase differences across masses.
          </p>
        </DeepSection>
      </div>
    ),
  },
];
