# Rendering and observation

## Purpose

Rendering turns selected simulation data into a view that a person can inspect and interact with. It is not the world itself.

## Current renderer

`src/renderer.ts` uses Three.js. It currently owns:
- the scene, camera, WebGL renderer, and visual meshes;
- pointer-based looking and keyboard-based movement;
- observer position and view scale;
- conversion from world positions to observer-relative local coordinates;
- visibility decisions based on render range.

It consumes particle snapshots and does not update simulation particle state.

## Application boundary

`src/main.ts` currently creates the simulation and renderer, advances simulation time, obtains snapshots, and passes those snapshots to the renderer. User controls that create or clear particles are handled through the application layer.

This orchestration is intentionally separate from both physical laws and visual implementation.

## Rendering limitations

A visual object is not proof that the simulation contains a physically detailed representation of that object. Likewise, something not drawn may still exist in the simulation.

Future renderers may use abstraction, aggregation, or statistical visualization for distant or numerous entities. Such techniques must preserve the distinction between what the simulation represents and what the view chooses to display.

## Invariants

- Changing camera position must not change physical entity positions or velocities.
- Changing view scale must not change physical distances or forces.
- Hiding or removing a visual mesh must not delete its simulated entity.
- The renderer must not create physical outcomes as a side effect of drawing.
