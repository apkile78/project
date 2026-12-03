import * as THREE from "three";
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
      <span class="world-state">NAVIGATION: METRES · PARTICLE MODEL: DIMENSIONLESS</span>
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
        <span id="view-scale" class="time-speed" aria-live="polite">1 m/unit</span>
        <button id="scale-larger" type="button" class="time-button" aria-label="View larger physical scales">+ scale</button>
        <span class="control-divider" aria-hidden="true"></span>
        <button id="move-slower" type="button" class="time-button" aria-label="Decrease movement speed">,</button>
        <span id="move-speed" class="time-speed" aria-live="polite">1 m/s</span>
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
      <span id="camera-position">Physical position: (0, 0, 0) m</span>
      <span id="simulation-time">Model time: 0.0</span>
    </footer>
    <p class="model-note">Physical particle and camera positions are stored in metres. Rendering uses camera-relative local coordinates; − / = changes metres per render unit by factors of ten, and navigation speed follows that scale. Particle forces remain dimensionless and spheres are visual markers, not physical sizes. Extreme-range coordinate precision and real atomic/quantum physics are not yet implemented.</p>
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
let timeScale = 1;
let paused = false;
let metresPerRenderUnit = 1;
let movementSpeed = 1; // Render units per simulated second; physical speed follows the view scale.
const physicalCameraPosition = new THREE.Vector3();

function updateTimeScale(): void {
  timeSpeedLabel.textContent = paused ? "Paused" : `${timeScale.toExponential(1)}×`;
  timeSpeedLabel.setAttribute("aria-label", paused ? "Simulation paused" : `Simulation speed ${timeScale} times`);
}

function changeTimeScale(direction: -1 | 1): void {
  if (direction < 0) {
    timeScale /= 2;
  } else if (Number.isFinite(timeScale * 2)) {
    timeScale *= 2;
  } else {
    // Largest finite JavaScript number; beyond this, numeric time scaling overflows.
    timeScale = Number.MAX_VALUE;
  }
  paused = false;
  updateTimeScale();
  updateMovementSpeed();
}

function togglePause(): void {
  paused = !paused;
  updateTimeScale();
}

function formatDistance(value: number): string {
  const magnitude = Math.abs(value);
  if (magnitude >= 1000) return `${Number((value / 1000).toPrecision(3))} km`;
  if (magnitude >= 1) return `${Number(value.toPrecision(3))} m`;
  if (magnitude >= 1e-3) return `${Number((value * 1e3).toPrecision(3))} mm`;
  if (magnitude >= 1e-6) return `${Number((value * 1e6).toPrecision(3))} µm`;
  if (magnitude >= 1e-9) return `${Number((value * 1e9).toPrecision(3))} nm`;
  if (value === 0) return "0 m";
  return `${value.toExponential(2)} m`;
}

function formatCoordinate(value: number): string {
  return formatDistance(value);
}

function formatSpeed(value: number): string {
  return `${formatDistance(value)}/s`;
}

function updateViewScale(): void {
  viewScaleLabel.textContent = `${formatDistance(metresPerRenderUnit)}/unit`;
  viewScaleLabel.setAttribute("aria-label", `One rendering unit represents ${metresPerRenderUnit} metres`);
  updateMovementSpeed();
}

function changeViewScale(direction: -1 | 1): void {
  const next = metresPerRenderUnit * (direction < 0 ? 0.1 : 10);
  if (next >= 1e-30 && next <= 1e30 && Number.isFinite(next)) {
    metresPerRenderUnit = next;
    updateViewScale();
  }
}

function updateMovementSpeed(): void {
  const physicalSpeed = movementSpeed * metresPerRenderUnit;
  moveSpeedLabel.textContent = paused
    ? `${formatSpeed(physicalSpeed)} · paused`
    : `${formatSpeed(physicalSpeed)} → ${formatSpeed(physicalSpeed * timeScale)}`;
  moveSpeedLabel.setAttribute(
    "aria-label",
    `Base movement speed ${physicalSpeed} metres per simulated second${paused ? ", paused" : `, effective ${physicalSpeed * timeScale} metres per real second`}`
  );
}

function changeMovementSpeed(direction: -1 | 1): void {
  movementSpeed *= direction < 0 ? 0.5 : 2;
  updateMovementSpeed();
}

updateTimeScale();
updateMovementSpeed();

const scene = new THREE.Scene();
scene.background = new THREE.Color("#03060b");

const camera = new THREE.PerspectiveCamera(70, 1, 0.01, 100000);
// The camera stays at the local render origin. Its physical position is stored separately in metres.

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
viewport.appendChild(renderer.domElement);

// These spheres are view-space markers, not physical particle radii.
const particleGeometry = new THREE.SphereGeometry(0.08, 24, 16);
const particleMaterials = {
  positive: new THREE.MeshBasicMaterial({ color: "#ffb45e", toneMapped: false }),
  negative: new THREE.MeshBasicMaterial({ color: "#69bdff", toneMapped: false }),
};
const particleMeshes = new Map<number, THREE.Mesh>();

const keys = new Set<string>();
let dragging = false;
let yaw = 0;
let pitch = 0;
let previousPointerX = 0;
let previousPointerY = 0;

renderer.domElement.addEventListener("pointerdown", (event) => {
  dragging = true;
  previousPointerX = event.clientX;
  previousPointerY = event.clientY;
  renderer.domElement.setPointerCapture(event.pointerId);
});

renderer.domElement.addEventListener("pointermove", (event) => {
  if (!dragging) return;
  const dx = event.clientX - previousPointerX;
  const dy = event.clientY - previousPointerY;
  previousPointerX = event.clientX;
  previousPointerY = event.clientY;
  yaw -= dx * 0.0025;
  pitch -= dy * 0.0025;
  pitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, pitch));
  camera.rotation.set(pitch, yaw, 0, "YXZ");
});

function stopDragging(): void {
  dragging = false;
}
renderer.domElement.addEventListener("pointerup", stopDragging);
renderer.domElement.addEventListener("pointercancel", stopDragging);
renderer.domElement.addEventListener("lostpointercapture", stopDragging);

window.addEventListener("keydown", (event) => {
  if (event.code === "BracketLeft") {
    event.preventDefault();
    changeTimeScale(-1);
    return;
  }
  if (event.code === "BracketRight") {
    event.preventDefault();
    changeTimeScale(1);
    return;
  }
  if (event.code === "KeyP") {
    togglePause();
    updateMovementSpeed();
    return;
  }
  if (event.code === "Comma") {
    event.preventDefault();
    changeMovementSpeed(-1);
    return;
  }
  if (event.code === "Period") {
    event.preventDefault();
    changeMovementSpeed(1);
    return;
  }
  if (event.code === "Minus") {
    event.preventDefault();
    changeViewScale(-1);
    return;
  }
  if (event.code === "Equal") {
    event.preventDefault();
    changeViewScale(1);
    return;
  }

  const key = event.key.toLowerCase();
  if (["w", "a", "s", "d", " ", "shift"].includes(key)) {
    keys.add(key);
    if (key === " ") event.preventDefault();
  }
});
window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener("blur", () => keys.clear());

const forward = new THREE.Vector3();
const right = new THREE.Vector3();
const worldUp = new THREE.Vector3(0, 1, 0);

function addParticle(charge: -1 | 1): void {
  camera.getWorldDirection(forward);
  right.crossVectors(forward, worldUp).normalize();

  const offset = (simulation.particles.length - 0.5) * 1.8 * metresPerRenderUnit;
  const position = physicalCameraPosition.clone()
    .addScaledVector(forward, 16 * metresPerRenderUnit)
    .addScaledVector(right, offset);

  const particle = simulation.addParticle(charge, {
    x: position.x,
    y: position.y,
    z: position.z,
  });

  const material = charge > 0 ? particleMaterials.positive : particleMaterials.negative;
  const mesh = new THREE.Mesh(particleGeometry, material);
  mesh.position.set(
    (position.x - physicalCameraPosition.x) / metresPerRenderUnit,
    (position.y - physicalCameraPosition.y) / metresPerRenderUnit,
    (position.z - physicalCameraPosition.z) / metresPerRenderUnit,
  );
  scene.add(mesh);
  particleMeshes.set(particle.id, mesh);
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
  for (const mesh of particleMeshes.values()) scene.remove(mesh);
  particleMeshes.clear();
  updateParticleCount();
});
document.querySelector<HTMLButtonElement>("#time-slower")!.addEventListener("click", () => changeTimeScale(-1));
document.querySelector<HTMLButtonElement>("#time-faster")!.addEventListener("click", () => changeTimeScale(1));
document.querySelector<HTMLButtonElement>("#move-slower")!.addEventListener("click", () => changeMovementSpeed(-1));
document.querySelector<HTMLButtonElement>("#move-faster")!.addEventListener("click", () => changeMovementSpeed(1));
document.querySelector<HTMLButtonElement>("#scale-smaller")!.addEventListener("click", () => changeViewScale(-1));
document.querySelector<HTMLButtonElement>("#scale-larger")!.addEventListener("click", () => changeViewScale(1));

function resize(): void {
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}
const resizeObserver = new ResizeObserver(resize);
resizeObserver.observe(viewport);
resize();

const movement = new THREE.Vector3();
let previousTime = 0;

function frame(time: number): void {
  const deltaTime = previousTime === 0 ? 0 : Math.min((time - previousTime) / 1000, 0.05);
  previousTime = time;

  simulation.update(deltaTime, paused ? 0 : timeScale);

  camera.getWorldDirection(forward);
  right.crossVectors(forward, worldUp).normalize();
  movement.set(0, 0, 0);

  if (keys.has("w")) movement.add(forward);
  if (keys.has("s")) movement.sub(forward);
  if (keys.has("d")) movement.add(right);
  if (keys.has("a")) movement.sub(right);
  if (keys.has(" ")) movement.y += 1;
  if (keys.has("shift")) movement.y -= 1;

  if (movement.lengthSq() > 0) {
    movement.normalize().multiplyScalar(movementSpeed * metresPerRenderUnit * deltaTime * (paused ? 0 : timeScale));
    physicalCameraPosition.add(movement);
  }

  for (const particle of simulation.particles) {
    const mesh = particleMeshes.get(particle.id);
    if (mesh) {
      mesh.position.set(
        (particle.position.x - physicalCameraPosition.x) / metresPerRenderUnit,
        (particle.position.y - physicalCameraPosition.y) / metresPerRenderUnit,
        (particle.position.z - physicalCameraPosition.z) / metresPerRenderUnit,
      );
    }
  }

  timeLabel.textContent = `Model time: ${simulation.elapsedTime.toFixed(1)}`;
  cameraPositionLabel.textContent = `Physical position: (${formatCoordinate(physicalCameraPosition.x)}, ${formatCoordinate(physicalCameraPosition.y)}, ${formatCoordinate(physicalCameraPosition.z)})`;
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
