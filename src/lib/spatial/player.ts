import { Euler, type PerspectiveCamera } from "three";
import { collideCircle, SPAWN } from "./defaults";
import { consumeLook, getKeys, touchMove } from "./input";
import type { DeviceMode } from "./types";

export const pose = {
  x: SPAWN.x,
  y: 1.62,
  z: SPAWN.z,
  yaw: SPAWN.yaw,
  pitch: -0.08,
  vx: 0,
  vz: 0,
  speed: 0,
};

let travel: { x: number; z: number; yaw: number; k: number } | null = null;
const euler = new Euler(0, 0, 0, "YXZ");

export function setTravel(t: { x: number; z: number; yaw: number } | null) {
  if (!t) {
    travel = null;
    return;
  }
  travel = { ...t, k: 0 };
}

export function resetPose() {
  pose.x = SPAWN.x;
  pose.y = 1.62;
  pose.z = SPAWN.z;
  pose.yaw = SPAWN.yaw;
  pose.pitch = -0.08;
  pose.vx = 0;
  pose.vz = 0;
  pose.speed = 0;
  travel = null;
}

function wrapAngle(a: number) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

export function updatePlayer(
  dt: number,
  opts: {
    entered: boolean;
    deviceMode: DeviceMode;
    lookActive: boolean;
    seated: boolean;
  },
) {
  if (!opts.entered) return;

  const look = consumeLook();
  const sens = opts.deviceMode === "phone" ? 0.0034 : 0.00215;
  if (opts.lookActive) {
    pose.yaw -= look.x * sens;
    pose.pitch -= look.y * sens;
    pose.pitch = Math.max(-1.22, Math.min(1.22, pose.pitch));
  }

  if (travel) {
    travel.k = Math.min(1, travel.k + dt * 1.35);
    const e = 1 - Math.pow(1 - travel.k, 3);
    pose.x += (travel.x - pose.x) * (1 - Math.exp(-dt * 7));
    pose.z += (travel.z - pose.z) * (1 - Math.exp(-dt * 7));
    pose.yaw = wrapAngle(pose.yaw + wrapAngle(travel.yaw - pose.yaw) * e);
    pose.vx = 0;
    pose.vz = 0;
    pose.speed = 0;
    if (travel.k >= 1) travel = null;
    pose.y = opts.seated ? 1.28 : 1.62;
    return;
  }

  const keys = getKeys();
  let ax = 0;
  let az = 0;
  if (keys.has("KeyW") || keys.has("ArrowUp")) az += 1;
  if (keys.has("KeyS") || keys.has("ArrowDown")) az -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight")) ax += 1;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) ax -= 1;
  ax += touchMove.x;
  az += -touchMove.y;

  const mag = Math.hypot(ax, az);
  if (mag > 1) {
    ax /= mag;
    az /= mag;
  }

  const sprint = keys.has("ShiftLeft") || keys.has("ShiftRight");
  const max = opts.seated ? 1.6 : sprint ? 8.1 : 5.15;
  const accel = 22;
  const friction = mag > 0.05 ? 6 : 14;

  const fx = -Math.sin(pose.yaw);
  const fz = -Math.cos(pose.yaw);
  const rx = Math.cos(pose.yaw);
  const rz = -Math.sin(pose.yaw);

  const wishX = fx * az + rx * ax;
  const wishZ = fz * az + rz * ax;

  pose.vx += wishX * accel * dt;
  pose.vz += wishZ * accel * dt;

  const sp = Math.hypot(pose.vx, pose.vz);
  if (sp > max) {
    pose.vx = (pose.vx / sp) * max;
    pose.vz = (pose.vz / sp) * max;
  }
  if (mag < 0.05) {
    const damp = Math.exp(-friction * dt);
    pose.vx *= damp;
    pose.vz *= damp;
  }

  let nx = pose.x + pose.vx * dt;
  let nz = pose.z + pose.vz * dt;
  const hitX = collideCircle(nx, pose.z);
  nx = hitX.x;
  const hitZ = collideCircle(nx, nz);
  nx = hitZ.x;
  nz = hitZ.z;
  pose.x = nx;
  pose.z = nz;
  pose.speed = Math.hypot(pose.vx, pose.vz);
  if (pose.speed < 0.04) pose.speed = 0;

  const bob =
    opts.seated || pose.speed < 0.4
      ? 0
      : Math.sin(performance.now() * 0.011 * (pose.speed + 1)) * 0.032;
  pose.y = (opts.seated ? 1.28 : 1.62) + bob;
}

export function applyCamera(camera: PerspectiveCamera) {
  euler.set(pose.pitch, pose.yaw, 0);
  camera.quaternion.setFromEuler(euler);
  camera.position.set(pose.x, pose.y, pose.z);
}
