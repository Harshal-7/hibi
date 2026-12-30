import { describe, expect, it } from "vitest";

import { band, course, type Ground, type Lane, type Water } from "./money-course";

const ground: Ground = { from: 100, to: 700, mid: 200, thick: 120, leaves: Array.from({ length: 10 }, (_, i) => 135 + i * 52), drops: Array(10).fill(50), reach: 180, sway: 14, wave: 380, springs: [[190, 0], [320, 0], [60, 0]] };
const water = (...amounts: number[]): Water[] => amounts.map((amount, i) => ({ id: `w${i}`, amount }));
/** The lanes in the river at `s`, from left to right: their middle and their width. */
const across = (lanes: Lane[], s: number) => lanes.flatMap((l) => { const i = l.bed.slice(0, l.cut + 1).findIndex((p) => p[1] >= s); if (i < 1) return []; const [a, b] = [l.bed[i - 1], l.bed[i]]; return [{ x: a[0] + ((b[0] - a[0]) * (s - a[1])) / (b[1] - a[1]), w: l.w }]; }).sort((a, b) => a.x - b.x);

describe("the river", () => {
  it("gives every branch exactly its share", () => {
    const { lanes, sea, streams, bed } = course(water(60_000, 3000), water(18_000, 900, 7250, 1800, 2989), ground);
    for (const [i, amount] of [18_000, 900, 7250, 1800, 2989].entries()) expect(lanes[i].w).toBeCloseTo((120 * amount) / 63_000, 9);
    expect(sea.w).toBeCloseTo((120 * 32_061) / 63_000, 9);
    expect(streams.map((s) => s.w / 120)).toEqual([60_000 / 63_000, 3000 / 63_000].map((x) => expect.closeTo(x, 9)));
    expect([...lanes, sea].every((l) => l.w === l.wet)).toBe(true);
    expect(bed).toBeNull();
  });
  it("keeps the lanes side by side, without a gap and without crossing", () => {
    const { lanes, sea } = course(water(90_000), water(20_000, 15_000, 300, 9000, 12_000, 40, 6000, 1000, 2500, 8000), ground);
    for (let s = 110; s < 690; s += 7) {
      const row = across([...lanes, sea], s);
      // Points of two lanes lie at different heights, so a bend shifts them by a hair.
      row.slice(1).forEach((b, i) => expect(Math.abs(b.x - row[i].x - (b.w + row[i].w) / 2)).toBeLessThan(0.7));
    }
  });
  it("sends them to both sides, in the order they are given", () => {
    const { lanes } = course(water(100), water(10, 10, 10), ground);
    expect(lanes.map((l) => l.side)).toEqual([-1, 1, -1]);
    expect(lanes.map((l) => l.bed.at(-1)![0])).toEqual([20, 380, 20].map((x) => expect.closeTo(x, 6)));
    expect(lanes.map((l) => l.bed[l.cut][1])).toEqual([135, 187, 239]);
    expect(lanes.map((l) => l.bed.at(-1)![1])).toEqual([185, 237, 289].map((y) => expect.closeTo(y, 6)));
  });
  it("has no jumps on the way", () => {
    const { lanes, sea, streams } = course(water(63_000), water(18_000, 900, 7250, 1800, 2989), ground);
    for (const line of [...lanes.map((l) => l.water), sea.water, ...streams.map((s) => s.points)]) line.slice(1).forEach((p, i) => expect(Math.hypot(p[0] - line[i][0], p[1] - line[i][1])).toBeLessThan(26));
  });
  it("takes in more streams than there are springs", () => {
    const { streams } = course(water(50_000, 100, 2000, 700, 9000, 40), water(900), ground);
    expect(streams.length).toBe(6);
    expect(streams.reduce((n, s) => n + s.w, 0)).toBeCloseTo(120, 9);
  });
  it("runs dry when more goes out than comes in", () => {
    const { lanes, sea, streams, bed } = course(water(20_000), water(18_000, 1500, 6000, 2000), ground), per = 120 / 27_500;
    expect(lanes.map((l) => Math.round(l.wet / per))).toEqual([18_000, 1500, 500, 0]);
    expect(lanes.map((l) => Math.round(l.w / per))).toEqual([18_000, 1500, 6000, 2000]);
    expect(sea.w).toBe(0);
    expect(bed?.w).toBeCloseTo(120, 9);
    // The water still comes in as one stream, as wide as what came in.
    const wet = lanes.filter((l) => l.wet).map((l) => [l.water[0][0] - l.wet / 2, l.water[0][0] + l.wet / 2]).sort((a, b) => a[0] - b[0]);
    wet.slice(1).forEach(([left], i) => expect(left).toBeCloseTo(wet[i][1], 6));
    expect(wet.at(-1)![1] - wet[0][0]).toBeCloseTo(streams[0].w, 6);
    for (const l of lanes) expect(l.water.at(-1)).toEqual(l.bed.at(-1));
  });
  it("is a small stream before the first amount, not dry", () => {
    const { young, bed, lanes, sea, streams } = course(water(0), water(0, 0, 0), ground);
    expect([young, bed]).toEqual([true, null]);
    expect([...lanes, sea, ...streams].map((l) => l.w)).toEqual([0, 0, 0, 0, 0]);
    expect(lanes.flatMap((l) => l.bed.flat()).every(Number.isFinite)).toBe(true);
    expect(course([], [], ground).lanes).toEqual([]);
  });
  it("carries what goes out before anything has come in", () => {
    const { young, bed, lanes, sea, streams } = course(water(0), water(240, 90), { ...ground, thick: 12 });
    expect([young, bed, sea.w]).toEqual([true, null, 0]);
    expect(lanes.map((l) => [l.w, l.wet])).toEqual([240, 90].map((n) => [expect.closeTo((12 * n) / 330, 9), expect.closeTo((12 * n) / 330, 9)]));
    expect(streams.map((s) => s.w)).toEqual([0, expect.closeTo(12, 9)]);
  });
});

it("a band is as wide as it should be, also round a bend", () => {
  const line = Array.from({ length: 40 }, (_, i): [number, number] => [80 * Math.sin(i / 12), i * 11]), shape = band(line, 24);
  for (let i = 0; i < 40; i++) { const [a, b] = [shape[i], shape[79 - i]]; expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeCloseTo(24, 6); }
});
