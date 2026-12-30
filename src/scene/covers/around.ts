import type { Cover } from "../camera";
import { SCENES } from "../scenes";
import type { Frame, PageName, Room } from "./index";

export const around = (room: Room): Frame => (room.scene === SCENES.fort ? climb(room) : room.scene === SCENES.train ? ride(room) : along(room));

/** Where the free part begins on Today, beside the list. In a small window the list is narrower. */
const list = (w: number) => 160 + Math.max(300, Math.min(400, w * 0.36));

function drive({ page, scene, small, box, sat, cards }: Room): Frame {
  if (small) {
    // Behind the tools of the calendar there is only sky.
    const phone: Partial<Record<PageName, [number, number]>> = { Today: [256, 348], Work: [256, 348], Calendar: [446, 568], Goals: [196, 298], Year: [140, 232], Sleep: [334, 442], Lock: [456, 0] };
    const [t, card] = phone[page] ?? [200, 308];
    return { l: 12, t: t + sat, r: 12, b: page === "Lock" ? 30 : box.h - card - sat, min: scene.meta.phone ?? 0.57 };
  }
  const laptop: Record<PageName, Cover> = {
    Today: { l: list(box.w), t: 240, r: 30, b: cards + 56 },
    "To-dos": { l: 670, t: 190, r: 30, b: 330 },
    Calendar: { l: 130, t: 60, r: 20, b: 60 },
    Habits: { l: 640, t: 190, r: 30, b: 380 },
    Goals: { l: 480, t: 60, r: 30, b: cards + 34 },
    More: { l: 600, t: 190, r: 30, b: 40 },
    Settings: { l: 600, t: 190, r: 30, b: 40 },
    // The sky belongs to the kites, and the road runs above the wins.
    Work: { l: 560, t: 150, r: 30, b: cards + 20 },
    // The moon of the night hangs over the land.
    Sleep: { l: 600, t: box.h * 0.5, r: 30, b: 40 },
    Walk: { l: 600, t: 190, r: 30, b: 40 },
    "Last time": { l: 600, t: 190, r: 30, b: 40 },
    Money: { l: 600, t: 190, r: 30, b: 40 },
    Board: { l: 600, t: 190, r: 30, b: 40 },
    Year: { l: 560, t: 150, r: 30, b: cards + 20 },
    // The way runs below the big card.
    Postcards: { l: 560, t: 110 + cards, r: 30, b: 36 },
    Lock: { l: Math.max(500, box.w * 0.4), t: 230, r: 40, b: 60 },
  };
  return { ...laptop[page], min: 0.5 };
}

/** The road itself, from the back of the car at the start to the shack at the sea. */
const ROAD = { x: 88, y: 470, w: 1322, h: 236 };

/** All stops stand in the free room beside the list, with only a bit of beach behind the last one. When that would be too small, the picture follows the car. */
function along(room: Room): Frame {
  const frame = drive(room), { page, scene: { FOCUS }, small, box, land } = room;
  if (small || page !== "Today") return frame;
  const { l, t, r, b } = frame, wide = box.w - l - r;
  // Not smaller than this, or the drawing would end before the road is out from behind the list.
  const s = Math.max(Math.min(1.5, wide / ROAD.w), l / (ROAD.x - land.x), 0.5), spare = wide - ROAD.w * s;
  // In a low window the road goes in the middle between the words and the cards. The hills may lie behind the words.
  const middle = (t + box.h - b + 36) / 2 - (ROAD.y + ROAD.h / 2 - FOCUS.y - FOCUS.h / 2) * s, up = middle - (FOCUS.h * s) / 2;
  const left = spare < 0 ? l : l + spare / 2 - (ROAD.x - FOCUS.x) * s;
  return { l: left, t: up, r: spare < 0 ? r : box.w - left - FOCUS.w * s, b: box.h - up - FOCUS.h * s, min: s, max: s };
}

/** As Hill road, but the rails are flat, so they run right above the cards. The train is long, and its last car comes out from behind the list too. */
function ride(room: Room): Frame {
  const { page, small, box, sat, cards } = room, road = drive(room);
  if (!small) return { ...road, l: road.l + (box.w < 1000 ? 80 : 20), b: page === "To-dos" ? cards + 60 : page === "Habits" ? cards + 10 : road.b };
  if (page === "Lock") return road;
  const rails: Partial<Record<PageName, number>> = { Calendar: 440, Year: 218, Sleep: 405 }, y = (rails[page] ?? 271) + sat;
  return { l: 12, t: y - 20, r: 12, b: box.h - y - 20, min: 0.5 };
}

/** The climb of Fort trek, from the village temple to the last bend. The mountain goes on to the right of it. */
const CLIMB = { x: 302, y: 186, w: 858, h: 804 };

/** A mountain needs height, so it stands beside the words: left of them in a wide window, right of them in a narrow one. */
function climb({ page, scene: { FOCUS }, small, box, sat, cards }: Room): Frame {
  const wide = box.w >= 1400;
  /** The climb as large as this room allows. What does not fit then follows the traveller. */
  const fill = ({ l, t, r, b }: Cover, min: number): Frame => {
    const s = Math.max(min, Math.min((box.w - l - r) / CLIMB.w, (box.h - t - b) / CLIMB.h));
    if (!wide || page === "Year") l = box.w - r - CLIMB.w * s;
    return { l: l - (CLIMB.x - FOCUS.x) * s, t, r: r - (FOCUS.x + FOCUS.w - CLIMB.x - CLIMB.w) * s, b: b + (CLIMB.h - FOCUS.h) * s, min: s, max: s };
  };
  if (small) {
    if (page === "Lock") return fill({ l: 14, t: 490, r: 14, b: 44 }, 0.34);
    if (page === "Calendar") return { l: 12, t: 200, r: 12, b: box.h - 200 - FOCUS.h * 0.57, min: 0.57 };
    const cards: Partial<Record<PageName, number>> = { Today: 350, Work: 350, Goals: 296, Year: 230, Sleep: 412 }, card = (cards[page] ?? 278) + sat;
    return { l: 12, t: card - 128, r: 12, b: box.h - card + 34, min: 0.57 };
  }
  /** Sun and second fort stand right of the climb. In a wide window there is room for them. In a small one the fort stays below the streak. */
  const more = wide ? 255 : 15, top = box.w < 1000 ? 96 : box.w < 1130 ? 44 : 28;
  const laptop: Record<PageName, Cover> = {
    Today: wide ? { l: 549, t: 92, r: box.w * 0.3 + 15, b: cards + 44 } : { l: list(box.w), t: top, r: 15, b: cards + 34 },
    "To-dos": { l: 680, t: 150, r: more, b: cards + 40 },
    Calendar: { l: 150, t: 120, r: 370, b: 50 },
    Habits: wide ? { l: 625, t: 110, r: 170, b: cards + 36 } : { l: 625, t: 28, r: 15, b: cards + 30 },
    Goals: wide ? { l: 150, t: 40, r: 330, b: cards + 32 } : { l: 430, t: 50, r: 180, b: cards + 30 },
    More: { l: 590, t: 170, r: more, b: 130 },
    Settings: { l: 635, t: 170, r: more, b: 130 },
    Work: { l: 560, t: 128, r: 24, b: cards - 20 },
    Sleep: { l: 635, t: box.h * 0.36, r: more, b: 30 },
    Walk: { l: 635, t: 170, r: more, b: 130 },
    "Last time": { l: 635, t: 170, r: more, b: 130 },
    Money: { l: 635, t: 170, r: more, b: 130 },
    Board: { l: 635, t: 170, r: more, b: 130 },
    Year: { l: 560, t: 34, r: 24, b: cards - 20 },
    Postcards: { l: 635, t: 170, r: more, b: 130 },
    Lock: { l: 560, t: 150, r: more, b: 130 },
  };
  return fill(laptop[page], 0.34);
}
