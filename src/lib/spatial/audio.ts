import { pose } from "./player";

type AudioKit = {
  ctx: AudioContext;
  master: GainNode;
  room: GainNode;
  meet: GainNode;
  meetPan: StereoPannerNode;
  ui: GainNode;
};

let kit: AudioKit | null = null;
let noiseSrc: AudioBufferSourceNode | null = null;

function makeNoiseBuffer(ctx: AudioContext) {
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  return buf;
}

export function unlockAudio() {
  if (typeof window === "undefined") return;
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  if (!AC) return;
  if (!kit) {
    const ctx = new AC({ latencyHint: "interactive" });
    const master = ctx.createGain();
    master.gain.value = 0.7;
    const room = ctx.createGain();
    room.gain.value = 0.035;
    const meet = ctx.createGain();
    meet.gain.value = 0;
    const meetPan = ctx.createStereoPanner();
    const ui = ctx.createGain();
    ui.gain.value = 0.35;
    room.connect(master);
    meet.connect(meetPan);
    meetPan.connect(master);
    ui.connect(master);
    master.connect(ctx.destination);

    const buf = makeNoiseBuffer(ctx);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 380;
    src.connect(filter);
    filter.connect(room);

    const meetSrc = ctx.createBufferSource();
    meetSrc.buffer = buf;
    meetSrc.loop = true;
    const meetFilter = ctx.createBiquadFilter();
    meetFilter.type = "bandpass";
    meetFilter.frequency.value = 720;
    meetFilter.Q.value = 0.7;
    const meetGain = ctx.createGain();
    meetGain.gain.value = 0.55;
    meetSrc.connect(meetFilter);
    meetFilter.connect(meetGain);
    meetGain.connect(meet);
    src.start();
    meetSrc.start();
    noiseSrc = src;
    kit = { ctx, master, room, meet, meetPan, ui };
  }
  if (kit.ctx.state === "suspended") {
    void kit.ctx.resume();
  }
}

export function setMasterMuted(muted: boolean) {
  if (!kit) return;
  kit.master.gain.setTargetAtTime(muted ? 0 : 0.7, kit.ctx.currentTime, 0.04);
}

export function tickAudio(muted: boolean) {
  if (!kit || muted) return;
  if (kit.ctx.state === "suspended") return;
  const meetX = 9.6;
  const meetZ = -0.4;
  const dx = meetX - pose.x;
  const dz = meetZ - pose.z;
  const dist = Math.hypot(dx, dz);
  const gain = Math.max(0, Math.min(0.22, 1 - dist / 11) ** 1.4 * 0.22);
  kit.meet.gain.setTargetAtTime(gain, kit.ctx.currentTime, 0.08);
  const fx = -Math.sin(pose.yaw);
  const fz = -Math.cos(pose.yaw);
  const rx = Math.cos(pose.yaw);
  const rz = -Math.sin(pose.yaw);
  const right = dx * rx + dz * rz;
  const pan = Math.max(-0.85, Math.min(0.85, right / (dist + 0.4) ));
  kit.meetPan.pan.setTargetAtTime(pan, kit.ctx.currentTime, 0.08);
  void fx;
  void fz;
}

export function playUi(kind: "tick" | "whoosh" | "pin") {
  if (!kit) return;
  const ctx = kit.ctx;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = kind === "whoosh" ? "triangle" : "sine";
  const now = ctx.currentTime;
  if (kind === "pin") {
    o.frequency.setValueAtTime(520, now);
    o.frequency.exponentialRampToValueAtTime(840, now + 0.09);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
  } else if (kind === "whoosh") {
    o.frequency.setValueAtTime(180, now);
    o.frequency.exponentialRampToValueAtTime(70, now + 0.35);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.05, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
  } else {
    o.frequency.value = 660 + Math.random() * 40;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.045, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
  }
  o.connect(g);
  g.connect(kit.ui);
  o.start(now);
  o.stop(now + 0.42);
}

export function resumeAudio() {
  if (kit?.ctx.state === "suspended") void kit.ctx.resume();
}

export function disposeAudio() {
  noiseSrc?.stop();
  void kit?.ctx.close();
  kit = null;
  noiseSrc = null;
}
