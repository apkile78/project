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

function endpointError(simulation, reference) {
  const particle = simulation.particles[0];
  const referenceParticle = reference.particles[0];
  const positionError = worldDifference(referenceParticle.position, particle.position);
  const velocityError = {
    x: particle.velocity.x - referenceParticle.velocity.x,
    y: particle.velocity.y - referenceParticle.velocity.y,
    z: particle.velocity.z - referenceParticle.velocity.z,
  };

  return Math.hypot(
    positionError.x, positionError.y, positionError.z,
    velocityError.x, velocityError.y, velocityError.z,
  );
}

function runRepellingPair(maxIntegrationStep) {
  const simulation = new Simulation({ maxIntegrationStep });
  simulation.addParticle(1, { x: -2, y: 0, z: 0 });
  simulation.addParticle(1, { x: 2, y: 0, z: 0 });

  // Binary-exact frame intervals keep all tested step sizes evenly divisible.
  for (let i = 0; i < 64; i++) simulation.update(1 / 64);
  return simulation;
}

test("velocity-Verlet trajectories converge as the integration step is reduced", () => {
  const coarse = runRepellingPair(1 / 128);
  const medium = runRepellingPair(1 / 256);
  const fine = runRepellingPair(1 / 512);
  const reference = runRepellingPair(1 / 2048);

  const coarseError = endpointError(coarse, reference);
  const mediumError = endpointError(medium, reference);
  const fineError = endpointError(fine, reference);

  assert.ok(coarseError > mediumError, "halving the step should reduce endpoint error");
  assert.ok(mediumError > fineError, "halving the step again should further reduce endpoint error");

  const firstRatio = coarseError / mediumError;
  const secondRatio = mediumError / fineError;
  assert.ok(firstRatio > 3.5 && firstRatio < 4.7,
    `first error ratio was ${firstRatio}`);
  assert.ok(secondRatio > 3.5 && secondRatio < 4.7,
    `second error ratio was ${secondRatio}`);

  for (const simulation of [coarse, medium, fine, reference]) {
    assert.ok(Math.abs(simulation.elapsedTime - 1) < 1e-12);
  }
});

test("integration step configuration rejects non-positive and non-finite values", () => {
  for (const maxIntegrationStep of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.throws(
      () => new Simulation({ maxIntegrationStep }),
      RangeError,
    );
  }
});
