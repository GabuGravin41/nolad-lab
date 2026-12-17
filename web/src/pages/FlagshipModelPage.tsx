import { Link } from 'react-router-dom';
import {
  DeepPlaceKeeper,
  DeepSection,
  DepthControls,
} from '../components/DeepSection';
import { KatexMath } from '../components/KatexMath';
import { useFlagshipQueryString, useFlagshipStore } from '../store/useFlagshipStore';

const COORDS = [
  { sym: 'z(t)', unit: 'm', body: 'Rigid beam vertical heave relative to equilibrium' },
  { sym: '\\beta(t)', unit: 'rad', body: 'Rigid beam pitch angle about mid-span' },
  { sym: '\\varphi(t)', unit: 'rad', body: 'Overhead suspension lateral sway angle' },
  { sym: 'x(t)', unit: 'm', body: 'Disk center translation along inclined beam' },
  { sym: '\\psi(t)', unit: 'rad', body: 'Disk spin rotation (eccentric marker radius e)' },
  { sym: 'y(t)', unit: 'm', body: 'Primary block m₃ translation along beam' },
  { sym: 'u(t)', unit: 'm', body: 'Upper block m₄ vertical deflection relative to m₃' },
  { sym: 'w(t)', unit: 'm', body: 'Hanging pulley mass m₅ vertical displacement' },
  { sym: '\\theta_6(t)', unit: 'rad', body: 'Constrained flywheel gear angle θ₆ = x/R₆ (ω₆ = dθ₆/dt)' },
  { sym: '\\theta_7(t)', unit: 'rad', body: 'Upper underside link angle' },
  { sym: '\\theta_8(t)', unit: 'rad', body: 'Lower pendulum bob link angle' },
  { sym: 's(t)', unit: 'm', body: 'Sliding spring-collar position along upper link l₁' },
];

export function FlagshipModelPage() {
  const params = useFlagshipStore((s) => s.params);
  const qs = useFlagshipQueryString();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <DeepPlaceKeeper />

      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#D8D5CC] pb-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#6E6B63]">
            System 03 · Specific Model &amp; Equations
          </p>
          <h1 className="font-exam text-2xl font-semibold text-[#1A1A1A] sm:text-3xl">
            12-DOF Coupled Exam Mechanism (Problem 7)
          </h1>
          <p className="mt-1 text-sm text-[#6E6B63]">
            Multi-body Euler–Lagrange formulation combining rigid beam heave-pitch-sway, eccentric
            disk dynamics, rack-and-pinion mechanical inerter coupling with shaft torque
            actuation, pulley-cable coupling, guided vertical absorber stops, and a telescoping
            double pendulum.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <DepthControls />
          <Link
            to={`/systems/flagship-12dof/problems?${qs}`}
            className="rounded-md bg-[#1A1A1A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#333]"
          >
            Problems (4) →
          </Link>
        </div>
      </div>

      {/* Live Parameter Ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D8D5CC] bg-[#EFECE4]/65 px-4 py-2.5 text-xs">
        <span className="font-medium text-[#6E6B63]">Active engine configuration:</span>
        <div className="flex flex-wrap gap-3 font-code text-[#1A1A1A]">
          <span>g={params.gravity.toFixed(2)} m/s²</span>
          <span>k_scale={params.stiffnessScale.toFixed(2)}×</span>
          <span>J₆={params.j6.toFixed(2)} kg·m²</span>
          <span>N₁/N₂={params.gearRatio.toFixed(2)}</span>
          <span>friction={params.ignoreFriction ? 'OFF (conservative)' : `damping=${params.dampingScale.toFixed(2)}`}</span>
        </div>
      </div>

      {/* 12 Coordinates */}
      <section className="min-w-0 overflow-x-clip rounded-xl border border-[#D8D5CC] bg-white p-4 sm:p-6 space-y-4 shadow-2xs">
        <h2 className="font-exam text-lg font-semibold text-[#1A1A1A]">
          1. Generalized Coordinate Vector (12 Exam Coordinates · 11 Independent DOFs)
        </h2>
        <KatexMath
          display
          math={String.raw`\mathbf{q}(t) = \big[\,z,\ \beta,\ \varphi,\ x,\ \psi,\ y,\ u,\ w,\ \theta_6,\ \theta_7,\ \theta_8,\ s\,\big]^T \in \mathbb{R}^{12}`}
        />
        <p className="text-sm leading-relaxed text-[#6E6B63]">
          Under exact no-slip tooth meshing between the disk rack (<KatexMath math="x" />), pinion
          (<KatexMath math="N_2 = 10" />, <KatexMath math="r_p = 0.16\text{ m}" />), and flywheel
          gear (<KatexMath math="N_1" />, <KatexMath math="R_6 = r_p N_1/N_2" />), the shaft angles
          satisfy <KatexMath math="\theta_p = x/r_p" /> and <KatexMath math="\theta_6 = x/R_6" />.
          The live solver therefore integrates 11 independent second-order coordinates while carrying
          tracked gear state <KatexMath math="(\theta_6, \omega_6)" /> inside the 24-element state
          vector.
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 text-xs">
          {COORDS.map((c) => (
            <div key={c.sym} className="rounded border border-[#EFECE4] bg-[#F8F7F2] px-3 py-2">
              <div className="flex items-center justify-between font-code">
                <KatexMath math={c.sym} />
                <span className="text-[#6E6B63]">{c.unit}</span>
              </div>
              <div className="mt-1 text-[11px] text-[#6E6B63]">{c.body}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Kinetic Energy */}
      <DeepSection
        badge="2 · Kinetic Energy"
        title="Full Multi-Body Kinetic Energy T(q, q̇)"
        variant="lagrangian"
        defaultOpen
      >
        <p className="text-sm leading-relaxed">
          Summing translational, rotational, eccentric parallel-axis, reflected gear-mesh, and
          telescoping double-pendulum contributions yields the positive-definite quadratic form:
        </p>
        <KatexMath
          display
          math={String.raw`\begin{aligned}
            T =\ &\tfrac{1}{2}M_z \dot{z}^2 + \tfrac{1}{2}m_4(\dot{z}+\dot{u})^2 + \tfrac{1}{2}I_b \dot{\beta}^2 + \tfrac{1}{2}M_\Sigma l_0^2 \dot{\varphi}^2 \\
            &+ \tfrac{1}{2}m_2\dot{x}^2 + \tfrac{1}{2}\!\left(\tfrac{1}{2}m_2 R^2 + m_2 e^2\right)\!\dot{\psi}^2 + m_2 e\,\dot{x}\dot{\psi}\cos\psi \\
            &+ \tfrac{1}{2}(m_3 + m_4)\dot{y}^2 + \tfrac{1}{2}m_5\dot{w}^2 + \tfrac{1}{2}\!\left(J_6 + J_p\frac{N_1^2}{N_2^2}\right)\!\omega_6^2 \\
            &+ \tfrac{1}{2}m_9\big(\dot{s}^2 + s^2\dot{\theta}_7^2\big) + \tfrac{1}{2}m_8\Big(l_1^2\dot{\theta}_7^2 + l_2^2\dot{\theta}_8^2 + 2l_1 l_2\dot{\theta}_7\dot{\theta}_8\cos(\theta_7 - \theta_8)\Big)
          \end{aligned}`}
        />
      </DeepSection>

      {/* Potential Energy, Rack-Pinion Inerter & Constraints */}
      <DeepSection
        badge="3 · Potential Energy & Inerter"
        title="Elastic Strut, Cable, Rigid Rack-Pinion Inerter & Gravitational Potential V(q)"
        variant="math"
      >
        <KatexMath
          display
          math={String.raw`\begin{aligned}
            V =\ &\tfrac{1}{2}k_L\!\left(z - \tfrac{L}{2}\beta\right)^2 + \tfrac{1}{2}k_R\!\left(z + \tfrac{L}{2}\beta\right)^2 + \tfrac{1}{2}k_\varphi \varphi^2 \\
            &+ \tfrac{1}{2}k_1 x^2 + \tfrac{1}{2}k_2(y - x)^2 + \tfrac{1}{2}k_3 u^2 + \tfrac{1}{2}k_{\text{cable}}\!\left(w - y - \tfrac{L}{2}\beta\right)^2 + \tfrac{1}{2}k_4 w^2 \\
            &+ \tfrac{1}{2}k_5(s - s_0)^2 + \tfrac{1}{2}k_{\text{hinge}}(\theta_7 - \beta)^2 + V_{\text{grav}}(\mathbf{q})
          \end{aligned}`}
        />
        <p className="text-sm leading-relaxed">
          Disk <KatexMath math="m_2" /> links through the beam slot to a horizontal toothed rack
          engaging the pinion (<KatexMath math="J_p" />, <KatexMath math="N_2 = 10" />, pitch
          radius <KatexMath math="r_p = 0.16\text{ m}" />) and flywheel gear (<KatexMath math="J_6" />,{' '}
          <KatexMath math="N_1" /> teeth, pitch radius <KatexMath math="R_6 = r_p(N_1/N_2)" />,
          equal to <KatexMath math="0.24\text{ m}" /> at <KatexMath math="15:10" />). Rigid zero-slip
          meshing imposes <KatexMath math="\theta_p(t) = x(t)/r_p" /> and{' '}
          <KatexMath math="\theta_6(t) = x(t)/R_6" /> with angular speed ratio{' '}
          <KatexMath math="\omega_6/\omega_p = N_2/N_1" /> and torque mechanical advantage{' '}
          <KatexMath math="N_1/N_2" />. Referred to linear translation <KatexMath math="x" />, the
          gear train acts as a mechanical inerter with reflected rotational inertia{' '}
          <KatexMath math="J_{\text{eq}} = J_6 + J_p(N_1/N_2)^2" />, effective linear inertance{' '}
          <KatexMath math="b_{\text{eff}} = J_{\text{eq}} / R_6^2" /> added to <KatexMath math="m_2" />,
          and generalized shaft torque force <KatexMath math="Q_{x,\text{gear}} = \tau_6(t)/R_6" />.
        </p>
        <p className="text-sm leading-relaxed">
          When friction is active (<code className="font-code text-xs">ignoreFriction = false</code>),
          rim-to-beam rolling traction enters via Rayleigh dissipation{' '}
          <KatexMath math="\mathcal{F}_{\text{roll}} = \tfrac{1}{2}c_{\text{roll}}(\dot{x} - R\dot{\psi})^2" />{' '}
          alongside strut, dashpot, gear-bearing, and hinge damping. On every substep, the integrator
          enforces beam-track bounds (<KatexMath math="-0.45\text{ m} \le x \le 0.42\text{ m}" />,{' '}
          <KatexMath math="-0.35\text{ m} \le y \le 0.48\text{ m}" />), non-interpenetration between
          disk <KatexMath math="m_2" /> and block <KatexMath math="m_3" /> (
          <KatexMath math="y - x \ge -0.56\text{ m}" />), vertical guide-post stops on{' '}
          <KatexMath math="m_4" /> (<KatexMath math="-0.45\text{ m} \le u \le 0.42\text{ m}" />), and
          pulley-mass travel bounds on <KatexMath math="m_5" /> (
          <KatexMath math="-0.42\text{ m} \le w \le 0.42\text{ m}" />), with unit elastic restitution
          when friction is disabled.
        </p>
        <p className="text-sm leading-relaxed">
          Euler–Lagrange equations are integrated numerically in Rust via fixed-substep 4th-order
          Runge–Kutta (<code className="font-code text-xs">substeps ≥ 6</code>,{' '}
          <code className="font-code text-xs">h ≤ 0.002 s</code>), solving exact{' '}
          <KatexMath math="2\times 2" /> block-coupled inertia inverses for <KatexMath math="(z, u)" />,{' '}
          <KatexMath math="(x, \psi)" />, and <KatexMath math="(\theta_7, \theta_8)" /> on every
          substep.
        </p>
      </DeepSection>

      {/* Foundations & Nav */}
      <section className="min-w-0 rounded-xl border border-[#D8D5CC] bg-white p-4 sm:p-5 space-y-3">
        <h2 className="font-exam text-base font-semibold text-[#1A1A1A]">
          General Theory Foundations Used by System 03
        </h2>
        <div className="flex flex-wrap gap-2">
          {[
            { label: '01 · Euler–Lagrange', to: '/theory/lagrangian-mechanics' },
            { label: '02 · State-Space Matrices', to: '/theory/state-space-linearization' },
            { label: '03 · Normal Modes & Caughey', to: '/theory/normal-modes-damping' },
            { label: '05 · Block Diagrams & Mason', to: '/theory/block-diagrams-signal-flow' },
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
    </div>
  );
}
