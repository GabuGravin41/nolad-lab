## Summary
Describe the changes in this pull request and reference the related issue number (if applicable).

## Type of Change
- [ ] New mechanical system (`engine/` + `web/`)
- [ ] Worked exam problem or theory module update
- [ ] UI / plotting / mobile responsiveness fix
- [ ] Physics / numerical integration bug fix

## Verification Checklist
- [ ] `cd engine && cargo test -- --nocapture` passed (required if any Rust code changed)
- [ ] Rebuilt WASM cleanly via `wasm-pack build --target web --release --out-dir ../web/src/wasm-pkg` and removed `web/src/wasm-pkg/.gitignore` (required if Rust code changed)
- [ ] `cd web && npm run build` (`tsc -b && vite build`) exited cleanly with zero errors
- [ ] All technical prose uses neutral, third-person academic style with SI units defined
- [ ] All changes conform to the repository licence terms (`PolyForm Noncommercial 1.0.0` / `CC BY-NC-ND 4.0`)
