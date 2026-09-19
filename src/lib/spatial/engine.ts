import * as THREE from "three";
import { resumeAudio, tickAudio } from "./audio";
import {
  attachInput,
  consumeFlags,
  detachInput,
  setInjectedKeys,
} from "./input";
import { buildOffice } from "./office";
import { PanelSystem } from "./panels";
import {
  applyCamera,
  pose,
  setTravel,
  updatePlayer,
} from "./player";
import { PresenceSystem } from "./presence";
import { useSpatialStore } from "./store";

export type PresenceSnapshot = {
  id: string;
  name: string;
  role: string;
  status: string;
  x: number;
  z: number;
};

let presenceSnap: PresenceSnapshot[] = [];
let engineRef: AtriumEngine | null = null;

export function getPresenceSnapshot() {
  return presenceSnap;
}

export class AtriumEngine {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private office;
  private panels: PanelSystem;
  private presence: PresenceSystem;
  private running = false;
  private last = 0;
  private t = 0;
  private introT = 0;
  private disposed = false;
  private canvas: HTMLCanvasElement;
  private resizeObs: ResizeObserver;
  private metricsAt = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setClearColor(0x151318, 1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x151318);
    this.scene.fog = new THREE.Fog(0x151318, 22, 52);

    this.camera = new THREE.PerspectiveCamera(68, 1, 0.08, 80);
    this.camera.position.set(0, 2.6, 9.4);

    this.office = buildOffice(this.scene);
    this.panels = new PanelSystem(this.scene);
    this.presence = new PresenceSystem(this.scene);

    attachInput();
    this.fit();
    this.resizeObs = new ResizeObserver(() => this.fit());
    this.resizeObs.observe(canvas.parentElement ?? canvas);

    canvas.addEventListener("click", this.onClick);
    document.addEventListener("pointerlockchange", this.onLock);
    document.addEventListener("visibilitychange", this.onVis);

    this.installProbe();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.renderer.setAnimationLoop(this.frame);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.running = false;
    this.renderer.setAnimationLoop(null);
    this.canvas.removeEventListener("click", this.onClick);
    document.removeEventListener("pointerlockchange", this.onLock);
    document.removeEventListener("visibilitychange", this.onVis);
    this.resizeObs.disconnect();
    detachInput();
    this.office.dispose();
    this.panels.dispose(this.scene);
    this.presence.dispose(this.scene);
    this.renderer.dispose();
    if (engineRef === this) engineRef = null;
    if (window.__controlsTest) delete window.__controlsTest;
  }

  private fit = () => {
    const parent = this.canvas.parentElement ?? this.canvas;
    const w = Math.max(1, parent.clientWidth);
    const h = Math.max(1, parent.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  private onClick = () => {
    const s = useSpatialStore.getState();
    if (!s.entered) return;
    if (
      s.deviceMode === "desktop" &&
      !s.inspectorOpen &&
      !document.pointerLockElement
    ) {
      this.canvas.requestPointerLock?.();
      return;
    }
    if (s.hoveredId) s.select(s.hoveredId);
  };

  private onLock = () => {
    useSpatialStore
      .getState()
      .setPointerLocked(document.pointerLockElement === this.canvas);
  };

  private onVis = () => {
    if (!document.hidden) resumeAudio();
  };

  private frame = (now: number) => {
    if (!this.running) return;
    const dt = Math.min((now - this.last) / 1000, 0.1);
    this.last = now;
    this.t += dt;
    const s = useSpatialStore.getState();

    if (s.metrics && now - this.metricsAt > 2200) {
      this.metricsAt = now;
      s.tickMetrics();
    }

    if (s.travel) {
      setTravel(s.travel);
      s.requestTravel(null);
    }

    const seated = s.deviceMode === "headset";
    this.camera.fov = seated ? 62 : s.deviceMode === "phone" ? 72 : 68;
    this.camera.updateProjectionMatrix();

    if (!s.entered) {
      this.introT += dt;
      const k = this.introT;
      this.camera.position.set(
        Math.sin(k * 0.12) * 6.8,
        2.7,
        9.2 + Math.cos(k * 0.12) * 1.6,
      );
      this.camera.lookAt(0, 1.25, -1.8);
    } else {
      const lookActive =
        s.pointerLocked ||
        s.deviceMode !== "desktop" ||
        document.pointerLockElement === this.canvas;
      updatePlayer(dt, {
        entered: true,
        deviceMode: s.deviceMode,
        lookActive,
        seated,
      });
      applyCamera(this.camera);
    }

    this.panels.sync(s.objects, s.metrics, s.selectedId);
    this.panels.update(dt, this.t);
    this.presence.update(dt, this.t, this.camera);
    presenceSnap = this.presence.positions();

    if (s.entered) {
      const hid = this.panels.pick(this.camera);
      if (hid !== s.hoveredId) s.setHovered(hid);
      const flags = consumeFlags();
      if (s.inspectorOpen) {
        unlockPointer();
      } else {
        if (flags.interact && hid) {
          s.select(hid);
          unlockPointer();
        }
        if (flags.pin && hid) s.togglePin(hid);
        if (flags.focus && hid) {
          s.bringCloser(hid, { x: pose.x, z: pose.z, yaw: pose.yaw });
        }
      }
    }

    tickAudio(s.muted);
    this.renderer.render(this.scene, this.camera);
  };

  private installProbe() {
    window.__controlsTest = {
      getYaw: () => pose.yaw,
      getSpeed: () => pose.speed,
      getPosition: () => ({ x: pose.x, z: pose.z, y: pose.y }),
      setKeys: (codes: string[]) => {
        const s = useSpatialStore.getState();
        if (!s.entered) s.enter("desktop");
        setInjectedKeys(codes);
      },
      setSteer: (v: number) => {
        const s = useSpatialStore.getState();
        if (!s.entered) s.enter("desktop");
        if (v > 0.2) setInjectedKeys(["KeyA"]);
        else if (v < -0.2) setInjectedKeys(["KeyD"]);
        else setInjectedKeys([]);
      },
    };
  }
}

export function lockPointer(canvas: HTMLCanvasElement) {
  canvas.requestPointerLock?.();
}

export function unlockPointer() {
  document.exitPointerLock?.();
}
