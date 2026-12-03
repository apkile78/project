# Reality Simulation

An open-ended artificial reality simulation inspired by real life.

The simulation is the world; rendering is how we see and interact with it.

Built with TypeScript, with the goal of running in the browser and being hosted on GitHub Pages.

A long-term experiment that can grow over time.


## Architecture

The simulation core is authoritative and independent of rendering. It owns entity state and time evolution, and exposes detached snapshots to observers.

The Three.js renderer is an adapter: it reads snapshots and owns camera state, input, local render coordinates, and visual objects. It does not write to the simulation. The renderer can be replaced without changing the simulation core.

Current particle dynamics are a dimensionless numerical experiment, not calibrated SI physics.
