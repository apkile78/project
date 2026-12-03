export interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
}

export class Simulation {
  readonly particles: Particle[] = [];
  gravity = 9.8;
  readonly worldSize = 20;

  addParticle(x = 0, z = 0): void {
    this.particles.push({
      x,
      y: 3 + Math.random() * 5,
      z,
      vx: (Math.random() - 0.5) * 1.5,
      vy: 0,
      vz: (Math.random() - 0.5) * 1.5,
      radius: 0.18 + Math.random() * 0.12,
    });
  }

  update(deltaTime: number): void {
    const dt = Math.min(deltaTime, 1 / 30);
    const edge = this.worldSize / 2;

    for (const particle of this.particles) {
      particle.vy -= this.gravity * dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.z += particle.vz * dt;

      if (particle.y < particle.radius) {
        particle.y = particle.radius;
        particle.vy *= -0.68;
        particle.vx *= 0.985;
        particle.vz *= 0.985;
        if (Math.abs(particle.vy) < 0.12) particle.vy = 0;
      }

      const limit = edge - particle.radius;
      if (particle.x < -limit || particle.x > limit) {
        particle.x = Math.max(-limit, Math.min(limit, particle.x));
        particle.vx *= -0.75;
      }
      if (particle.z < -limit || particle.z > limit) {
        particle.z = Math.max(-limit, Math.min(limit, particle.z));
        particle.vz *= -0.75;
      }
    }
  }
}
