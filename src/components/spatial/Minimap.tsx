import { useEffect, useRef } from "react";
import { getPresenceSnapshot } from "@/lib/spatial/engine";
import { pose } from "@/lib/spatial/player";
import { useSpatialStore } from "@/lib/spatial/store";

const W = 148;
const H = 108;
const OX = 15;
const OZ = 10;

function toXY(x: number, z: number) {
  return {
    px: ((x + OX) / (OX * 2)) * W,
    py: ((z + OZ) / (OZ * 2)) * H,
  };
}

export function Minimap() {
  const svgRef = useRef<SVGSVGElement>(null);
  const objects = useSpatialStore((s) => s.objects);
  const requestTravel = useSpatialStore((s) => s.requestTravel);

  useEffect(() => {
    let id = 0;
    const loop = () => {
      const svg = svgRef.current;
      if (svg) {
        const player = svg.querySelector("[data-player]") as SVGPolygonElement | null;
        if (player) {
          const { px, py } = toXY(pose.x, pose.z);
          const deg = (-pose.yaw * 180) / Math.PI;
          player.setAttribute(
            "transform",
            `translate(${px} ${py}) rotate(${deg})`,
          );
        }
        const dots = svg.querySelectorAll("[data-col]");
        const snap = getPresenceSnapshot();
        dots.forEach((d, i) => {
          const c = snap[i];
          if (!c) return;
          const { px, py } = toXY(c.x, c.z);
          d.setAttribute("cx", String(px));
          d.setAttribute("cy", String(py));
        });
      }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <button
      type="button"
      aria-label="Office map. Click to return to atrium."
      onClick={() => requestTravel({ x: 0, z: 3.6, yaw: 0 })}
      className="overflow-hidden rounded-2xl bg-surface/90 p-2 shadow-[var(--shadow-border)]"
    >
      <svg
        ref={svgRef}
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        className="block"
      >
        <rect
          x="2"
          y="2"
          width={W - 4}
          height={H - 4}
          rx="10"
          fill="#12131a"
          stroke="rgba(236,232,224,0.12)"
        />
        <rect x="8" y="8" width={W - 16} height="14" rx="3" fill="#1e1f26" />
        <rect
          x={W - 36}
          y="28"
          width="22"
          height="28"
          rx="3"
          fill="#1e1f26"
        />
        {objects.map((o) => {
          const { px, py } = toXY(o.position[0], o.position[2]);
          return (
            <rect
              key={o.id}
              x={px - 3}
              y={py - 2}
              width="6"
              height="4"
              rx="1"
              fill="#a8b4be"
            />
          );
        })}
        {Array.from({ length: 5 }).map((_, i) => (
          <circle key={i} data-col cx="0" cy="0" r="2.2" fill="#7d9b8a" />
        ))}
        <polygon
          data-player
          points="0,-6 5,5 -5,5"
          fill="#ece8e0"
        />
      </svg>
    </button>
  );
}
