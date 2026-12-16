import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DeepSection } from '../components/DeepSection';
import { KatexMath } from '../components/KatexMath';
import { useParamsQueryString, useSystemStore } from '../store/useSystemStore';

export function TheoryPage() {
  const [expandAll, setExpandAll] = useState<boolean | undefined>(undefined);

  const m1 = useSystemStore((s) => s.m1);
  const m2 = useSystemStore((s) => s.m2);
  const k1 = useSystemStore((s) => s.k1);
  const k2 = useSystemStore((s) => s.k2);
  const c1 = useSystemStore((s) => s.c1);
  const c2 = useSystemStore((s) => s.c2);
  const applyPreset = useSystemStore((s) => s.applyPreset);
  const qs = useParamsQueryString();

  // Live evaluated state-space matrix entries for the current sliders
  const a21 = -((k1 + k2) / m1);
  const a22 = -((c1 + c2) / m1);
  const a23 = k2 / m1;
  const a24 = c2 / m1;
  const a41 = k2 / m2;
  const a42 = c2 / m2;
  const a43 = -k2 / m2;
  const a44 = -c2 / m2;
  const b2 = 1 / m1;

  const wAnti = Math.sqrt(k2 / m2);

  const numericMatrixTex = String.raw`
    \mathbf{A} = \begin{bmatrix}
      0 & 1 & 0 & 0 \\
      ${a21.toFixed(2)} & ${a22.toFixed(2)} & ${a23.toFixed(2)} & ${a24.toFixed(2)} \\
      0 & 0 & 0 & 1 \\
      ${a41.toFixed(2)} & ${a42.toFixed(2)} & ${a43.toFixed(2)} & ${a44.toFixed(2)}
    \end{bmatrix}, \quad
    \mathbf{B} = \begin{bmatrix} 0 \\ ${b2.toFixed(3)} \\ 0 \\ 0 \end{bmatrix}
  `;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#D8D5CC] pb-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#6E6B63]">
            First-Principles Derivation · System 01
          </p>
          <h1 className="font-exam text-2xl font-semibold text-[#1A1A1A] sm:text-3xl">
            2-DOF Coupled Mass-Spring-Damper Theory
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setExpandAll((prev) => !(prev ?? true))}
            className="rounded-md border border-[#D8D5CC] bg-white px-3 py-1.5 font-medium text-[#1A1A1A] hover:border-[#1A1A1A] cursor-pointer"
          >
            {expandAll === false ? 'Expand All' : expandAll === true ? 'Collapse All' : 'Toggle All'}
          </button>
          <Link
            to={`/systems/coupled-msd/lab?${qs}`}
            className="rounded-md border border-[#D8D5CC] bg-white px-3 py-1.5 font-medium text-[#1A1A1A] hover:border-[#1A1A1A]"
          >
            Open in /lab →
          </Link>
        </div>
      </div>

      {/* Active parameter ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D8D5CC] bg-[#EFECE4]/65 px-4 py-2.5 text-xs">
        <span className="text-[#6E6B63]">Live parameter binding:</span>
        <div className="flex flex-wrap gap-3 font-code text-[#1A1A1A] tabular-nums">
          <span>m₁={m1.toFixed(2)}</span>
          <span>m₂={m2.toFixed(2)}</span>
          <span>k₁={k1.toFixed(2)}</span>
          <span>k₂={k2.toFixed(2)}</span>
          <span>c₁={c1.toFixed(2)}</span>
          <span>c₂={c2.toFixed(2)}</span>
        </div>
      </div>

      <div className="space-y-4">
        <DeepSection
          badge="1 · Model"
          title="Physical Model & Generalized Coordinates"
          variant="model"
          open={expandAll ?? true}
        >
          <p>
            Two rigid masses <KatexMath math="m_1" /> and <KatexMath math="m_2" /> translate along a
            frictionless horizontal guide rail. Mass <KatexMath math="m_1" /> is tethered to a fixed
            left wall by linear spring <KatexMath math="k_1" /> and viscous damper{' '}
            <KatexMath math="c_1" />, while spring <KatexMath math="k_2" /> and damper{' '}
            <KatexMath math="c_2" /> couple <KatexMath math="m_1" /> to <KatexMath math="m_2" />.
          </p>
          <p>
            Let <KatexMath math="q(t) = [x_1(t),\; x_2(t)]^T" /> denote horizontal displacements from
            each block&apos;s static equilibrium position, and let <KatexMath math="u(t)" /> be the
            external actuation force applied directly to <KatexMath math="m_1" />.
          </p>
        </DeepSection>

        <DeepSection
          badge="2 · Lagrangian"
          title="Lagrangian, Rayleigh Dissipation & Equations of Motion"
          variant="lagrangian"
          open={expandAll}
        >
          <p>The kinetic energy <KatexMath math="T" />, elastic potential energy <KatexMath math="V" />, and Rayleigh dissipation function <KatexMath math="\mathcal{F}" /> are:</p>
          <KatexMath
            display
            math={String.raw`T = \frac{1}{2}m_1\dot{x}_1^2 + \frac{1}{2}m_2\dot{x}_2^2, \qquad V = \frac{1}{2}k_1 x_1^2 + \frac{1}{2}k_2(x_2 - x_1)^2`}
          />
          <KatexMath
            display
            math={String.raw`\mathcal{F} = \frac{1}{2}c_1\dot{x}_1^2 + \frac{1}{2}c_2(\dot{x}_2 - \dot{x}_1)^2`}
          />
          <p>
            Applying the forced Euler–Lagrange equations{' '}
            <KatexMath math="\frac{d}{dt}\frac{\partial \mathcal{L}}{\partial \dot{q}_i} - \frac{\partial \mathcal{L}}{\partial q_i} + \frac{\partial \mathcal{F}}{\partial \dot{q}_i} = Q_i" />{' '}
            with <KatexMath math="\mathcal{L} = T - V" /> yields the coupled second-order ODEs solved
            by the Rust RK4 integrator:
          </p>
          <KatexMath
            display
            math={String.raw`m_1\ddot{x}_1 + (c_1 + c_2)\dot{x}_1 - c_2\dot{x}_2 + (k_1 + k_2)x_1 - k_2 x_2 = u(t)`}
          />
          <KatexMath
            display
            math={String.raw`m_2\ddot{x}_2 - c_2\dot{x}_1 + c_2\dot{x}_2 - k_2 x_1 + k_2 x_2 = 0`}
          />
        </DeepSection>

        <DeepSection
          badge="3 · State-Space"
          title="State-Space Linearization & Live Numerical Matrices"
          variant="statespace"
          open={expandAll}
        >
          <p>
            Selecting the 4D state vector{' '}
            <KatexMath math="\mathbf{x} = [x_1,\; \dot{x}_1,\; x_2,\; \dot{x}_2]^T" /> transforms the
            coupled second-order system into first-order form{' '}
            <KatexMath math="\dot{\mathbf{x}} = \mathbf{A}\mathbf{x} + \mathbf{B}u" />:
          </p>
          <KatexMath
            display
            math={String.raw`\mathbf{A} = \begin{bmatrix} 0 & 1 & 0 & 0 \\ -\frac{k_1+k_2}{m_1} & -\frac{c_1+c_2}{m_1} & \frac{k_2}{m_1} & \frac{c_2}{m_1} \\ 0 & 0 & 0 & 1 \\ \frac{k_2}{m_2} & \frac{c_2}{m_2} & -\frac{k_2}{m_2} & -\frac{c_2}{m_2} \end{bmatrix}, \quad \mathbf{B} = \begin{bmatrix} 0 \\ \frac{1}{m_1} \\ 0 \\ 0 \end{bmatrix}`}
          />
          <p className="text-sm text-[#6E6B63]">
            Evaluated at your active slider parameters:
          </p>
          <KatexMath display math={numericMatrixTex} />
        </DeepSection>

        <DeepSection
          badge="4 · Transfer Functions"
          title="Transfer Functions, Resonance & Anti-Resonance"
          variant="tf"
          open={expandAll}
        >
          <p>
            Taking the Laplace transform with zero initial conditions gives the plant transfer
            functions for collocated (<KatexMath math="y = x_1" />) and non-collocated (
            <KatexMath math="y = x_2" />) sensor placement:
          </p>
          <KatexMath
            display
            math={String.raw`G_1(s) = \frac{X_1(s)}{U(s)} = \frac{m_2 s^2 + c_2 s + k_2}{\Delta(s)}, \qquad G_2(s) = \frac{X_2(s)}{U(s)} = \frac{c_2 s + k_2}{\Delta(s)}`}
          />
          <p>
            Here{' '}
            <KatexMath math="\Delta(s) = \det(s\mathbf{I} - \mathbf{A})" /> is the 4th-order
            characteristic polynomial. For collocated sensing <KatexMath math="G_1(s)" />, the
            numerator <KatexMath math="m_2 s^2 + c_2 s + k_2" /> creates a pair of complex
            transmission zeros near{' '}
            <KatexMath math={`\\omega_z = \\sqrt{k_2 / m_2} = ${wAnti.toFixed(3)}\\text{ rad/s}`} />.
            Driving <KatexMath math="m_1" /> harmonically at <KatexMath math="\omega_z" />{' '}
            causes the secondary block <KatexMath math="m_2" /> to oscillate out of phase and exert
            an equal-and-opposite reaction force that holds <KatexMath math="m_1" /> nearly
            stationary — the classic <strong>tuned mass damper (anti-resonance)</strong> effect.
          </p>

          <div className="pt-2">
            <Link
              to={`/systems/coupled-msd/lab?m1=${m1}&m2=${m2}&k1=${k1}&k2=${k2}&c1=0.15&c2=0.02&drive=sine&amp=3&w=${wAnti.toFixed(3)}`}
              onClick={() =>
                applyPreset({
                  id: 'anti-theory',
                  label: 'Anti-Resonance',
                  description: '',
                  params: {
                    m1,
                    m2,
                    k1,
                    k2,
                    c1: 0.15,
                    c2: 0.02,
                    forcingMode: 'sine',
                    forcingAmp: 3.0,
                    forcingFreq: Number(wAnti.toFixed(3)),
                  },
                  initialState: [0, 0, 0, 0],
                })
              }
              className="inline-flex items-center gap-2 rounded-md bg-[#4A7C59] px-3.5 py-2 font-ui text-xs font-semibold text-white hover:bg-[#3B6447] transition-colors"
            >
              Launch Anti-Resonance Experiment at ω_z = {wAnti.toFixed(2)} rad/s →
            </Link>
          </div>
        </DeepSection>
      </div>
    </div>
  );
}
