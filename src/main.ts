import { Simulation } from "./simulation";
import "./style.css";

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) throw new Error("App element not found");

app.innerHTML = `
  <main class="shell">
    <header>
      <div>
        <p class="eyebrow">EXPERIMENT 001</p>
        <h1>Reality Simulation</h1>
      </div>
      <button id="reset" type="button">Reset</button>
    </header>
    <section class="world-panel" aria-label="Simulation world">
      <canvas id="world"></canvas>
      <p class="hint">Click anywhere to add matter</p>
    </section>
    <footer>
      <span id="particle-count">0 particles</span>
      <span>Gravity: on</span>
    </footer>
  </main>
`;

const canvas = document.querySelector<HTMLCanvasElement>("#world")!;
const context = canvas.getContext("2d")!;
const countLabel = document.querySelector<HTMLSpanElement>("#particle-count")!;
const simulation = new Simulation();

function resize(): void {
  const bounds = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(bounds.width * ratio);
  canvas.height = Math.round(bounds.height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function addInitialParticles(): void {
  const bounds = canvas.getBoundingClientRect();
  for (let i = 0; i < 24; i++) {
    simulation.addParticle(
      bounds.width * (0.25 + Math.random() * 0.5),
      20 + Math.random() * bounds.height * 0.35,
    );
  }
}

canvas.addEventListener("pointerdown", (event) => {
  const bounds = canvas.getBoundingClientRect();
  simulation.addParticle(event.clientX - bounds.left, event.clientY - bounds.top);
});

document.querySelector<HTMLButtonElement>("#reset")!.addEventListener("click", () => {
  simulation.particles.length = 0;
  addInitialParticles();
});

window.addEventListener("resize", resize);
resize();
addInitialParticles();

let previousTime = 0;

function frame(time: number): void {
  const deltaTime = previousTime === 0 ? 0 : (time - previousTime) / 1000;
  previousTime = time;

  const bounds = canvas.getBoundingClientRect();
  simulation.update(deltaTime, bounds.width, bounds.height);

  context.clearRect(0, 0, bounds.width, bounds.height);
  context.fillStyle = "#d9e5f2";

  for (const particle of simulation.particles) {
    context.beginPath();
    context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
    context.fill();
  }

  countLabel.textContent = `${simulation.particles.length} particles`;
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
