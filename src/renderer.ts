import * as THREE from "three";
import type { ParticleSnapshot } from "./simulation";
import { addWorldVector, worldDifference, worldPosition, type WorldPosition } from "./world-coordinate";

/**
 * Three.js implementation of the observation layer.
 *
 * This module consumes simulation state but never changes it. Camera position,
 * view scale, input and render objects belong exclusively to this adapter.
 */
export class RealityRenderer {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(70, 1, 0.001, 100000);
  private readonly renderer: THREE.WebGLRenderer;
  private readonly particleGeometry = new THREE.SphereGeometry(0.08, 24, 16);
  private readonly particleMaterials = {
    positive: new THREE.MeshBasicMaterial({ color: "#ffb45e", toneMapped: false }),
    negative: new THREE.MeshBasicMaterial({ color: "#69bdff", toneMapped: false }),
  };
  private readonly particleMeshes = new Map<number, THREE.Mesh>();
  private readonly keys = new Set<string>();
  private cameraPosition: WorldPosition = worldPosition();
  private readonly forward = new THREE.Vector3();
  private readonly right = new THREE.Vector3();
  private readonly worldUp = new THREE.Vector3(0, 1, 0);
  private readonly movement = new THREE.Vector3();
  private readonly resizeObserver: ResizeObserver;
  private worldUnitsPerRenderUnit = 1;
  private movementSpeed = 1;
  private yaw = 0;
  private pitch = 0;
  private dragging = false;
  private previousPointerX = 0;
  private previousPointerY = 0;

  constructor(private readonly viewport: HTMLElement) {
    this.scene.background = new THREE.Color("#03060b");
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.viewport.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener("pointerdown", this.onPointerDown);
    this.renderer.domElement.addEventListener("pointermove", this.onPointerMove);
    this.renderer.domElement.addEventListener("pointerup", this.stopDragging);
    this.renderer.domElement.addEventListener("pointercancel", this.stopDragging);
    this.renderer.domElement.addEventListener("lostpointercapture", this.stopDragging);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.clearKeys);

    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(this.viewport);
    this.resize();
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    this.dragging = true;
    this.previousPointerX = event.clientX;
    this.previousPointerY = event.clientY;
    this.renderer.domElement.setPointerCapture(event.pointerId);
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (!this.dragging) return;
    const dx = event.clientX - this.previousPointerX;
    const dy = event.clientY - this.previousPointerY;
    this.previousPointerX = event.clientX;
    this.previousPointerY = event.clientY;
    this.yaw -= dx * 0.0025;
    this.pitch -= dy * 0.0025;
    this.pitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, this.pitch));
    this.camera.rotation.set(this.pitch, this.yaw, 0, "YXZ");
  };

  private readonly stopDragging = (): void => {
    this.dragging = false;
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    const key = event.key.toLowerCase();
    if (["w", "a", "s", "d", " ", "shift"].includes(key)) {
      this.keys.add(key);
      if (key === " ") event.preventDefault();
    }
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.key.toLowerCase());
  };

  private readonly clearKeys = (): void => {
    this.keys.clear();
  };

  private readonly resize = (): void => {
    const width = this.viewport.clientWidth;
    const height = this.viewport.clientHeight;
    if (width === 0 || height === 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  setViewScale(direction: -1 | 1): void {
    const next = this.worldUnitsPerRenderUnit * (direction < 0 ? 0.1 : 10);
    if (next >= 1e-30 && next <= 1e30 && Number.isFinite(next)) {
      this.worldUnitsPerRenderUnit = next;
    }
  }

  changeMovementSpeed(direction: -1 | 1): void {
    this.movementSpeed *= direction < 0 ? 0.5 : 2;
  }

  get viewScale(): number {
    return this.worldUnitsPerRenderUnit;
  }

  get movementSpeedInWorldUnits(): number {
    return this.movementSpeed * this.worldUnitsPerRenderUnit;
  }

  get observerPosition(): WorldPosition {
    return this.cameraPosition;
  }

  private positionMeshRelativeToObserver(mesh: THREE.Mesh, position: WorldPosition): void {
    const relative = worldDifference(this.cameraPosition, position);
    const x = relative.x / this.worldUnitsPerRenderUnit;
    const y = relative.y / this.worldUnitsPerRenderUnit;
    const z = relative.z / this.worldUnitsPerRenderUnit;
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) ||
        Math.hypot(x, y, z) > this.camera.far) {
      mesh.visible = false;
      return;
    }
    mesh.position.set(x, y, z);
    mesh.visible = true;
  }

  /** Returns a world-space position in front of the observer. */
  getSpawnPosition(): WorldPosition {
    this.camera.getWorldDirection(this.forward);
    this.right.crossVectors(this.forward, this.worldUp).normalize();
    const offset = (this.particleMeshes.size - 0.5) * 1.8 * this.worldUnitsPerRenderUnit;
    return addWorldVector(this.cameraPosition, {
      x: this.forward.x * 16 * this.worldUnitsPerRenderUnit + this.right.x * offset,
      y: this.forward.y * 16 * this.worldUnitsPerRenderUnit + this.right.y * offset,
      z: this.forward.z * 16 * this.worldUnitsPerRenderUnit + this.right.z * offset,
    });
  }

  /** Observe a snapshot of entities; this method never mutates simulation data. */
  render(particles: readonly ParticleSnapshot[], deltaTime: number, timeScale: number): void {
    const visibleIds = new Set<number>();
    for (const particle of particles) {
      visibleIds.add(particle.id);
      let mesh = this.particleMeshes.get(particle.id);
      if (!mesh) {
        const material = particle.charge > 0
          ? this.particleMaterials.positive
          : this.particleMaterials.negative;
        mesh = new THREE.Mesh(this.particleGeometry, material);
        this.scene.add(mesh);
        this.particleMeshes.set(particle.id, mesh);
      }
      this.positionMeshRelativeToObserver(mesh, particle.position);
    }

    for (const [id, mesh] of this.particleMeshes) {
      if (!visibleIds.has(id)) {
        this.scene.remove(mesh);
        this.particleMeshes.delete(id);
      }
    }

    this.camera.getWorldDirection(this.forward);
    this.right.crossVectors(this.forward, this.worldUp).normalize();
    this.movement.set(0, 0, 0);
    if (this.keys.has("w")) this.movement.add(this.forward);
    if (this.keys.has("s")) this.movement.sub(this.forward);
    if (this.keys.has("d")) this.movement.add(this.right);
    if (this.keys.has("a")) this.movement.sub(this.right);
    if (this.keys.has(" ")) this.movement.y += 1;
    if (this.keys.has("shift")) this.movement.y -= 1;

    if (this.movement.lengthSq() > 0) {
      this.movement.normalize().multiplyScalar(
        this.movementSpeedInWorldUnits * deltaTime * Math.max(0, timeScale),
      );
      this.cameraPosition = addWorldVector(this.cameraPosition, { x: this.movement.x, y: this.movement.y, z: this.movement.z });
    }

    // Camera-relative conversion is strictly a rendering operation.
    for (const particle of particles) {
      const mesh = this.particleMeshes.get(particle.id);
      if (mesh) {
        this.positionMeshRelativeToObserver(mesh, particle.position);
      }
    }

    this.renderer.render(this.scene, this.camera);
  }
}
