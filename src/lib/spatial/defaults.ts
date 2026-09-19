import type {
  Colleague,
  Metrics,
  ObjectPose,
  SpatialObject,
  WorkContext,
} from "./types";

const PI = Math.PI;

export const SPAWN = { x: 0, z: 3.6, yaw: 0 };

export const BOUNDS = {
  minX: -14.15,
  maxX: 14.15,
  minZ: -9.15,
  maxZ: 9.15,
};

export const OBSTACLES: { x: number; z: number; r: number }[] = [
  { x: 9.6, z: -0.4, r: 1.9 },
  { x: -6.6, z: -4.6, r: 0.42 },
  { x: 6.6, z: -4.6, r: 0.42 },
  { x: -6.6, z: 4.6, r: 0.42 },
  { x: 6.6, z: 4.6, r: 0.42 },
  { x: -11.4, z: -3.1, r: 0.85 },
  { x: -11.4, z: 1.1, r: 0.85 },
  { x: -11.4, z: 5.2, r: 0.85 },
  { x: 4.2, z: 7.4, r: 1.1 },
];

export const CONTEXT_VIEWS: Record<
  WorkContext,
  { x: number; z: number; yaw: number }
> = {
  "open-floor": { x: 0, z: 3.6, yaw: 0 },
  "deep-work": { x: -7.2, z: 1.0, yaw: PI / 2 },
  standup: { x: 0.2, z: 2.4, yaw: 0 },
  "client-review": { x: 0, z: -1.6, yaw: 0 },
  "wrap-up": { x: 0.4, z: 4.8, yaw: PI },
};

export const DEFAULT_METRICS: Metrics = {
  arr: 4.28e6,
  nrr: 118,
  seats: 2041,
  latency: 42,
  focusMin: 128,
  spark: [42, 48, 45, 52, 61, 58, 66, 70, 68, 74, 81, 79, 88, 92],
};

export const DEFAULT_OBJECTS: SpatialObject[] = [
  {
    id: "north-star",
    kind: "dashboard",
    title: "North star",
    kicker: "Live · Finance",
    body: "ARR, net retention, and seated teams. Updates as the floor moves.",
    position: [0, 1.92, -8.55],
    rotationY: 0,
    width: 2.55,
    height: 1.55,
    pinned: false,
    zone: "Data wall",
  },
  {
    id: "capacity",
    kind: "dashboard",
    title: "Capacity",
    kicker: "Live · People",
    body: "Focus minutes, load by pod, and who is actually reachable.",
    position: [-4.35, 1.78, -8.55],
    rotationY: 0,
    width: 2.15,
    height: 1.38,
    pinned: false,
    zone: "Data wall",
  },
  {
    id: "latency",
    kind: "dashboard",
    title: "Continuity",
    kicker: "Live · Systems",
    body: "Phone to headset handoff, session memory, spatial audio health.",
    position: [4.35, 1.78, -8.55],
    rotationY: 0,
    width: 2.15,
    height: 1.38,
    pinned: false,
    zone: "Data wall",
  },
  {
    id: "roadmap",
    kind: "document",
    title: "Roadmap 2026",
    kicker: "Product",
    body: "Spatial OS layer. Persistent rooms. Gesture inspect. Presence that survives the call.",
    position: [-11.15, 1.52, -3.1],
    rotationY: PI / 2,
    width: 1.55,
    height: 1.95,
    pinned: false,
    zone: "Focus bay",
  },
  {
    id: "sprint",
    kind: "board",
    title: "Sprint 24",
    kicker: "Delivery",
    body: "Now, next, parked. The board is a place, not a tab.",
    position: [-11.15, 1.52, 1.15],
    rotationY: PI / 2,
    width: 2.05,
    height: 1.48,
    pinned: false,
    zone: "Focus bay",
  },
  {
    id: "brief",
    kind: "document",
    title: "Spatial brief",
    kicker: "Design",
    body: "Treat every artifact as an object with mass, facing, and memory.",
    position: [-11.15, 1.48, 5.2],
    rotationY: PI / 2,
    width: 1.48,
    height: 1.85,
    pinned: false,
    zone: "Focus bay",
  },
  {
    id: "weekly-sync",
    kind: "meeting",
    title: "Weekly sync",
    kicker: "In session",
    body: "Jordan presenting. Agenda locked to the table.",
    position: [9.55, 1.62, -0.35],
    rotationY: -PI / 2,
    width: 2.05,
    height: 1.38,
    pinned: false,
    zone: "Meeting ring",
  },
  {
    id: "client",
    kind: "document",
    title: "Northwind",
    kicker: "Account",
    body: "Renewal in 18 days. Health 86. Next review in this room.",
    position: [3.4, 1.42, 7.55],
    rotationY: PI,
    width: 1.55,
    height: 1.85,
    pinned: false,
    zone: "Archive",
  },
  {
    id: "headset-rail",
    kind: "device",
    title: "Headset continuity",
    kicker: "Device rail",
    body: "Sit the room. Surfaces come to a horseshoe. Look stays; walk rests.",
    position: [11.3, 1.35, 6.4],
    rotationY: -PI / 2 - 0.35,
    width: 1.28,
    height: 0.92,
    pinned: false,
    zone: "Meeting ring",
  },
];

export const PRESET_LAYOUTS: Record<WorkContext, Record<string, ObjectPose>> = {
  "open-floor": Object.fromEntries(
    DEFAULT_OBJECTS.map((o) => [
      o.id,
      { x: o.position[0], y: o.position[1], z: o.position[2], ry: o.rotationY },
    ]),
  ),
  "deep-work": {
    "north-star": { x: -8.4, y: 1.7, z: 1.15, ry: PI / 2 },
    capacity: { x: -8.4, y: 1.55, z: -0.55, ry: PI / 2 },
    latency: { x: -8.2, y: 1.48, z: 2.75, ry: PI / 2 + 0.18 },
    roadmap: { x: -10.6, y: 1.5, z: -2.2, ry: PI / 2 },
    sprint: { x: -10.4, y: 1.48, z: 1.1, ry: PI / 2 },
    brief: { x: -10.5, y: 1.45, z: 4.2, ry: PI / 2 },
    "weekly-sync": { x: 12.4, y: 1.2, z: -0.4, ry: -PI / 2 },
    client: { x: 4.2, y: 1.15, z: 8.4, ry: PI },
    "headset-rail": { x: 12.2, y: 1.2, z: 6.6, ry: -PI / 2 },
  },
  standup: {
    "north-star": { x: -1.8, y: 1.7, z: -1.2, ry: 0.25 },
    capacity: { x: 1.9, y: 1.62, z: -1.1, ry: -0.25 },
    latency: { x: 0, y: 1.85, z: -2.6, ry: 0 },
    roadmap: { x: -3.4, y: 1.45, z: 1.4, ry: 0.9 },
    sprint: { x: 3.5, y: 1.45, z: 1.5, ry: -0.9 },
    brief: { x: -2.6, y: 1.35, z: 3.3, ry: 2.6 },
    "weekly-sync": { x: 2.5, y: 1.48, z: 3.2, ry: -2.6 },
    client: { x: 0.15, y: 1.32, z: 4.1, ry: PI },
    "headset-rail": { x: 11.6, y: 1.2, z: 6.8, ry: -PI / 2 },
  },
  "client-review": {
    "north-star": { x: 0, y: 2.05, z: -7.4, ry: 0 },
    capacity: { x: -3.6, y: 1.7, z: -7.5, ry: 0.08 },
    latency: { x: 3.6, y: 1.7, z: -7.5, ry: -0.08 },
    client: { x: -1.7, y: 1.48, z: -4.6, ry: 0.12 },
    roadmap: { x: 1.85, y: 1.48, z: -4.5, ry: -0.12 },
    sprint: { x: -11.4, y: 1.2, z: 1.1, ry: PI / 2 },
    brief: { x: -11.4, y: 1.15, z: 5.2, ry: PI / 2 },
    "weekly-sync": { x: 9.6, y: 1.35, z: -0.4, ry: -PI / 2 },
    "headset-rail": { x: 11.3, y: 1.2, z: 6.4, ry: -PI / 2 },
  },
  "wrap-up": {
    client: { x: -2.2, y: 1.5, z: 7.3, ry: PI },
    brief: { x: 0.15, y: 1.5, z: 7.35, ry: PI },
    roadmap: { x: 2.4, y: 1.5, z: 7.3, ry: PI },
    sprint: { x: -4.4, y: 1.4, z: 7.2, ry: PI },
    "north-star": { x: 0, y: 1.55, z: -8.6, ry: 0 },
    capacity: { x: -4.4, y: 1.4, z: -8.6, ry: 0 },
    latency: { x: 4.4, y: 1.4, z: -8.6, ry: 0 },
    "weekly-sync": { x: 9.8, y: 1.25, z: -0.4, ry: -PI / 2 },
    "headset-rail": { x: 11.2, y: 1.25, z: 6.2, ry: -PI / 2 },
  },
};

export const COLLEAGUES: Colleague[] = [
  {
    id: "maya",
    name: "Maya Chen",
    role: "Design lead",
    status: "focusing",
    color: 0x8a9aa6,
    idleAt: 0,
    waypoints: [
      [-10.2, 0, -3.0],
      [-8.4, 0, 0.4],
      [-10.1, 0, 4.6],
      [-6.2, 0, 2.2],
    ],
  },
  {
    id: "jordan",
    name: "Jordan Hale",
    role: "Product",
    status: "meeting",
    color: 0x9a8b7a,
    idleAt: 1,
    waypoints: [
      [8.4, 0, -0.5],
      [7.2, 0, 1.4],
      [8.8, 0, 1.1],
    ],
  },
  {
    id: "priya",
    name: "Priya Shah",
    role: "Engineering",
    status: "available",
    color: 0x7d8b82,
    idleAt: 2,
    waypoints: [
      [2.4, 0, 5.8],
      [0.2, 0, 3.1],
      [-2.6, 0, 6.2],
      [1.5, 0, 0.8],
    ],
  },
  {
    id: "alex",
    name: "Alex Rivera",
    role: "Data",
    status: "focusing",
    color: 0x8b8080,
    idleAt: 0.5,
    waypoints: [
      [-2.8, 0, -6.8],
      [2.6, 0, -6.6],
      [0.1, 0, -5.2],
    ],
  },
  {
    id: "sam",
    name: "Sam Okonkwo",
    role: "London · remote",
    status: "remote",
    color: 0x7a8490,
    idleAt: 99,
    waypoints: [[11.4, 0, 6.5]],
  },
];

export function getZone(x: number, z: number): string {
  if (z < -5.2) return "Data wall";
  if (x < -7.2) return "Focus bay";
  if (x > 6.4) return "Meeting ring";
  if (z > 5.4) return "Archive";
  return "Atrium";
}

export function collideCircle(
  x: number,
  z: number,
  radius = 0.34,
): { x: number; z: number } {
  let nx = Math.min(BOUNDS.maxX, Math.max(BOUNDS.minX, x));
  let nz = Math.min(BOUNDS.maxZ, Math.max(BOUNDS.minZ, z));
  for (const o of OBSTACLES) {
    const dx = nx - o.x;
    const dz = nz - o.z;
    const min = o.r + radius;
    const d = Math.hypot(dx, dz);
    if (d < min && d > 1e-5) {
      const s = min / d;
      nx = o.x + dx * s;
      nz = o.z + dz * s;
    } else if (d < min) {
      nx = o.x + min;
    }
  }
  nx = Math.min(BOUNDS.maxX, Math.max(BOUNDS.minX, nx));
  nz = Math.min(BOUNDS.maxZ, Math.max(BOUNDS.minZ, nz));
  return { x: nx, z: nz };
}
