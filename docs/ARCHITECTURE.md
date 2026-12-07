# Architecture

## Status

Initial architectural direction. Detailed APIs and implementation choices remain to be designed and approved as they become necessary.

## Primary separation

The application has two major independent domains:

1. **Simulation** — owns authoritative simulated state and advances modeled processes.
2. **Rendering** — reads simulation state through defined observation interfaces and produces visual output.

The simulation must not import, initialize, or require rendering. Headless execution and testing are mandatory architectural capabilities.

## Initial repository boundaries

- `src/sim/` — simulation lifecycle, state, time, scheduling, models, and domain systems.
- `src/rendering/` — visualization, cameras, lighting, materials, and display-specific code.
- `tests/` — automated verification. Simulation tests must run without graphics.
- `tools/editor/` — planned local-first browser development environment.
- `docs/` — specifications and decisions.

Directories and modules should be added when they have real responsibilities. Avoid creating large numbers of empty folders or speculative abstractions.

## Dependency rules

- Simulation code must never depend on rendering code.
- Rendering may depend on documented simulation observation interfaces.
- User-interface code must not become the authoritative owner of simulation state.
- Domain systems should communicate through explicit contracts rather than hidden cross-module mutation.
- Tests should be able to instantiate and exercise simulation components independently.
- Browser APIs should be isolated behind adapters when they are not fundamental to the simulation model.

## Time and execution

Simulation time is distinct from wall-clock time and display frame rate. The design must support pausing, stepping, and configurable progression. Different modeled processes may require different numerical methods and characteristic time scales; synchronization and coupling must be explicitly designed rather than assumed.

## Fidelity and optimization

Keep these concepts distinct:

- **Model/detail level:** which phenomena and degrees of freedom are represented.
- **Numerical accuracy:** precision, tolerances, and numerical error.
- **Optimization:** how calculations are accelerated, cached, approximated, or scheduled.

An optimization must document whether it preserves results or introduces approximation. The engine must not silently remove a physical process merely because performance is poor.

## Persistence

Saved data should represent simulation state and relevant history, not screenshots or renderer-specific objects. Persistence formats need versioning and migration strategies before they become long-lived.

## Performance

The engine must not assume that every process completes within one display frame. Work may be incremental, asynchronous, or long-running. The architecture should make computational cost observable and allow users to choose trade-offs.

## Browser and local development

The target development workflow is browser-based and local-first. The planned editor may use browser-supported local filesystem access after explicit permission. It must clearly distinguish local files from remote GitHub content. Local execution and tests should not require a remote CI workflow for each edit.
