# Design Principles

These principles guide implementation. If a proposed feature conflicts with them, document the conflict and resolve it deliberately.

1. **Simulation first.** The simulated world, not its graphics or user interface, is the product's source of truth.
2. **Rendering is optional.** A simulation must run and be tested headlessly.
3. **Causality matters.** Modeled events should follow explicit rules and interactions rather than arbitrary scripted outcomes.
4. **Systems connect.** Physics, chemistry, environments, biology, and later systems should exchange meaningful information through defined interfaces.
5. **Emergence over content lists.** Prefer general rules that can produce varied outcomes over manually enumerating every possible object or organism, where scientifically and computationally appropriate.
6. **Be honest about models.** Distinguish established science, hypotheses, approximations, and fictional assumptions.
7. **Expose trade-offs.** Detail level, numerical precision, and optimization are separate controls.
8. **No silent simplification.** If a performance mode changes the model or loses information, disclose that behavior.
9. **Time is explicit.** Simulation time must not be implicitly tied to frame rate or wall-clock time.
10. **Persistent consequences.** State changes and history should survive observation changes and, eventually, application restarts.
11. **Headless testability.** Simulation systems must be verifiable without rendering.
12. **Evolutionary architecture.** Start small, preserve working experiments, and refactor with documented reasons.
13. **Local-first workflow.** Editing, running, and routine tests should happen locally in the browser when possible; remote CI is supplementary.
14. **Explainable implementation.** Important architectural and scientific choices should be documented and explained, including limitations.
