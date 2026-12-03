import test from "node:test";
import assert from "node:assert/strict";
import { addWorldVector, worldPosition } from "../src/world-coordinate.ts";
import { SparseSpatialIndex } from "../src/spatial-index.ts";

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
