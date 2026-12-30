import { describe, expect, it } from "vitest";

import type { Water } from "./money-course";
import { houseBox, labelBox, planRiver, type Box, type Room } from "./money-plan";

const water = (kind: string, amounts: number[]): Water[] => amounts.map((amount, i) => ({ id: `${kind}${i}`, amount }));
const OUTS = [18_000, 900, 7250, 1800, 2989, 4000, 60, 12_000, 2500, 5200];
/** Every kind of window: phones, a small and a large laptop, a wide screen, and the river as a card. */
const ROOMS: Record<string, Room> = {
  "small phone": { w: 360, h: null, left: 0, right: 360, sky: 200 }, phone: { w: 390, h: null, left: 0, right: 390, sky: 200 }, "small laptop": { w: 1100, h: 760, left: 548, right: 1090, sky: 180 }, laptop: { w: 1440, h: 900, left: 548, right: 1430, sky: 186 },
  "low laptop": { w: 1470, h: 720, left: 548, right: 1460, sky: 180 }, wide: { w: 1920, h: 1080, left: 548, right: 1910, sky: 190 }, card: { w: 745, h: null, left: 0, right: 745, sky: 70 }, column: { w: 603, h: 868, left: 0, right: 603, sky: 220 },
  "narrow column": { w: 457, h: 728, left: 0, right: 457, sky: 210 },
};
const apart = ([a, b, c, d]: Box, [e, f, g, h]: Box) => c <= e + 0.5 || g <= a + 0.5 || d <= f + 0.5 || h <= b + 0.5;

describe.each(Object.entries(ROOMS))("on a %s", (_, room) => {
  const cases: [string, number[], number[]][] = [...OUTS.keys()].map((n): [string, number[], number[]] => [`${n + 1} places`, [60_000, 3000], OUTS.slice(0, n + 1)]);
  cases.push(["one that takes nearly everything", [100_000], [92_000, 500, 700, 300]], ["more out than in", [20_000, 500, 900], [18_000, 900, 9000, 2000]], ["six places it comes from", [30_000, 20_000, 500, 900, 4000, 70], [18_000, 900, 5000]], ["nothing yet", [0], [0, 0, 0, 0]], ["nothing at all", [], []]);
  it.each(cases)("%s: no label covers another one, a house or the edge", (_, got, gone) => {
    const { labels, houses, sea, h, course } = planRiver(room, water("in", got), water("out", gone)), boxes = labels.map(labelBox);
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(apart(a, b)).toBe(true)));
    for (const box of boxes) { expect(box[0]).toBeGreaterThanOrEqual(room.left + 9); expect(box[2]).toBeLessThanOrEqual(room.right - 9); expect(box[3]).toBeLessThan(sea); expect(box[1]).toBeGreaterThan(room.sky); }
    for (const house of houses) boxes.forEach((b, i) => labels[i].tie === "middle" && expect(apart(houseBox(house), b)).toBe(true));
    // Room for a small icon and ₹1,20,000.
    if (labels.length) expect(Math.min(...labels.map((l) => l.max))).toBeGreaterThanOrEqual(114);
    expect(h).toBeGreaterThanOrEqual(room.h ?? 0);
    for (const l of course.lanes) expect(l.bed.at(-1)![1]).toBeLessThan(sea);
  });
});

it("uses all the height it gets, and no more than it needs", () => {
  const plan = (h: number | null, n: number) => planRiver({ w: 1440, h, left: 548, right: 1430, sky: 186 }, water("in", [60_000]), water("out", OUTS.slice(0, n)));
  expect(plan(900, 5).h).toBe(900);
  expect(plan(null, 5).h).toBeLessThan(900);
  expect(plan(500, 10).h).toBeGreaterThan(500);
});

it("makes houses smaller, then leaves them out, then flattens the labels, before it gets higher than the window", () => {
  const plans = OUTS.map((_, i) => planRiver(ROOMS["narrow column"], water("in", [60_000, 3000]), water("out", OUTS.slice(0, i + 1)))), sizes = plans.map((p) => p.houses[0]?.size ?? 0), tall = plans.findIndex((p) => p.h > 728);
  expect(sizes).toEqual([...sizes].sort((a, b) => b - a));
  expect([sizes[0], sizes[5], tall]).toEqual([0.88, 0, 6]);
  expect(plans.slice(0, tall).some((p) => p.flat)).toBe(true);
  // Beside the ponds of a small window one line would cut every name short, so there it scrolls.
  expect(planRiver(ROOMS["small laptop"], water("in", [60_000]), water("out", [...OUTS, 40, 90]))).toMatchObject({ flat: false });
  expect(plans.slice(tall).every((p) => p.flat && !p.houses.length)).toBe(true);
});
