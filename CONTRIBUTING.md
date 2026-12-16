# Contributing to Nolad Lab

Nolad Lab is a browser-based engineering mechanics and control systems platform built by Hausdorff Space using a Rust/WebAssembly numerical engine (`engine/`) and a React/TypeScript interface (`web/`).

Contributions from students, lecturers, practicing engineers, and software developers are welcome across four tracks. All contributors are expected to follow [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) and agree that contributions are licensed under the repository licence terms in [LICENSE](LICENSE).

---

## Contribution Tracks

### 1. New Mechanical & Control Systems (Rust + Canvas 2D)

Adding a canonical physical system spans both `engine/` and `web/`:

1. **Rust numerical engine (`engine/src/systems/<system_id>.rs`):**
   - Implement the nonlinear or linear state equations using the shared RK4 integrator (`crate::rk4::rk4_step`) and `nalgebra` / `num-complex` control helpers (`crate::controls`).
   - Enforce physical bounds and contact/non-interpenetration constraints where rigid bodies share a guide track or stop.
   - Add deterministic unit tests in the module verifying analytical properties (energy conservation in conservative mode, analytical eigenvalues/zeros, steady-state limits, or physical bounds).
2. **WASM bindings (`engine/src/lib.rs` & `web/src/engine/wasmLoader.ts`):**
   - Export a clean `#[wasm_bindgen]` engine struct returning flat typed vectors to keep allocation overhead minimal.
   - Rebuild WASM artifacts (`wasm-pack build --target web --release --out-dir ../web/src/wasm-pkg`), remove the regenerated `web/src/wasm-pkg/.gitignore`, and delete temporary build caches if needed.
3. **UI, Store & Visualization (`web/src/`):**
   - Create a Zustand store (`web/src/store/use<System>Store.ts`) with URL query-parameter synchronization so every system configuration can be bookmarked or cited directly.
   - Build a procedural Canvas 2D stage (`web/src/renderer/<System>Stage.tsx`) composed from `web/src/renderer/primitives.ts` with `devicePixelRatio` scaling, interactive dragging, and clean compact resizing inside `Lab` splitters.
   - Add synchronized plots (`SparklineGrid`, and `Bode` / `Nyquist` / `PoleZero` / `RootLocus` on `/controls` where LTI linearization applies).
   - Author the specific `/model` derivations, live block diagrams, and `/problems` set.

**Starter systems open for contribution:**
* **System 04:** Inverted Pendulum on Cart (nonlinear dynamics, upright Jacobian linearization, RHP pole stabilization).
* **System 05:** DC Motor + Gear Train + Inertial Load (reflected rotational inertia, electrical/mechanical time constants, Bode/Nyquist margins).
* **System 06:** Rolling Disk with Eccentric Mass & Spring (coupled translation–rotation with no-slip traction transition).

### 2. Worked Exam Problems & Curricula (`web/src/pages/*ProblemsPage.tsx`)

Lecturers and teaching assistants can contribute university-level problems:
* Tag difficulty (`Easy`, `Moderate`, `Difficult`) and track (`Exam Prep`, `Control Design`, `Mechanics`, `Nonlinear`, `Research`).
* State given parameters with explicit SI units.
* Provide collapsible step-by-step analytical derivations rendered in KaTeX.
* Include `NumericCheck` inputs with mathematically verified expected values and relative/absolute tolerances.
* Attach a direct Lab link with query parameters pre-loaded to match the problem statement.

### 3. General Theory Modules & Block Diagrams (`web/src/data/theoryPillar*.tsx`)

Twelve shared theoretical modules live under `/theory/:topicId`, spanning Lagrangian mechanics, state-space linearization, normal modes, block diagrams, PID control, Routh–Hurwitz, Root Locus, Bode, Nyquist, and pole placement.

**Writing standard:**
* Use neutral, declarative, third-person scientific prose.
* Define every symbol together with its domain and SI unit next to the equation where it first appears.
* Derive multi-step results one transformation per displayed equation line, stating the operation performed in words.
* Avoid promotional phrasing, imperatives addressed to nobody, and exclamation marks.

### 4. Frontend, Plotting & Accessibility (No Rust Toolchain Needed)

Because pre-compiled WASM binaries live in `web/src/wasm-pkg/`, contributors working only on UI, KaTeX formatting, Canvas rendering polish, mobile responsiveness, or TypeScript bug fixes do **not** need Rust installed:

```bash
cd web
npm install
npm run dev
```

---

## Development Setup

### Prerequisites
* **Frontend only:** Node.js `>= 18` and npm.
* **Rust + WASM engine:** Rust stable toolchain (`rustup target add wasm32-unknown-unknown`) and [`wasm-pack`](https://rustwasm.github.io/wasm-pack/).

### Rebuilding Rust & WASM

```bash
cd engine
cargo test -- --nocapture
wasm-pack build --target web --release --out-dir ../web/src/wasm-pkg
```

> **Note:** `wasm-pack` writes a `.gitignore` inside `web/src/wasm-pkg/` that ignores all `.wasm` files. Delete `web/src/wasm-pkg/.gitignore` after rebuilding so static deployments on Vercel keep the compiled WASM binary tracked in Git.

---

## Pull Request Checklist

1. Open or reference an issue describing the proposed system, problem, or fix.
2. Run `cargo test` inside `engine/` whenever Rust files are modified (all tests must pass).
3. Run `npm run build` (`tsc -b && vite build`) inside `web/` with zero TypeScript or bundling errors.
4. Confirm every modified lab route preserves shareable URL query-parameter sync (`?m1=...`, `?kp=...`, `?j6=...`).
5. Confirm all prose and equations follow the neutral scientific writing style and KaTeX equations stay contained cleanly on mobile (`360px` width) as well as desktop viewports.

---

## Licences

* Source code (`engine/`, `web/src/`): **PolyForm Noncommercial 1.0.0**
* Derivations, theory modules, problem sets, and schematics: **CC BY-NC-ND 4.0**
* Reserved project identifiers: **"Hausdorff Space"**, **"Nolad"**, **"Nothing Lost After Deadline"**, and **"Nolad Lab"** (see [LICENSE](LICENSE)).

For academic adoption questions, curriculum integration, or contributor coordination, contact:
* Hausdorff Space: [hausdorffspace2@gmail.com](mailto:hausdorffspace2@gmail.com)
* Dalton Omondi: [daltonomondi588@gmail.com](mailto:daltonomondi588@gmail.com)
