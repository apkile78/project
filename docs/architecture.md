# Architecture

## Core boundary

The intended dependency direction is:

`user input / interface → application orchestration → simulation`

`simulation snapshots → renderer → display`

The simulation must not depend on Three.js, the DOM, browser input, or rendering objects.

## Current modules

| Module | Responsibility | Must not own |
|---|---|---|
| `src/simulation.ts` | Authoritative particle state, simulation time, integration, and current force model | Camera, meshes, DOM, Three.js |
| `src/world-coordinate.ts` | Shared world-position representation and coordinate arithmetic | Rendering or physical laws |
| `src/spatial-index.ts` | Sparse spatial lookup structure | Authoritative physics or decisions about which long-range forces may be ignored |
| `src/renderer.ts` | Three.js scene, camera, controls, visual objects, and conversion to observer-relative render coordinates | Authoritative entity state or physical evolution |
| `src/main.ts` | Connects interface, simulation, and renderer; handles application-level orchestration | Becoming a second physics engine |
| `src/style.css` | Presentation styling | Simulation rules |

## State ownership

- The simulation owns physical entities and simulation time.
- The renderer owns observer/camera state and render-only objects.
- The application layer connects input to simulation commands and sends read-only snapshots to the renderer.
- Other systems should read the simulation through explicit snapshots or query APIs rather than mutating internal state.

A renderer may request an action through the application layer, but it must not directly rewrite simulated positions, velocities, or physical properties.

## Snapshot boundary

The simulation exposes detached snapshots for observation. A snapshot is data describing the world at a point in simulation time; it is not a live mutable reference to the simulation's internal objects.

Future observer systems (measurement tools, maps, inspectors, remote views) should follow the same read-only boundary.

## Independence requirement

The simulation should remain usable in a non-visual environment for automated tests, batch experiments, or future alternate renderers. Replacing Three.js must not require rewriting the physical model.

## Change rule

When adding a subsystem, document:
1. what state it owns;
2. what it reads;
3. what it may change;
4. which modules it may depend on;
5. how its behavior is tested.
