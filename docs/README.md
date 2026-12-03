# Project documentation

This directory is the project's design and engineering reference.

## Start here

- [Foundational principles](principles.md) — what the project is trying to preserve.
- [Architecture](architecture.md) — system boundaries and ownership.
- [Simulation model](simulation-model.md) — current physics implementation and its limitations.
- [Rendering and observation](rendering.md) — how the world is presented and controlled.
- [Coordinates and scale](coordinates.md) — world positions, precision, and viewing scale.
- [Testing and validation](testing.md) — how changes are checked.
- [Roadmap](roadmap.md) — possible next work, not promises or required outcomes.

## What is authoritative?

These documents define intended principles, boundaries, and accepted design decisions. Source code defines what the current program actually does. Automated tests define executable expectations for specific behavior.

When they disagree:

1. Do not hide the disagreement or assume the implementation is correct.
2. If the code is wrong, change the code and add or update tests.
3. If the design has intentionally changed, update the relevant documentation in the same change.
4. If the correct behavior is uncertain, record the uncertainty and investigate before declaring a rule.

The README at the repository root is a short overview. Detailed design belongs here.

## Documentation discipline

- Distinguish current behavior from planned behavior.
- Label approximations, assumptions, and known limitations.
- Do not describe a feature as implemented until it exists and is tested.
- Prefer testable statements over vague claims.
- Keep documents focused; link related topics instead of copying entire sections.
