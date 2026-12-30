import type { Item } from "@/lib/planner/rules";

/** Heights in px, the same as in calendar.css: an hour, a line of text in it, and two lines of a name with the room around them. */
export const HOUR = 54, LINE = 18, PAIR = 45;

export type Slot = { x: Item; from: number; to: number; lane: number; lanes: number };
/** Gives things at the same time a lane each. The columns begin at midnight, so 1 am comes before 9 pm here. */
export function lanesOf(xs: Item[]): Slot[] {
  const out: Slot[] = [];
  let group: Slot[] = [], end = -1;
  const flush = () => {
    const free: number[] = [];
    for (const g of group) { const k = free.findIndex((t) => t <= g.from), lane = k < 0 ? free.length : k; free[lane] = g.to; g.lane = lane; }
    for (const g of group) g.lanes = free.length;
    out.push(...group);
    group = [];
    end = -1;
  };
  for (const x of xs.toSorted((a, b) => a.min - b.min)) {
    const slot = { x, from: x.min, to: Math.min(1440, Math.max(x.min + x.len, x.min + 30)), lane: 0, lanes: 1 };
    if (group.length && slot.from >= end) flush();
    group.push(slot);
    end = Math.max(end, slot.to);
  }
  flush();
  return out;
}

/** The hours from `start` to midnight, one scale for all columns. Where things share a time, an hour is as high as the names that begin in it. */
export function hoursOf(columns: Slot[][], start: number) {
  const names = (slots: Slot[], hour: number) => { const here = slots.filter((s) => Math.floor(s.from / 60) === hour); return here.some((s) => s.lanes > 1) ? here.length * PAIR : 0; };
  const high = Array.from({ length: 24 - start }, (_, i) => Math.max(HOUR, ...columns.map((slots) => names(slots, start + i)))), tops = [0];
  for (const h of high) tops.push(tops[tops.length - 1] + h);
  return {
    tops,
    /** Where a minute is, in px from the top. */
    y: (min: number) => { const i = Math.floor(min / 60) - start; return tops[i] + ((min % 60) / 60) * (high[i] ?? 0); },
    /** The half hour at a place. */
    at: (px: number) => { const i = Math.max(0, high.findLastIndex((_, k) => tops[k] <= px)); return (start + i) * 60 + (px - tops[i] < high[i] / 2 ? 0 : 30); },
  };
}

export type Box = Slot & { top: number; height: number; lines: number };
/** Where each thing is drawn, and how many lines of it can be seen. A column of a week is too narrow for lanes: there things at the same time are `stacked`, each one below the name of the one before. */
export function boxesOf(slots: Slot[], y: (min: number) => number, stacked: boolean): Box[] {
  const out: Box[] = [];
  for (const s of slots) {
    const last = out.at(-1), hits = stacked && !!last && last.top + last.height > y(s.from), top = hits ? Math.max(y(s.from), last.top + PAIR) : y(s.from);
    out.push({ ...s, top, height: Math.max(y(s.to) - top, stacked && (hits || s.lanes > 1) ? PAIR : 0) - 3, lines: 1 });
  }
  return out.map((b, i) => ({ ...b, lines: Math.max(1, Math.floor((Math.min(b.height, stacked && out[i + 1] ? out[i + 1].top - b.top - 3 : Infinity) - 6) / LINE)) }));
}
