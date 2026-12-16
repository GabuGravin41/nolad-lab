# Nolad Lab

Interactive Engineering Mechanics & Control Systems platform — a "living exam paper" where students manipulate physical mechanisms on a paper-and-ink 2D canvas, tune parameters in real time, and inspect synchronized time-domain trajectories, frequency-domain plots (Bode, Nyquist, Pole-Zero, Step), and collapsible LaTeX derivations.

A child project of [Hausdorff Space](https://hausdorff-space.vercel.app) and sibling of [Nolad](https://nolad-sigma.vercel.app).

---

## Architecture

* **Rust → WebAssembly Engine (`engine/`)**: Fixed-substep RK4 numerical integration, state-space linearization, complex frequency response $G(j\omega)$, phase unwrapping, stability margins, eigenvalues, and step response metrics powered by `nalgebra` and `num-complex`.
* **Living Exam Paper UI (`web/`)**: Vite + React + TypeScript + Tailwind CSS + KaTeX + Zustand with URL query synchronization so any system configuration is directly shareable.
* **Zero Server Compute & Static Vercel Deploy**: Pre-compiled WASM artifacts live in `web/src/wasm-pkg/`, so Vercel deploys a fast static bundle with zero backend runtime.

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
cargo test
wasm-pack build --target web --release --out-dir ../web/src/wasm-pkg
```

---

## Deploy on Vercel

1. Push this repository to GitHub (`https://github.com/GabuGravin41/nolad-lab.git`).
2. Import the repository in Vercel. The root `vercel.json` builds `web/` into `web/dist` automatically (or set Root Directory to `web` using `web/vercel.json`).
3. No environment variables or database required.

---

## Licences & Terms

* Source code (`engine/`, `web/src/`): **PolyForm Noncommercial 1.0.0** (free for personal study, academic coursework, teaching, and noncommercial research; commercial use requires written permission).
* Written theory, LaTeX derivations, worked problem sets, and schematics: **CC BY-NC-ND 4.0** (noncommercial sharing with attribution only; no commercial redistribution or public mirrors).
* Trademarks & identity: **"Hausdorff Space"**, **"Nolad"**, **"Nothing Lost After Deadline"**, and **"Nolad Lab"** are reserved names and may not be used to deploy verbatim mirrors or clone deployments.

See [`LICENSE`](LICENSE), `/terms`, and `/privacy` in the web application for full details.

## Contact

* Hausdorff Space: [hausdorffspace2@gmail.com](mailto:hausdorffspace2@gmail.com)
* Dalton Omondi: [daltonomondi588@gmail.com](mailto:daltonomondi588@gmail.com)
