# Reality Simulation

An open-ended artificial reality simulation inspired by real life.

The simulation is the world; rendering is how we see and interact with it.

Built with TypeScript, with the goal of running in the browser and being hosted on GitHub Pages.

A long-term experiment that can grow over time.


## Architecture

The simulation core is authoritative and independent of rendering. It owns entity state and time evolution, and exposes detached snapshots to observers.

The Three.js renderer is an adapter: it reads snapshots and owns camera state, input, local render coordinates, and visual objects. It does not write to the simulation. The renderer can be replaced without changing the simulation core.

Current particle dynamics are a dimensionless numerical experiment, not calibrated SI physics.


## Coordinate representation

World positions use a precision-preserving hierarchical representation: each axis stores an arbitrary-size integer cell index plus a normalized floating-point offset inside a 0.001-world-unit cell. The integer index can grow far beyond JavaScript's safe integer range, while nearby positions are subtracted before conversion to ordinary numbers. This keeps small local separations available even when absolute positions are extremely far from the origin.

The simulation and observer use the same world-coordinate representation. The renderer converts only the observer-relative difference into Three.js local coordinates. This is one continuous coordinate space, not separate scale-specific worlds.

The coordinate system does not make the current force model physically accurate. Particle dynamics are still dimensionless; the coordinate unit is not yet defined as a metre. Pairwise force calculations now use scaled distance operations (`Math.hypot` and sequential inverse-distance divisions), avoiding intermediate squared-distance and cubed-distance overflow for large representable separations. If a separation itself exceeds the floating-point range, the current force model cannot resolve it and safely skips that interaction.

The current force solver still checks every particle pair (O(n²)); this is useful for correctness tests but will not scale to huge populations. Spatial indexing, long-range approximations, and tests against known physical cases are still needed. The present change improves numerical range; it does not yet provide a complete multiscale physics engine.


## Sparse spatial index

A sparse spatial index groups entities into unbounded, origin-aligned buckets. Bucket coordinates use arbitrary-size integers, so indexing does not impose a finite world box and works at the same enormous absolute positions as the world-coordinate representation. Local radius queries inspect occupied buckets and then verify exact distances in world coordinates.

This is an organizational/query structure, not a shortcut for the current electric and gravitational force solver. Those forces are long-range, so skipping distant pairs would change the model. The solver still uses exact pairwise interactions (O(n²)); a future long-range approximation would need separate accuracy tests against this baseline before it could replace any interactions.


## Automated testing

Automated tests live in `testing/`, separate from simulation source code. They run through GitHub Actions whenever a commit is pushed to `main`. The workflow runs `npm test` first, then builds the site; deployment only runs if the build job succeeds. No local terminal is required to get this automated check when changes are pushed to GitHub.

## Project documentation

The design reference is in [docs/](docs/README.md). Start with the [foundational principles](docs/principles.md) and [architecture](docs/architecture.md). The documentation distinguishes intended design from current implementation and records known limitations.
