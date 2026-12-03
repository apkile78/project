import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = async (path) => readFile(new URL(path, import.meta.url), "utf8");

test("simulation core has no rendering or browser dependencies", async () => {
  const code = await source("../src/simulation.ts");

  assert.doesNotMatch(code, /from\s+["']three["']/);
  assert.doesNotMatch(code, /from\s+["'][^"']*renderer(?:\.ts)?["']/);
  assert.doesNotMatch(code, /from\s+["'][^"']*main(?:\.ts)?["']/);
  assert.doesNotMatch(code, /\b(?:window|document|HTMLElement|HTMLCanvasElement|requestAnimationFrame|WebGLRenderer)\b/);
});

test("world-coordinate module is independent of rendering and browser APIs", async () => {
  const code = await source("../src/world-coordinate.ts");

  assert.doesNotMatch(code, /from\s+["']three["']/);
  assert.doesNotMatch(code, /from\s+["'][^"']*renderer(?:\.ts)?["']/);
  assert.doesNotMatch(code, /\b(?:window|document|HTMLElement|requestAnimationFrame|WebGLRenderer)\b/);
});

test("renderer depends on simulation snapshots, not application orchestration", async () => {
  const code = await source("../src/renderer.ts");

  assert.match(code, /import\s+type\s*\{\s*ParticleSnapshot\s*\}\s*from\s*["']\.\/simulation/);
  assert.doesNotMatch(code, /from\s+["'][^"']*main(?:\.ts)?["']/);
  assert.match(code, /render\(particles:\s*readonly\s+ParticleSnapshot\[\]/);
});

test("main module is the composition layer for simulation and renderer", async () => {
  const code = await source("../src/main.ts");

  assert.match(code, /import\s+\{\s*Simulation\s*\}\s+from\s+["']\.\/simulation/);
  assert.match(code, /import\s+\{\s*RealityRenderer\s*\}\s+from\s+["']\.\/renderer/);
});
