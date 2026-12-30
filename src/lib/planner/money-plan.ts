import { course, scaleOf, type Course, type Point, type Water } from "./money-course";

/** The room there is for the river, in pixels. */
export type Room = {
  w: number;
  /** null: it may be as high as it has to be. */
  h: number | null;
  /** The part that no card covers. */
  left: number; right: number;
  /** Where the sky ends and the land begins. */
  sky: number;
  /** How much of its full width the river has, 0 to 1. */
  full?: number;
};
/** A label hangs on `x` by one of its edges or its middle, and gets no wider than `max`. */
export type Label = { id: string; x: number; y: number; h: number; tie: "left" | "middle" | "right"; max: number };
/** Where a house stands, and how large it is. */
export type House = { id: string; x: number; y: number; size: number };
/** `big`: labels have room for a full icon. `flat`: they have only one line. */
export type Plan = Room & { h: number; sea: number; big: boolean; flat: boolean; course: Course; labels: Label[]; houses: House[] };

/** How high a label is, on a phone, and in one line. And a house at its full size. */
const LABEL = 48, LOW = 46, FLAT = 36, HOUSE = 54, GAP = 6, EDGE = 10;
/** The pond a branch of this width ends in. */
export const pondOf = (w: number) => ({ rx: w / 2 + 11, ry: w * 0.4 + 7 });
const clamp = (x: number, least: number, most: number) => Math.min(most, Math.max(least, x));

type Way = { aside: boolean; size: number; label?: number };
/** What gives way when there isn't enough height: houses get smaller, then they go, then labels take one line. */
const LESS: Omit<Way, "aside">[] = [{ size: 0.76 }, { size: 0.56 }, { size: 0 }, { size: 0, label: FLAT }];
/** Finds a spot for every branch, house and label. Labels stand beside their ponds, or below them where it is narrow. */
export function planRiver(room: Room, ins: Water[], outs: Water[]): Plan {
  const { left, right, sky } = room, wide = right - left, mid = (left + right) / 2, big = wide >= 700, thick = clamp(wide * 0.18, 84, 160), side = (wide - thick) / 2;
  const row = (i: number) => sky + (big ? 12 : 8) + Math.floor(i / 2) * (LABEL + GAP), from = sky + (big ? 104 : 74) + Math.max(0, Math.ceil(ins.length / 2) - 1) * (LABEL + GAP), shore = big ? 148 : side > 200 ? 130 : 118;
  const wet = thick * (room.full ?? 1), per = scaleOf(ins, outs, wet), ponds = outs.map((o) => pondOf(o.amount * per)), drops = outs.map((o) => Math.max(big ? 70 : 46, o.amount * per * 1.2));

  /** The least height that keeps everything apart, for one way to place labels and houses. */
  const pack = ({ aside, size, label = LABEL }: Way) => {
    const up = ponds.map((p) => Math.max(p.ry + 4 + HOUSE * size, aside ? label / 2 : 0)), down = ponds.map((p) => (aside ? Math.max(p.ry + 10, label / 2 + GAP) : p.ry + 4 + label + GAP)), leaves: number[] = [];
    for (const i of outs.keys()) {
      const above = i > 1 ? leaves[i - 2] + drops[i - 2] + down[i - 2] : row(ins.length + (ins.length % 2 === i ? 0 : 1)) - 2;
      leaves.push(Math.max(above + up[i] - drops[i], i ? leaves[i - 1] + (up[i] + down[i]) * 0.44 : from + 16));
    }
    return { aside, size, label, leaves, end: Math.max(from + 120, ...leaves.map((y, i) => y + drops[i] + down[i])) + 14 };
  };
  const full: Way[] = big ? [{ aside: true, size: 1.12 }, { aside: true, size: 0.92 }] : side > 200 ? [{ aside: false, size: 0.96 }, { aside: true, size: 0.9 }] : [{ aside: false, size: 0.88, label: LOW }];
  const max = (aside: boolean) => (aside ? clamp(side * 0.46, 126, 190) : Math.min(170, side - 14)), aside = side > 200;
  // One line needs room for a name and an amount. Without it the river gets higher than the window, and the page scrolls.
  const tried = [...full, ...LESS.filter((x) => !x.label || max(aside) >= 150).map((x) => ({ aside, ...x }))].map(pack), best = (room.h == null ? tried[0] : tried.find((x) => x.end + shore <= room.h!)) ?? tried.at(-1)!, n = outs.length;
  // Room to spare is shared by the branches.
  const h = Math.max(room.h ?? 0, best.end + shore + (room.h == null && big ? n * 12 : 0)), sea = h - shore, spare = sea - best.end, leaves = best.leaves.map((y, i) => y + (spare * (i + 0.7)) / (n + 0.4));

  const { size, label } = best, sway = big ? 30 : side > 200 ? 18 : 7, most = max(best.aside), reach = best.aside ? Math.min(290, wide / 2 - EDGE - most - (big ? 38 : 32)) : Math.min(wide / 2 - EDGE - most / 2, thick / 2 + 122);
  const way = course(ins, outs, { from, to: sea, mid, thick: wet, leaves, drops, reach, sway, wave: big ? 420 : 320, springs: [0.16, 1.25, -1.35, 2.1].map((k, i): Point => [mid + thick * k, sky + 8 + i]) });

  const incoming = ins.map((x, i): Label => { const off = thick / 2 + (big ? 44 : 14); return { id: x.id, x: mid + (i % 2 ? off : -off), y: row(i) + (LABEL - label) / 2, h: label, tie: i % 2 ? "left" : "right", max: Math.min(190, wide / 2 - off - EDGE) }; });
  const ends = way.lanes.map((l, i) => ({ l, at: l.bed.at(-1)!, pond: ponds[i] }));
  return {
    ...room, h, sea, big, flat: label === FLAT, course: way,
    labels: [...incoming, ...ends.map(({ l, at: [x, y], pond }): Label => {
      if (!best.aside) return { id: l.id, x, y: y + pond.ry + 4, h: label, tie: "middle", max: most };
      // It reaches over the end of a very wide pond, so there is room for a name.
      const off = Math.min(pond.rx + 13, wide / 2 - reach - EDGE - 126);
      return { id: l.id, x: x + l.side * off, y: y - label / 2, h: label, tie: l.side < 0 ? "right" : "left", max: wide / 2 - reach - off - EDGE };
    })],
    houses: size ? ends.map(({ l, at: [x, y], pond }) => ({ id: l.id, x: x - (best.aside ? l.side * 16 : 0), y: y - pond.ry - 4, size })) : [],
  };
}

export type Box = [left: number, top: number, right: number, bottom: number];
/** The most a label can cover. */
export const labelBox = ({ x, y, h, tie, max }: Label): Box => { const l = tie === "left" ? x : tie === "right" ? x - max : x - max / 2; return [l, y, l + max, y + h]; };
export const houseBox = ({ x, y, size }: House): Box => [x - 45 * size, y - HOUSE * size, x + 45 * size, y + 2];
