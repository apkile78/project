import { Simulation } from "./simulation";
import { RealityRenderer } from "./renderer";
import { formatAxisCoordinate } from "./world-coordinate";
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
      <span class="world-state">SIMULATION CORE · INDEPENDENT RENDERER</span>
    </header>
    <section class="world-panel" aria-label="3D charged-particle experiment">
      <div id="world"></div>
      <div class="tools" aria-label="Particle controls">
        <button id="add-positive" type="button">Add + charge</button>
        <button id="add-negative" type="button">Add − charge</button>
        <button id="clear-particles" type="button" class="quiet">Clear</button>
        <span class="control-divider" aria-hidden="true"></span>
        <button id="time-slower" type="button" class="time-button" aria-label="Slow simulation time">[</button>
        <span id="time-speed" class="time-speed" aria-live="polite">1×</span>
        <button id="time-faster" type="button" class="time-button" aria-label="Speed up simulation time">]</button>
        <span class="control-divider" aria-hidden="true"></span>
        <button id="scale-smaller" type="button" class="time-button" aria-label="View smaller physical scales">− scale</button>
        <span id="view-scale" class="time-speed" aria-live="polite">1 wu/unit</span>
        <button id="scale-larger" type="button" class="time-button" aria-label="View larger physical scales">+ scale</button>
        <span class="control-divider" aria-hidden="true"></span>
        <button id="move-slower" type="button" class="time-button" aria-label="Decrease movement speed">,</button>
        <span id="move-speed" class="time-speed" aria-live="polite">1 wu/s</span>
        <button id="move-faster" type="button" class="time-button" aria-label="Increase movement speed">.</button>
      </div>
      <div class="hint">
        <span>W A S D</span> move
        <span>SPACE / SHIFT</span> up / down
        <span>DRAG</span> look around
        <span>[ / ]</span> time speed
        <span>, / .</span> move speed
        <span>− / =</span> view scale
        <span>P</span> pause
      </div>
    </section>
    <footer>
      <span id="particle-count">0 particles · Add one to begin</span>
      <span id="camera-position">Observer position: (0, 0, 0) wu</span>
      <span id="simulation-time">Model time: 0.0</span>
    </footer>
    <p class="model-note">The simulation core owns entity state and time evolution. The renderer owns the camera, input, local coordinates and visual markers. Rendering reads simulation state but does not define or control it. The current particle forces remain a dimensionless experiment, not calibrated atomic physics.</p>
  </main>
`;

const viewport = document.querySelector<HTMLDivElement>("#world")!;
const timeLabel = document.querySelector<HTMLSpanElement>("#simulation-time")!;
const cameraPositionLabel = document.querySelector<HTMLSpanElement>("#camera-position")!;
const timeSpeedLabel = document.querySelector<HTMLSpanElement>("#time-speed")!;
const moveSpeedLabel = document.querySelector<HTMLSpanElement>("#move-speed")!;
const viewScaleLabel = document.querySelector<HTMLSpanElement>("#view-scale")!;
const particleCountLabel = document.querySelector<HTMLSpanElement>("#particle-count")!;

const simulation = new Simulation();
const view = new RealityRenderer(viewport);
let timeScale = 1;
let paused = false;

function formatDistance(value: number): string {
  const magnitude = Math.abs(value);
  if (magnitude >= 1000) return `${Number((value / 1000).toPrecision(3))} k wu`;
  if (magnitude >= 1) return `${Number(value.toPrecision(3))} wu`;
  if (magnitude >= 1e-3) return `${Number((value * 1e3).toPrecision(3))} milli-wu`;
  if (magnitude >= 1e-6) return `${Number((value * 1e6).toPrecision(3))} micro-wu`;
  if (magnitude >= 1e-9) return `${Number((value * 1e9).toPrecision(3))} nano-wu`;
  if (value === 0) return "0 wu";
  return `${value.toExponential(2)} wu`;
}

function updateTimeScale(): void {
  timeSpeedLabel.textContent = paused ? "Paused" : `${timeScale.toExponential(1)}×`;
}

function updateObserverReadouts(): void {
  viewScaleLabel.textContent = `${formatDistance(view.viewScale)}/render unit`;
  const speed = view.movementSpeedInWorldUnits;
  moveSpeedLabel.textContent = paused
    ? `${formatDistance(speed)}/s · paused`
    : `${formatDistance(speed)}/s → ${formatDistance(speed * timeScale)}/s`;
  const position = view.observerPosition;
  cameraPositionLabel.textContent = `Observer position: (${formatAxisCoordinate(position.x)}, ${formatAxisCoordinate(position.y)}, ${formatAxisCoordinate(position.z)})`;
}

function changeTimeScale(direction: -1 | 1): void {
  if (direction < 0) timeScale /= 2;
  else if (Number.isFinite(timeScale * 2)) timeScale *= 2;
  else timeScale = Number.MAX_VALUE;
  paused = false;
  updateTimeScale();
  updateObserverReadouts();
}

function togglePause(): void {
  paused = !paused;
  updateTimeScale();
  updateObserverReadouts();
}

function addParticle(charge: -1 | 1): void {
  simulation.addParticle(charge, view.getSpawnPosition());
  updateParticleCount();
}

function updateParticleCount(): void {
  const count = simulation.particles.length;
  particleCountLabel.textContent = count === 1 ? "1 particle" : `${count} particles`;
}

document.querySelector<HTMLButtonElement>("#add-positive")!.addEventListener("click", () => addParticle(1));
document.querySelector<HTMLButtonElement>("#add-negative")!.addEventListener("click", () => addParticle(-1));
document.querySelector<HTMLButtonElement>("#clear-particles")!.addEventListener("click", () => {
  simulation.clearParticles();
  updateParticleCount();
});
document.querySelector<HTMLButtonElement>("#time-slower")!.addEventListener("click", () => changeTimeScale(-1));
document.querySelector<HTMLButtonElement>("#time-faster")!.addEventListener("click", () => changeTimeScale(1));
document.querySelector<HTMLButtonElement>("#scale-smaller")!.addEventListener("click", () => {
  view.setViewScale(-1);
  updateObserverReadouts();
});
document.querySelector<HTMLButtonElement>("#scale-larger")!.addEventListener("click", () => {
  view.setViewScale(1);
  updateObserverReadouts();
});
document.querySelector<HTMLButtonElement>("#move-slower")!.addEventListener("click", () => {
  view.changeMovementSpeed(-1);
  updateObserverReadouts();
});
document.querySelector<HTMLButtonElement>("#move-faster")!.addEventListener("click", () => {
  view.changeMovementSpeed(1);
  updateObserverReadouts();
});

window.addEventListener("keydown", (event) => {
  if (event.code === "BracketLeft") {
    event.preventDefault();
    changeTimeScale(-1);
  } else if (event.code === "BracketRight") {
    event.preventDefault();
    changeTimeScale(1);
  } else if (event.code === "KeyP") {
    togglePause();
  } else if (event.code === "Minus") {
    view.setViewScale(-1);
    updateObserverReadouts();
  } else if (event.code === "Equal") {
    view.setViewScale(1);
    updateObserverReadouts();
  } else if (event.code === "Comma") {
    view.changeMovementSpeed(-1);
    updateObserverReadouts();
  } else if (event.code === "Period") {
    view.changeMovementSpeed(1);
    updateObserverReadouts();
  }
});

updateTimeScale();
updateObserverReadouts();
updateParticleCount();

let previousTime = 0;
function frame(time: number): void {
  const deltaTime = previousTime === 0 ? 0 : Math.min((time - previousTime) / 1000, 0.05);
  previousTime = time;

  simulation.update(deltaTime, paused ? 0 : timeScale);
  view.render(simulation.getSnapshot(), deltaTime, paused ? 0 : timeScale);

  timeLabel.textContent = `Model time: ${simulation.elapsedTime.toFixed(1)}`;
  updateObserverReadouts();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
