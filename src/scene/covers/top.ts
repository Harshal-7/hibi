import type { Frame, Room } from "./index";

export function top(room: Room): Frame {
  const { page, scene, small, box } = room, min = scene.meta.phone ?? 0.57;
  if (small) {
    // Behind the tools of the calendar there is only sky, and under the moon of the night only the top of the land.
    const [t, b] = page === "Calendar" ? [1500, box.h - 1540] : page === "Sleep" ? [box.h - 40, -30] : [box.h - 130, 60];
    return { l: 12, t, r: 12, b, min };
  }
  const climb = scene.FOCUS.h > 600;
  if (page !== "Today") return climb ? fort(room) : { l: box.w * 0.4, r: 40, ...(page === "Sleep" ? { t: box.h * 0.55, b: 10 } : { t: 150, b: 36 }), min: 0.5 };
  // A climb is tall: it may reach up to the tabs and be drawn smaller, but its foot has to clear the cards.
  return { l: Math.max(260, box.w * 0.24), t: climb ? 94 : 200, r: 40, b: climb ? 80 : 74, min: climb ? 0.4 : 0.5 };
}

/** The fort of Fort trek, from its flag down to the foot of its rock. */
const FORT = { x: 738, y: 183, w: 372, h: 270 };

/** A low band has no room for the climb, so it is about the fort: as large as it fits between words, tabs and buttons, right of the tabs if it can. */
function fort({ scene: { FOCUS }, box, taken, land }: Room): Frame {
  const least = box.w / land.w, tabs = box.w / 2 + 300;
  const at = (x: number, y: number, s: number): Frame => {
    const l = x - (FORT.x - FOCUS.x) * s, t = y - (FORT.y - FOCUS.y) * s;
    return { l, t, r: box.w - l - FOCUS.w * s, b: box.h - t - FOCUS.h * s, min: s, max: s, far: true };
  };
  for (let s = Math.max(0.5, least); s >= least; s -= 0.02) {
    const w = FORT.w * s, h = FORT.h * s, a = Math.max(box.w * 0.3, box.w - (land.x + land.w - FORT.x) * s), z = Math.min(box.w - w - 12, (FORT.x - land.x) * s);
    const places = Array.from({ length: Math.max(0, Math.floor((z - a) / 6) + 1) }, (_, i) => a + i * 6);
    for (const x of [...places.filter((x) => x >= tabs), ...places.filter((x) => x < tabs).reverse()]) for (let y = 14; y + h <= box.h - 50; y += 6) {
      if (!taken.some((q) => x < q[2] + 10 && x + w > q[0] - 10 && y < q[3] + 10 && y + h > q[1] - 10)) return at(x, y, s);
    }
  }
  return at((FORT.x - land.x) * least, box.h - 50 - FORT.h * least, least);
}
