import * as THREE from "three";
import { canvasSize, drawPanel } from "./panel-draw";
import type { Metrics, SpatialObject } from "./types";

type PanelEntry = {
  id: string;
  group: THREE.Group;
  mesh: THREE.Mesh;
  glow: THREE.Mesh;
  tex: THREE.CanvasTexture;
  canvas: HTMLCanvasElement;
  target: THREE.Vector3;
  targetRy: number;
  width: number;
  height: number;
};

export class PanelSystem {
  group = new THREE.Group();
  private entries = new Map<string, PanelEntry>();
  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2(0, 0);
  private scratch = new THREE.Vector3();
  hoveredId: string | null = null;

  constructor(scene: THREE.Scene) {
    scene.add(this.group);
  }

  sync(objects: SpatialObject[], metrics: Metrics, selectedId: string | null) {
    const seen = new Set<string>();
    for (const obj of objects) {
      seen.add(obj.id);
      let e = this.entries.get(obj.id);
      if (!e) {
        e = this.spawn(obj);
        this.entries.set(obj.id, e);
      }
      e.target.set(obj.position[0], obj.position[1], obj.position[2]);
      e.targetRy = obj.rotationY;
      const selected = obj.id === selectedId;
      const hovered = obj.id === this.hoveredId;
      drawPanel(e.canvas, obj, metrics, selected, hovered);
      e.tex.needsUpdate = true;
      const glowMat = e.glow.material as THREE.MeshBasicMaterial;
      glowMat.opacity = selected ? 0.28 : hovered ? 0.16 : 0.0;
    }
    for (const [id, e] of this.entries) {
      if (seen.has(id)) continue;
      this.group.remove(e.group);
      (e.mesh.geometry as THREE.BufferGeometry).dispose();
      (e.glow.geometry as THREE.BufferGeometry).dispose();
      (e.mesh.material as THREE.Material).dispose();
      (e.glow.material as THREE.Material).dispose();
      e.tex.dispose();
      this.entries.delete(id);
    }
  }

  update(dt: number, t: number) {
    for (const e of this.entries.values()) {
      e.group.position.lerp(e.target, 1 - Math.exp(-dt * 3.6));
      const cur = e.group.rotation.y;
      let d = e.targetRy - cur;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      e.group.rotation.y += d * (1 - Math.exp(-dt * 3.6));
      const bob = Math.sin(t * 0.7 + e.target.x * 0.3) * 0.02;
      e.group.position.y = e.target.y + bob;
    }
  }

  pick(camera: THREE.Camera): string | null {
    this.raycaster.setFromCamera(this.ndc, camera);
    const meshes = [...this.entries.values()].map((e) => e.mesh);
    const hits = this.raycaster.intersectObjects(meshes, false);
    this.hoveredId = hits[0]?.object.userData.id ?? null;
    return this.hoveredId;
  }

  worldPosition(id: string): THREE.Vector3 | null {
    const e = this.entries.get(id);
    if (!e) return null;
    return e.group.getWorldPosition(this.scratch);
  }

  dispose(scene: THREE.Scene) {
    for (const e of this.entries.values()) {
      (e.mesh.geometry as THREE.BufferGeometry).dispose();
      (e.glow.geometry as THREE.BufferGeometry).dispose();
      (e.mesh.material as THREE.Material).dispose();
      (e.glow.material as THREE.Material).dispose();
      e.tex.dispose();
    }
    this.entries.clear();
    scene.remove(this.group);
  }

  private spawn(obj: SpatialObject): PanelEntry {
    const { w, h } = canvasSize(obj);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.42,
      roughness: 0.38,
      metalness: 0.08,
    });
    const geo = new THREE.PlaneGeometry(obj.width, obj.height);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.id = obj.id;
    mesh.castShadow = true;
    const glowGeo = new THREE.PlaneGeometry(obj.width + 0.08, obj.height + 0.08);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xa8b4be,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    glow.position.z = -0.012;
    const group = new THREE.Group();
    group.position.set(obj.position[0], obj.position[1], obj.position[2]);
    group.rotation.y = obj.rotationY;
    group.add(glow);
    group.add(mesh);
    this.group.add(group);
    return {
      id: obj.id,
      group,
      mesh,
      glow,
      tex,
      canvas,
      target: new THREE.Vector3(...obj.position),
      targetRy: obj.rotationY,
      width: obj.width,
      height: obj.height,
    };
  }
}
