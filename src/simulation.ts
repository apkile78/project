import {
  addWorldVector,
  worldDifference,
  worldPosition,
  type WorldPosition,
} from "./world-coordinate.ts";

export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export interface Particle {
  id: number;
  charge: -1 | 1;
  mass: number;
  position: WorldPosition;
  velocity: Vector3;
}

/** Detached state for renderers and other read-only observers. */
export type ParticleSnapshot = Readonly<{
  id: number;
  charge: -1 | 1;
  mass: number;
  position: WorldPosition;
  velocity: Readonly<Vector3>;
}>;

function copyPosition(position: WorldPosition): WorldPosition {
  return {
    x: { ...position.x },
    y: { ...position.y },
    z: { ...position.z },
  };
}

export interface SimulationOptions {
  /** Numerical integration limit in simulation time units; defaults to 1/240. */
  maxIntegrationStep?: number;
}

export class Simulation {
  readonly particles: Particle[] = [];
  elapsedTime = 0;

  // Dimensionless test-model constants. Softening is numerical regularization,
  // not a claim about true short-distance particle behavior.
  private readonly electricCoupling = 18;
  private readonly gravityCoupling = 2;
  private readonly softeningLength = 0.35;
  private readonly maxStep: number;
  private nextParticleId = 1;

  constructor(options: SimulationOptions = {}) {
    const maxIntegrationStep = options.maxIntegrationStep ?? 1 / 240;
    if (!Number.isFinite(maxIntegrationStep) || maxIntegrationStep <= 0) {
      throw new RangeError("maxIntegrationStep must be a positive finite number");
    }
    this.maxStep = maxIntegrationStep;
  }

  addParticle(charge: -1 | 1, position: WorldPosition | Vector3): Particle {
    const worldPositionValue = typeof position.x === "object"
      ? copyPosition(position as WorldPosition)
      : worldPosition(position.x as number, position.y as number, position.z as number);

    const particle: Particle = {
      id: this.nextParticleId++,
      charge,
      mass: 1,
      position: worldPositionValue,
      velocity: { x: 0, y: 0, z: 0 },
    };
    this.particles.push(particle);
    return particle;
  }

  clearParticles(): void {
    this.particles.length = 0;
  }

  getSnapshot(): readonly ParticleSnapshot[] {
    return this.particles.map((particle) => ({
      id: particle.id,
      charge: particle.charge,
      mass: particle.mass,
      position: copyPosition(particle.position),
      velocity: { ...particle.velocity },
    }));
  }

  update(deltaTime: number, timeScale = 1): void {
    let remaining = Math.max(0, Math.min(deltaTime, 0.05)) * Math.max(0, timeScale);

    while (remaining > 0) {
      const step = Math.min(remaining, this.maxStep);
      this.integrate(step);
      remaining -= step;
    }

    this.elapsedTime += Math.max(0, Math.min(deltaTime, 0.05)) * Math.max(0, timeScale);
  }

  private integrate(dt: number): void {
    if (this.particles.length === 0) return;

    const before = this.accelerations();
    const halfDtSquared = 0.5 * dt * dt;

    for (let i = 0; i < this.particles.length; i++) {
      const particle = this.particles[i];
      const acceleration = before[i];
      particle.position = addWorldVector(particle.position, {
        x: particle.velocity.x * dt + acceleration.x * halfDtSquared,
        y: particle.velocity.y * dt + acceleration.y * halfDtSquared,
        z: particle.velocity.z * dt + acceleration.z * halfDtSquared,
      });
    }

    const after = this.accelerations();
    for (let i = 0; i < this.particles.length; i++) {
      const particle = this.particles[i];
      const a0 = before[i];
      const a1 = after[i];
      particle.velocity.x += 0.5 * (a0.x + a1.x) * dt;
      particle.velocity.y += 0.5 * (a0.y + a1.y) * dt;
      particle.velocity.z += 0.5 * (a0.z + a1.z) * dt;
    }
  }

  private accelerations(): Vector3[] {
    const result = this.particles.map(() => ({ x: 0, y: 0, z: 0 }));
    for (let i = 0; i < this.particles.length; i++) {
      const a = this.particles[i];

      for (let j = i + 1; j < this.particles.length; j++) {
        const b = this.particles[j];
        const separation = worldDifference(b.position, a.position);
        const dx = separation.x;
        const dy = separation.y;
        const dz = separation.z;
        // Beyond Number's useful range this force model cannot resolve a
        // meaningful displacement. Skip the negligible interaction safely.
        if (!Number.isFinite(dx) || !Number.isFinite(dy) || !Number.isFinite(dz)) continue;
        // Math.hypot scales its inputs internally, avoiding the overflow that
        // dx*dx + dy*dy + dz*dz causes for large but representable separations.
        const softenedDistance = Math.hypot(dx, dy, dz, this.softeningLength);
        if (!Number.isFinite(softenedDistance) || softenedDistance === 0) continue;
        // Divide sequentially rather than forming r^3, which can overflow.
        // Underflow to zero at truly negligible force magnitudes is acceptable.
        const inverseDistanceCubed =
          (1 / softenedDistance / softenedDistance) / softenedDistance;

        const electricScale = this.electricCoupling * a.charge * b.charge * inverseDistanceCubed;
        const gravityScale = -this.gravityCoupling * a.mass * b.mass * inverseDistanceCubed;
        const forceScale = electricScale + gravityScale;
        const forceX = forceScale * dx;
        const forceY = forceScale * dy;
        const forceZ = forceScale * dz;

        result[i].x += forceX / a.mass;
        result[i].y += forceY / a.mass;
        result[i].z += forceZ / a.mass;

        result[j].x -= forceX / b.mass;
        result[j].y -= forceY / b.mass;
        result[j].z -= forceZ / b.mass;
      }
    }

    return result;
  }
}
