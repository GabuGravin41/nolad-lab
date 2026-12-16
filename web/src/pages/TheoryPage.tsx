import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CoupledMsdBlockDiagramSvg } from '../components/BlockDiagramSvg';
import {
  DeepPlaceKeeper,
  DeepSection,
  DepthControls,
} from '../components/DeepSection';
import { KatexMath } from '../components/KatexMath';
import { initWasm } from '../engine/wasmLoader';
import type { CoupledMsdEngine } from '../wasm-pkg/nolad_engine';
import { useParamsQueryString, useSystemStore } from '../store/useSystemStore';

interface PoleMode {
  re: number;
  im: number;
  wn: number;
  zeta: number;
}

export function TheoryPage() {
  const engineRef = useRef<CoupledMsdEngine | null>(null);
  const [wasmReady, setWasmReady] = useState(false);

  const m1 = useSystemStore((s) => s.m1);
  const m2 = useSystemStore((s) => s.m2);
  const k1 = useSystemStore((s) => s.k1);
  const k2 = useSystemStore((s) => s.k2);
  const c1 = useSystemStore((s) => s.c1);
  const c2 = useSystemStore((s) => s.c2);
  const outputIdx = useSystemStore((s) => s.outputIdx);
  const applyPreset = useSystemStore((s) => s.applyPreset);
  const qs = useParamsQueryString();

  useEffect(() => {
    let cancelled = false;
    let localEngine: CoupledMsdEngine | null = null;

    initWasm()
      .then((mod) => {
        if (cancelled) return;
        const s = useSystemStore.getState();
        localEngine = new mod.CoupledMsdEngine(s.m1, s.m2, s.k1, s.k2, s.c1, s.c2);
        engineRef.current = localEngine;
        setWasmReady(true);
      })
      .catch(() => {
        // Fallback when WASM fails to initialize
      });

    return () => {
      cancelled = true;
      localEngine?.free();
      engineRef.current = null;
    };
  }, []);

  const aTerm = (k1 + k2) / m1 + k2 / m2;
  const bTerm = (k1 * k2) / (m1 * m2);
  const disc = Math.sqrt(Math.max(0, aTerm * aTerm - 4 * bTerm));
  const wMode1 = Math.sqrt(Math.max(0, 0.5 * (aTerm - disc)));
  const wMode2 = Math.sqrt(Math.max(0, 0.5 * (aTerm + disc)));
  const wAnti = Math.sqrt(k2 / m2);

  const livePoles = useMemo<PoleMode[]>(() => {
    const engine = engineRef.current;
    if (!wasmReady || !engine) return [];
    engine.set_params(m1, m2, k1, k2, c1, c2);
    const raw = engine.get_poles();
    const out: PoleMode[] = [];
    for (let i = 0; i < raw.length; i += 2) {
      const re = raw[i];
      const im = raw[i + 1];
      if (im >= -1e-9) {
        const wn = Math.hypot(re, im);
        const zeta = wn > 1e-9 ? -re / wn : 0;
        out.push({ re, im, wn, zeta });
      }
    }
    return out;
  }, [wasmReady, m1, m2, k1, k2, c1, c2]);

  const a21 = -((k1 + k2) / m1);
  const a22 = -((c1 + c2) / m1);
  const a23 = k2 / m1;
  const a24 = c2 / m1;
  const a41 = k2 / m2;
  const a42 = c2 / m2;
  const a43 = -k2 / m2;
  const a44 = -c2 / m2;
  const b2 = 1 / m1;

  const numericMCKTex = String.raw`
    \mathbf{M} = \begin{bmatrix} ${m1.toFixed(2)} & 0 \\ 0 & ${m2.toFixed(2)} \end{bmatrix},\quad
    \mathbf{C} = \begin{bmatrix} ${(c1 + c2).toFixed(2)} & ${(-c2).toFixed(2)} \\ ${(-c2).toFixed(2)} & ${c2.toFixed(2)} \end{bmatrix},\quad
    \mathbf{K} = \begin{bmatrix} ${(k1 + k2).toFixed(2)} & ${(-k2).toFixed(2)} \\ ${(-k2).toFixed(2)} & ${k2.toFixed(2)} \end{bmatrix}
  `;

  const numericMatrixTex = String.raw`
    \mathbf{A} = \begin{bmatrix}
      0 & 1 & 0 & 0 \\
      ${a21.toFixed(2)} & ${a22.toFixed(2)} & ${a23.toFixed(2)} & ${a24.toFixed(2)} \\
      0 & 0 & 0 & 1 \\
      ${a41.toFixed(2)} & ${a42.toFixed(2)} & ${a43.toFixed(2)} & ${a44.toFixed(2)}
    \end{bmatrix}, \quad
    \mathbf{B} = \begin{bmatrix} 0 \\ ${b2.toFixed(3)} \\ 0 \\ 0 \end{bmatrix}
  `;

  const dcGain = 1 / k1;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <DeepPlaceKeeper />

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#D8D5CC] pb-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#6E6B63]">
            System 01 · Specific Model &amp; Equations
          </p>
          <h1 className="font-exam text-2xl font-semibold text-[#1A1A1A] sm:text-3xl">
            Two-degree-of-freedom mass-spring-damper
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <DepthControls />
          <Link
            to={`/systems/coupled-msd/problems?${qs}`}
            className="rounded-md bg-[#1A1A1A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#333] transition-colors"
          >
            Problems (10) →
          </Link>
        </div>
      </div>

      {/* Live Parameter Ribbon */}
      <div className="rounded-lg border border-[#D8D5CC] bg-[#EFECE4]/65 px-4 py-2.5 text-xs space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium text-[#6E6B63]">Active parameters:</span>
          <div className="flex flex-wrap gap-3 font-code text-[#1A1A1A] tabular-nums">
            <span>m₁={m1.toFixed(2)}</span>
            <span>m₂={m2.toFixed(2)}</span>
            <span>k₁={k1.toFixed(2)}</span>
            <span>k₂={k2.toFixed(2)}</span>
            <span>c₁={c1.toFixed(2)}</span>
            <span>c₂={c2.toFixed(2)}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6E6B63]">
          <div className="flex flex-wrap gap-4 font-code tabular-nums">
            <span>Undamped ω₁ = <strong className="text-[#B83A3A]">{wMode1.toFixed(3)} rad/s</strong></span>
            <span>Zero ω_z = <strong className="text-[#4A7C59]">{wAnti.toFixed(3)} rad/s</strong></span>
            <span>Undamped ω₂ = <strong className="text-[#3B6E8C]">{wMode2.toFixed(3)} rad/s</strong></span>
          </div>
          <div className="flex gap-3">
            <Link to={`/systems/coupled-msd/lab?${qs}`} className="underline underline-offset-2 text-[#1A1A1A]">
              Lab
            </Link>
            <Link to={`/systems/coupled-msd/controls?${qs}`} className="underline underline-offset-2 text-[#1A1A1A]">
              Controls
            </Link>
          </div>
        </div>
      </div>

      {/* Overview */}
      <section className="min-w-0 overflow-x-clip rounded-xl border border-[#D8D5CC] bg-white p-4 sm:p-6 space-y-4 shadow-2xs">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-[#EFECE4] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#1A1A1A]">
            Overview
          </span>
          <h2 className="font-exam text-xl font-semibold text-[#1A1A1A]">
            System summary
          </h2>
        </div>

        <div className="font-exam text-[1.03rem] leading-relaxed text-[#1A1A1A] space-y-3">
          <p>
            The model consists of two rigid masses <KatexMath math="m_1" /> and{' '}
            <KatexMath math="m_2" /> constrained to translate on a horizontal axis. Mass{' '}
            <KatexMath math="m_1" /> connects to a fixed wall via spring <KatexMath math="k_1" />{' '}
            and viscous damper <KatexMath math="c_1" />, and connects to <KatexMath math="m_2" />{' '}
            via spring <KatexMath math="k_2" /> and viscous damper <KatexMath math="c_2" />. An
            external force <KatexMath math="u(t)" /> acts on <KatexMath math="m_1" />.
          </p>
          <p>Three linear properties distinguish this system from a single-degree-of-freedom oscillator:</p>
          <ul className="list-disc pl-5 space-y-1.5 text-[0.98rem]">
            <li>
              <strong>Coupled normal modes:</strong> Free motion is a linear combination of two
              modes at natural frequencies <KatexMath math="\omega_1 < \omega_2" />. In the lower
              mode (<KatexMath math="\omega_1" />), the masses move in phase; in the upper mode (
              <KatexMath math="\omega_2" />), they move in opposition.
            </li>
            <li>
              <strong>Collocated anti-resonance:</strong> When <KatexMath math="u(t)" /> is harmonic
              at <KatexMath math="\omega_z = \sqrt{k_2/m_2}" /> with low <KatexMath math="c_2" />,
              the reaction force from <KatexMath math="m_2" /> opposes <KatexMath math="u(t)" />{' '}
              and attenuates <KatexMath math="x_1(t)" /> while <KatexMath math="m_2" /> oscillates.
            </li>
            <li>
              <strong>Sensor placement and phase lag:</strong> Collocated sensing (
              <KatexMath math="y = x_1" />) keeps open-loop phase in{' '}
              <KatexMath math="(-180^\circ, 0^\circ]" /> and retains infinite gain margin.
              Non-collocated sensing (<KatexMath math="y = x_2" />) introduces extra phase lag past{' '}
              <KatexMath math="-180^\circ" />, yielding a finite critical proportional gain{' '}
              <KatexMath math="K_{\text{crit}}" />.
            </li>
          </ul>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-1">
          <div className="rounded-lg border border-[#D8D5CC] bg-[#F8F7F2] p-3 text-xs space-y-1">
            <div className="font-semibold text-[#1A1A1A]">Quarter-car suspension</div>
            <p className="text-[#6E6B63] leading-relaxed">
              Unsprung wheel mass (<KatexMath math="m_1" />) and tire stiffness (<KatexMath math="k_1" />)
              coupled to sprung body (<KatexMath math="m_2" />) through suspension (<KatexMath math="k_2, c_2" />).
            </p>
          </div>
          <div className="rounded-lg border border-[#D8D5CC] bg-[#F8F7F2] p-3 text-xs space-y-1">
            <div className="font-semibold text-[#1A1A1A]">Tuned mass damper</div>
            <p className="text-[#6E6B63] leading-relaxed">
              Auxiliary mass (<KatexMath math="m_2" />) tuned to <KatexMath math="\sqrt{k_2/m_2} \approx \sqrt{k_1/m_1}" />{' '}
              to reduce resonant displacement of a primary structure (<KatexMath math="m_1" />).
            </p>
          </div>
          <div className="rounded-lg border border-[#D8D5CC] bg-[#F8F7F2] p-3 text-xs space-y-1">
            <div className="font-semibold text-[#1A1A1A]">Compliant two-inertia drive</div>
            <p className="text-[#6E6B63] leading-relaxed">
              Actuated inertia (<KatexMath math="m_1" />) driving a load (<KatexMath math="m_2" />)
              across finite shaft compliance (<KatexMath math="k_2, c_2" />).
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-[#D8D5CC] bg-[#EFECE4]/50 p-4 space-y-2">
          <h3 className="font-ui text-xs font-semibold uppercase tracking-wider text-[#1A1A1A]">
            Plotted quantities
          </h3>
          <div className="grid grid-cols-1 gap-2.5 text-xs text-[#6E6B63] sm:grid-cols-2">
            <div>
              <strong className="text-[#1A1A1A]">Time response (Lab):</strong>{' '}
              <span className="text-[#B83A3A] font-medium">x₁(t)</span> and{' '}
              <span className="text-[#3B6E8C] font-medium">x₂(t)</span> in meters, velocities{' '}
              <KatexMath math="v_1, v_2" />, total energy <KatexMath math="E(t)" />, and input{' '}
              <KatexMath math="u(t)" />.
            </div>
            <div>
              <strong className="text-[#1A1A1A]">Bode magnitude (Controls):</strong>{' '}
              <KatexMath math="20\log_{10}|K G(j\omega)|" />. Resonant peaks occur near{' '}
              <KatexMath math="\omega_1" /> and <KatexMath math="\omega_2" />; for{' '}
              <KatexMath math="y = x_1" />, an anti-resonance minimum occurs near{' '}
              <KatexMath math="\omega_z" />.
            </div>
            <div>
              <strong className="text-[#1A1A1A]">Bode phase and Nyquist:</strong>{' '}
              Unwrapped <KatexMath math="\angle G(j\omega)" /> and the locus{' '}
              <KatexMath math="(\operatorname{Re} G, \operatorname{Im} G)" /> relative to{' '}
              <KatexMath math="(-1, 0)" />.
            </div>
            <div>
              <strong className="text-[#1A1A1A]">Pole-zero map:</strong> Eigenvalues{' '}
              <KatexMath math="s = \sigma \pm j\omega_d" /> (crosses) and transmission zeros
              (circles) in the complex <KatexMath math="s" />-plane.
            </div>
          </div>
        </div>

        <DeepSection
          badge="Background"
          title="Dynamic vibration absorbers and frequency-domain stability"
          variant="history"
        >
          <p>
            Hermann Frahm patented the undamped dynamic vibration absorber in 1909 to attenuate
            single-frequency roll oscillations on ships. Adding a secondary mass eliminates motion at
            the tuned frequency <KatexMath math="\sqrt{k_2/m_2}" />, but splits the original
            resonance into two adjacent peaks.
          </p>
          <p>
            In 1928, J. Ormondroyd and J. P. Den Hartog analyzed the damped absorber (<KatexMath math="c_2 > 0" />)
            and showed that all magnitude response curves pass through two fixed frequencies
            independent of <KatexMath math="c_2" />. Equalizing the response height at those two
            points yields a closed-form damping choice that minimizes peak steady-state amplitude
            across frequencies.
          </p>
          <p>
            Harry Nyquist (1932) and Hendrik Bode (1940) established the frequency-domain criteria
            linking open-loop gain and phase of <KatexMath math="G(j\omega)" /> to closed-loop
            pole stability, providing the framework used to compare collocated (<KatexMath math="y = x_1" />)
            and non-collocated (<KatexMath math="y = x_2" />) feedback loops.
          </p>
        </DeepSection>
      </section>

      {/* Section 1: Physical model */}
      <section className="space-y-3">
        <div className="px-1">
          <h2 className="font-exam text-lg font-semibold text-[#1A1A1A]">
            1. Physical model
          </h2>
          <p className="text-sm text-[#6E6B63]">
            Displacements <KatexMath math="x_1(t)" /> and <KatexMath math="x_2(t)" /> are measured
            positive to the right from static equilibrium. The coupling spring <KatexMath math="k_2" />{' '}
            and damper <KatexMath math="c_2" /> depend on the relative displacement{' '}
            <KatexMath math="x_2 - x_1" /> and relative velocity{' '}
            <KatexMath math="\dot{x}_2 - \dot{x}_1" />.
          </p>
        </div>

        <DeepSection
          badge="1 · Model"
          title="Newton–Euler force balance"
          variant="model"
        >
          <p>
            Taking <KatexMath math="x_2 > x_1 > 0" /> and <KatexMath math="\dot{x}_2 > \dot{x}_1 > 0" />:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Mass <KatexMath math="m_1" />:</strong> Spring <KatexMath math="k_1" /> and
              damper <KatexMath math="c_1" /> exert <KatexMath math="-k_1 x_1 - c_1 \dot{x}_1" />.
              The coupling elements exert{' '}
              <KatexMath math="+k_2(x_2 - x_1) + c_2(\dot{x}_2 - \dot{x}_1)" />. The external
              force <KatexMath math="u(t)" /> acts in the positive <KatexMath math="x_1" /> direction.
            </li>
            <li>
              <strong>Mass <KatexMath math="m_2" />:</strong> The coupling elements exert{' '}
              <KatexMath math="-k_2(x_2 - x_1) - c_2(\dot{x}_2 - \dot{x}_1)" />.
            </li>
          </ul>
          <KatexMath
            display
            math={String.raw`m_1 \ddot{x}_1 = -k_1 x_1 - c_1 \dot{x}_1 + k_2(x_2 - x_1) + c_2(\dot{x}_2 - \dot{x}_1) + u(t)`}
          />
          <KatexMath
            display
            math={String.raw`m_2 \ddot{x}_2 = -k_2(x_2 - x_1) - c_2(\dot{x}_2 - \dot{x}_1)`}
          />

          <DeepSection
            badge="Assumptions"
            title="Modeling assumptions and physical stops"
            variant="detail"
          >
            <ul className="list-disc pl-5 space-y-1.5 text-sm">
              <li>
                <strong>Linear stiffness and rigid clearances:</strong> Linear frequency-domain plots
                assume unrestricted Hookean spring forces <KatexMath math="F = kx" />. In the
                time-domain Lab, rigid clearances are enforced at{' '}
                <KatexMath math="x_1 \ge -1.75\text{ m}" />,{' '}
                <KatexMath math="x_2 - x_1 \ge -1.75\text{ m}" />, and{' '}
                <KatexMath math="x_2 \le +2.50\text{ m}" /> with coefficient of restitution{' '}
                <KatexMath math="e = 0.75" /> to prevent block interpenetration.
              </li>
              <li>
                <strong>Viscous damping:</strong> Resistance is proportional to velocity (
                <KatexMath math="c\dot{x}" />). Dry Coulomb friction is omitted.
              </li>
              <li>
                <strong>Lumped parameters:</strong> Spring masses are neglected and{' '}
                <KatexMath math="u(t)" /> is modeled as an ideal force source without actuator
                dynamics.
              </li>
            </ul>
          </DeepSection>
        </DeepSection>
      </section>

      {/* Section 2: Equations of motion */}
      <section className="space-y-3">
        <div className="px-1">
          <h2 className="font-exam text-lg font-semibold text-[#1A1A1A]">
            2. Equations of motion
          </h2>
          <p className="text-sm text-[#6E6B63]">
            The scalar kinetic energy <KatexMath math="T" />, potential energy <KatexMath math="V" />,
            and Rayleigh dissipation function <KatexMath math="\mathcal{F}" /> yield the matrix
            equations <KatexMath math="\mathbf{M}\ddot{\mathbf{q}} + \mathbf{C}\dot{\mathbf{q}} + \mathbf{K}\mathbf{q} = \mathbf{f}" />{' '}
            directly without resolving internal reaction forces.
          </p>
        </div>

        <DeepSection
          badge="2 · Lagrangian"
          title="Euler–Lagrange derivation and M, C, K matrices"
          variant="lagrangian"
        >
          <p>
            With generalized coordinates <KatexMath math="\mathbf{q} = [x_1,\; x_2]^T" />:
          </p>
          <KatexMath
            display
            math={String.raw`T = \frac{1}{2}m_1\dot{x}_1^2 + \frac{1}{2}m_2\dot{x}_2^2, \qquad V = \frac{1}{2}k_1 x_1^2 + \frac{1}{2}k_2(x_2 - x_1)^2`}
          />
          <KatexMath
            display
            math={String.raw`\mathcal{F} = \frac{1}{2}c_1\dot{x}_1^2 + \frac{1}{2}c_2(\dot{x}_2 - \dot{x}_1)^2, \qquad \mathcal{L} = T - V`}
          />
          <p>Applying the Euler–Lagrange equations with Rayleigh dissipation:</p>
          <KatexMath
            display
            math={String.raw`\frac{d}{dt}\!\left(\frac{\partial \mathcal{L}}{\partial \dot{q}_i}\right) - \frac{\partial \mathcal{L}}{\partial q_i} + \frac{\partial \mathcal{F}}{\partial \dot{q}_i} = Q_i`}
          />
          <KatexMath
            display
            math={String.raw`\begin{aligned}
              \frac{\partial \mathcal{L}}{\partial \dot{x}_1} &= m_1\dot{x}_1, &
              -\frac{\partial \mathcal{L}}{\partial x_1} &= (k_1+k_2)x_1 - k_2 x_2, &
              \frac{\partial \mathcal{F}}{\partial \dot{x}_1} &= (c_1+c_2)\dot{x}_1 - c_2\dot{x}_2, &
              Q_1 &= u(t) \\
              \frac{\partial \mathcal{L}}{\partial \dot{x}_2} &= m_2\dot{x}_2, &
              -\frac{\partial \mathcal{L}}{\partial x_2} &= -k_2 x_1 + k_2 x_2, &
              \frac{\partial \mathcal{F}}{\partial \dot{x}_2} &= -c_2\dot{x}_1 + c_2\dot{x}_2, &
              Q_2 &= 0
            \end{aligned}`}
          />
          <p>In matrix form:</p>
          <KatexMath
            display
            math={String.raw`\underbrace{\begin{bmatrix} m_1 & 0 \\ 0 & m_2 \end{bmatrix}}_{\mathbf{M}}
            \begin{bmatrix} \ddot{x}_1 \\ \ddot{x}_2 \end{bmatrix} +
            \underbrace{\begin{bmatrix} c_1+c_2 & -c_2 \\ -c_2 & c_2 \end{bmatrix}}_{\mathbf{C}}
            \begin{bmatrix} \dot{x}_1 \\ \dot{x}_2 \end{bmatrix} +
            \underbrace{\begin{bmatrix} k_1+k_2 & -k_2 \\ -k_2 & k_2 \end{bmatrix}}_{\mathbf{K}}
            \begin{bmatrix} x_1 \\ x_2 \end{bmatrix} =
            \begin{bmatrix} u(t) \\ 0 \end{bmatrix}`}
          />
          <p className="text-xs text-[#6E6B63]">Evaluated at the active parameters:</p>
          <KatexMath display math={numericMCKTex} />

          <DeepSection
            badge="Proof"
            title="Energy balance and asymptotic stability"
            variant="math"
          >
            <p>
              Differentiating total mechanical energy{' '}
              <KatexMath math="E = T + V = \frac{1}{2}\dot{\mathbf{q}}^T\mathbf{M}\dot{\mathbf{q}} + \frac{1}{2}\mathbf{q}^T\mathbf{K}\mathbf{q}" />{' '}
              along a solution gives:
            </p>
            <KatexMath
              display
              math={String.raw`\dot{E} = \dot{\mathbf{q}}^T(\mathbf{M}\ddot{\mathbf{q}} + \mathbf{K}\mathbf{q}) = \dot{\mathbf{q}}^T(\mathbf{f} - \mathbf{C}\dot{\mathbf{q}}) = u(t)\dot{x}_1 - c_1\dot{x}_1^2 - c_2(\dot{x}_2 - \dot{x}_1)^2`}
            />
            <ol className="list-decimal pl-5 space-y-1 text-sm">
              <li>
                When <KatexMath math="c_1 = c_2 = 0" /> and <KatexMath math="u = 0" />,{' '}
                <KatexMath math="\dot{E} = 0" />: mechanical energy is conserved away from hard-stop
                impacts.
              </li>
              <li>
                When <KatexMath math="u = 0" />, <KatexMath math="k_1, k_2 > 0" />, and{' '}
                <KatexMath math="c_1 > 0" />, <KatexMath math="\dot{E} = -2\mathcal{F} \le 0" />. By
                LaSalle&apos;s invariance principle, <KatexMath math="\mathbf{q}(t) \to \mathbf{0}" />{' '}
                and <KatexMath math="\dot{\mathbf{q}}(t) \to \mathbf{0}" /> as{' '}
                <KatexMath math="t \to \infty" />.
              </li>
            </ol>
          </DeepSection>
        </DeepSection>
      </section>

      {/* Section 3: State-space & normal modes */}
      <section className="space-y-3">
        <div className="px-1">
          <h2 className="font-exam text-lg font-semibold text-[#1A1A1A]">
            3. State-space form and normal modes
          </h2>
          <p className="text-sm text-[#6E6B63]">
            Introducing the 4-element state vector{' '}
            <KatexMath math="\mathbf{x} = [x_1,\; \dot{x}_1,\; x_2,\; \dot{x}_2]^T" /> converts the
            two second-order equations into <KatexMath math="\dot{\mathbf{x}} = \mathbf{A}\mathbf{x} + \mathbf{B}u" />.
            Each complex eigenvalue <KatexMath math="s = \sigma \pm j\omega_d" /> defines a natural
            frequency <KatexMath math="\omega_n = \sqrt{\sigma^2 + \omega_d^2}" /> and damping ratio{' '}
            <KatexMath math="\zeta = -\sigma / \omega_n" />.
          </p>
        </div>

        <DeepSection
          badge="3 · State-Space"
          title="State-space matrices and eigenvalues"
          variant="statespace"
        >
          <KatexMath
            display
            math={String.raw`\mathbf{A} = \begin{bmatrix} 0 & 1 & 0 & 0 \\ -\frac{k_1+k_2}{m_1} & -\frac{c_1+c_2}{m_1} & \frac{k_2}{m_1} & \frac{c_2}{m_1} \\ 0 & 0 & 0 & 1 \\ \frac{k_2}{m_2} & \frac{c_2}{m_2} & -\frac{k_2}{m_2} & -\frac{c_2}{m_2} \end{bmatrix}, \quad \mathbf{B} = \begin{bmatrix} 0 \\ \frac{1}{m_1} \\ 0 \\ 0 \end{bmatrix}`}
          />
          <p className="text-xs text-[#6E6B63]">Numerical matrices at the active parameters:</p>
          <KatexMath display math={numericMatrixTex} />

          <div className="rounded-lg border border-[#D8D5CC] bg-[#F8F7F2] p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-ui font-semibold text-[#1A1A1A]">
                Eigenvalues of A (Rust nalgebra)
              </span>
              <span className="font-code text-[11px] text-[#6E6B63]">
                {wasmReady ? 'Active parameters' : 'Loading WASM'}
              </span>
            </div>
            {livePoles.length > 0 && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 font-code text-xs tabular-nums">
                {livePoles.map((p, idx) => (
                  <div
                    key={idx}
                    className="rounded border border-[#D8D5CC] bg-white px-3 py-2 flex items-center justify-between"
                  >
                    <span className="text-[#1A1A1A]">
                      s_{idx + 1} = {p.re.toFixed(3)} {p.im > 1e-6 ? `± ${p.im.toFixed(3)}j` : ''}
                    </span>
                    <span className="text-[#6E6B63]">
                      ωₙ={p.wn.toFixed(2)}, ζ={p.zeta.toFixed(3)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <DeepSection
            badge="Modes"
            title="Undamped normal modes and unit-parameter roots"
            variant="math"
          >
            <p>
              For <KatexMath math="c_1 = c_2 = 0" />, substituting{' '}
              <KatexMath math="\mathbf{q}(t) = \boldsymbol{\phi} e^{j\omega t}" /> into{' '}
              <KatexMath math="\mathbf{M}\ddot{\mathbf{q}} + \mathbf{K}\mathbf{q} = \mathbf{0}" />{' '}
              gives <KatexMath math="(\mathbf{K} - \omega^2\mathbf{M})\boldsymbol{\phi} = \mathbf{0}" />.
              Setting <KatexMath math="\det(\mathbf{K} - \lambda\mathbf{M}) = 0" /> with{' '}
              <KatexMath math="\lambda = \omega^2" /> yields:
            </p>
            <KatexMath
              display
              math={String.raw`\lambda^2 - \left(\frac{k_1+k_2}{m_1} + \frac{k_2}{m_2}\right)\lambda + \frac{k_1 k_2}{m_1 m_2} = 0`}
            />
            <p>The corresponding amplitude ratio from the second equation is:</p>
            <KatexMath
              display
              math={String.raw`\frac{\phi_2^{(i)}}{\phi_1^{(i)}} = \frac{k_2}{k_2 - m_2\omega_i^2} = \frac{1}{1 - (\omega_i / \omega_z)^2}`}
            />
            <p className="text-sm">
              Because <KatexMath math="\omega_1 < \omega_z < \omega_2" />, Mode 1 has{' '}
              <KatexMath math="\phi_2/\phi_1 > 0" /> (in phase) and Mode 2 has{' '}
              <KatexMath math="\phi_2/\phi_1 < 0" /> (out of phase). For{' '}
              <KatexMath math="m_1 = m_2 = 1" /> and <KatexMath math="k_1 = k_2 = 1" />, the
              characteristic equation is <KatexMath math="\lambda^2 - 3\lambda + 1 = 0" />, giving{' '}
              <KatexMath math="\omega_1 = \frac{\sqrt{5}-1}{2} \approx 0.6180\text{ rad/s}" /> and{' '}
              <KatexMath math="\omega_2 = \frac{\sqrt{5}+1}{2} \approx 1.6180\text{ rad/s}" />.
            </p>
          </DeepSection>
        </DeepSection>
      </section>

      {/* Section 4: Transfer functions */}
      <section className="space-y-3">
        <div className="px-1">
          <h2 className="font-exam text-lg font-semibold text-[#1A1A1A]">
            4. Transfer functions and stability
          </h2>
          <p className="text-sm text-[#6E6B63]">
            Outputs <KatexMath math="y = x_1" /> (collocated) and <KatexMath math="y = x_2" />{' '}
            (non-collocated) share the same denominator <KatexMath math="\Delta(s)" /> and poles,
            but differ in their numerator polynomials, transmission zeros, and high-frequency phase
            rolloff.
          </p>
        </div>

        <DeepSection
          badge="4 · Transfer Functions"
          title="Laplace transfer functions G₁(s) and G₂(s)"
          variant="tf"
        >
          <p>
            Transforming <KatexMath math="\mathbf{M}\ddot{\mathbf{q}} + \mathbf{C}\dot{\mathbf{q}} + \mathbf{K}\mathbf{q} = [u,\; 0]^T" />{' '}
            with zero initial conditions and applying Cramer&apos;s rule:
          </p>
          <KatexMath
            display
            math={String.raw`G_1(s) = \frac{X_1(s)}{U(s)} = \frac{m_2 s^2 + c_2 s + k_2}{\Delta(s)}, \qquad
              G_2(s) = \frac{X_2(s)}{U(s)} = \frac{c_2 s + k_2}{\Delta(s)}`}
          />
          <p>where:</p>
          <KatexMath
            display
            math={String.raw`\Delta(s) = (m_1 s^2 + (c_1+c_2)s + k_1 + k_2)(m_2 s^2 + c_2 s + k_2) - (c_2 s + k_2)^2`}
          />
          <ul className="list-disc pl-5 space-y-1.5 text-sm">
            <li>
              <strong>DC gain:</strong> Setting <KatexMath math="s = 0" /> yields{' '}
              <KatexMath math="G_1(0) = G_2(0) = \frac{k_2}{k_1 k_2} = \frac{1}{k_1}" /> (
              <KatexMath math={`= ${dcGain.toFixed(4)}\\text{ m/N}`} /> at the active{' '}
              <KatexMath math="k_1" />). In static equilibrium, the coupling spring carries no net
              force and <KatexMath math="k_1" /> supports the entire applied load.
            </li>
            <li>
              <strong>Collocated output (<KatexMath math="y = x_1" />):</strong> Two zeros satisfy{' '}
              <KatexMath math="m_2 s^2 + c_2 s + k_2 = 0" />, near{' '}
              <KatexMath math={`\\omega_z = \\sqrt{k_2/m_2} = ${wAnti.toFixed(3)}\\text{ rad/s}`} />.
              The relative degree is 2 (<KatexMath math="-40\text{ dB/dec}" /> high-frequency
              rolloff, <KatexMath math="-180^\circ" /> asymptotic phase).
            </li>
            <li>
              <strong>Non-collocated output (<KatexMath math="y = x_2" />):</strong> For{' '}
              <KatexMath math="c_2 > 0" />, one real zero sits at{' '}
              <KatexMath math={`s = -k_2/c_2 = ${c2 > 1e-6 ? (-k2 / c2).toFixed(2) : '-\\infty'}`} />{' '}
              (relative degree 3, <KatexMath math="-60\text{ dB/dec}" />,{' '}
              <KatexMath math="-270^\circ" /> asymptotic phase). When <KatexMath math="c_2 = 0" />,
              no finite zero exists (relative degree 4, <KatexMath math="-80\text{ dB/dec}" />,{' '}
              <KatexMath math="-360^\circ" /> asymptotic phase).
            </li>
          </ul>

          <div className="pt-1 flex flex-wrap gap-2">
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
              className="inline-flex items-center gap-1.5 rounded-md bg-[#4A7C59] px-3.5 py-2 font-ui text-xs font-semibold text-white hover:bg-[#3B6447] transition-colors"
            >
              Open anti-resonance setup at ω_z = {wAnti.toFixed(2)} rad/s →
            </Link>
            <Link
              to={`/systems/coupled-msd/controls?${qs}`}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D8D5CC] bg-[#F8F7F2] px-3.5 py-2 font-ui text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A] transition-colors"
            >
              Open frequency plots in Controls →
            </Link>
          </div>

          <DeepSection
            badge="Stability"
            title="Pole–zero interlacing and passivity"
            variant="math"
          >
            <p>
              Evaluating the undamped characteristic polynomial at <KatexMath math="s = j\omega_z" />,
              where <KatexMath math="m_2 \omega_z^2 = k_2" />, gives:
            </p>
            <KatexMath
              display
              math={String.raw`\Delta(j\omega_z) = (k_1 + k_2 - m_1\omega_z^2)(k_2 - m_2\omega_z^2) - k_2^2 = -k_2^2 < 0`}
            />
            <p className="text-sm">
              Since <KatexMath math="\Delta(0) = k_1 k_2 > 0" /> and{' '}
              <KatexMath math="\Delta(j\infty) > 0" />, the roots alternate along the imaginary axis
              as <KatexMath math="\omega_1 < \omega_z < \omega_2" />. This interlacing bounds the
              phase of collocated <KatexMath math="G_1(j\omega)" /> to{' '}
              <KatexMath math="(-180^\circ, 0^\circ]" /> (a passive velocity-to-force transfer
              function <KatexMath math="s G_1(s)" />), so proportional negative feedback cannot
              destabilize <KatexMath math="G_1" />. Non-collocated <KatexMath math="G_2(j\omega)" />{' '}
              lacks the complex zero pair, crosses <KatexMath math="-180^\circ" /> between{' '}
              <KatexMath math="\omega_1" /> and <KatexMath math="\omega_2" />, and becomes unstable
              above <KatexMath math="K_{\text{crit}}" />.
            </p>
          </DeepSection>

          <DeepSection
            badge="Numerics"
            title="Numerical methods in the Rust/WASM engine"
            variant="detail"
          >
            <ul className="list-disc pl-5 space-y-1.5 text-sm">
              <li>
                <strong>Time integration:</strong> Fixed-substep 4th-order Runge–Kutta (
                <code className="font-code text-xs">rk4.rs</code>) with frame deltas clamped to{' '}
                <KatexMath math="dt \le 0.05\text{ s}" /> and a minimum of 4 substeps per frame
                (increased automatically if <KatexMath math="h > 0.005\text{ s}" />). Rigid-body
                contacts are resolved after each substep.
              </li>
              <li>
                <strong>Eigenvalues:</strong> Computed from the <KatexMath math="4\times 4" />{' '}
                matrix <KatexMath math="\mathbf{A}" /> via <code className="font-code text-xs">nalgebra::DMatrix::complex_eigenvalues()</code>.
              </li>
              <li>
                <strong>Frequency response:</strong> Evaluated at 320 log-spaced frequencies by
                solving <KatexMath math="(j\omega\mathbf{I} - \mathbf{A})\mathbf{z} = \mathbf{B}" />{' '}
                via complex LU factorization, with phase unwrapped continuously modulo{' '}
                <KatexMath math="360^\circ" />.
              </li>
            </ul>
          </DeepSection>
        </DeepSection>
      </section>

      {/* Live Parameter-Reactive Block Diagram & Signal Flow */}
      <section className="min-w-0 overflow-x-clip rounded-xl border border-[#D8D5CC] bg-white p-4 sm:p-6 space-y-3 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-code text-[11px] font-semibold uppercase tracking-wider text-[#3B6E8C]">
              Signal-Flow Structure
            </span>
            <h2 className="font-exam text-xl font-semibold text-[#1A1A1A]">
              Live Coupled Block Diagram
            </h2>
          </div>
          <Link
            to="/theory/block-diagrams-signal-flow"
            className="text-xs font-medium text-[#3B6E8C] underline underline-offset-2"
          >
            General Block Diagram Theory →
          </Link>
        </div>
        <p className="text-xs leading-relaxed text-[#6E6B63]">
          Applying Laplace transforms to the coupled equations reveals how external force{' '}
          <KatexMath math="U(s)" /> drives mass <KatexMath math="m_1" /> while reaction force{' '}
          <KatexMath math="(c_2 s + k_2)X_2(s)" /> feeds back from secondary absorber{' '}
          <KatexMath math="m_2" /> into the primary summing junction.
        </p>
        <CoupledMsdBlockDiagramSvg
          m1={m1}
          m2={m2}
          k1={k1}
          k2={k2}
          c1={c1}
          c2={c2}
          outputIdx={outputIdx}
        />
      </section>

      {/* Foundations used by this model */}
      <section className="rounded-xl border border-[#D8D5CC] bg-white p-5 space-y-3">
        <h2 className="font-exam text-base font-semibold text-[#1A1A1A]">
          General Theory Foundations Used by System 01
        </h2>
        <div className="flex flex-wrap gap-2">
          {[
            { label: '01 · Euler–Lagrange', to: '/theory/lagrangian-mechanics' },
            { label: '02 · State-Space Matrices', to: '/theory/state-space-linearization' },
            { label: '03 · Normal Modes & Caughey', to: '/theory/normal-modes-damping' },
            { label: '05 · Block Diagrams & Mason', to: '/theory/block-diagrams-signal-flow' },
            { label: '10 · Bode & Anti-Resonance', to: '/theory/bode-frequency-response' },
            { label: '12 · Kalman Controllability', to: '/theory/controllability-observability' },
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

      {/* References & Next */}
      <section className="rounded-xl border border-[#D8D5CC] bg-[#EFECE4]/50 p-5 space-y-3">
        <h2 className="font-exam text-base font-semibold text-[#1A1A1A]">References</h2>
        <ul className="list-disc pl-5 space-y-1 text-xs text-[#6E6B63]">
          <li>Den Hartog, J. P. (1956). <em>Mechanical Vibrations</em> (4th ed.). McGraw-Hill. (Ch. 3: Dynamic vibration absorbers and fixed points.)</li>
          <li>Meirovitch, L. (2001). <em>Fundamentals of Vibrations</em>. McGraw-Hill. (Ch. 5: Two-degree-of-freedom systems and modal orthogonality.)</li>
          <li>Franklin, G. F., Powell, J. D., &amp; Emami-Naeini, A. (2019). <em>Feedback Control of Dynamic Systems</em> (8th ed.). Pearson. (Ch. 6: Collocated vs. non-collocated frequency response.)</li>
          <li>Ogata, K. (2010). <em>Modern Control Engineering</em> (5th ed.). Prentice Hall. (Ch. 7: Bode, Nyquist, and gain/phase margins.)</li>
        </ul>
        <div className="pt-2 border-t border-[#D8D5CC] flex items-center justify-between">
          <span className="text-xs text-[#6E6B63]">
            Ten worked problems with numeric self-checks are in the Problems section.
          </span>
          <Link
            to={`/systems/coupled-msd/problems?${qs}`}
            className="rounded-md bg-[#1A1A1A] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#333] transition-colors"
          >
            Open Problems (10) →
          </Link>
        </div>
      </section>
    </div>
  );
}
