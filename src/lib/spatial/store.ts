import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  COLLEAGUES,
  CONTEXT_VIEWS,
  DEFAULT_METRICS,
  DEFAULT_OBJECTS,
  PRESET_LAYOUTS,
} from "./defaults";
import type {
  DeviceMode,
  MemoryEntry,
  Metrics,
  ObjectPose,
  SpatialObject,
  WorkContext,
} from "./types";
import { SAVE_VERSION } from "./types";

export type TravelTarget = { x: number; z: number; yaw: number } | null;

type SpatialState = {
  entered: boolean;
  pointerLocked: boolean;
  deviceMode: DeviceMode;
  context: WorkContext;
  objects: SpatialObject[];
  selectedId: string | null;
  hoveredId: string | null;
  inspectorOpen: boolean;
  memory: MemoryEntry[];
  metrics: Metrics;
  muted: boolean;
  aiBusy: boolean;
  returning: boolean;
  travel: TravelTarget;
  noteDraft: string;

  enter: (mode?: DeviceMode) => void;
  setDeviceMode: (mode: DeviceMode) => void;
  setPointerLocked: (v: boolean) => void;
  setContext: (c: WorkContext) => void;
  applyLayout: (poses: Record<string, ObjectPose>) => void;
  select: (id: string | null) => void;
  setHovered: (id: string | null) => void;
  setInspectorOpen: (v: boolean) => void;
  togglePin: (id: string) => void;
  addSticky: (
    text: string,
    pose: { x: number; z: number; yaw: number; y?: number },
  ) => void;
  remember: (text: string, kind: MemoryEntry["kind"]) => void;
  tickMetrics: () => void;
  bringCloser: (
    id: string,
    player: { x: number; z: number; yaw: number },
  ) => void;
  setMuted: (v: boolean) => void;
  setAiBusy: (v: boolean) => void;
  requestTravel: (t: TravelTarget) => void;
  setNoteDraft: (v: string) => void;
  resetLayout: () => void;
};

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

function mergeObjects(saved: SpatialObject[] | undefined): SpatialObject[] {
  const byId = new Map((saved ?? []).map((o) => [o.id, o]));
  const merged: SpatialObject[] = DEFAULT_OBJECTS.map((o) => {
    const s = byId.get(o.id);
    if (!s) return o;
    return {
      ...o,
      ...s,
      title: o.title,
      kicker: o.kicker,
      body: o.body,
      kind: o.kind,
      width: o.width,
      height: o.height,
      zone: o.zone,
    };
  });
  for (const s of saved ?? []) {
    if (s.kind === "sticky" && !merged.some((m) => m.id === s.id)) {
      merged.push(s);
    }
  }
  return merged;
}

export const useSpatialStore = create<SpatialState>()(
  persist(
    (set, get) => ({
      entered: false,
      pointerLocked: false,
      deviceMode: "desktop",
      context: "open-floor",
      objects: DEFAULT_OBJECTS,
      selectedId: null,
      hoveredId: null,
      inspectorOpen: false,
      memory: [],
      metrics: { ...DEFAULT_METRICS, spark: [...DEFAULT_METRICS.spark] },
      muted: false,
      aiBusy: false,
      returning: false,
      travel: null,
      noteDraft: "",

      enter: (mode) => {
        const nextMode =
          mode ??
          (typeof window !== "undefined" &&
          window.matchMedia("(pointer: coarse)").matches
            ? "phone"
            : get().deviceMode);
        set({ entered: true, deviceMode: nextMode });
      },
      setDeviceMode: (deviceMode) => {
        set({ deviceMode });
        if (deviceMode === "headset") {
          const v = CONTEXT_VIEWS[get().context] ?? CONTEXT_VIEWS["open-floor"];
          set({ travel: { x: 0, z: 2.6, yaw: v.yaw } });
        }
      },
      setPointerLocked: (pointerLocked) => set({ pointerLocked }),
      setContext: (context) => set({ context }),
      applyLayout: (poses) =>
        set((s) => ({
          objects: s.objects.map((o) => {
            const p = poses[o.id];
            if (!p || o.pinned) return o;
            return {
              ...o,
              position: [p.x, p.y, p.z],
              rotationY: p.ry,
            };
          }),
        })),
      select: (selectedId) =>
        set({
          selectedId,
          inspectorOpen: selectedId != null,
        }),
      setHovered: (hoveredId) => set({ hoveredId }),
      setInspectorOpen: (inspectorOpen) =>
        set({
          inspectorOpen,
          selectedId: inspectorOpen ? get().selectedId : null,
        }),
      togglePin: (id) => {
        const obj = get().objects.find((o) => o.id === id);
        if (!obj) return;
        const pinned = !obj.pinned;
        set((s) => ({
          objects: s.objects.map((o) => (o.id === id ? { ...o, pinned } : o)),
        }));
        get().remember(
          pinned ? `Pinned “${obj.title}”` : `Unpinned “${obj.title}”`,
          "pin",
        );
      },
      addSticky: (text, pose) => {
        const trimmed = text.trim();
        if (!trimmed) return;
        const fx = -Math.sin(pose.yaw);
        const fz = -Math.cos(pose.yaw);
        const obj: SpatialObject = {
          id: uid("sticky"),
          kind: "sticky",
          title: trimmed.slice(0, 42),
          kicker: "Memory",
          body: trimmed,
          position: [
            pose.x + fx * 2.15,
            pose.y ?? 1.38,
            pose.z + fz * 2.15,
          ],
          rotationY: pose.yaw,
          width: 0.78,
          height: 0.78,
          pinned: true,
          zone: "Atrium",
        };
        set((s) => ({
          objects: [...s.objects, obj],
          noteDraft: "",
          selectedId: obj.id,
          inspectorOpen: true,
        }));
        get().remember(`Pinned a note: ${trimmed.slice(0, 48)}`, "note");
      },
      remember: (text, kind) =>
        set((s) => ({
          memory: [
            { id: uid("mem"), at: Date.now(), kind, text },
            ...s.memory,
          ].slice(0, 40),
        })),
      tickMetrics: () =>
        set((s) => {
          const walk = (v: number, mag: number, min: number, max: number) =>
            Math.min(max, Math.max(min, v + (Math.random() - 0.48) * mag));
          const spark = s.metrics.spark.slice(-13);
          spark.push(walk(spark[spark.length - 1] ?? 80, 8, 30, 120));
          return {
            metrics: {
              arr: walk(s.metrics.arr, 12000, 3.9e6, 4.7e6),
              nrr: walk(s.metrics.nrr, 0.35, 108, 128),
              seats: Math.round(walk(s.metrics.seats, 6, 1900, 2300)),
              latency: walk(s.metrics.latency, 3.2, 18, 90),
              focusMin: walk(s.metrics.focusMin, 4, 40, 240),
              spark,
            },
          };
        }),
      bringCloser: (id, player) => {
        const fx = -Math.sin(player.yaw);
        const fz = -Math.cos(player.yaw);
        set((s) => ({
          objects: s.objects.map((o) =>
            o.id === id
              ? {
                  ...o,
                  position: [
                    player.x + fx * 2.4,
                    o.position[1],
                    player.z + fz * 2.4,
                  ],
                  rotationY: player.yaw,
                }
              : o,
          ),
        }));
      },
      setMuted: (muted) => set({ muted }),
      setAiBusy: (aiBusy) => set({ aiBusy }),
      requestTravel: (travel) => set({ travel }),
      setNoteDraft: (noteDraft) => set({ noteDraft }),
      resetLayout: () => {
        set({
          objects: mergeObjects([]),
          context: "open-floor",
          selectedId: null,
          inspectorOpen: false,
        });
        get().requestTravel(CONTEXT_VIEWS["open-floor"]);
        get().remember("Floor restored to open plan", "context");
      },
    }),
    {
      name: "atrium-os-v1",
      version: SAVE_VERSION,
      partialize: (s) => ({
        objects: s.objects,
        memory: s.memory,
        context: s.context,
        deviceMode: s.deviceMode,
        muted: s.muted,
      }),
      merge: (persisted, current) => {
        const p = persisted as Partial<SpatialState> | undefined;
        const objects = mergeObjects(p?.objects);
        const returning = (p?.memory?.length ?? 0) > 0 || p?.context != null;
        return {
          ...current,
          ...p,
          objects,
          memory: p?.memory ?? [],
          returning,
          entered: false,
          pointerLocked: false,
          inspectorOpen: false,
          selectedId: null,
          hoveredId: null,
          aiBusy: false,
          travel: null,
          metrics: current.metrics,
        };
      },
    },
  ),
);

export function layoutForContext(ctx: WorkContext): Record<string, ObjectPose> {
  return PRESET_LAYOUTS[ctx] ?? PRESET_LAYOUTS["open-floor"];
}

export const colleagueSeed = COLLEAGUES;
