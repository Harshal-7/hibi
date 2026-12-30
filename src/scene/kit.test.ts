import { expect, test } from "vitest";

import { kit } from "./kit";

const way = (d: string, round = false) => kit.way({ getAttribute: () => d } as unknown as SVGPathElement, round), near = (n: number) => expect.closeTo(n, 1);
/** A circle around 0,0 with a radius of 100, from the right side downwards. */
const CIRCLE = "M100 0C100 55.23 55.23 100 0 100C-55.23 100-100 55.23-100 0C-100-55.23-55.23-100 0-100C55.23-100 100-55.23 100 0";

test("a way knows how long it is and where its joints lie", () => {
  const w = way("M0 0C30 0 60 0 90 0S150 0 180 0");
  expect(w.length).toBeCloseTo(180);
  expect(w.joints).toEqual([0, expect.closeTo(90), expect.closeTo(180)]);
});
test("a point along it, and no further than its ends", () => {
  const w = way("M10 20C40 20 70 20 100 20");
  expect([w.at(45), w.at(-5), w.at(500)]).toEqual([{ x: near(55), y: 20 }, { x: 10, y: 20 }, { x: 100, y: 20 }]);
});
test("a round way goes on past its end", () => {
  const w = way(CIRCLE, true);
  expect(Math.abs(w.length - 2 * Math.PI * 100)).toBeLessThan(0.3);
  expect(w.at(w.length / 4)).toEqual({ x: near(0), y: near(100) });
  expect(w.at(w.length * 1.25)).toEqual({ x: near(0), y: near(100) });
  expect(w.at(-w.length / 4)).toEqual({ x: near(0), y: near(-100) });
});
test("an S curve carries the bend of the curve before it on", () => {
  // The second half of the same circle, once written out and once with S.
  const c = way("M100 0C100 55.23 55.23 100 0 100C-55.23 100-100 55.23-100 0"), s = way("M100 0C100 55.23 55.23 100 0 100S-100 55.23-100 0");
  expect(s.length).toBeCloseTo(c.length);
  expect(s.at(230)).toEqual({ x: near(c.at(230).x), y: near(c.at(230).y) });
});
test("slope and direction, and the length at an x", () => {
  const w = way("M0 0C30 30 60 60 90 90");
  expect(kit.pose(w, 60).deg).toBeCloseTo(45);
  expect(kit.lenAtX(w, 45)).toBeCloseTo(Math.hypot(45, 45), 1);
});
