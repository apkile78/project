export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

export class Simulation {
  readonly particles: Particle[] = [];
  gravity = 420;

  addParticle(x: number, y: number): void {
    this.particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 50,
      vy: (Math.random() - 0.5) * 30,
      radius: 3 + Math.random() * 3,
    });
  }

  update(deltaTime: number, width: number, height: number): void {
    const dt = Math.min(deltaTime, 1 / 30);

    for (const particle of this.particles) {
      particle.vy += this.gravity * dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;

      if (particle.x < particle.radius) {
        particle.x = particle.radius;
        particle.vx *= -0.7;
      } else if (particle.x > width - particle.radius) {
        particle.x = width - particle.radius;
        particle.vx *= -0.7;
      }

      if (particle.y > height - particle.radius) {
        particle.y = height - particle.radius;
        particle.vy *= -0.65;
        particle.vx *= 0.995;

        if (Math.abs(particle.vy) < 12) particle.vy = 0;
      }
    }
  }
}
