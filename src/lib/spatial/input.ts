const held = new Set<string>();
let injected: Set<string> | null = null;

export const lookDelta = { x: 0, y: 0 };
export const touchMove = { x: 0, y: 0 };
export let interactQueued = false;
export let pinQueued = false;
export let focusQueued = false;

const GAME_CODES = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ShiftLeft",
  "ShiftRight",
  "Space",
  "KeyE",
  "KeyF",
  "KeyQ",
]);

function onKeyDown(e: KeyboardEvent) {
  if (e.repeat) return;
  if (e.code === "Space" && GAME_CODES.has(e.code)) {
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) {
      return;
    }
  }
  const typing =
    e.target instanceof HTMLElement &&
    (e.target.tagName === "INPUT" ||
      e.target.tagName === "TEXTAREA" ||
      e.target.isContentEditable);
  if (typing) return;
  held.add(e.code);
  if (GAME_CODES.has(e.code)) e.preventDefault();
  if (e.code === "KeyE") interactQueued = true;
  if (e.code === "Space") pinQueued = true;
  if (e.code === "KeyF") focusQueued = true;
}

function onKeyUp(e: KeyboardEvent) {
  held.delete(e.code);
}

function onBlur() {
  held.clear();
}

function onMouseMove(e: MouseEvent) {
  if (document.pointerLockElement) {
    lookDelta.x += e.movementX;
    lookDelta.y += e.movementY;
  }
}

export function consumeLook(): { x: number; y: number } {
  const out = { x: lookDelta.x, y: lookDelta.y };
  lookDelta.x = 0;
  lookDelta.y = 0;
  return out;
}

export function consumeFlags() {
  const flags = {
    interact: interactQueued,
    pin: pinQueued,
    focus: focusQueued,
  };
  interactQueued = false;
  pinQueued = false;
  focusQueued = false;
  return flags;
}

export function getKeys(): Set<string> {
  return injected ?? held;
}

export function setInjectedKeys(codes: string[] | null) {
  injected = codes ? new Set(codes) : null;
}

export function setTouchMove(x: number, y: number) {
  touchMove.x = x;
  touchMove.y = y;
}

export function addLook(x: number, y: number) {
  lookDelta.x += x;
  lookDelta.y += y;
}

export function queueInteract() {
  interactQueued = true;
}

let attached = false;

export function attachInput() {
  if (attached || typeof window === "undefined") return;
  attached = true;
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) held.clear();
  });
  window.addEventListener("mousemove", onMouseMove);
}

export function detachInput() {
  if (!attached) return;
  attached = false;
  window.removeEventListener("keydown", onKeyDown);
  window.removeEventListener("keyup", onKeyUp);
  window.removeEventListener("blur", onBlur);
  window.removeEventListener("mousemove", onMouseMove);
  held.clear();
}
