export class Simulation {
  elapsedTime = 0;

  update(deltaTime: number): void {
    // The world can advance even while it contains no objects.
    this.elapsedTime += Math.max(0, Math.min(deltaTime, 0.05));
  }
}
