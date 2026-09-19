export type DeviceMode = "desktop" | "phone" | "headset";

export type WorkContext =
  | "open-floor"
  | "deep-work"
  | "standup"
  | "client-review"
  | "wrap-up";

export type ObjectKind =
  | "dashboard"
  | "document"
  | "board"
  | "meeting"
  | "sticky"
  | "device";

export type PresenceStatus = "available" | "focusing" | "meeting" | "remote";

export type Vec3 = [number, number, number];

export type SpatialObject = {
  id: string;
  kind: ObjectKind;
  title: string;
  kicker: string;
  body: string;
  position: Vec3;
  rotationY: number;
  width: number;
  height: number;
  pinned: boolean;
  zone: string;
};

export type ObjectPose = {
  x: number;
  y: number;
  z: number;
  ry: number;
};

export type Colleague = {
  id: string;
  name: string;
  role: string;
  status: PresenceStatus;
  color: number;
  waypoints: Vec3[];
  idleAt: number;
};

export type MemoryEntry = {
  id: string;
  at: number;
  kind: "context" | "pin" | "note" | "presence" | "travel";
  text: string;
};

export type Metrics = {
  arr: number;
  nrr: number;
  seats: number;
  latency: number;
  focusMin: number;
  spark: number[];
};

export const CONTEXT_LABEL: Record<WorkContext, string> = {
  "open-floor": "Open floor",
  "deep-work": "Deep work",
  standup: "Standup",
  "client-review": "Client review",
  "wrap-up": "Wrap-up",
};

export const CONTEXT_BLURB: Record<WorkContext, string> = {
  "open-floor": "Full loft, every surface in place.",
  "deep-work": "Cockpit of focus boards. Meetings dimmed.",
  standup: "Circle the atrium. Status in reach.",
  "client-review": "Data wall forward. Narrative tight.",
  "wrap-up": "Archive the day. Tomorrow on the rail.",
};

export const SAVE_VERSION = 1;
