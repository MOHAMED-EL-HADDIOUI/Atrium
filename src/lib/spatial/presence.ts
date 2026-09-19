import * as THREE from "three";
import { COLLEAGUES } from "./defaults";
import type { Colleague } from "./types";

type Body = {
  def: Colleague;
  group: THREE.Group;
  ring: THREE.Mesh;
  label: THREE.Mesh;
  wp: number;
  wait: number;
  x: number;
  z: number;
  yaw: number;
};

function makeLabel(name: string, role: string) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 128);
  const r = 28;
  ctx.beginPath();
  ctx.moveTo(r, 16);
  ctx.arcTo(496, 16, 496, 112, r);
  ctx.arcTo(496, 112, 16, 112, r);
  ctx.arcTo(16, 112, 16, 16, r);
  ctx.arcTo(16, 16, 496, 16, r);
  ctx.closePath();
  ctx.fillStyle = "rgba(12,12,14,0.78)";
  ctx.fill();
  ctx.strokeStyle = "rgba(236,232,224,0.12)";
  ctx.stroke();
  ctx.fillStyle = "#ece8e0";
  ctx.font = "600 36px Figtree, system-ui, sans-serif";
  ctx.fillText(name, 36, 62);
  ctx.fillStyle = "#8b9098";
  ctx.font = "500 22px Figtree, system-ui, sans-serif";
  ctx.fillText(role, 36, 92);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const STATUS_COLOR: Record<Colleague["status"], number> = {
  available: 0x7d9b8a,
  focusing: 0xa8b4be,
  meeting: 0xc4a882,
  remote: 0x7a82a0,
};

export class PresenceSystem {
  group = new THREE.Group();
  private bodies: Body[] = [];

  constructor(scene: THREE.Scene) {
    scene.add(this.group);
    for (const def of COLLEAGUES) {
      this.bodies.push(this.spawn(def));
    }
  }

  positions() {
    return this.bodies.map((b) => ({
      id: b.def.id,
      name: b.def.name,
      role: b.def.role,
      status: b.def.status,
      x: b.x,
      z: b.z,
    }));
  }

  update(dt: number, t: number, camera: THREE.Camera) {
    for (const b of this.bodies) {
      if (b.def.status === "remote") {
        b.group.position.y = Math.sin(t * 1.4) * 0.04;
        this.faceCamera(b, camera);
        const ringMat = b.ring.material as THREE.MeshBasicMaterial;
        ringMat.opacity = 0.45 + Math.sin(t * 3) * 0.15;
        continue;
      }
      if (b.wait > 0) {
        b.wait -= dt;
      } else {
        const target = b.def.waypoints[b.wp];
        const dx = target[0] - b.x;
        const dz = target[2] - b.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.12) {
          b.wait = 1.8 + (b.wp % 3) * 1.1;
          b.wp = (b.wp + 1) % b.def.waypoints.length;
        } else {
          const sp = 0.85;
          b.x += (dx / dist) * sp * dt;
          b.z += (dz / dist) * sp * dt;
          b.yaw = Math.atan2(-dx, -dz);
        }
      }
      b.group.position.x = b.x;
      b.group.position.z = b.z;
      b.group.rotation.y +=
        Math.atan2(
          Math.sin(b.yaw - b.group.rotation.y),
          Math.cos(b.yaw - b.group.rotation.y),
        ) *
        (1 - Math.exp(-dt * 6));
      this.faceCamera(b, camera);
      const ringMat = b.ring.material as THREE.MeshBasicMaterial;
      ringMat.opacity = 0.55 + Math.sin(t * 2.2 + b.wp) * 0.12;
    }
  }

  dispose(scene: THREE.Scene) {
    scene.remove(this.group);
    this.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const m = obj.material;
        if (Array.isArray(m)) m.forEach((x) => x.dispose());
        else {
          if (m instanceof THREE.MeshBasicMaterial && m.map) m.map.dispose();
          m.dispose();
        }
      }
    });
  }

  private faceCamera(b: Body, camera: THREE.Camera) {
    b.label.quaternion.copy(camera.quaternion);
  }

  private spawn(def: Colleague): Body {
    const group = new THREE.Group();
    const start = def.waypoints[0];
    group.position.set(start[0], 0, start[2]);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: def.color,
      roughness: 0.45,
      metalness: 0.18,
    });
    const capGeo = new THREE.CapsuleGeometry(0.17, 0.78, 4, 10);
    const cap = new THREE.Mesh(capGeo, bodyMat);
    cap.position.y = 0.92;
    cap.castShadow = true;
    group.add(cap);
    const headGeo = new THREE.SphereGeometry(0.18, 14, 12);
    const head = new THREE.Mesh(headGeo, bodyMat);
    head.position.y = 1.52;
    head.castShadow = true;
    group.add(head);

    const ringGeo = new THREE.RingGeometry(0.28, 0.36, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: STATUS_COLOR[def.status],
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    group.add(ring);

    const tex = makeLabel(def.name, def.role);
    const labelMat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    });
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.24), labelMat);
    label.position.y = 1.88;
    group.add(label);

    this.group.add(group);
    return {
      def,
      group,
      ring,
      label,
      wp: 0,
      wait: def.idleAt,
      x: start[0],
      z: start[2],
      yaw: 0,
    };
  }
}
