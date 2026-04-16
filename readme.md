# LossScape Workspace Technical Summary

## 1. Project Identity

- Project: LossScape
- Version baseline: 0.1.x (Vite + TypeScript SPA)
- Domain: optimization visualization for machine learning education
- Core mapping: scalar loss field over a 2D parameter plane, i.e. $f: \mathbb{R}^2 \to \mathbb{R}$
- Intended use: interactive intuition-building for gradient dynamics, curvature, and optimizer behavior

## 2. Academic Motivation

LossScape is designed as a computational teaching instrument for optimization landscapes. Instead of only plotting training loss versus iteration, it exposes geometry directly:

- local and global minima,
- saddle behavior,
- plateaus and cliffs,
- optimizer-specific trajectories,
- gradient approximation error.

This supports classroom and self-study work in numerical optimization, deep learning foundations, and nonlinear systems.

## 3. Theoretical Model

### 3.1 Optimization Problem

Given $f(x,y)$, simulate iterative updates:

$$
\theta_{t+1} = \theta_t + \Delta_t, \quad \theta_t = (x_t, y_t)
$$

where $\Delta_t$ is optimizer-specific and depends on gradient estimate $\nabla f(\theta_t)$.

### 3.2 Gradient Modes

- Analytical mode: uses hand-coded gradients when provided by a surface definition.
- Finite-difference mode (central difference):

$$
\frac{\partial f}{\partial x} \approx \frac{f(x+h,y)-f(x-h,y)}{2h},
\quad
\frac{\partial f}{\partial y} \approx \frac{f(x,y+h)-f(x,y-h)}{2h}
$$

with $h = 10^{-4}$ in current implementation.

### 3.3 Curvature (Hessian) Classification

Numerical Hessian is estimated and classified via eigenvalue sign pattern:

- local min: $\lambda_1 > 0, \lambda_2 > 0$
- local max: $\lambda_1 < 0, \lambda_2 < 0$
- saddle: $\lambda_1\lambda_2 < 0$
- flat: near-singular determinant threshold

### 3.4 FD Error Overlay Metric

Contour overlay compares analytical and finite-difference gradients using relative error:

$$
\text{relErr}(x,y) = \frac{\|\nabla f_{analytical} - \nabla f_{fd}\|_2}{\|\nabla f_{analytical}\|_2 + 10^{-8}}
$$

Rendered as gray-to-red heatmap with threshold contour at $0.01$.

## 4. Implemented Surface Library

Built-in analytical benchmark set:

- Bowl (convex reference)
- Saddle
- Rosenbrock
- Ackley
- Himmelblau
- Beale
- Plateau-Cliff

Additional implemented extension:

- Custom Equation surface (runtime expression + user-defined domain)

Custom equation parser allows math expressions over $(x,y)$ with controlled identifier whitelist and blocked dangerous tokens.

## 5. Optimizers and Simulation Engine

Implemented optimizers:

- SGD (with momentum)
- Adam
- RMSprop
- Adagrad

Simulation behavior:

- Multi-optimizer race computes full trajectories from a shared start point.
- Convergence criterion: gradient norm threshold ($10^{-5}$) or max-step termination.
- Hard step cap: 2000.
- Domain clamp factor: 1.5x range envelope to prevent runaway instability.
- Outputs per optimizer: path, final point, final loss, grad norm, converged flag.

## 6. Visualization Stack

### 6.1 3D View

- Three.js surface mesh with orbit camera.
- Viridis-like color mapping.
- Path traces and start marker projected in surface coordinates.
- Mesh density controllable.

### 6.2 Contour View

- Canvas heatmap + contour lines.
- Overlays:
  - Hessian X-ray (Fast 150 or Full 300 resolution)
  - FD error heatmap with 0.01 threshold contour
  - Optimizer paths
  - Perturbation fan paths

### 6.3 Gradient Field View

- Vector field arrows (descent direction) over grid.
- Magnitude-based color and zero-gradient markers.

### 6.4 Auxiliary Visual Analytics

- Side-panel point inspector: $(x,y), f, \|\nabla f\|,$ Hessian class.
- Hessian detail matrix popup on click.
- 1D slice plot between selected points.

## 7. UI / Interaction Model (Current)

- Top toolbar grouped into fieldsets: Surface, View, Gradient, Overlays.
- Bottom bar contains hyperparameter sliders and action controls.
- Action controls currently in bottom bar: Race, Perturb, Loss Slice, Reset.
- Export button group was removed from current UI layout during refinement.

Important implementation note:

- Export modules still exist in source tree, but export UI flow is currently detached.

## 8. Software Architecture

Project is modular but orchestrated from a central entry point.

### 8.1 Core Orchestration

- `src/main.ts`: UI wiring, event handlers, render dispatch, simulation trigger flow.
- `src/store/appState.ts`: mutable reactive state model (view mode, overlays, hyperparams, paths).
- `src/store/events.ts`: typed event bus (minimal pub/sub utility).

### 8.2 Domain Modules

- `src/surfaces/*`: function definitions and registry.
- `src/optimizers/*`: optimizer definitions and state transitions.
- `src/math/*`: gradient, Hessian, linear algebra helpers.
- `src/simulation/*`: race, perturbation, slice computation.
- `src/renderers/*`: 3D, contour, gradient field, slice rendering.

## 9. Build and Toolchain

- Runtime/bundler: Vite
- Language: TypeScript (strict mode)
- Graphics: Three.js + Canvas 2D
- Deploy support: gh-pages script

Key scripts:

- `npm run dev`
- `npm run build`
- `npm run preview`
- `npm run deploy`

## 10. Alignment vs Original PRD

Originally planned and currently implemented:

- Multi-surface visualization across 3 modes.
- 4 optimizer race simulation.
- Gradient mode toggle.
- Hessian X-ray overlay with quality modes.
- FD error overlay.
- Perturbation probe and 1D slice analysis.
- Custom equation input (was originally out-of-scope V1, now implemented).

Known drift from earlier milestones:

- Export UI actions removed from current top/bottom controls.
- Acceptance test checklist items remain open in logs.

## 11. Current Outstanding Work (From Logs)

Still listed as pending in `agent_log/yet_to_do.md`:

- AC_RENDERING visual acceptance checks
- AC_MATH convergence checks
- AC_INTERACTION end-to-end checks
- AC_EDGE_CASES stress checks
- Optional component extraction refactor from `main.ts`

## 12. Research / Teaching Use Cases

This workspace can directly support:

- Demonstration of optimizer trajectory differences on ill-conditioned landscapes.
- Numerical gradient checking lectures via FD error overlay.
- Curvature-driven interpretation of critical points.
- Initialization sensitivity studies (perturbation fan).
- Slice-based line-search intuition and mode-connectivity discussions.

## 13. Reproducibility and Experiment Protocol

Suggested repeatable protocol for academic demos:

1. Select fixed surface (e.g., Rosenbrock), fixed start point, fixed max steps.
2. Run all optimizers with same learning-rate baseline.
3. Record race summary table metrics.
4. Toggle Hessian and FD error overlays for interpretation.
5. Repeat over multiple starts and compare convergence statistics.

For quantitative extension, trajectories can be logged from simulation state and post-processed externally.

## 14. Risks and Limitations

- 2D parameter space only; not representative of full NN weight-space dimensionality.
- Numerical differentiation/Hessian approximations are sensitive to step size and scale.
- Browser CPU rendering may limit very high-resolution or heavy repeated simulations.
- Centralized `main.ts` can impede maintainability until UI extraction refactor is completed.

## 15. Overall Technical Assessment

The workspace is a strong educational optimization sandbox with clear mathematical grounding and practical visual instrumentation. It is already suitable for advanced classroom demonstrations and exploratory optimizer analysis. The main next milestone is not feature breadth, but formal validation and refactoring for long-term maintainability and experimental rigor.
