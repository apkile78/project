# Project Vision

## Product

Create a general-purpose, persistent universe simulation. The simulated universe is the primary product; an interactive survival experience is one way to inhabit and observe it.

This is more simulator than sandbox. The goal is not unrestricted god-like manipulation or arbitrary destruction. The world should evolve through its modeled processes, and the player should primarily interact with it as a participant subject to its rules.

## Intended scope

The long-term subject matter may include:

- Cosmology and the evolution of space and time.
- Fundamental physics, fields, particles, energy, and matter.
- Nuclear processes and the formation of elements.
- Chemistry, molecules, materials, and phase changes.
- Planetary environments, atmospheres, oceans, geology, and climate.
- Biology, origins of life, cells, genetics, metabolism, and evolution.
- Ecosystems, intelligence, societies, technology, and civilization.

These are long-term areas of investigation, not claims that every scale can be simulated exactly or simultaneously on ordinary hardware.

## Autonomous world

The simulation should be capable of progressing without continuous player control. Processes should have causes and consequences, and the world should retain state and history.

The player may explore, survive, observe, measure, learn, and influence the world through actions available within it. The player is not assumed to have unrestricted control over reality.

## Fidelity and computational cost

The project aims to represent underlying processes where practical, rather than limiting its conceptual scope to what can be rendered in real time.

Maximum-detail modes may be extremely slow. Users should be able to select explicit calculation models and optimizations. The project must communicate what a selected model represents and what accuracy or information it gives up.

No claim is made that a complete, exact, particle-by-particle simulation of an entire universe is computationally achievable. The ambition is to build a coherent, extensible simulator with clearly stated models and limitations.

## Rendering

Rendering is optional and independent of simulation. The simulation must be able to run, advance, save, and be tested without creating a visual scene.

Visualizations should observe simulation state. They must not become authoritative owners of physical or world state.

## Scientific approach

Use established science where appropriate. Treat open scientific questions and speculative cosmological proposals as models with explicit assumptions and uncertainty, not as established facts. Different hypothetical models may be explored without asserting that they are all simultaneously true.

## Development approach

Build an evolutionary custom engine: begin with a small, understandable foundation and extend or replace components deliberately as requirements become clearer. Keep experiments, tests, and prototypes identifiable rather than silently presenting them as finished systems.
