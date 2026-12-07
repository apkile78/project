# Simulation

This directory will contain the authoritative simulation implementation.

Rules:
- No imports from `src/rendering/`.
- No dependency on a rendered frame or browser display.
- Keep domain logic testable without graphics.
- Document model assumptions, units, numerical methods, and known limitations.
- Do not treat placeholder or illustrative calculations as physically validated models.

The first implementation milestone is the headless simulation core and controllable simulation clock. No simulation engine is implemented yet.
