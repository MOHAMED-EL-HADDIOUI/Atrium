import type { Metrics, SpatialObject } from "./types";

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function money(n: number) {
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}k`;
  return `$${n.toFixed(0)}`;
}

function sparkline(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  data: number[],
  color: string,
) {
  if (data.length < 2) return;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  ctx.beginPath();
  data.forEach((v, i) => {
    const px = x + (i / (data.length - 1)) * w;
    const py = y + h - ((v - min) / span) * h;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.stroke();
  const lastX = x + w;
  const lastY = y + h - ((data[data.length - 1] - min) / span) * h;
  ctx.beginPath();
  ctx.arc(lastX, lastY, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function chrome(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  obj: SpatialObject,
  selected: boolean,
  hovered: boolean,
) {
  ctx.clearRect(0, 0, w, h);
  const bg = obj.kind === "sticky" ? "#e7e1d6" : "#12141a";
  const fg = obj.kind === "sticky" ? "#2a2723" : "#ece8e0";
  const muted = obj.kind === "sticky" ? "#6f6a63" : "#8b9098";
  const line = obj.kind === "sticky" ? "rgba(42,39,35,0.12)" : "rgba(236,232,224,0.12)";
  roundRect(ctx, 8, 8, w - 16, h - 16, 36);
  ctx.fillStyle = bg;
  ctx.fill();
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "rgba(255,255,255,0.06)");
  g.addColorStop(0.35, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = selected
    ? "rgba(168,180,190,0.7)"
    : hovered
      ? "rgba(168,180,190,0.4)"
      : line;
  ctx.lineWidth = selected ? 3 : 1.5;
  ctx.stroke();

  ctx.fillStyle = muted;
  ctx.font = "500 22px Figtree, system-ui, sans-serif";
  ctx.fillText(obj.kicker.toUpperCase(), 48, 64);
  ctx.fillStyle = fg;
  ctx.font = "500 48px Newsreader, Georgia, serif";
  ctx.fillText(obj.title, 48, 118);

  if (obj.pinned) {
    ctx.fillStyle = muted;
    ctx.font = "500 18px Figtree, system-ui, sans-serif";
    ctx.fillText("PINNED", w - 150, 64);
  }

  ctx.strokeStyle = line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(48, 142);
  ctx.lineTo(w - 48, 142);
  ctx.stroke();

  return { fg, muted, line };
}

export function drawPanel(
  canvas: HTMLCanvasElement,
  obj: SpatialObject,
  metrics: Metrics,
  selected: boolean,
  hovered: boolean,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const { fg, muted, line } = chrome(ctx, w, h, obj, selected, hovered);

  if (obj.kind === "dashboard") {
    if (obj.id === "north-star") {
      ctx.fillStyle = muted;
      ctx.font = "500 22px Figtree, system-ui, sans-serif";
      ctx.fillText("ARR", 48, 190);
      ctx.fillStyle = fg;
      ctx.font = "500 92px Newsreader, Georgia, serif";
      ctx.fillText(money(metrics.arr), 48, 278);
      sparkline(ctx, 48, 310, w - 96, 110, metrics.spark, "#a8b4be");
      ctx.fillStyle = muted;
      ctx.font = "500 26px Figtree, system-ui, sans-serif";
      ctx.fillText(`NRR  ${metrics.nrr.toFixed(1)}%`, 48, h - 70);
      ctx.fillText(`Seats  ${metrics.seats.toLocaleString()}`, w / 2, h - 70);
    } else if (obj.id === "capacity") {
      ctx.fillStyle = muted;
      ctx.font = "500 22px Figtree, system-ui, sans-serif";
      ctx.fillText("FOCUS MINUTES", 48, 190);
      ctx.fillStyle = fg;
      ctx.font = "500 84px Newsreader, Georgia, serif";
      ctx.fillText(metrics.focusMin.toFixed(0), 48, 270);
      const pods = [
        { n: "Design", v: 0.72 },
        { n: "Eng", v: 0.88 },
        { n: "GTM", v: 0.54 },
        { n: "Data", v: 0.63 },
      ];
      pods.forEach((p, i) => {
        const y = 310 + i * 52;
        ctx.fillStyle = muted;
        ctx.font = "500 22px Figtree, system-ui, sans-serif";
        ctx.fillText(p.n, 48, y + 18);
        roundRect(ctx, 180, y, w - 260, 16, 8);
        ctx.fillStyle = line;
        ctx.fill();
        roundRect(ctx, 180, y, (w - 260) * p.v, 16, 8);
        ctx.fillStyle = "#a8b4be";
        ctx.fill();
      });
    } else {
      ctx.fillStyle = muted;
      ctx.font = "500 22px Figtree, system-ui, sans-serif";
      ctx.fillText("HAND-OFF LATENCY", 48, 190);
      ctx.fillStyle = fg;
      ctx.font = "500 84px Newsreader, Georgia, serif";
      ctx.fillText(`${metrics.latency.toFixed(0)} ms`, 48, 270);
      ctx.fillStyle = muted;
      ctx.font = "400 24px Figtree, system-ui, sans-serif";
      wrapText(
        ctx,
        "Desktop walk, phone joystick, headset sit. Session memory rides with the room — not the device.",
        48,
        330,
        w - 96,
        34,
      );
      sparkline(
        ctx,
        48,
        h - 170,
        w - 96,
        80,
        metrics.spark.map((v) => 120 - v * 0.4),
        "#a8b4be",
      );
    }
    return;
  }

  if (obj.kind === "document") {
    ctx.fillStyle = fg;
    ctx.font = "400 26px Figtree, system-ui, sans-serif";
    const lines =
      obj.id === "roadmap"
        ? [
            "01  Persistent rooms survive the call.",
            "02  Artifacts have mass, facing, memory.",
            "03  AI rearranges to the work, not the other way.",
            "04  Phone and headset share one pose.",
            "05  Presence is ambient — not a grid of faces.",
            "",
            "Owners  Maya · Jordan · Priya",
            "Gate    Review in this loft, not a deck.",
          ]
        : obj.id === "client"
          ? [
              "Health          86  ·  watch",
              "Renewal         18 days",
              "Sponsor         Elena Voss",
              "Last session    this room",
              "",
              "Open threads",
              "— Seat expansion in EMEA",
              "— Headset continuity pilot",
              "— Security addendum, clause 4",
            ]
          : [
              "A surface is not a window chrome.",
              "It is a thing you can walk around,",
              "pin, pass, and leave overnight.",
              "",
              "Facing matters. Scale matters.",
              "The room is the filesystem.",
              "",
              "Do not hide work in tabs.",
            ];
    wrapList(ctx, lines, 48, 186, 36);
    return;
  }

  if (obj.kind === "board") {
    const cols = [
      {
        t: "Now",
        items: ["Pose memory", "Spatial audio", "Inspect ray"],
      },
      {
        t: "Next",
        items: ["Gesture grab", "Guest rooms"],
      },
      {
        t: "Parked",
        items: ["Full WebXR", "CAD import"],
      },
    ];
    const cw = (w - 96 - 32) / 3;
    cols.forEach((c, i) => {
      const x = 48 + i * (cw + 16);
      roundRect(ctx, x, 170, cw, h - 230, 20);
      ctx.fillStyle = "rgba(236,232,224,0.04)";
      ctx.fill();
      ctx.fillStyle = muted;
      ctx.font = "500 20px Figtree, system-ui, sans-serif";
      ctx.fillText(c.t.toUpperCase(), x + 18, 204);
      c.items.forEach((item, j) => {
        roundRect(ctx, x + 12, 224 + j * 88, cw - 24, 76, 14);
        ctx.fillStyle = "rgba(236,232,224,0.06)";
        ctx.fill();
        ctx.fillStyle = fg;
        ctx.font = "500 22px Figtree, system-ui, sans-serif";
        ctx.fillText(item, x + 26, 268 + j * 88);
      });
    });
    return;
  }

  if (obj.kind === "meeting") {
    ctx.fillStyle = muted;
    ctx.font = "500 22px Figtree, system-ui, sans-serif";
    ctx.fillText("IN THE RING", 48, 186);
    const people = ["Jordan Hale", "Maya Chen", "Elena Voss"];
    people.forEach((p, i) => {
      const x = 48 + i * 210;
      ctx.beginPath();
      ctx.arc(x + 28, 240, 22, 0, Math.PI * 2);
      ctx.fillStyle = i === 0 ? "#a8b4be" : "#3a3d44";
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.font = "500 22px Figtree, system-ui, sans-serif";
      ctx.fillText(p.split(" ")[0], x + 62, 248);
    });
    ctx.fillStyle = muted;
    ctx.font = "500 20px Figtree, system-ui, sans-serif";
    ctx.fillText("AGENDA", 48, 310);
    const agenda = [
      "01  Northwind renewal path",
      "02  Continuity latency, phone → headset",
      "03  What the room remembered overnight",
    ];
    ctx.fillStyle = fg;
    ctx.font = "400 26px Figtree, system-ui, sans-serif";
    agenda.forEach((a, i) => ctx.fillText(a, 48, 352 + i * 40));
    return;
  }

  if (obj.kind === "device") {
    ctx.fillStyle = fg;
    ctx.font = "400 26px Figtree, system-ui, sans-serif";
    wrapText(
      ctx,
      "Sit the loft. Walk rests. Surfaces gather into a horseshoe at seated eye-line. The same memory, the same pins.",
      48,
      186,
      w - 96,
      36,
    );
    roundRect(ctx, 48, h - 150, w - 96, 86, 18);
    ctx.fillStyle = "rgba(168,180,190,0.12)";
    ctx.fill();
    ctx.fillStyle = fg;
    ctx.font = "500 24px Figtree, system-ui, sans-serif";
    ctx.fillText("Switch device from the HUD rail.", 72, h - 98);
    return;
  }

  if (obj.kind === "sticky") {
    ctx.fillStyle = fg;
    ctx.font = "400 italic 36px Newsreader, Georgia, serif";
    wrapText(ctx, obj.body, 48, 186, w - 96, 44);
  }

  void line;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  lh: number,
) {
  const words = text.split(" ");
  let line = "";
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lh;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
}

function wrapList(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  x: number,
  y: number,
  lh: number,
) {
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lh));
}

export function canvasSize(obj: SpatialObject): { w: number; h: number } {
  const aspect = obj.width / obj.height;
  const w = 1024;
  return { w, h: Math.round(w / aspect) };
}
