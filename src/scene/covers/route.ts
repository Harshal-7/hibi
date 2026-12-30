import type { Box } from "../camera";
import type { Frame, Room } from "./index";

/** The whole way up in Fort trek, from the village to the flag. */
const CLIMB: Box = { x: 290, y: 186, w: 870, h: 804 };

export function route({ page, scene: { ART, FOCUS, meta }, small, box, height, words, cards }: Room): Frame {
  // On a phone the way runs along the lower edge, clear of the words. A tall picture has room for more of the land below it, but ends before the grass and the reflections in front.
  if (small) { const low = page === "Sleep" ? -26 : box.h > 330 ? 64 : 28; return { l: 12, t: box.h - low - 32, r: 12, b: low - 32, min: meta.phone ?? 0.57 }; }
  // The drawing can end higher than the picture does (--draw in route.css).
  const b = 36 + (page === "Postcards" ? 0 : cards) - (height - 32 - box.h);
  // Beside a calendar there is little room, so the way runs right above the card.
  if (FOCUS.h < 600) return page === "Calendar" ? { l: 20, t: box.h - b - 120, r: 20, b, min: 0.4 } : { l: 20, t: page === "Sleep" ? box.h * 0.5 : page === "Postcards" ? 190 + cards : 180, r: 20, b, min: 0.66 };
  // A mountain is as large as the room between the words and the card. Beside a calendar it can't get out from under the words, so it stands to the right of them.
  const top = page === "Sleep" ? box.h * 0.56 : words + 14, w = box.w - 40;
  const s = Math.max(Math.min(w / CLIMB.w, (box.h - top - b) / CLIMB.h, 0.9), 0.2, box.h / ART.h), room = w - CLIMB.w * s;
  const foot = b + (CLIMB.y + CLIMB.h - FOCUS.y - FOCUS.h) * s, high = { t: box.h - foot - FOCUS.h * s, b: foot, min: s, max: s, far: page === "Sleep" };
  // Much too wide for a tall, narrow picture: then the view goes along with the traveller.
  if (room < -80) return { l: 20, r: 20, ...high };
  const l = 20 + room * (page === "Calendar" ? 1 : 0.5) - (CLIMB.x - FOCUS.x) * s;
  return { l, r: box.w - l - FOCUS.w * s, ...high };
}
