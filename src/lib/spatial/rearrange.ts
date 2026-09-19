import { createServerFn } from "@tanstack/react-start";
import type { ObjectPose, WorkContext } from "./types";

export type RearrangeInput = {
  context: WorkContext;
  objects: Array<{
    id: string;
    title: string;
    kind: string;
    x: number;
    y: number;
    z: number;
    ry: number;
    pinned: boolean;
  }>;
};

export type RearrangeResult =
  | { ok: true; objects: Record<string, ObjectPose>; note: string }
  | { ok: false; error: string };

const SYSTEM = `You are the spatial layout engine for Atrium, a hybrid-work loft OS.
Office bounds: x in [-13, 13], z in [-8.4, 8.4], panel y typically 1.3–2.1.
Rotation ry is yaw in radians. Panels face local +Z; 0 faces +Z (south-facing if placed on the north wall).
North wall (data) is z ≈ -8, facing ry=0. West desks x≈-11, ry=π/2. East meeting x≈9.5, ry=-π/2. South archive z≈7.4, ry=π.

Return ONLY JSON:
{"note":"short reason","objects":[{"id":"...","x":0,"y":1.6,"z":0,"ry":0}]}

Keep pinned objects within 1.2m of their current pose.
Contexts:
- open-floor: original loft, spread surfaces
- deep-work: gather dashboards/docs into a west cockpit around x=-8,z=1; push meetings to the edges
- standup: ring of surfaces around the atrium origin, facing inward
- client-review: enlarge/stage north data wall; bring client + roadmap forward
- wrap-up: park documents on the south archive rail`;

export const rearrangeSpace = createServerFn({ method: "POST" })
  .validator((input: RearrangeInput) => input)
  .handler(async ({ data }): Promise<RearrangeResult> => {
    const apiKey = process.env.XAI_API_KEY;
    if (!apiKey) return { ok: false, error: "AI is not available" };

    const user = JSON.stringify(
      {
        context: data.context,
        objects: data.objects,
      },
      null,
      0,
    );

    try {
      const res = await fetch("https://api.x.ai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "grok-4.5",
          temperature: 0.4,
          max_tokens: 700,
          messages: [
            { role: "system", content: SYSTEM },
            { role: "user", content: user },
          ],
        }),
      });
      if (!res.ok) return { ok: false, error: `xAI API error ${res.status}` };
      const body = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const text = body.choices?.[0]?.message?.content ?? "";
      const jsonText = extractJson(text);
      if (!jsonText) return { ok: false, error: "Could not parse layout" };
      const parsed = JSON.parse(jsonText) as {
        note?: string;
        objects?: Array<{ id: string; x: number; y: number; z: number; ry: number }>;
      };
      if (!parsed.objects?.length) return { ok: false, error: "Empty layout" };
      const objects: Record<string, ObjectPose> = {};
      for (const o of parsed.objects) {
        if (!o?.id) continue;
        objects[o.id] = {
          x: clamp(o.x, -13, 13),
          y: clamp(o.y, 1.05, 2.4),
          z: clamp(o.z, -8.5, 8.5),
          ry: o.ry,
        };
      }
      return {
        ok: true,
        objects,
        note: parsed.note ?? "Room rearranged.",
      };
    } catch {
      return { ok: false, error: "Layout request failed" };
    }
  });

function clamp(n: number, a: number, b: number) {
  if (typeof n !== "number" || Number.isNaN(n)) return (a + b) / 2;
  return Math.min(b, Math.max(a, n));
}

function extractJson(text: string): string | null {
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fence?.[1] ?? text;
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  return raw.slice(start, end + 1);
}
