export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export interface Particle {
  id: number;
  charge: -1 | 1;
  mass: number;
  position: Vector3;
  velocity: Vector3;
}

/** Immutable data transfer type for observers such as renderers and inspectors. */
export type ParticleSnapshot = Readonly<{
  id: number;
  charge: -1 | 1;
  mass: number;
  position: WorldPosition;
  velocity: Readonly<Vector3>;
}>;

export class Simulation {
  readonly particles: Particle[] = [];
  elapsedTime = 0;

  // Dimensionless test-model constants. Softening keeps the point-particle
  // approximation numerically finite at very small separations; it is not
  // a claim about the true short-distance behavior of charged particles.
  private readonly electricCoupling = 18;
  // Dimensionless Newtonian-gravity strength for this experiment. This is
  // intentionally not the physical gravitational constant in SI units.
  private readonly gravityCoupling = 2;
  private readonly softeningLength = 0.35;
  private readonly maxStep = 1 / 240;
  private nextParticleId = 1;

  addParticle(charge: -1 | 1, position: WorldPosition | Vector3): Particle {
    const particle: Particle = {
      id: this.nextParticleId++,
      charge,
      mass: 1,
      position: "x" in position && typeof position.x === "object"\n        ? { x: { ...position.x }, y: { ...position.y }, z: { ...position.z } }\n        : worldPosition(position.x as number, position.y as number, position.z as number),
      velocity: { x: 0, y: 0, z: 0 },
    };
    this.particles.push(particle);
    return particle;
  }

  clearParticles(): void {
    this.particles.length = 0;
  }

  /** Return detached state for external observers; callers cannot mutate the simulation through it. */
  getSnapshot(): readonly ParticleSnapshot[] {
    return this.particles.map((particle) => ({
      id: particle.id,
      charge: particle.charge,
      mass: particle.mass,
      position: { x: { ...particle.position.x }, y: { ...particle.position.y }, z: { ...particle.position.z } },
      velocity: { ...particle.velocity },
    }));
  }

  update(deltaTime: number, timeScale = 1): void {
    // Scale simulated time, not the forces or particle velocities directly.
    // Substeps still cap the integration step for numerical stability.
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
      particle.position.x += particle.velocity.x * dt + acceleration.x * halfDtSquared;
      particle.position.y += particle.velocity.y * dt + acceleration.y * halfDtSquared;
      particle.position.z += particle.velocity.z * dt + acceleration.z * halfDtSquared;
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
    const softenedSquared = this.softeningLength * this.softeningLength;

    for (let i = 0; i < this.particles.length; i++) {
      const a = this.particles[i];

      for (let j = i + 1; j < this.particles.length; j++) {
        const b = this.particles[j];
        const dx = a.position.x - b.position.x;
        const dy = a.position.y - b.position.y;
        const dz = a.position.z - b.position.z;
        const distanceSquared = dx * dx + dy * dy + dz * dz + softenedSquared;
        const inverseDistanceCubed = 1 / (distanceSquared * Math.sqrt(distanceSquared));
        // Coulomb force: like charges repel, unlike charges attract.
        const electricScale =
          this.electricCoupling * a.charge * b.charge * inverseDistanceCubed;

        // Newtonian gravity: all positive masses attract.
        // The same numerical softening is used to keep close encounters finite.
        const gravityScale =
          -this.gravityCoupling * a.mass * b.mass * inverseDistanceCubed;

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
