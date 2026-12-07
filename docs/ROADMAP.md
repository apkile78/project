# Roadmap

This roadmap is a proposed sequence, not a promise that each phase will be completed exactly as written. Dependencies and discoveries may change the order.

## Phase 0 — Project foundation

- [x] Initialize repository documentation and top-level structure.
- [ ] Establish technical constraints and browser support targets.
- [ ] Define contribution and change workflow.
- [ ] Design the local development editor requirements.

## Phase 1 — Headless simulation foundation

- [ ] Define simulation lifecycle and ownership of state.
- [ ] Design simulation clock, pause, step, and rate controls.
- [ ] Design deterministic execution and random-number handling.
- [ ] Define subsystem registration and scheduling.
- [ ] Establish state inspection and event/measurement interfaces.
- [ ] Add automated tests that run without rendering.

## Phase 2 — Numerical and spatial foundations

- [ ] Define units and dimensional consistency rules.
- [ ] Define numerical representations and precision policies.
- [ ] Design coordinate and reference-frame concepts.
- [ ] Establish reproducible experiment and validation methods.

## Later areas of exploration

- Fundamental physics and fields.
- Particles, nuclear processes, and matter.
- Chemistry and materials.
- Planetary and environmental systems.
- Biology, evolution, and ecology.
- Intelligence, societies, and technology.
- Optional rendering and scientific visualization.
- Survival and exploration experience.
- Alternative cosmological models.
- Performance profiling, fidelity controls, persistence, and scale.

The order of optional rendering and simulation-domain work remains open. Rendering is architecturally independent and must not block headless simulation development.
