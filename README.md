# Nolad Lab

Interactive Engineering Mechanics & Control Systems platform — a browser-based "living exam paper" where students manipulate physical mechanisms directly on a 2D canvas, vary parameters in real time, and inspect synchronized time-domain trajectories, frequency-domain plots (Bode, Nyquist, Pole-Zero, Evans Root Locus, Step Response), live block diagrams, and collapsible KaTeX derivations.

A child project of [Hausdorff Space](https://hausdorff-space.vercel.app) and sibling of [Nolad](https://nolad-sigma.vercel.app).

---

## Implemented Modules

| Module | Coverage | Interactive Features |
| :--- | :--- | :--- |
| **System 01 — 2-DOF Coupled MSD** | Normal modes, beating, anti-resonance, collocated vs. non-collocated phase | Direct body dragging with wall/collision bounds, Overlay + 6-channel plots, Bode/Nyquist/Pole-Zero/Step, live block diagram, 10 graded problems |
| **System 02 — 1-DOF MSD + PID** | Closed-loop PID tracking, saturation, anti-windup, Routh–Hurwitz margin, Root Locus | Draggable setpoint & block, Root Locus + Bode/Nyquist/Step, Design Target Checker, 6 graded problems |
| **System 03 — 12-DOF Flagship ("Problem 7")** | Rigid beam (`z, β, φ`), eccentric disk (`x, ψ`), rack-pinion inerter & shaft torque (`θ₆, τ₆`), guided absorber (`m₃, m₄, m₅`), double pendulum + telescoping collar (`θ₇, θ₈, s`) | Multi-body dragging, subsystem DOF locks, 9-channel trajectory grid, Toggle Labels/Trail, 4 graded problems |
| **General Theory (`/theory`)** | 12 shared foundational modules across 4 pillars | Progressive-depth collapsibles (`DeepSection`), signal-flow block diagrams, direct simulation links |

---

## For Lecturers & Classroom Adoption

Nolad Lab runs completely client-side with **zero accounts, zero paywalls, and zero backend servers**, making it directly usable in university lectures, tutorial sheets, and student self-study:

* **Shareable Exact Scenarios:** Every system page mirrors its physical parameters, controller gains, gear inertias, and lock flags in the URL query string (e.g., `/systems/coupled-msd/lab?m1=2.00&m2=0.50&k1=18.00&k2=4.50...`). Lecturers can embed links inside lecture slides, LMS pages, or problem sheets so students open the exact operating regime immediately.
* **Classroom & Coursework Permission:** Use in lectures, assignments, problem sets, and noncommercial academic research is expressly permitted without prior request (attribution appreciated; see [LICENSE](LICENSE)).
* **Contribute Custom Exam Systems or Problems:** See [CONTRIBUTING.md](CONTRIBUTING.md) and `/contribute` in the web application to submit course problems or propose new mechanisms.

---

## Architecture

* **Rust -> WebAssembly Engine (`engine/`):** Fixed-substep RK4 numerical integration, state-space linearization, complex frequency response $G(j\omega)$, phase unwrapping, gain/phase margins, eigenvalues, and Root Locus sweeps powered by `nalgebra` and `num-complex`.
* **Paper-and-Ink UI (`web/`):** Vite + React + TypeScript + Tailwind CSS + KaTeX + Zustand with `devicePixelRatio`-scaled Canvas 2D mechanical renderers and engineering graph-paper plots.
* **Zero Server Compute & Static Vercel Deploy:** Pre-compiled WASM artifacts live in `web/src/wasm-pkg/`, so Vercel builds only the Vite React bundle with no backend runtime.

---

## Local Development

### 1. Run the Web App (uses pre-compiled WASM in `web/src/wasm-pkg/`)

```bash
cd web
npm install
npm run dev
```

### 2. Rebuild the Rust/WASM Engine & Run Physics Tests

Requires Rust (`stable`), the `wasm32-unknown-unknown` target, and `wasm-pack`:

```bash
cd engine
cargo test -- --nocapture
wasm-pack build --target web --release --out-dir ../web/src/wasm-pkg
```

Delete the auto-generated `web/src/wasm-pkg/.gitignore` if present so static deployments track the compiled WASM artifact.

---

## Contributing & Open Roadmap

Contributions are welcome across Rust physics models, Canvas 2D components, worked university problems, theory modules, and UI/plotting polish. Review [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) before opening a pull request.

Open roadmap tasks ready for contributors:
* **System 04:** Inverted Pendulum on Cart
* **System 05:** DC Motor + Gear Train + Inertial Load
* **System 06:** Rolling Disk with Eccentric Mass & Spring
* **Phase 2 Declarative Compiler:** Offline JSON-to-SymPy/Rust mechanism generator (`SPEC.md`)

---

## Deploy on Vercel

1. Push to GitHub (`https://github.com/GabuGravin41/nolad-lab.git`).
2. Import the repository in Vercel. Root `vercel.json` builds `web/` into `web/dist` automatically (or set Root Directory to `web` using `web/vercel.json`).
3. No environment variables or database required.

---

## Licences & Terms

* Source code (`engine/`, `web/src/`): **PolyForm Noncommercial 1.0.0** (free for personal study, academic coursework, teaching, and noncommercial research; commercial use requires written permission).
* Written theory, LaTeX derivations, worked problem sets, and schematics: **CC BY-NC-ND 4.0** (noncommercial sharing with attribution only; no commercial redistribution or public mirrors).
* Trademarks & identity: **"Hausdorff Space"**, **"Nolad"**, **"Nothing Lost After Deadline"**, and **"Nolad Lab"** are reserved names and may not be used to deploy verbatim mirrors or clone deployments.

See [`LICENSE`](LICENSE), `/terms`, `/privacy`, and `/contribute` in the web application for details.

## Contact

* Hausdorff Space: [hausdorffspace2@gmail.com](mailto:hausdorffspace2@gmail.com)
* Dalton Omondi: [daltonomondi588@gmail.com](mailto:daltonomondi588@gmail.com)
