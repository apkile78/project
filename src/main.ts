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
      <span class="world-state">CLASSICAL ELECTROSTATICS</span>
    </header>
    <section class="world-panel" aria-label="3D charged-particle experiment">
      <div id="world"></div>
      <div class="tools" aria-label="Particle controls">
        <button id="add-positive" type="button">Add + charge</button>
        <button id="add-negative" type="button">Add − charge</button>
        <button id="clear-particles" type="button" class="quiet">Clear</button>
      </div>
      <div class="hint">
        <span>W A S D</span> move
        <span>SPACE / SHIFT</span> up / down
        <span>DRAG</span> look around
      </div>
    </section>
    <footer>
      <span id="particle-count">0 particles · Add one to begin</span>
      <span id="simulation-time">Time: 0.0</span>
    </footer>
    <p class="model-note">A classical, dimensionless point-charge experiment. It is not an atomic or quantum model.</p>
  </main>
`;

const viewport = document.querySelector<HTMLDivElement>("#world")!;
const timeLabel = document.querySelector<HTMLSpanElement>("#simulation-time")!;
const particleCountLabel = document.querySelector<HTMLSpanElement>("#particle-count")!;
const simulation = new Simulation();

const scene = new THREE.Scene();
scene.background = new THREE.Color("#03060b");

const camera = new THREE.PerspectiveCamera(70, 1, 0.01, 100000);
camera.position.set(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
viewport.appendChild(renderer.domElement);

const particleGeometry = new THREE.SphereGeometry(0.42, 24, 16);
const particleMaterials = {
  positive: new THREE.MeshStandardMaterial({
    color: "#ffb45e",
    emissive: "#8a3c12",
    emissiveIntensity: 0.7,
    roughness: 0.35,
  }),
  negative: new THREE.MeshStandardMaterial({
    color: "#69bdff",
    emissive: "#123f85",
    emissiveIntensity: 0.7,
    roughness: 0.35,
  }),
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

  const offset = (simulation.particles.length - 0.5) * 1.8;
  const position = camera.position.clone()
    .addScaledVector(forward, 16)
    .addScaledVector(right, offset);

  const particle = simulation.addParticle(charge, {
    x: position.x,
    y: position.y,
    z: position.z,
  });

  const material = charge > 0 ? particleMaterials.positive : particleMaterials.negative;
  const mesh = new THREE.Mesh(particleGeometry, material);
  mesh.position.copy(position);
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

  simulation.update(deltaTime);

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
    movement.normalize().multiplyScalar(12 * deltaTime);
    camera.position.add(movement);
  }

  for (const particle of simulation.particles) {
    const mesh = particleMeshes.get(particle.id);
    if (mesh) mesh.position.set(particle.position.x, particle.position.y, particle.position.z);
  }

  timeLabel.textContent = `Time: ${simulation.elapsedTime.toFixed(1)}`;
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
