import {
  Headphones,
  LayoutGrid,
  Monitor,
  Pin,
  Smartphone,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { unlockAudio, playUi, setMasterMuted } from "@/lib/spatial/audio";
import { CONTEXT_VIEWS, getZone } from "@/lib/spatial/defaults";
import { unlockPointer } from "@/lib/spatial/engine";
import { addLook, queueInteract, setTouchMove } from "@/lib/spatial/input";
import { pose, resetPose } from "@/lib/spatial/player";
import { rearrangeSpace } from "@/lib/spatial/rearrange";
import {
  layoutForContext,
  useSpatialStore,
} from "@/lib/spatial/store";
import {
  CONTEXT_BLURB,
  CONTEXT_LABEL,
  type DeviceMode,
  type WorkContext,
} from "@/lib/spatial/types";
import { cn } from "@/lib/utils";
import { Minimap } from "./Minimap";

const CONTEXTS: WorkContext[] = [
  "open-floor",
  "deep-work",
  "standup",
  "client-review",
  "wrap-up",
];

export function Overlay() {
  const entered = useSpatialStore((s) => s.entered);
  return (
    <>
      {!entered && <StartScreen />}
      {entered && <Hud />}
    </>
  );
}

function StartScreen() {
  const enter = useSpatialStore((s) => s.enter);
  const returning = useSpatialStore((s) => s.returning);
  const memory = useSpatialStore((s) => s.memory);

  const go = (mode: DeviceMode) => {
    unlockAudio();
    playUi("whoosh");
    resetPose();
    enter(mode);
    if (mode === "headset") {
      useSpatialStore.getState().requestTravel({ x: 0, z: 2.6, yaw: 0 });
    }
  };

  return (
    <div className="start-scrim absolute inset-0 z-20 flex flex-col justify-end px-5 pb-8 pt-16 sm:px-10 sm:pb-12">
      <div className="stagger-in mx-auto flex w-full max-w-xl flex-col gap-6">
        <p className="text-xs font-medium tracking-widest text-muted uppercase">
          Spatial collaboration OS
        </p>
        <h1 className="font-display text-5xl font-medium leading-tight tracking-tight text-fg sm:text-6xl">
          {returning ? "Welcome back to the loft." : "Atrium"}
        </h1>
        <p className="max-w-md text-base leading-relaxed text-muted">
          {returning
            ? `${memory.length} memories persist in this room. Documents, dashboards, and meetings are still where you left them.`
            : "Documents, dashboards, and meetings live as objects in a shared loft. Walk the floor. Pin living data. Let the room rearrange to the work."}
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button size="lg" onClick={() => go("desktop")}>
            Enter space
          </Button>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="md"
              onClick={() => go("phone")}
              aria-label="Enter in phone mode"
            >
              <Smartphone className="size-4" />
              Phone
            </Button>
            <Button
              variant="secondary"
              size="md"
              onClick={() => go("headset")}
              aria-label="Enter in headset mode"
            >
              <Headphones className="size-4" />
              Headset
            </Button>
          </div>
        </div>
        <p className="text-sm text-subtle">
          WASD walk · mouse look · E inspect · F bring closer · Space pin
        </p>
      </div>
    </div>
  );
}

function Hud() {
  const deviceMode = useSpatialStore((s) => s.deviceMode);
  const context = useSpatialStore((s) => s.context);
  const hoveredId = useSpatialStore((s) => s.hoveredId);
  const objects = useSpatialStore((s) => s.objects);
  const inspectorOpen = useSpatialStore((s) => s.inspectorOpen);
  const pointerLocked = useSpatialStore((s) => s.pointerLocked);
  const muted = useSpatialStore((s) => s.muted);
  const setMuted = useSpatialStore((s) => s.setMuted);
  const setDeviceMode = useSpatialStore((s) => s.setDeviceMode);
  const aiBusy = useSpatialStore((s) => s.aiBusy);
  const memory = useSpatialStore((s) => s.memory);
  const zoneTick = useZone();
  const hovered = objects.find((o) => o.id === hoveredId);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Escape") return;
      const s = useSpatialStore.getState();
      if (s.inspectorOpen) {
        s.setInspectorOpen(false);
        return;
      }
      unlockPointer();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      <div className="pointer-events-auto absolute top-4 left-4 right-4 flex items-start justify-between gap-3 sm:top-5 sm:left-5 sm:right-5">
        <div className="rounded-2xl bg-surface/90 px-4 py-3 shadow-[var(--shadow-border)]">
          <p className="font-display text-lg leading-none text-fg">Atrium</p>
          <p className="mt-1 text-xs tracking-wide text-muted tabular-nums">
            {zoneTick}
            <span className="mx-2 text-subtle">·</span>
            {CONTEXT_LABEL[context]}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <PresenceStack />
          <IconBtn
            label={muted ? "Unmute" : "Mute"}
            onClick={() => {
              const next = !muted;
              setMuted(next);
              setMasterMuted(next);
            }}
          >
            {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
          </IconBtn>
        </div>
      </div>

      {pointerLocked && (
        <div
          className="absolute top-1/2 left-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fg/80"
          aria-hidden
        />
      )}

      <div className="pointer-events-auto absolute bottom-4 left-4 right-4 flex flex-col gap-3 sm:bottom-5 sm:left-5 sm:right-5">
        <div className="flex items-end justify-between gap-3">
          <Minimap />
          <div className="hidden max-w-xs rounded-2xl bg-surface/90 px-4 py-3 text-sm text-muted shadow-[var(--shadow-border)] md:block">
            {hovered ? (
              <p>
                <span className="text-fg">{hovered.title}</span>
                <span className="mx-2 text-subtle">·</span>
                {hovered.kicker}
              </p>
            ) : (
              <p>Look to a surface. E inspects. Space pins. F pulls it close.</p>
            )}
            {memory[0] && (
              <p className="mt-1 truncate text-xs text-subtle">{memory[0].text}</p>
            )}
          </div>
          <DeviceRail mode={deviceMode} onChange={setDeviceMode} />
        </div>
        <ContextRail busy={aiBusy} active={context} />
      </div>

      {inspectorOpen && <Inspector />}
      {(deviceMode === "phone" || isCoarse()) && <TouchLayer />}
    </div>
  );
}

function isCoarse() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(pointer: coarse)").matches
  );
}

function useZone() {
  const [zone, setZone] = useState("Atrium");
  useEffect(() => {
    const id = window.setInterval(() => setZone(getZone(pose.x, pose.z)), 180);
    return () => window.clearInterval(id);
  }, []);
  return zone;
}

function PresenceStack() {
  return (
    <div className="flex items-center -space-x-2 rounded-2xl bg-surface/90 px-3 py-2 shadow-[var(--shadow-border)]">
      {["MC", "JH", "PS", "AR", "SO"].map((ini, i) => (
        <div
          key={ini}
          className="flex size-8 items-center justify-center rounded-full bg-elevated text-[10px] font-medium text-fg shadow-[var(--shadow-border)]"
          style={{ zIndex: 5 - i }}
        >
          {ini}
        </div>
      ))}
      <span className="ml-3 text-xs text-muted">5 present</span>
    </div>
  );
}

function DeviceRail({
  mode,
  onChange,
}: {
  mode: DeviceMode;
  onChange: (m: DeviceMode) => void;
}) {
  const items: { id: DeviceMode; icon: typeof Monitor; label: string }[] = [
    { id: "desktop", icon: Monitor, label: "Desktop" },
    { id: "phone", icon: Smartphone, label: "Phone" },
    { id: "headset", icon: Headphones, label: "Headset" },
  ];
  return (
    <div className="flex gap-1 rounded-2xl bg-surface/90 p-1.5 shadow-[var(--shadow-border)]">
      {items.map((it) => {
        const Icon = it.icon;
        const on = mode === it.id;
        return (
          <button
            key={it.id}
            type="button"
            aria-label={it.label}
            aria-pressed={on}
            onClick={() => {
              playUi("tick");
              onChange(it.id);
              if (it.id === "headset") {
                useSpatialStore.getState().requestTravel({ x: 0, z: 2.6, yaw: 0 });
              }
            }}
            className={cn(
              "flex size-11 items-center justify-center rounded-xl text-muted",
              on && "bg-elevated text-fg",
            )}
          >
            <Icon className="size-4" />
          </button>
        );
      })}
    </div>
  );
}

function ContextRail({ busy, active }: { busy: boolean; active: WorkContext }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {CONTEXTS.map((c) => {
        const on = c === active;
        return (
          <button
            key={c}
            type="button"
            disabled={busy}
            onClick={() => void applyContext(c)}
            className={cn(
              "h-11 shrink-0 rounded-xl px-4 text-sm font-medium whitespace-nowrap",
              on ? "bg-accent text-accent-fg" : "bg-surface/90 text-muted shadow-[var(--shadow-border)]",
            )}
          >
            {CONTEXT_LABEL[c]}
          </button>
        );
      })}
      <button
        type="button"
        disabled={busy}
        onClick={() => void applyContext(active, true)}
        className="flex h-11 shrink-0 items-center gap-2 rounded-xl bg-surface/90 px-4 text-sm text-fg shadow-[var(--shadow-border)]"
      >
        <LayoutGrid className="size-4" />
        {busy ? "Arranging…" : "Ask the room"}
      </button>
    </div>
  );
}

async function applyContext(ctx: WorkContext, forceAi = false) {
  const store = useSpatialStore.getState();
  store.setContext(ctx);
  playUi("whoosh");
  const preset = layoutForContext(ctx);
  store.applyLayout(preset);
  store.requestTravel(CONTEXT_VIEWS[ctx]);
  store.remember(`Arranged for ${CONTEXT_LABEL[ctx]}`, "context");
  toast(CONTEXT_BLURB[ctx]);
  if (!forceAi) return;

  store.setAiBusy(true);
  try {
    const res = await rearrangeSpace({
      data: {
        context: ctx,
        objects: store.objects.map((o) => ({
          id: o.id,
          title: o.title,
          kind: o.kind,
          x: o.position[0],
          y: o.position[1],
          z: o.position[2],
          ry: o.rotationY,
          pinned: o.pinned,
        })),
      },
    });
    if (res.ok) {
      store.applyLayout(res.objects);
      store.remember(`AI arranged the loft for ${CONTEXT_LABEL[ctx]}`, "context");
      toast(res.note);
    } else {
      toast(res.error);
    }
  } catch {
    toast("Could not reach the layout engine");
  } finally {
    store.setAiBusy(false);
  }
}

function Inspector() {
  const selectedId = useSpatialStore((s) => s.selectedId);
  const objects = useSpatialStore((s) => s.objects);
  const obj = objects.find((o) => o.id === selectedId);
  const setInspectorOpen = useSpatialStore((s) => s.setInspectorOpen);
  const togglePin = useSpatialStore((s) => s.togglePin);
  const bringCloser = useSpatialStore((s) => s.bringCloser);
  const noteDraft = useSpatialStore((s) => s.noteDraft);
  const setNoteDraft = useSpatialStore((s) => s.setNoteDraft);
  const addSticky = useSpatialStore((s) => s.addSticky);
  const memory = useSpatialStore((s) => s.memory);
  const metrics = useSpatialStore((s) => s.metrics);

  if (!obj) return null;

  return (
    <aside className="inspector-sheet pointer-events-auto absolute right-3 bottom-28 left-3 overflow-auto rounded-2xl bg-surface p-4 shadow-[var(--shadow-border)] sm:top-24 sm:right-5 sm:bottom-36 sm:left-auto sm:w-80">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-xs tracking-wide text-muted uppercase">{obj.kicker}</p>
          <h2 className="font-display text-2xl text-fg">{obj.title}</h2>
        </div>
        <button
          type="button"
          aria-label="Close inspector"
          className="flex size-11 items-center justify-center rounded-xl text-muted hover:bg-elevated hover:text-fg"
          onClick={() => setInspectorOpen(false)}
        >
          <X className="size-4" />
        </button>
      </div>
      <p className="text-sm leading-relaxed text-muted">{obj.body}</p>
      {obj.kind === "dashboard" && obj.id === "north-star" && (
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <Stat label="ARR" value={`$${(metrics.arr / 1e6).toFixed(2)}M`} />
          <Stat label="NRR" value={`${metrics.nrr.toFixed(1)}%`} />
          <Stat label="Seats" value={metrics.seats.toLocaleString()} />
          <Stat label="Latency" value={`${metrics.latency.toFixed(0)} ms`} />
        </dl>
      )}
      <div className="mt-4 flex flex-col gap-2">
        <Button
          variant={obj.pinned ? "primary" : "secondary"}
          onClick={() => {
            togglePin(obj.id);
            playUi("pin");
          }}
        >
          <Pin className="size-4" />
          {obj.pinned ? "Pinned to the floor" : "Pin in place"}
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            bringCloser(obj.id, { x: pose.x, z: pose.z, yaw: pose.yaw });
            playUi("tick");
          }}
        >
          Bring closer
        </Button>
      </div>
      <form
        className="mt-5"
        onSubmit={(e) => {
          e.preventDefault();
          addSticky(noteDraft, {
            x: pose.x,
            z: pose.z,
            yaw: pose.yaw,
            y: 1.38,
          });
          playUi("pin");
        }}
      >
        <label className="text-xs tracking-wide text-muted uppercase">
          Leave a memory
          <input
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder="A thought that stays in the room"
            className="mt-2 h-11 w-full rounded-lg bg-elevated px-3 text-sm text-fg shadow-[var(--shadow-border)] outline-none placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          />
        </label>
      </form>
      {memory.length > 0 && (
        <ol className="mt-5 space-y-2 border-t border-fg/10 pt-4">
          {memory.slice(0, 5).map((m) => (
            <li key={m.id} className="text-xs leading-relaxed text-muted">
              <span className="text-subtle">
                {new Date(m.at).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
              <span className="mx-2">·</span>
              {m.text}
            </li>
          ))}
        </ol>
      )}
    </aside>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-elevated px-3 py-2">
      <p className="text-xs text-muted">{label}</p>
      <p className="font-display text-lg tabular-nums text-fg">{value}</p>
    </div>
  );
}

function IconBtn({
  children,
  label,
  onClick,
}: {
  children: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-11 items-center justify-center rounded-2xl bg-surface/90 text-fg shadow-[var(--shadow-border)]"
    >
      {children}
    </button>
  );
}

function TouchLayer() {
  const stickRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const pid = useRef<number | null>(null);
  const lookPid = useRef<number | null>(null);
  const last = useRef({ x: 0, y: 0 });

  return (
    <>
      <div
        ref={stickRef}
        className="pointer-events-auto absolute bottom-36 left-5 size-28 rounded-full bg-surface/70 shadow-[var(--shadow-border)]"
        onPointerDown={(e) => {
          pid.current = e.pointerId;
          (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
          moveStick(e);
        }}
        onPointerMove={(e) => {
          if (pid.current !== e.pointerId) return;
          moveStick(e);
        }}
        onPointerUp={endStick}
        onPointerCancel={endStick}
      >
        <div
          ref={knobRef}
          className="absolute top-1/2 left-1/2 size-11 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/80"
        />
      </div>
      <button
        type="button"
        className="pointer-events-auto absolute right-5 bottom-36 flex h-12 min-w-20 items-center justify-center rounded-xl bg-accent px-4 text-sm font-medium text-accent-fg"
        onClick={() => queueInteract()}
      >
        Inspect
      </button>
      <div
        className="pointer-events-auto absolute inset-y-0 right-0 w-1/2"
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("button, aside, input")) return;
          lookPid.current = e.pointerId;
          last.current = { x: e.clientX, y: e.clientY };
          (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (lookPid.current !== e.pointerId) return;
          addLook(e.clientX - last.current.x, e.clientY - last.current.y);
          last.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={() => {
          lookPid.current = null;
        }}
        onPointerCancel={() => {
          lookPid.current = null;
        }}
      />
    </>
  );

  function moveStick(e: PointerEvent<HTMLDivElement>) {
    const el = stickRef.current;
    const knob = knobRef.current;
    if (!el || !knob) return;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const max = r.width * 0.32;
    const m = Math.hypot(dx, dy);
    if (m > max) {
      dx = (dx / m) * max;
      dy = (dy / m) * max;
    }
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    setTouchMove(dx / max, dy / max);
  }

  function endStick() {
    pid.current = null;
    setTouchMove(0, 0);
    if (knobRef.current) {
      knobRef.current.style.transform = "translate(-50%, -50%)";
    }
  }
}
