import test from "node:test";
import assert from "node:assert/strict";
import { addWorldVector, worldPosition } from "../src/world-coordinate.ts";
import { Simulation } from "../src/simulation.ts";

import { Simulation } from "../src/simulation.ts";

test("particles interact across an enormous shared world-coordinate origin", () => {
  const simulation = new Simulation();
  const distantOrigin = worldPosition(1e20, -1e20, 1e20);
  const nearby = addWorldVector(distantOrigin, { x: 10, y: 0, z: 0 });

  const first = simulation.addParticle(1, distantOrigin);
  const second = simulation.addParticle(1, nearby);
  simulation.update(0.05);

  assert.ok(Number.isFinite(first.velocity.x));
  assert.ok(Number.isFinite(second.velocity.x));
  assert.ok(first.velocity.x < 0);
  assert.ok(second.velocity.x > 0);
  assert.ok(Math.abs(first.velocity.x + second.velocity.x) < 1e-12);
});

test("force calculations remain finite at separations whose square would overflow", () => {
  const simulation = new Simulation();
  const firstPosition = worldPosition(1e200, 0, 0);
  const secondPosition = addWorldVector(firstPosition, { x: 1e100, y: 0, z: 0 });
  const first = simulation.addParticle(1, firstPosition);
  const second = simulation.addParticle(-1, secondPosition);

  simulation.update(0.05);

  for (const particle of [first, second]) {
    assert.ok(Number.isFinite(particle.velocity.x));
    assert.ok(Number.isFinite(particle.velocity.y));
    assert.ok(Number.isFinite(particle.velocity.z));
  }
});
