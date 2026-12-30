import type { Goal, Pin, Planner } from "./types";

/** The board is this wide on every screen. Places and sizes are in its measure, so what stands left on a laptop stands left on a phone. */
export const WIDE = 1000;
/** On a phone it is about this many screens wide (board.css). */
export const SCREENS = 2.3;
const SMALLEST = 90, LARGEST = 900;

/** Hibi's own drawings: what they show, and their shape. components/board-drawings.tsx draws them. */
export const DRAWINGS = {
  tokyo: { name: "A city far away", w: 120, h: 84 },
  house: { name: "A house with a garden", w: 100, h: 105 },
  sea: { name: "The sea", w: 120, h: 80 },
  books: { name: "Books, and time to read", w: 104, h: 100 },
  shoes: { name: "Running shoes", w: 120, h: 90 },
  cat: { name: "A cat", w: 92, h: 98 },
  guitar: { name: "A guitar", w: 120, h: 78 },
  savings: { name: "Savings that grow", w: 84, h: 106 },
  plane: { name: "A flight", w: 120, h: 80 },
  friends: { name: "Friends at a table", w: 124, h: 92 },
  garden: { name: "A garden", w: 92, h: 110 },
  cap: { name: "A degree", w: 112, h: 88 },
  camera: { name: "A camera", w: 112, h: 90 },
} as const;
export type Drawing = keyof typeof DRAWINGS;
export const drawingOf = (name: string | null): Drawing => (Object.keys(DRAWINGS) as Drawing[]).find((x) => x === name) ?? "tokyo";

type Paper = Pick<Pin, "kind" | "picture" | "text">;
/** What something on the board is called in a message. A photo without words has no name. */
export const nameOf = ({ kind, picture, text }: Paper) => text || (kind === "drawing" ? DRAWINGS[drawingOf(picture)].name : "");

// ---------- Paper ----------
// In hundredths of its width, the same as in board.css. So the height of anything follows from its width, before it is drawn.
const EDGE = 2.6, WORDS = 7.6, INSIDE = 82, LEAD = 1.12;

/** A photo's shape stands at the end of its id, so its place is there before the photo is. */
export const photoId = (id: string, w: number, h: number) => `${id}-${w}x${h}`;
/** Height for a width of 1. A very long or very wide picture is cut to what a board can carry. */
export function shapeOf({ kind, picture }: Pick<Paper, "kind" | "picture">): number {
  if (kind === "drawing") { const { w, h } = DRAWINGS[drawingOf(picture)]; return h / w; }
  const [, w, h] = picture?.match(/-(\d{1,5})x(\d{1,5})$/) ?? [];
  return +w && +h ? Math.min(1.7, Math.max(0.45, +h / +w)) : 0.75;
}

/** How wide a letter is when letters are 1 high. A little too much, so a word fits in every kind of letters. */
const letter = (c: string) => (/\p{Extended_Pictographic}/u.test(c) ? 1.35 : /[\u2e80-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(c) ? 1.02 : /[ijlt1fr.,:;'’!|() ]/.test(c) ? 0.37 : /[mwMW@%]/.test(c) ? 0.9 : /[A-Z0-9&]/.test(c) ? 0.68 : 0.58);
const wide = (s: string) => [...s].reduce((n, c) => n + letter(c), 0);
/** Japanese may break after any letter. */
const words = (text: string) => text.trim().split(/\s+|(?<=[\u2e80-\u9fff])/).filter(Boolean);
/** How many lines of `room` letters a text takes. */
function linesOf(text: string, room: number): number {
  let n = 1, at = 0;
  for (const w of words(text).map(wide)) {
    if (at && at + letter(" ") + w > room) { n++; at = 0; }
    at += (at ? letter(" ") : 0) + w;
    for (; at > room; at -= room) n++;
  }
  return n;
}
const SIZES = [56, 48, 42, 37, 33, 29, 26, 23.5, 21, 19, 17, 15.5, 14, 12.5, 11, 10, 9, 8];
/** The words of a note as large as its paper can carry, in hundredths of its width. */
export function lettersFor(text: string): { size: number; lines: number } {
  const longest = Math.max(1, ...words(text).map(wide));
  for (const size of SIZES) { const lines = linesOf(text, INSIDE / size); if (longest <= INSIDE / size && lines * size * LEAD <= 64) return { size, lines }; }
  return { size: 8, lines: linesOf(text, INSIDE / 8) };
}
/** How high something is for a width of 1, with its white edge and its words. */
export function highOf(pin: Paper): number {
  if (pin.kind === "note") { const { size, lines } = lettersFor(pin.text); return (21 + lines * size * LEAD) / 100; }
  const under = pin.text ? 6.2 + linesOf(pin.text, (92 - 2 * EDGE) / WORDS) * WORDS * 1.2 : EDGE;
  return (EDGE + (100 - 2 * EDGE) * shapeOf(pin) + under) / 100;
}

// ---------- Places ----------
export type Box = { x: number; y: number; w: number; h: number };
type Laid = Paper & Pick<Pin, "x" | "y" | "size" | "turn">;
const TOP = 36, SIDE = 20, GAP = 20, STEP = 20;

/** The room something takes. Turned paper takes more than straight paper. */
export function boxOf(pin: Laid): Box {
  const w = pin.size, h = w * highOf(pin), a = (Math.abs(pin.turn) * Math.PI) / 180, bw = w * Math.cos(a) + h * Math.sin(a), bh = w * Math.sin(a) + h * Math.cos(a);
  return { x: pin.x + (w - bw) / 2, y: pin.y + (h - bh) / 2, w: bw, h: bh };
}
/** How high the board is: down to the lowest thing on it. */
export const boardHigh = (pins: Laid[], least = 560) => Math.ceil(pins.map(boxOf).reduce((n, b) => Math.max(n, b.y + b.h + 30), least));

/** The same id always gives the same number, from 0 to 1. */
const chance = (id: string) => ([...id].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 7) % 997) / 997;
/** How something new hangs: a little askew, and some larger than others, as on a real wall. */
export function hang(paper: Paper, id: string): Pick<Pin, "size" | "turn"> {
  const c = chance(id), area = paper.kind === "note" ? 26_000 : 60_000, turn = Math.round(2 + 2 * ((c * 7) % 1)) * (Math.round(c * 1000) % 2 ? 1 : -1);
  return { size: Math.min(420, Math.max(150, Math.round(Math.sqrt(area / highOf(paper)) * (0.88 + 0.28 * c)))), turn };
}
/** A free place for something new: the highest one in what you see, and the one furthest to the left. When that is full, the same on the whole board. The very first thing hangs in the middle. */
export function roomFor(pins: Laid[], paper: Paper & Pick<Pin, "size" | "turn">, seen: Box, id = ""): Pick<Pin, "x" | "y"> {
  const { x: dx, y: dy, w, h } = boxOf({ ...paper, x: 0, y: 0 }), taken = pins.map(boxOf), low = Math.max(seen.y + seen.h, boardHigh(pins, 0)) + GAP, off = 18 * chance(id);
  if (!pins.length) return { x: Math.round(Math.max(0, seen.x) + (Math.min(WIDE, seen.w) - paper.size) / 2), y: TOP + 24 };
  let best = { x: Math.max(0, (WIDE - w) / 2), y: low }, least = Infinity;
  for (let y = TOP + off; y <= low; y += STEP) {
    for (let x = SIDE + 18 - off; x + w <= WIDE - SIDE; x += STEP) {
      if (taken.some((t) => x < t.x + t.w + GAP && x + w + GAP > t.x && y < t.y + t.h + GAP && y + h + GAP > t.y)) continue;
      const whole = x >= seen.x && y >= seen.y && x + w <= seen.x + seen.w && y + h <= seen.y + seen.h;
      const far = (whole ? 0 : 1e4) + y + 0.3 * x;
      if (far < least) { least = far; best = { x, y }; }
    }
  }
  return { x: Math.round(best.x - dx), y: Math.round(best.y - dy) };
}

// ---------- By hand ----------
const between = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
/** Whole numbers, on the board, and straight when it is nearly straight. */
export function settle(pin: Pin): Pin {
  const size = between(Math.round(pin.size), SMALLEST, LARGEST), turn = Math.abs(pin.turn) < 1.2 ? 0 : between(Math.round(pin.turn), -45, 45);
  return { ...pin, size, turn, x: between(Math.round(pin.x), 0, WIDE - size), y: between(Math.round(pin.y), 0, 19_000) };
}
/** Larger or smaller around its middle. */
export function sized(pin: Pin, size: number): Pin {
  const to = between(size, SMALLEST, LARGEST), by = (pin.size - to) / 2;
  return settle({ ...pin, size: to, x: pin.x + by, y: pin.y + by * highOf(pin) });
}
export type Point = { x: number; y: number };
/** Two fingers on it: it goes where they go, turns with them and grows with them. A corner that is pulled is one finger, with the other one in the middle. */
export function pinched(pin: Pin, [a, b]: [Point, Point], [c, d]: [Point, Point]): Pin {
  const v = { x: b.x - a.x, y: b.y - a.y }, w = { x: d.x - c.x, y: d.y - c.y }, high = highOf(pin);
  const size = between((pin.size * Math.hypot(w.x, w.y)) / Math.max(1, Math.hypot(v.x, v.y)), SMALLEST, LARGEST), grow = size / pin.size;
  const by = ((Math.atan2(w.y, w.x) - Math.atan2(v.y, v.x)) * 180) / Math.PI, turn = between(pin.turn + (by > 180 ? by - 360 : by < -180 ? by + 360 : by), -45, 45), r = ((turn - pin.turn) * Math.PI) / 180;
  const mx = pin.x + pin.size / 2 - a.x, my = pin.y + (pin.size * high) / 2 - a.y, cos = grow * Math.cos(r), sin = grow * Math.sin(r);
  return settle({ ...pin, size, turn, x: c.x + mx * cos - my * sin - size / 2, y: c.y + mx * sin + my * cos - (size * high) / 2 });
}
export const middleOf = (pin: Laid): Point => ({ x: pin.x + pin.size / 2, y: pin.y + (pin.size * highOf(pin)) / 2 });
/** On top of everything else. The one that is there already stays as it is. */
export function inFront(pins: Pin[], pin: Pin): Pin {
  const top = Math.max(-1, ...pins.filter((x) => x.id !== pin.id).map((x) => x.sort));
  return pin.sort > top ? pin : { ...pin, sort: top + 1 };
}
/** In rows from left to right, for the keyboard and for who has it read aloud. */
export function inReadingOrder(pins: Pin[]): Pin[] {
  const rows: Pin[][] = [];
  for (const pin of [...pins].sort((a, b) => middleOf(a).y - middleOf(b).y)) {
    const row = rows.at(-1);
    if (row && middleOf(pin).y - middleOf(row[0]).y < 130) row.push(pin); else rows.push([pin]);
  }
  return rows.flatMap((row) => row.sort((a, b) => a.x - b.x));
}

// ---------- Goals ----------
export const cameTrue = (g: Goal | undefined) => !!g && g.steps.length > 0 && g.steps.every((s) => s.k);
export const goalOf = (p: Planner, { goalId }: Pick<Pin, "goalId">) => p.goals.find((g) => g.id === goalId);
/** Of the goals on the board, the one that is due first, with its next step. Private ones are never named. */
export function goalAhead(p: Planner): { goal: Goal; step: string } | null {
  const [goal] = p.goals.filter((g) => !g.priv && g.steps.some((s) => !s.k) && p.pins.some((x) => x.goalId === g.id)).sort((a, b) => (a.by ?? "9").localeCompare(b.by ?? "9"));
  return goal ? { goal, step: goal.steps.find((s) => !s.k)!.t } : null;
}

// ---------- Photos ----------
/** What a file really is, by its first bytes. Its name and what the browser says about it can be wrong. */
export function photoType(b: Uint8Array): "image/webp" | "image/jpeg" | "image/png" | null {
  const is = (at: number, ...bytes: number[]) => bytes.every((x, i) => b[at + i] === x);
  return is(0, 0xff, 0xd8, 0xff) ? "image/jpeg" : is(0, 0x89, 0x50, 0x4e, 0x47) ? "image/png" : is(0, 0x52, 0x49, 0x46, 0x46) && is(8, 0x57, 0x45, 0x42, 0x50) ? "image/webp" : null;
}
