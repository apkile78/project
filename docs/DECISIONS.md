# Decisions

This file records project decisions and their status. Recommendations are not approved decisions until the project owner confirms them.

## Approved direction

### Simulation is the primary product
The project is a general-purpose universe simulator, with survival and exploration as ways to experience it. It is more simulator than unrestricted sandbox.

### Autonomous and persistent world
The simulated world should be able to evolve without continuous player control and retain meaningful state and history.

### Simulation and rendering are independent
Rendering is optional. Simulation state is authoritative and must be executable and testable without graphics.

### Time is independently controlled
Simulation time is distinct from real-world time and rendering frame rate.

### Explicit fidelity and optimization
Model detail, numerical accuracy, and computational optimization must be distinguishable. Trade-offs should be visible rather than silently imposed.

### Evolutionary custom engine
Begin with a small custom foundation and expand or replace components deliberately as the project develops.

### Local-first development
Routine editing, running, and testing should happen locally in a browser-based environment where possible. GitHub Actions should not be required for every development iteration.

### Repository organization
Use `docs/`, `src/sim/`, `src/rendering/`, `tests/`, `index.html`, and a root `README.md`. A local development environment is planned under `tools/editor/`.

## Proposed / not yet implemented

- Browser-based code editor with local folder access.
- Local runtime and in-browser test runner.
- Local Git integration or browser-compatible Git workflow.
- Simulation subsystem APIs and numerical architecture.
- Specific rendering library, simulation library, or physics implementation.

## Recording future decisions

For each significant decision, record:
- Date.
- Status (proposed, approved, implemented, deferred, or superseded).
- Decision.
- Reasoning and alternatives considered.
- Consequences and follow-up work.
