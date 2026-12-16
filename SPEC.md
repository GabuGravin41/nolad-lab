# SPEC.md — Nolad Lab: Interactive Mechanics & Control Systems Platform

## 1. Project Overview & Core Philosophy
**Nolad Lab** is an interactive, web-based "living textbook" for teaching **Engineering Mechanics** and **Control Systems**, built in the spirit of [Hausdorff Space](https://hausdorff-space.vercel.app) and [Nolad](https://nolad-sigma.vercel.app). Students manipulate physical mechanisms directly on a crisp, paper-and-ink 2D canvas, adjust parameters in real time, and inspect synchronized time-domain trajectories, frequency-domain plots (Bode, Nyquist, Pole-Zero, Step), collapsible LaTeX derivations, and worked undergraduate problems.

### Core Architectural Principles
* **Zero Server Compute:** All physics integration (RK4) and linear control calculations (frequency response, eigenvalues, zeros, stability margins, step metrics) run client-side in **Rust compiled to WebAssembly (WASM)**.
* **Procedural Vector Aesthetics:** No pre-rendered videos or static sprites. All mechanical components (springs, dampers, masses, gears, ground hatches) are drawn procedurally on an HTML5 Canvas 2D scaled to `window.devicePixelRatio`.
* **Strict Separation of Concerns:** Rust owns all math and state evolution; React + Canvas 2D + SVG own rendering, routing, and UI.
* **Static Vercel Deployment:** Pre-compiled WASM artifacts are committed to `web/src/wasm-pkg/` so Vercel builds only the Vite React app cleanly on the free tier.

---

## 2. Visual Design System ("Living Exam Paper")

### Color Tokens
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--bg-paper` | `#F8F7F2` | Primary canvas and page background (warm exam paper) |
| `--bg-surface` | `#EFECE4` | Subtle panels, cards, slider docks |
| `--bg-raised` | `#FFFFFF` | Plot surfaces and collapsible theory blocks |
| `--ink-primary` | `#1A1A1A` | Rigid bodies, walls, primary text, axes |
| `--ink-muted` | `#6E6B63` | Secondary labels, captions, inactive tabs |
| `--grid-line` | `#D8D5CC` | Plot gridlines, dividers, borders |
| `--accent-crimson` | `#B83A3A` | Primary oscillator / mass 1 / force arrows / poles |
| `--accent-slate` | `#3B6E8C` | Secondary coupled subsystem / mass 2 / Bode phase |
| `--accent-sage` | `#4A7C59` | Auxiliary springs / damping elements / zeros / margins |

### Typography & Linework
* **Math & Labels:** Computer Modern / Latin Modern style via **KaTeX** for UI equations and `'STIX Two Text', Georgia, serif` for Canvas labels.
* **UI Controls:** Geometric sans-serif (`Inter`, system-ui) for buttons, tabs, and navigation; monospace (`JetBrains Mono`, tabular-nums) for numerical readouts and timers.
* **Canvas Stroke Weights:** `1.75px` default for rigid bodies and frames; `1.35px` for springs and dampers; `1.0px` for dimension lines and motion trails.

### Procedural Mechanical Primitives (`web/src/renderer/primitives.ts`)
Every mechanism is rendered by composing pure functions of anchor coordinates `(x1, y1)` and `(x2, y2)` or pose `(x, y, theta)`:
1. `drawGround(ctx, p1, p2, hatchSide, color)` — Solid baseline with 45° diagonal hatching.
2. `drawSpring(ctx, p1, p2, coils, width, color)` — Unit vector & normal between anchors; clean zig-zag path that stretches/compresses smoothly.
3. `drawDamper(ctx, p1, p2, width, color)` — Piston head sliding inside an open-ended cylinder along the anchor axis.
4. `drawMass(ctx, x, y, w, h, label, accentColor)` — Crisp rectangle with subtle fill tint, dark ink border, and centered serif label.
5. `drawDisk(ctx, cx, cy, r, theta, color)` — Circle with radial crosshair and eccentric marker dot.
6. `drawGear(ctx, cx, cy, r, teeth, theta, color)` — Procedural gear tooth profile rotated by `theta`.
7. `drawTrail(ctx, points, color)` — Fading polyline from a rolling ring buffer.
8. `drawForceArrow(ctx, p1, p2, label, color)` — Vector arrow for external inputs $u(t)$ and live mouse-drag forces.
9. `drawDimensionArrow(ctx, x1, x2, y, label, color)` — Exam-sheet coordinate dimension arrow.

---

## 3. Repository & Folder Structure

```text
/
├── SPEC.md
├── README.md
├── vercel.json
├── engine/                          # Rust crate (compiled to WASM)
│   ├── Cargo.toml                   # wasm-bindgen, nalgebra, num-complex
│   └── src/
│       ├── lib.rs                   # WASM bindings & DynamicalSystem trait
│       ├── rk4.rs                   # Fixed-substep RK4 integrator
│       ├── controls.rs              # G(jw) Bode/Nyquist, poles, margins, step metrics
│       └── systems/
│           ├── mod.rs
│           └── coupled_msd.rs       # System 1: 2-DOF Coupled Mass-Spring-Damper
└── web/                             # Vite + React + TypeScript
    ├── vercel.json                  # SPA rewrite rules
    ├── package.json
    └── src/
        ├── wasm-pkg/                # Output of `wasm-pack build --target web --release`
        ├── engine/
        │   └── wasmLoader.ts        # Memoized WASM initializer
        ├── store/
        │   └── useSystemStore.ts    # Zustand store synced with URL query params
        ├── renderer/
        │   ├── primitives.ts        # Procedural Canvas 2D drawing library
        │   ├── CoupledMsdStage.tsx  # Interactive Canvas + pointer-drag plucking
        │   └── SystemPreviewSvg.tsx # Static schematics for /systems catalog
        ├── plots/
        │   ├── SparklineGrid.tsx    # 60fps time-domain trajectories with leading dot
        │   ├── BodePlot.tsx         # Magnitude (dB) & unwrapped Phase (deg) vs log10(omega)
        │   ├── NyquistPlot.tsx      # Im(G) vs Re(G) with (-1, 0) critical point
        │   ├── PoleZeroPlot.tsx     # Complex s-plane poles and zeros
        │   └── StepResponsePlot.tsx # Open-loop step response & transient metrics
        └── pages/
            ├── CatalogPage.tsx      # / and /systems
            ├── LabPage.tsx          # /systems/:id/lab
            ├── ControlsPage.tsx     # /systems/:id/controls
            └── TheoryPage.tsx       # /systems/:id/theory
```

---

## 4. Multi-Page Routing & State Sync

* `/` and `/systems` — Catalog of canonical systems with procedural schematic previews and tags.
* `/systems/:id/lab` — Paper-and-ink animated Canvas (~60% width), parameter sliders, playback controls (Play/Pause, Reset, Impulse, Speed, Sinusoidal / Step drive), and live 60fps time-domain sparklines.
* `/systems/:id/controls` — Full-size interactive **Bode Plot**, **Nyquist Plot**, **Pole-Zero Map**, **Step Response**, Loop Gain $K$ control, output selection ($y = x_1$ vs $y = x_2$), and live metrics (natural frequencies, damping ratios, anti-resonance frequency, gain/phase margins, overshoot, rise & settling times).
* `/systems/:id/theory` — Collapsible KaTeX accordions: *1. Physical Model & Coordinates* → *2. Lagrangian & Equations of Motion* → *3. State-Space Linearization & Live Numerical Matrices* → *4. Transfer Functions, Resonance & Anti-Resonance*.

**URL Synchronization:** `useSystemStore` mirrors active parameters to URL query strings (e.g., `/systems/coupled-msd/controls?m1=1.5&m2=1&k1=10&k2=8&c1=0.35&c2=0.2&out=0&gain=1`). Navigating between `/lab`, `/controls`, and `/theory` preserves exact parameters, and any URL is directly shareable.

---

## 5. Engine-to-UI Data Contract (Rust ↔ TypeScript)

The WASM module exposes `CoupledMsdEngine`:

* `new(m1, m2, k1, k2, c1, c2) -> CoupledMsdEngine`
* `set_params(m1, m2, k1, k2, c1, c2)` — Updates physical parameters live without resetting state (clamps $m_1, m_2 \ge 0.05$, $k_1, k_2, c_1, c_2 \ge 0.0$).
* `reset(x1, v1, x2, v2)` — Resets state vector and simulation time $t = 0$.
* `apply_impulse(dv1, dv2)` — Applies instantaneous velocity impulses.
* `step(dt: f64, u_ext: f64, f_drag1: f64, f_drag2: f64)` — Runs fixed-substep RK4 (minimum 4 substeps per call; auto-substeps if needed for stability) and updates internal state.
* `get_state() -> Vec<f64>` — Returns `[t, x1, v1, x2, v2, total_energy]`.
* `compute_frequency_response(w_min: f64, w_max: f64, n_points: usize, output_idx: usize, loop_gain: f64) -> Vec<f64>` — Returns flat `[w, mag_db, phase_deg, re, im, ...]` across log-spaced frequencies for $K \cdot G(j\omega)$ with continuous phase unwrapping.
* `get_poles() -> Vec<f64>` — Returns flat `[re1, im1, re2, im2, ...]` of eigenvalues of $\mathbf{A}$.
* `get_zeros(output_idx: usize) -> Vec<f64>` — Returns flat `[re1, im1, ...]` of exact transmission zeros.
* `get_margins(w_min: f64, w_max: f64, n_points: usize, output_idx: usize, loop_gain: f64) -> Vec<f64>` — Returns `[gm_db, w_pc, pm_deg, w_gc]`.
* `compute_step_response(t_end: f64, n_points: usize, output_idx: usize, loop_gain: f64) -> Vec<f64>` — Returns flat `[t0, y0, t1, y1, ...]`.
* `get_step_metrics(t_end: f64, n_points: usize, output_idx: usize, loop_gain: f64) -> Vec<f64>` — Returns `[dc_val, peak_val, overshoot_pct, rise_time_10_90, settling_time_2pct]`.

---

## 6. System 1 Math Specification: 2-DOF Coupled Mass-Spring-Damper

### Equations of Motion

$$m_1\ddot{x}_1 + (c_1 + c_2)\dot{x}_1 - c_2\dot{x}_2 + (k_1 + k_2)x_1 - k_2 x_2 = u(t) + F_{\text{drag},1}$$

$$m_2\ddot{x}_2 - c_2\dot{x}_1 + c_2\dot{x}_2 - k_2 x_1 + k_2 x_2 = F_{\text{drag},2}$$

* Collocated output (`output_idx = 0`, $y = x_1$): transmission zeros from $m_2 s^2 + c_2 s + k_2 = 0$ (tuned-mass-damper anti-resonance at $\omega_z = \sqrt{k_2 / m_2}$).
* Non-collocated output (`output_idx = 1`, $y = x_2$): zero from $c_2 s + k_2 = 0$ (if $c_2 > 0$); rolls off $-360^\circ$ at high frequency for undamped / $-270^\circ$ when damped.
* Numerical guardrails: frame `dt` clamped to $\le 0.05\text{ s}$; virtual mouse drag force includes light damping $-c_{\text{mouse}} v_m$ and clamping; slider minimums $m_1, m_2 \ge 0.1$, $k_1, k_2 \ge 0.1$.

### Required Unit Tests (`cargo test`)

1. **Energy Conservation:** $m_1 = m_2 = 1$, $k_1 = k_2 = 1$, $c_1 = c_2 = 0$, $u = 0$, initial state $[1, 0, 0, 0]$, $10\text{ s}$ at $dt = 0.01\text{ s}$. Total energy within $0.1\%$ of $E_0 = 1.0$.
2. **Analytical Eigenvalues:** Same params; imaginary parts match $\sqrt{(3 \mp \sqrt{5})/2} \approx 0.61803, 1.61803$ within $10^{-4}$.
3. **DC Gain Check:** At $\omega \to 0$, $|G(j0)| = 1/k_1$ within $10^{-3}$ for both outputs.
4. **Analytical Zeros:** Collocated zeros match roots of $m_2 s^2 + c_2 s + k_2 = 0$ and non-collocated zero matches $-k_2 / c_2$.

---

## 7. v1 Canonical Systems Roadmap & Phase 2 Examiner Schema

1. **2-DOF Coupled Mass-Spring-Damper** (Live)
2. **1-DOF Mass-Spring-Damper + PID Controller** (Planned)
3. **Inverted Pendulum on Cart** (Planned)
4. **DC Motor + Gear Train + Inertial Load** (Planned)
5. **Rolling Disk with Eccentric Mass & Spring** (Planned)
6. **Phase 2 Examiner Authoring:** Declarative JSON schema (`nodes`, `bodies`, `springs`, `dampers`, `joints`, `actuators`) compiled offline via Python/SymPy (`sympy.physics.mechanics`) into equations of motion, LaTeX derivations, and WASM/Canvas system descriptors.

---

## 8. Governance, Licensing & Legal Policy

* **Software Source Code:** PolyForm Noncommercial License 1.0.0 (`LICENSE`).
* **Written Theory, Problems & Schematics:** CC BY-NC-ND 4.0.
* **Identity & Non-Mirroring:** "Hausdorff Space", "Nolad", and "Nolad Lab" marks are reserved; verbatim public clones/mirrors are prohibited.
* **In-App Legal Routes:** `/terms` and `/privacy` (zero tracking, zero accounts, local URL/UI preferences only).
