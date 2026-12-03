# Coordinates and scale

## World coordinates

`src/world-coordinate.ts` represents each position axis using:
- an arbitrary-precision integer cell index (`bigint`);
- a floating-point offset within that cell.

The current cell size is 0.001 world units. This is a numerical partitioning choice, not a millimetre definition or an SI unit.

Subtracting cell indices before converting the difference to JavaScript numbers helps preserve small local separations even when absolute coordinates are extremely large. The representation still has finite floating-point precision for offsets and cannot express every possible difference as a finite JavaScript number.

## One continuous space

The current coordinate representation describes one continuous world coordinate space. It is not a collection of separate worlds for different scales.

## Observer-relative rendering

The renderer computes the difference between an entity's position and the observer's position, then converts that local difference into Three.js coordinates using the current view scale. This avoids sending huge absolute world coordinates directly to the renderer.

## Physical scale versus view scale

World-coordinate units are currently abstract. The renderer's view scale changes how many world units correspond to one render-space unit; it does not change the simulated world or its physics.

## Future requirements

If physical units are introduced, define them explicitly and consistently across state variables, equations, input tools, measurements, and serialization. Do not silently reinterpret existing dimensionless values as metres, seconds, or kilograms.
