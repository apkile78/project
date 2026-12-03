import test from "node:test";
import assert from "node:assert/strict";
import { addWorldVector, worldDifference, worldPosition } from "../src/world-coordinate.ts";
import { Simulation } from "../src/simulation.ts";

function totalEnergy(simulation) {
  let energy = 0;

  for (const particle of simulation.particles) {
    const { x, y, z } = particle.velocity;
    energy += 0.5 * particle.mass * (x * x + y * y + z * z);
  }

  for (let i = 0; i < simulation.particles.length; i++) {
    const a = simulation.particles[i];
    for (let j = i + 1; j < simulation.particles.length; j++) {
      const b = simulation.particles[j];
      const separation = worldDifference(a.position, b.position);
      const distance = Math.hypot(separation.x, separation.y, separation.z, 0.35);
      const pairCoupling = 18 * a.charge * b.charge - 2 * a.mass * b.mass;
      energy += pairCoupling / distance;
    }
  }

  return energy;
}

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

test("like charges accelerate apart and unlike charges accelerate together", () => {
  const likeCharges = new Simulation();
  const likeFirst = likeCharges.addParticle(1, { x: -2, y: 0, z: 0 });
  const likeSecond = likeCharges.addParticle(1, { x: 2, y: 0, z: 0 });
  likeCharges.update(1 / 240);
  assert.ok(likeFirst.velocity.x < 0);
  assert.ok(likeSecond.velocity.x > 0);

  const unlikeCharges = new Simulation();
  const unlikeFirst = unlikeCharges.addParticle(1, { x: -2, y: 0, z: 0 });
  const unlikeSecond = unlikeCharges.addParticle(-1, { x: 2, y: 0, z: 0 });
  unlikeCharges.update(1 / 240);
  assert.ok(unlikeFirst.velocity.x > 0);
  assert.ok(unlikeSecond.velocity.x < 0);
});

test("isolated pair conserves total momentum and keeps softened-model energy bounded", () => {
  const simulation = new Simulation();
  const first = simulation.addParticle(1, { x: -2, y: 0, z: 0 });
  const second = simulation.addParticle(1, { x: 2, y: 0, z: 0 });
  const initialEnergy = totalEnergy(simulation);

  let maximumRelativeEnergyDrift = 0;
  for (let i = 0; i < 200; i++) {
    simulation.update(0.05);
    const energy = totalEnergy(simulation);
    maximumRelativeEnergyDrift = Math.max(
      maximumRelativeEnergyDrift,
      Math.abs((energy - initialEnergy) / initialEnergy),
    );
  }

  const momentumX = first.mass * first.velocity.x + second.mass * second.velocity.x;
  const momentumY = first.mass * first.velocity.y + second.mass * second.velocity.y;
  const momentumZ = first.mass * first.velocity.z + second.mass * second.velocity.z;

  assert.ok(Math.abs(momentumX) < 1e-10);
  assert.ok(Math.abs(momentumY) < 1e-12);
  assert.ok(Math.abs(momentumZ) < 1e-12);
  assert.ok(maximumRelativeEnergyDrift < 1e-5,
    `relative energy drift was ${maximumRelativeEnergyDrift}`);
  assert.ok(Math.abs(simulation.elapsedTime - 10) < 1e-10);
});
