import { expect, test } from "vitest";

import { frameScene } from "../camera";
import { SCENES } from "../scenes";
import { around } from "./around";
import type { Room } from "./index";

/** Where a point of the drawing is on the screen, on Today. The car starts at x 150, the last stop is at 1352. */
const on = (w: number, h: number, x: number) => {
  const scene = SCENES.road, { ART, FOCUS, meta: { more } } = scene, land = { x: ART.x - more.left, y: ART.y - more.up, w: ART.w + more.left, h: ART.h + more.up + more.down };
  const room = { page: "Today", scene, small: false, box: { w, h }, height: h, sat: 0, words: 160, cards: 240, taken: [], land } as Room, { min, max, ...cover } = around(room);
  const [left, , wide] = frameScene({ w, h }, cover, land, FOCUS, { x: 150, y: 546 }, min, max);
  return ((x - left) / wide) * w;
};
test.each([[1280, 800], [1470, 653], [1512, 860], [1920, 1000], [2560, 1300]])("at %i by %i the car and every stop stand in the open, beside the list", (w, h) => {
  expect(on(w, h, 100)).toBeGreaterThan(544);
  expect(on(w, h, 1352)).toBeLessThan(w - 20);
});
test("in a narrow window the car does", () => expect(on(1024, 768, 100)).toBeGreaterThan(520));
