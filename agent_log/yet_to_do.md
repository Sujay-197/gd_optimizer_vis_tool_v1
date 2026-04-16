# LossScape — Yet To Do

## Milestone 1: Foundation (Session 1) ✅
- [x] Initialize Vite + TypeScript project
- [x] Install Three.js dependency
- [x] Create base HTML/CSS layout (toolbar, canvas, side panel, bottom bar)
- [x] Implement `src/surfaces/types.ts` — SurfaceDef interface
- [x] Implement `src/optimizers/types.ts` — OptimizerDef, OptimizerState
- [x] Implement `src/math/linalg.ts` — eigenvalues2x2, det2x2
- [x] Implement `src/math/gradient.ts` — analytical + FD dispatcher
- [x] Implement `src/math/hessian.ts` — numerical Hessian + classification
- [x] Implement `src/store/events.ts` — typed event bus
- [x] Implement `src/store/appState.ts` — reactive store

## Milestone 2: Surfaces (Session 1) ✅
- [x] `src/surfaces/bowl.ts`
- [x] `src/surfaces/saddle.ts`
- [x] `src/surfaces/rosenbrock.ts`
- [x] `src/surfaces/ackley.ts`
- [x] `src/surfaces/himmelblau.ts`
- [x] `src/surfaces/beale.ts`
- [x] `src/surfaces/plateau_cliff.ts`
- [x] `src/surfaces/index.ts` — SurfaceRegistry

## Milestone 3: Optimizers (Session 1) ✅
- [x] `src/optimizers/sgd.ts`
- [x] `src/optimizers/adam.ts`
- [x] `src/optimizers/rmsprop.ts`
- [x] `src/optimizers/adagrad.ts`
- [x] `src/optimizers/index.ts` — OptimizerRegistry

## Milestone 4: Renderers (Session 1) ✅
- [x] `src/renderers/surface3d.ts` — Three.js mesh, camera, lighting
- [x] `src/renderers/contour2d.ts` — heatmap + contour iso-lines
- [x] `src/renderers/gradientField.ts` — vector field arrows
- [x] Paths rendered inline in contour2d.ts and surface3d.ts
- [x] `src/renderers/slicePlot.ts` — 1D loss slice canvas

## Milestone 5: Simulation Engine (Session 1) ✅
- [x] `src/simulation/race.ts` — optimizer race with animation loop
- [x] `src/simulation/perturbation.ts` — fan of perturbed starts
- [x] `src/simulation/slice.ts` — parameterized 1D loss path

## Milestone 6: UI Components (Session 1) ✅
- [x] Toolbar — surface select, view toggle, overlays, action buttons (in main.ts)
- [x] Side panel — readout, hessian detail, race summary, slice plot, optimizer toggles (in main.ts)
- [x] Bottom bar — sliders + status text (in main.ts)
- [x] Readout panel — live point inspector (in main.ts)
- [x] Hessian popup — 2x2 matrix display on click (in main.ts)
- [x] Race summary — post-race table (in main.ts)

## Milestone 7: Export + Polish (Session 1) ✅
- [x] `src/export/json.ts` — export paths as JSON
- [x] `src/export/screenshot.ts` — canvas screenshot as PNG
- [x] Gradient mode toggle (analytical vs FD)
- [x] Edge case: toast "Set a start point first" on Race/Perturb without start point
- [x] Domain clamping in optimizer race

## Milestone 8: Verification & Polish (Remaining)
- [x] Add Full (300x300) Hessian X-ray mode toggle (currently only Fast 150x150)
- [x] Add custom equation surface input (equation + domain ranges) and integrate with 3D + GD pipeline
- [x] FD error heatmap overlay (show |grad_analytical - grad_fd|)
- [ ] Acceptance criteria AC_RENDERING — visual check all 7 surfaces in all 3 views
- [ ] Acceptance criteria AC_MATH — convergence tests (bowl SGD, rosenbrock Adam)
- [ ] Acceptance criteria AC_INTERACTION — click, race, slice, export
- [ ] Acceptance criteria AC_EDGE_CASES — boundary, divergence, rapid toggle
- [ ] Extract UI components into separate modules (optional refactor)
