import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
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
    <section class="world-panel" aria-label="3D simulation world">
      <div id="world"></div>
      <p class="hint">Click the ground to add matter · Drag to orbit · Scroll to zoom</p>
    </section>
    <footer>
      <span id="particle-count">0 particles</span>
      <span>3D · Gravity: on</span>
    </footer>
  </main>
`;

const viewport = document.querySelector<HTMLDivElement>("#world")!;
const countLabel = document.querySelector<HTMLSpanElement>("#particle-count")!;
const simulation = new Simulation();

const scene = new THREE.Scene();
scene.background = new THREE.Color("#0b1220");
scene.fog = new THREE.Fog("#0b1220", 22, 42);

const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
camera.position.set(16, 13, 19);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
viewport.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 2, 0);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.48;
controls.minDistance = 5;
controls.maxDistance = 35;

scene.add(new THREE.HemisphereLight("#dceaff", "#263348", 2));

const sunlight = new THREE.DirectionalLight("#ffffff", 3);
sunlight.position.set(8, 14, 6);
sunlight.castShadow = true;
sunlight.shadow.mapSize.set(1024, 1024);
scene.add(sunlight);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(simulation.worldSize, simulation.worldSize),
  new THREE.MeshStandardMaterial({ color: "#172538", roughness: 0.88 }),
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const grid = new THREE.GridHelper(simulation.worldSize, 20, "#526984", "#293c53");
grid.position.y = 0.015;
scene.add(grid);

const sphereGeometry = new THREE.SphereGeometry(1, 20, 16);
const sphereMaterial = new THREE.MeshStandardMaterial({
  color: "#b9d9ff",
  roughness: 0.32,
  metalness: 0.12,
});
const particleMeshes: THREE.Mesh[] = [];

function addParticle(x = (Math.random() - 0.5) * 8, z = (Math.random() - 0.5) * 8): void {
  simulation.addParticle(x, z);
  const particle = simulation.particles[simulation.particles.length - 1];
  const mesh = new THREE.Mesh(sphereGeometry, sphereMaterial);
  mesh.scale.setScalar(particle.radius);
  mesh.castShadow = true;
  mesh.position.set(particle.x, particle.y, particle.z);
  scene.add(mesh);
  particleMeshes.push(mesh);
}

function reset(): void {
  for (const mesh of particleMeshes) scene.remove(mesh);
  particleMeshes.length = 0;
  simulation.particles.length = 0;
  for (let i = 0; i < 24; i++) addParticle();
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

renderer.domElement.addEventListener("pointerdown", (event) => {
  const bounds = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
  pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObject(ground)[0];
  if (hit) addParticle(hit.point.x, hit.point.z);
});

document.querySelector<HTMLButtonElement>("#reset")!.addEventListener("click", reset);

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

reset();

let previousTime = 0;
function frame(time: number): void {
  const deltaTime = previousTime === 0 ? 0 : (time - previousTime) / 1000;
  previousTime = time;

  simulation.update(deltaTime);
  for (let i = 0; i < particleMeshes.length; i++) {
    const particle = simulation.particles[i];
    particleMeshes[i].position.set(particle.x, particle.y, particle.z);
  }

  controls.update();
  countLabel.textContent = `${simulation.particles.length} particles`;
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
