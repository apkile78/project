# Universe Simulation

A long-term, browser-based project exploring a persistent, autonomous simulation of a universe.

The simulation is the primary product. Survival and exploration are ways to experience it; they do not define or limit what the underlying simulation can represent.

## Core direction

- Simulate an interconnected world whose processes continue independently of the player.
- Build from foundational physical processes toward matter, chemistry, environments, biology, evolution, intelligence, and civilization.
- Treat simulation state as authoritative. Rendering is an optional observer, never the source of truth.
- Make simulation time independent of real-world time and rendering frame rate.
- Expose simulation fidelity, numerical precision, and performance optimizations as distinct, explicit choices.
- Preserve simulation state and history.
- Keep the architecture extensible so new domains can be introduced without replacing the entire engine.

## Repository layout

- `docs/` — project vision, architecture, principles, decisions, and roadmap.
- `src/sim/` — simulation core and domain systems.
- `src/rendering/` — optional visualization and rendering.
- `tests/` — automated tests, including headless simulation tests.
- `tools/editor/` — local-first browser development environment (planned).
- `index.html` — browser application entry point.

## Development philosophy

Local development and testing should be fast and should not require a GitHub Actions workflow for every change. GitHub is the version-control and backup collaboration point, not the interactive development runtime.

The planned in-browser editor will support local project-folder access where the browser permits it. Local file access requires explicit user permission and a compatible secure browser context. Changes remain local unless deliberately committed or synchronized.

## Current status

This repository is being initialized. The documents describe direction and architectural constraints; they do not claim that the corresponding simulation systems or editor have already been implemented.

See [the documentation index](docs/README.md) for the project specifications and current decisions.
