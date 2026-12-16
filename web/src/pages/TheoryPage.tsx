import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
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
        // Fallback gracefully if WASM isn't loaded yet
      });

    return () => {
      cancelled = true;
      localEngine?.free();
      engineRef.current = null;
    };
  }, []);

  // Exact analytical undamped frequencies for quick reference
  const aTerm = (k1 + k2) / m1 + k2 / m2;
  const bTerm = (k1 * k2) / (m1 * m2);
  const disc = Math.sqrt(Math.max(0, aTerm * aTerm - 4 * bTerm));
  const wMode1 = Math.sqrt(Math.max(0, 0.5 * (aTerm - disc)));
  const wMode2 = Math.sqrt(Math.max(0, 0.5 * (aTerm + disc)));
  const wAnti = Math.sqrt(k2 / m2);

  // Live WASM complex eigenvalues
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

  // Live numerical matrices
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
            Monograph · System 01 · Engineering Mechanics &amp; Control
          </p>
          <h1 className="font-exam text-2xl font-semibold text-[#1A1A1A] sm:text-3xl">
            2-DOF Coupled Mass-Spring-Damper
          </h1>
          <p className="mt-1 text-sm text-[#6E6B63]">
            Start with the plain overview below. Expand any depth layer for derivations, proofs,
            history, and numerical details.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <DepthControls />
          <Link
            to={`/systems/coupled-msd/problems?${qs}`}
            className="rounded-md bg-[#1A1A1A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#333] transition-colors"
          >
            Practice Problems →
          </Link>
        </div>
      </div>

      {/* Live Parameter Ribbon */}
      <div className="rounded-lg border border-[#D8D5CC] bg-[#EFECE4]/65 px-4 py-2.5 text-xs space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium text-[#6E6B63]">
            Active Parameters (synced across Lab, Controls &amp; Theory):
          </span>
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
            <span>Undamped ω₁ ≈ <strong className="text-[#B83A3A]">{wMode1.toFixed(3)} rad/s</strong></span>
            <span>Anti-Resonance ω_z = <strong className="text-[#4A7C59]">{wAnti.toFixed(3)} rad/s</strong></span>
            <span>Undamped ω₂ ≈ <strong className="text-[#3B6E8C]">{wMode2.toFixed(3)} rad/s</strong></span>
          </div>
          <div className="flex gap-3">
            <Link to={`/systems/coupled-msd/lab?${qs}`} className="underline underline-offset-2 text-[#1A1A1A]">
              Open in /lab
            </Link>
            <Link to={`/systems/coupled-msd/controls?${qs}`} className="underline underline-offset-2 text-[#1A1A1A]">
              Open in /controls
            </Link>
          </div>
        </div>
      </div>

      {/* ─── SECTION 0: PLAIN OVERVIEW (Always visible) ─── */}
      <section className="rounded-xl border border-[#D8D5CC] bg-white p-6 space-y-4 shadow-2xs">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-[#EFECE4] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#1A1A1A]">
            Overview
          </span>
          <h2 className="font-exam text-xl font-semibold text-[#1A1A1A]">
            What You Are Looking At &amp; Why It Matters
          </h2>
        </div>

        <div className="font-exam text-[1.03rem] leading-relaxed text-[#1A1A1A] space-y-3">
          <p>
            A single mass on a spring oscillates at one natural frequency. Connect a{' '}
            <strong>second mass</strong> to the first through a spring and damper, and three
            genuinely new phenomena appear — all of which sit at the heart of undergraduate
            vibrations and control systems:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-[0.98rem]">
            <li>
              <strong>Two coupled modes of motion:</strong> Energy no longer stays in one body.
              Depending on how you start the system, the two masses swing together (the{' '}
              <em>in-phase</em> low-frequency mode <KatexMath math="\omega_1" />) or oppose each
              other (the <em>out-of-phase</em> high-frequency mode <KatexMath math="\omega_2" />).
            </li>
            <li>
              <strong>Mechanical cancellation (Anti-Resonance):</strong> If you push{' '}
              <KatexMath math="m_1" /> harmonically at exactly{' '}
              <KatexMath math="\omega_z = \sqrt{k_2/m_2}" />, mass <KatexMath math="m_2" />{' '}
              resonates out of phase and pushes back against <KatexMath math="m_1" /> with an equal
              and opposite force — holding <KatexMath math="m_1" /> nearly motionless while{' '}
              <KatexMath math="m_2" /> absorbs the vibration.
            </li>
            <li>
              <strong>Where you put the sensor determines stability:</strong> Measuring{' '}
              <KatexMath math="x_1" /> (at the actuator — <em>collocated</em>) keeps phase lag
              between <KatexMath math="0^\circ" /> and <KatexMath math="-180^\circ" /> so feedback
              cannot destabilize an ideal plant. Measuring <KatexMath math="x_2" /> (across the
              flexible coupling — <em>non-collocated</em>) introduces extra phase lag past{' '}
              <KatexMath math="-180^\circ" />, creating a strict maximum feedback gain{' '}
              <KatexMath math="K_{\text{crit}}" /> above which the loop goes unstable.
            </li>
          </ul>
        </div>

        {/* Real-world physical analogies */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-1">
          <div className="rounded-lg border border-[#D8D5CC] bg-[#F8F7F2] p-3 text-xs space-y-1">
            <div className="font-semibold text-[#1A1A1A]">Quarter-Car Suspension</div>
            <p className="text-[#6E6B63] leading-relaxed">
              Wheel hub (<KatexMath math="m_1" />) + tire stiffness (<KatexMath math="k_1" />) coupled
              to chassis (<KatexMath math="m_2" />) via strut (<KatexMath math="k_2, c_2" />).
            </p>
          </div>
          <div className="rounded-lg border border-[#D8D5CC] bg-[#F8F7F2] p-3 text-xs space-y-1">
            <div className="font-semibold text-[#1A1A1A]">Tuned Mass Damper (Taipei 101)</div>
            <p className="text-[#6E6B63] leading-relaxed">
              A 660-tonne steel pendulum (<KatexMath math="m_2" />) tuned to the skyscraper&apos;s
              wind sway frequency (<KatexMath math="m_1" />) so the building stays still.
            </p>
          </div>
          <div className="rounded-lg border border-[#D8D5CC] bg-[#F8F7F2] p-3 text-xs space-y-1">
            <div className="font-semibold text-[#1A1A1A]">Flexible Drive &amp; Robotics</div>
            <p className="text-[#6E6B63] leading-relaxed">
              Actuator rotor (<KatexMath math="m_1" />) driving an end-effector (<KatexMath math="m_2" />)
              through a compliant shaft or belt (<KatexMath math="k_2, c_2" />).
            </p>
          </div>
        </div>

        {/* How to read the charts */}
        <div className="rounded-lg border border-[#D8D5CC] bg-[#EFECE4]/50 p-4 space-y-2">
          <h3 className="font-ui text-xs font-semibold uppercase tracking-wider text-[#1A1A1A]">
            Quick Guide: Reading the Lab &amp; Controls Charts
          </h3>
          <div className="grid grid-cols-1 gap-2.5 text-xs text-[#6E6B63] sm:grid-cols-2">
            <div>
              <strong className="text-[#1A1A1A]">Time Overlay (/lab):</strong> Watch{' '}
              <span className="text-[#B83A3A] font-medium">crimson x₁</span> and{' '}
              <span className="text-[#3B6E8C] font-medium">slate x₂</span> together. When they move
              in the same direction, Mode 1 dominates; when they oppose, Mode 2 dominates.
            </div>
            <div>
              <strong className="text-[#1A1A1A]">Bode Magnitude (/controls):</strong> Two upward
              peaks sit near <KatexMath math="\omega_1" /> and <KatexMath math="\omega_2" />. In
              collocated mode (<KatexMath math="y=x_1" />), a sharp downward V-notch appears at{' '}
              <KatexMath math="\omega_z" />.
            </div>
            <div>
              <strong className="text-[#1A1A1A]">Bode Phase &amp; Nyquist:</strong> Each resonance
              drops phase by <KatexMath math="-180^\circ" /> (unless canceled by complex zeros).
              Crossing <KatexMath math="-180^\circ" /> while magnitude is above{' '}
              <KatexMath math="0\text{ dB}" /> (or encircling <KatexMath math="(-1,0)" />) signals
              closed-loop instability.
            </div>
            <div>
              <strong className="text-[#1A1A1A]">Pole-Zero Map (s-plane):</strong> Poles{' '}
              <span className="text-[#B83A3A] font-semibold">×</span> in the left half-plane (
              <KatexMath math="\sigma < 0" />) decay exponentially; distance from origin is{' '}
              <KatexMath math="\omega_n" />, and angle from the negative real axis measures damping{' '}
              <KatexMath math="\zeta" />.
            </div>
          </div>
        </div>

        <DeepSection
          badge="History"
          title="From Frahm's 1909 Absorber to Bell Labs Frequency Response"
          variant="history"
        >
          <p>
            In 1909, German marine engineer <strong>Hermann Frahm</strong> patented the undamped
            dynamic vibration absorber after studying how secondary auxiliary masses suppressed hull
            rolling on ships at a single design frequency. Frahm&apos;s device worked brilliantly at
            its tuned speed, but created two new side-band resonances whenever the ship&apos;s engine
            crossed nearby speeds.
          </p>
          <p>
            In 1928, <strong>J. Ormondroyd</strong> and <strong>J. P. Den Hartog</strong> added
            viscous damping (<KatexMath math="c_2" />) across the auxiliary spring and discovered the
            remarkable <em>fixed-points</em> property: all frequency-response curves pass through two
            damping-independent points, letting engineers choose an optimal damping{' '}
            <KatexMath math="\zeta_{\text{opt}}" /> that flattens both resonance peaks equally.
          </p>
          <p>
            Separately at Bell Telephone Laboratories, <strong>Harry Nyquist</strong> (1932) and{' '}
            <strong>Hendrik Bode</strong> (1940) generalized stability from time-domain differential
            equations to complex frequency contours <KatexMath math="G(j\omega)" /> — turning the
            exact collocated vs. non-collocated phase behavior of multi-DOF plants into visual
            design rules still taught in every control course today.
          </p>
        </DeepSection>
      </section>

      {/* ─── SECTION 1: PHYSICAL MODEL ─── */}
      <section className="space-y-3">
        <div className="px-1">
          <h2 className="font-exam text-lg font-semibold text-[#1A1A1A]">
            1. Physical Setup &amp; Sign Conventions
          </h2>
          <p className="text-sm text-[#6E6B63]">
            Both coordinates <KatexMath math="x_1(t)" /> and <KatexMath math="x_2(t)" /> are measured
            positive to the right from each block&apos;s static equilibrium position. Because the
            coupling spring <KatexMath math="k_2" /> and damper <KatexMath math="c_2" /> sit between
            the blocks, they only stretch or compress by the <em>relative</em> displacement{' '}
            <KatexMath math="x_2 - x_1" /> and relative velocity{' '}
            <KatexMath math="\dot{x}_2 - \dot{x}_1" />.
          </p>
        </div>

        <DeepSection
          badge="1 · Model"
          title="Free-Body Force Balance (Newton–Euler Formulation)"
          variant="model"
        >
          <p>
            Assume <KatexMath math="x_2 > x_1 > 0" /> and <KatexMath math="\dot{x}_2 > \dot{x}_1 > 0" />{' '}
            so both springs are stretched and both dampers are extending:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>On <KatexMath math="m_1" />:</strong> Wall spring/damper pull left (
              <KatexMath math="-k_1 x_1 - c_1 \dot{x}_1" />). Coupling spring/damper pull right
              toward <KatexMath math="m_2" /> (
              <KatexMath math="+k_2(x_2 - x_1) + c_2(\dot{x}_2 - \dot{x}_1)" />). External actuator{' '}
              <KatexMath math="u(t)" /> acts right.
            </li>
            <li>
              <strong>On <KatexMath math="m_2" />:</strong> By Newton&apos;s Third Law, the coupling
              spring/damper pull left on <KatexMath math="m_2" /> with equal magnitude (
              <KatexMath math="-k_2(x_2 - x_1) - c_2(\dot{x}_2 - \dot{x}_1)" />).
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
            title="Idealizations & Where the Linear LTI Model Breaks Down"
            variant="detail"
          >
            <ul className="list-disc pl-5 space-y-1.5 text-sm">
              <li>
                <strong>Hookean springs &amp; rigid boundaries:</strong> Linear Bode, Nyquist, and
                pole-zero theory assumes unlimited Hookean travel. In the interactive Lab, real
                physical clearances are enforced (<KatexMath math="x_1 \ge -1.75\text{ m}" />,{' '}
                <KatexMath math="x_2 - x_1 \ge -1.75\text{ m}" />,{' '}
                <KatexMath math="x_2 \le +2.50\text{ m}" />) with momentum-conserving coil-bind
                collisions (<KatexMath math="e = 0.75" />) so masses cannot pass through each other
                or invert springs.
              </li>
              <li>
                <strong>Linear viscous damping:</strong> Real rail guides exhibit Coulomb dry
                friction (<KatexMath math="-\mu N \operatorname{sgn}(\dot{x})" />) at low speeds,
                which introduces stick–slip deadbands not captured by linear Bode plots.
              </li>
              <li>
                <strong>Massless springs &amp; ideal actuation:</strong> Spring coil inertia is
                neglected (<KatexMath math="m_{\text{spring}} \ll m_i" />), and{' '}
                <KatexMath math="u(t)" /> is treated as an ideal force source with infinite
                bandwidth.
              </li>
            </ul>
          </DeepSection>
        </DeepSection>
      </section>

      {/* ─── SECTION 2: LAGRANGIAN & ENERGY ─── */}
      <section className="space-y-3">
        <div className="px-1">
          <h2 className="font-exam text-lg font-semibold text-[#1A1A1A]">
            2. Energy, Lagrangian Mechanics &amp; Equations of Motion
          </h2>
          <p className="text-sm text-[#6E6B63]">
            Rather than drawing free-body arrows for every internal constraint, analytical mechanics
            writes three scalar functions — kinetic energy <KatexMath math="T" />, potential energy{' '}
            <KatexMath math="V" />, and Rayleigh dissipation <KatexMath math="\mathcal{F}" /> — and
            recovers the exact matrix equations <KatexMath math="\mathbf{M}\ddot{\mathbf{q}} + \mathbf{C}\dot{\mathbf{q}} + \mathbf{K}\mathbf{q} = \mathbf{f}" />{' '}
            mechanically. This scales directly to 6-DOF or 12-DOF mechanisms.
          </p>
        </div>

        <DeepSection
          badge="2 · Lagrangian"
          title="Step-by-Step Euler–Lagrange & Matrix M, C, K Derivation"
          variant="lagrangian"
        >
          <p>Define the energy and dissipation scalars in generalized coordinates <KatexMath math="\mathbf{q} = [x_1, x_2]^T" />:</p>
          <KatexMath
            display
            math={String.raw`T = \frac{1}{2}m_1\dot{x}_1^2 + \frac{1}{2}m_2\dot{x}_2^2, \qquad V = \frac{1}{2}k_1 x_1^2 + \frac{1}{2}k_2(x_2 - x_1)^2`}
          />
          <KatexMath
            display
            math={String.raw`\mathcal{F} = \frac{1}{2}c_1\dot{x}_1^2 + \frac{1}{2}c_2(\dot{x}_2 - \dot{x}_1)^2, \qquad \mathcal{L} = T - V`}
          />
          <p>
            Evaluating Euler–Lagrange with Rayleigh dissipation,{' '}
            <KatexMath math="\frac{d}{dt}\!\left(\frac{\partial \mathcal{L}}{\partial \dot{q}_i}\right) - \frac{\partial \mathcal{L}}{\partial q_i} + \frac{\partial \mathcal{F}}{\partial \dot{q}_i} = Q_i" />, gives:
          </p>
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
          <p>Collecting into symmetric positive-definite structural matrices:</p>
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
          <p className="text-xs text-[#6E6B63]">Evaluated at your active sliders:</p>
          <KatexMath display math={numericMCKTex} />

          <DeepSection
            badge="Proof"
            title="Energy Rate Identity, Conservation & Lyapunov Stability"
            variant="math"
          >
            <p>
              Take the time derivative of total mechanical energy <KatexMath math="E = T + V = \frac{1}{2}\dot{\mathbf{q}}^T\mathbf{M}\dot{\mathbf{q}} + \frac{1}{2}\mathbf{q}^T\mathbf{K}\mathbf{q}" /> along any trajectory:
            </p>
            <KatexMath
              display
              math={String.raw`\dot{E} = \dot{\mathbf{q}}^T(\mathbf{M}\ddot{\mathbf{q}} + \mathbf{K}\mathbf{q}) = \dot{\mathbf{q}}^T(\mathbf{f} - \mathbf{C}\dot{\mathbf{q}}) = u(t)\dot{x}_1 - c_1\dot{x}_1^2 - c_2(\dot{x}_2 - \dot{x}_1)^2`}
            />
            <p className="text-sm">
              Three immediate consequences explain what you see in the Lab:
            </p>
            <ol className="list-decimal pl-5 space-y-1 text-sm">
              <li>
                When <KatexMath math="c_1 = c_2 = 0" /> and <KatexMath math="u = 0" />,{' '}
                <KatexMath math="\dot{E} \equiv 0" /> — total energy is strictly conserved (verified
                to &lt;0.1% in Rust&apos;s RK4 unit test).
              </li>
              <li>
                Whenever <KatexMath math="c_1 > 0" /> or <KatexMath math="c_2 > 0" /> with{' '}
                <KatexMath math="u = 0" />, <KatexMath math="\dot{E} = -2\mathcal{F} \le 0" />. By
                LaSalle&apos;s invariance principle, as long as <KatexMath math="k_1, k_2 > 0" /> and{' '}
                <KatexMath math="c_1 > 0" /> (or <KatexMath math="c_2 > 0" /> since relative motion
                cannot stay zero unless the whole mode stops), <KatexMath math="E(t) \to 0" /> and
                the origin is globally asymptotically stable.
              </li>
            </ol>
          </DeepSection>
        </DeepSection>
      </section>

      {/* ─── SECTION 3: STATE-SPACE & MODES ─── */}
      <section className="space-y-3">
        <div className="px-1">
          <h2 className="font-exam text-lg font-semibold text-[#1A1A1A]">
            3. State-Space Linearization, Eigenvalues &amp; Normal Modes
          </h2>
          <p className="text-sm text-[#6E6B63]">
            Control engineering rewrites the two coupled 2nd-order ODEs as four coupled 1st-order
            ODEs <KatexMath math="\dot{\mathbf{x}} = \mathbf{A}\mathbf{x} + \mathbf{B}u" />. Every
            eigenvalue <KatexMath math="s = \sigma \pm j\omega_d" /> of <KatexMath math="\mathbf{A}" />{' '}
            is a pole of the system: <KatexMath math="\sigma < 0" /> controls how fast oscillations
            decay, while <KatexMath math="\omega_d" /> is the damped ringing frequency.
          </p>
        </div>

        <DeepSection
          badge="3 · State-Space"
          title="Symbolic & Live Numerical Matrices (A, B) + Live WASM Eigenvalues"
          variant="statespace"
        >
          <p>
            Using <KatexMath math="\mathbf{x} = [x_1,\; \dot{x}_1,\; x_2,\; \dot{x}_2]^T" /> gives:
          </p>
          <KatexMath
            display
            math={String.raw`\mathbf{A} = \begin{bmatrix} 0 & 1 & 0 & 0 \\ -\frac{k_1+k_2}{m_1} & -\frac{c_1+c_2}{m_1} & \frac{k_2}{m_1} & \frac{c_2}{m_1} \\ 0 & 0 & 0 & 1 \\ \frac{k_2}{m_2} & \frac{c_2}{m_2} & -\frac{k_2}{m_2} & -\frac{c_2}{m_2} \end{bmatrix}, \quad \mathbf{B} = \begin{bmatrix} 0 \\ \frac{1}{m_1} \\ 0 \\ 0 \end{bmatrix}`}
          />
          <p className="text-xs text-[#6E6B63]">Evaluated numerically at your active parameters:</p>
          <KatexMath display math={numericMatrixTex} />

          {/* Live WASM eigenvalues card */}
          <div className="rounded-lg border border-[#D8D5CC] bg-[#F8F7F2] p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-ui font-semibold text-[#1A1A1A]">
                Live Eigenvalues of A (computed via Rust nalgebra)
              </span>
              <span className="font-code text-[11px] text-[#6E6B63]">
                {wasmReady ? 'WASM live' : 'Loading WASM...'}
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
            title="Undamped Normal Modes, Mode Shapes & the Golden-Ratio Special Case"
            variant="math"
          >
            <p>
              Setting <KatexMath math="c_1 = c_2 = 0" /> and substituting{' '}
              <KatexMath math="\mathbf{q}(t) = \boldsymbol{\phi} e^{j\omega t}" /> turns{' '}
              <KatexMath math="\mathbf{M}\ddot{\mathbf{q}} + \mathbf{K}\mathbf{q} = \mathbf{0}" />{' '}
              into the generalized eigenvalue problem <KatexMath math="(\mathbf{K} - \omega^2\mathbf{M})\boldsymbol{\phi} = \mathbf{0}" />.
              Setting the determinant to zero gives a quadratic in <KatexMath math="\lambda = \omega^2" />:
            </p>
            <KatexMath
              display
              math={String.raw`\lambda^2 - \left(\frac{k_1+k_2}{m_1} + \frac{k_2}{m_2}\right)\lambda + \frac{k_1 k_2}{m_1 m_2} = 0`}
            />
            <p>
              For each root <KatexMath math="\omega_i^2" />, the second row of{' '}
              <KatexMath math="(\mathbf{K} - \omega_i^2\mathbf{M})\boldsymbol{\phi}^{(i)} = \mathbf{0}" />{' '}
              determines the mode shape amplitude ratio:
            </p>
            <KatexMath
              display
              math={String.raw`\frac{\phi_2^{(i)}}{\phi_1^{(i)}} = \frac{k_2}{k_2 - m_2\omega_i^2} = \frac{1}{1 - (\omega_i / \omega_z)^2}`}
            />
            <p className="text-sm">
              Notice the sign: since <KatexMath math="\omega_1 < \omega_z < \omega_2" />, Mode 1
              always has <KatexMath math="\phi_2/\phi_1 > 0" /> (<strong>in-phase</strong> motion)
              while Mode 2 always has <KatexMath math="\phi_2/\phi_1 < 0" /> (
              <strong>out-of-phase</strong> opposition). In the unit textbook benchmark{' '}
              <KatexMath math="m_1=m_2=1, k_1=k_2=1" />, the quadratic becomes{' '}
              <KatexMath math="\lambda^2 - 3\lambda + 1 = 0" />, yielding exact golden-ratio
              frequencies <KatexMath math="\omega_1 = \frac{\sqrt{5}-1}{2} \approx 0.6180" /> and{' '}
              <KatexMath math="\omega_2 = \frac{\sqrt{5}+1}{2} \approx 1.6180" />.
            </p>
          </DeepSection>
        </DeepSection>
      </section>

      {/* ─── SECTION 4: TRANSFER FUNCTIONS & CONTROL ─── */}
      <section className="space-y-3">
        <div className="px-1">
          <h2 className="font-exam text-lg font-semibold text-[#1A1A1A]">
            4. Transfer Functions, Anti-Resonance &amp; Collocated vs. Non-Collocated Control
          </h2>
          <p className="text-sm text-[#6E6B63]">
            In frequency-domain control design, everything changes depending on whether your sensor
            measures <KatexMath math="x_1" /> (at the motor/actuator) or <KatexMath math="x_2" /> (at
            the distal payload). Both share the exact same poles, but their <strong>zeros</strong>{' '}
            and high-frequency phase lag behave completely differently.
          </p>
        </div>

        <DeepSection
          badge="4 · Transfer Functions"
          title="Laplace Derivation of G₁(s), G₂(s), Transmission Zeros & DC Gain"
          variant="tf"
        >
          <p>
            Taking the Laplace transform of the matrix equation with zero initial conditions gives{' '}
            <KatexMath math="(s^2\mathbf{M} + s\mathbf{C} + \mathbf{K})\mathbf{Q}(s) = [U(s),\; 0]^T" />.
            Inverting the <KatexMath math="2\times 2" /> impedance matrix via Cramer&apos;s rule:
          </p>
          <KatexMath
            display
            math={String.raw`G_1(s) = \frac{X_1(s)}{U(s)} = \frac{m_2 s^2 + c_2 s + k_2}{\Delta(s)}, \qquad
              G_2(s) = \frac{X_2(s)}{U(s)} = \frac{c_2 s + k_2}{\Delta(s)}`}
          />
          <p>where the 4th-order characteristic denominator is:</p>
          <KatexMath
            display
            math={String.raw`\Delta(s) = (m_1 s^2 + (c_1+c_2)s + k_1 + k_2)(m_2 s^2 + c_2 s + k_2) - (c_2 s + k_2)^2`}
          />
          <ul className="list-disc pl-5 space-y-1.5 text-sm">
            <li>
              <strong>Equal DC Gain (<KatexMath math="s \to 0" />):</strong> Setting{' '}
              <KatexMath math="s = 0" /> cancels <KatexMath math="k_2" /> in numerator and
              denominator: <KatexMath math="G_1(0) = G_2(0) = \frac{k_2}{k_1 k_2} = \frac{1}{k_1}" />{' '}
              (<KatexMath math={`= ${dcGain.toFixed(4)}\\text{ m/N}`} /> right now). Physically, at
              static equilibrium no damper moves and the coupling spring simply transmits the full
              force to <KatexMath math="m_2" />.
            </li>
            <li>
              <strong>Collocated Anti-Resonance (<KatexMath math="y = x_1" />):</strong> Numerator{' '}
              <KatexMath math="m_2 s^2 + c_2 s + k_2 = 0" /> creates complex zeros near{' '}
              <KatexMath math={`\\omega_z = \\sqrt{k_2/m_2} = ${wAnti.toFixed(3)}\\text{ rad/s}`} />.
              Notice the relative degree is <KatexMath math="4 - 2 = 2" /> (high-frequency rolloff{' '}
              <KatexMath math="-40\text{ dB/dec}" />, phase approaches <KatexMath math="-180^\circ" />).
            </li>
            <li>
              <strong>Non-Collocated Rolloff (<KatexMath math="y = x_2" />):</strong> When{' '}
              <KatexMath math="c_2 > 0" />, a single real LHP zero sits at{' '}
              <KatexMath math={`s = -k_2/c_2 = ${c2 > 1e-6 ? (-k2 / c2).toFixed(2) : '-\\infty'}`} />{' '}
              (relative degree 3, <KatexMath math="-60\text{ dB/dec}" />, phase reaches{' '}
              <KatexMath math="-270^\circ" />); when <KatexMath math="c_2 = 0" />, there are{' '}
              <em>no</em> finite zeros (relative degree 4, <KatexMath math="-80\text{ dB/dec}" />,
              instant phase drop to <KatexMath math="-360^\circ" /> past <KatexMath math="\omega_2" />).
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
              Launch Anti-Resonance Experiment at ω_z = {wAnti.toFixed(2)} rad/s →
            </Link>
            <Link
              to={`/systems/coupled-msd/controls?${qs}`}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D8D5CC] bg-[#F8F7F2] px-3.5 py-2 font-ui text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A] transition-colors"
            >
              Compare G₁ vs G₂ Bode &amp; Nyquist →
            </Link>
          </div>

          <DeepSection
            badge="Stability"
            title="Pole–Zero Interlacing, Passivity & Non-Collocated Gain Limits"
            variant="math"
          >
            <p>
              Evaluate the undamped characteristic polynomial at <KatexMath math="s = j\omega_z" />{' '}
              where <KatexMath math="m_2\omega_z^2 = k_2" />:
            </p>
            <KatexMath
              display
              math={String.raw`\Delta(j\omega_z) = (k_1 + k_2 - m_1\omega_z^2)\underbrace{(k_2 - m_2\omega_z^2)}_{0} - k_2^2 = -k_2^2 < 0`}
            />
            <p className="text-sm">
              Since <KatexMath math="\Delta(0) = k_1 k_2 > 0" /> and{' '}
              <KatexMath math="\Delta(j\infty) > 0" />, the Intermediate Value Theorem guarantees{' '}
              <KatexMath math="\omega_1 < \omega_z < \omega_2" /> — poles and zeros strictly{' '}
              <strong>interlace</strong> along the imaginary axis! That alternation keeps the phase
              of collocated <KatexMath math="G_1(j\omega)" /> trapped inside{' '}
              <KatexMath math="(-180^\circ, 0^\circ]" />, guaranteeing{' '}
              <KatexMath math="\text{Re}(sG_1(s)) \ge 0" /> (passivity) and infinite Gain Margin
              under proportional feedback. By contrast, <KatexMath math="G_2(j\omega)" /> loses that
              zero and plunges past <KatexMath math="-180^\circ" /> between <KatexMath math="\omega_1" />{' '}
              and <KatexMath math="\omega_2" />, causing proportional feedback <KatexMath math="u = -K x_2" />{' '}
              to chatter unstable whenever <KatexMath math="K > K_{\text{crit}}" />.
            </p>
          </DeepSection>

          <DeepSection
            badge="Numerics"
            title="How Nolad Lab's Rust/WASM Engine Evaluates Everything Client-Side"
            variant="detail"
          >
            <ul className="list-disc pl-5 space-y-1.5 text-sm">
              <li>
                <strong>Time integration (`rk4.rs`):</strong> Clamps frame delta <KatexMath math="dt \le 0.05\text{ s}" />{' '}
                and runs at least 4 substeps of classical 4th-order Runge–Kutta per animation frame
                (automatically increasing substeps whenever <KatexMath math="h > 0.005\text{ s}" />{' '}
                for stiff springs).
              </li>
              <li>
                <strong>Eigenvalues (`controls.rs`):</strong> Computes the full complex Schur
                decomposition of the <KatexMath math="4\times 4" /> matrix{' '}
                <KatexMath math="\mathbf{A}" /> via <code className="font-code text-xs">nalgebra::DMatrix::complex_eigenvalues()</code>.
              </li>
              <li>
                <strong>Frequency response &amp; phase unwrapping:</strong> Solves the complex linear
                system <KatexMath math="(j\omega\mathbf{I} - \mathbf{A})\mathbf{z} = \mathbf{B}" />{' '}
                at 320 log-spaced frequencies via complex LU factorization and unwraps consecutive
                phase angles modulo <KatexMath math="360^\circ" /> so rolloff to{' '}
                <KatexMath math="-270^\circ / -360^\circ" /> displays continuously without wrap
                jumps.
              </li>
            </ul>
          </DeepSection>
        </DeepSection>
      </section>

      {/* Bottom CTA into Problems */}
      <section className="rounded-xl border border-[#D8D5CC] bg-[#EFECE4]/60 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-exam text-lg font-semibold text-[#1A1A1A]">
            Ready to test these equations on concrete numbers?
          </h3>
          <p className="text-xs text-[#6E6B63]">
            Work through 6 graded problems — from intuitive beating modes to Routh–Hurwitz margins
            and Den Hartog optimal absorber damping — and verify each one live in the simulator.
          </p>
        </div>
        <Link
          to={`/systems/coupled-msd/problems?${qs}`}
          className="rounded-md bg-[#1A1A1A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#333] transition-colors"
        >
          Open Problems Bank (6) →
        </Link>
      </section>
    </div>
  );
}
