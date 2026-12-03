import test from "node:test";
import assert from "node:assert/strict";
import {
  addWorldVector,
  worldDifference,
  worldPosition,
} from "../src/world-coordinate.ts";

test("nearby positions retain tiny offsets after an enormous translation", () => {
  const distant = addWorldVector(worldPosition(), { x: 1e20, y: -1e20, z: 1e20 });
  const nearby = addWorldVector(distant, { x: 1e-10, y: -2e-10, z: 3e-10 });
  const delta = worldDifference(distant, nearby);

  assert.ok(Math.abs(delta.x - 1e-10) < 1e-24);
  assert.ok(Math.abs(delta.y + 2e-10) < 1e-24);
  assert.ok(Math.abs(delta.z - 3e-10) < 1e-24);
});

test("cell boundaries normalize in both positive and negative directions", () => {
  const origin = worldPosition();
  const positive = addWorldVector(origin, { x: 0.0009, y: 0, z: 0 });
  const crossedPositive = addWorldVector(positive, { x: 0.0002, y: 0, z: 0 });
  const negative = addWorldVector(origin, { x: -0.0009, y: 0, z: 0 });
  const crossedNegative = addWorldVector(negative, { x: -0.0002, y: 0, z: 0 });

  assert.ok(Math.abs(worldDifference(origin, crossedPositive).x - 0.0011) < 1e-15);
  assert.ok(Math.abs(worldDifference(origin, crossedNegative).x + 0.0011) < 1e-15);
});

test("integer cell indices exceed JavaScript's safe integer range", () => {
  const distant = worldPosition(1e20, 0, 0);
  assert.ok(distant.x.cell > BigInt(Number.MAX_SAFE_INTEGER));
});

test("ordinary coordinates round-trip through relative differences", () => {
  const a = worldPosition(-12.345, 0.0002, 99.9);
  const b = worldPosition(67.89, -0.0004, -0.1);
  const delta = worldDifference(a, b);

  assert.ok(Math.abs(delta.x - 80.235) < 1e-12);
  assert.ok(Math.abs(delta.y + 0.0006) < 1e-15);
  assert.ok(Math.abs(delta.z + 100) < 1e-12);
});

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

import { SparseSpatialIndex } from "../src/spatial-index.ts";

test("sparse spatial index finds exact local neighbors without world bounds", () => {
  const origin = worldPosition(1e20, -1e20, 1e20);
  const near = { id: "near", position: addWorldVector(origin, { x: 0.75, y: 0, z: 0 }) };
  const edge = { id: "edge", position: addWorldVector(origin, { x: 1, y: 0, z: 0 }) };
  const far = { id: "far", position: addWorldVector(origin, { x: 1.01, y: 0, z: 0 }) };
  const elsewhere = { id: "elsewhere", position: worldPosition(-1e20, 1e20, -1e20) };
  const index = new SparseSpatialIndex(1);

  index.rebuild([near, edge, far, elsewhere], (item) => item.position);
  const found = index.query(origin, 1);

  assert.deepEqual(found.map((item) => item.id).sort(), ["edge", "near"]);
  assert.equal(index.size, 4);
});

test("sparse spatial index handles negative bucket boundaries", () => {
  const justBelow = { position: worldPosition(-1.0001, 0, 0) };
  const justAbove = { position: worldPosition(-0.9999, 0, 0) };
  const index = new SparseSpatialIndex(1);
  index.rebuild([justBelow, justAbove], (item) => item.position);

  assert.deepEqual(index.query(worldPosition(-1, 0, 0), 0.0002), [justBelow, justAbove]);
});

test("spatial index validates bucket sizes and query radii", () => {
  assert.throws(() => new SparseSpatialIndex(0), RangeError);
  assert.throws(() => new SparseSpatialIndex(0.0015), RangeError);
  const index = new SparseSpatialIndex();
  index.rebuild([], (item) => item.position);
  assert.throws(() => index.query(worldPosition(), -1), RangeError);
});
