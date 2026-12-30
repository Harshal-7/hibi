import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { boardHigh, boxOf, cameTrue, drawingOf, goalAhead, hang, highOf, inFront, inReadingOrder, lettersFor, middleOf, nameOf, photoId, photoType, pinched, roomFor, settle, shapeOf, sized, WIDE, type Box } from "./board";
import { goal, pin, planner } from "./testing";
import type { Pin } from "./types";

const SEEN: Box = { x: 0, y: 0, w: 1000, h: 620 };
const apart = (a: Pin, b: Pin) => { const p = boxOf(a), q = boxOf(b); return p.x + p.w <= q.x || q.x + q.w <= p.x || p.y + p.h <= q.y || q.y + q.h <= p.y; };
/** Hangs one thing after the other, as the page does. */
const fill = (n: number, x: Partial<Pin>, seen = SEEN) => {
  const pins: Pin[] = [];
  for (let i = 0; i < n; i++) { const paper = pin({ id: `p${i}`, ...x }), how = hang(paper, `p${i}`), next = { ...paper, ...how }; pins.push({ ...next, ...roomFor(pins, next, seen, `p${i}`), sort: i }); }
  return pins;
};

describe("paper", () => {
  it("counts with the measures of board.css", () => {
    const css = readFileSync("src/styles/board.css", "utf8").split("\n"), rule = (name: string) => css.find((line) => line.startsWith(`${name}{`));
    expect(rule(".b-paper")).toContain("padding:2.6cqw;");
    expect(rule(".b-under")).toMatch(/padding:2\.4cqw 1\.6cqw 1\.2cqw;.* 7\.6cqw\/1\.2 /);
    expect(rule(".b-note")).toContain("padding:10cqw 9cqw 11cqw;");
    expect(rule(".b-note>span")).toContain("line-height:1.12;");
  });
  it("reads a photo's shape from its id", () => {
    expect(shapeOf({ kind: "photo", picture: photoId("3b1f", 1200, 800) })).toBeCloseTo(2 / 3);
    expect(photoId("7c0d5a52-6f3e-4a58-9d3b-3a1c2f7f9a10", 1200, 1200).length).toBeLessThanOrEqual(64);
  });
  it("forgives an id without a shape, and an endless screenshot", () => {
    expect(shapeOf({ kind: "photo", picture: "old-photo" })).toBe(0.75);
    expect(shapeOf({ kind: "photo", picture: null })).toBe(0.75);
    expect(shapeOf({ kind: "photo", picture: "a-0x0" })).toBe(0.75);
    expect(shapeOf({ kind: "photo", picture: "a-400x9000" })).toBe(1.7);
  });
  it("falls back to a drawing it has", () => expect(drawingOf("gone")).toBe("tokyo"));
  it("writes few words large and many words small", () => {
    const [one, some, many] = ["Rest", "Learn to rest", "Say yes to the small things and no to the loud ones, every single day of this year"].map((t) => lettersFor(t).size);
    expect(one).toBeGreaterThan(some);
    expect(some).toBeGreaterThan(many);
    expect(lettersFor("夢").size).toBe(56);
  });
  it("never lets a long word hang over the edge", () => {
    const { size } = lettersFor("Unhurriedness");
    expect(size * 13 * 0.5).toBeLessThan(90);
  });
  it("is higher with words under the picture", () => {
    const bare = highOf(pin({ kind: "drawing", picture: "sea", text: "" })), one = highOf(pin({ kind: "drawing", picture: "sea", text: "By June" }));
    expect(one).toBeGreaterThan(bare);
    expect(highOf(pin({ kind: "drawing", picture: "sea", text: "One day this will be true, slowly and surely, one step after the other" }))).toBeGreaterThan(one);
  });
  it("has a name for a message, unless it is a photo without words", () => {
    expect(nameOf(pin({ kind: "drawing", picture: "cat", text: "" }))).toBe("A cat");
    expect(nameOf(pin({ kind: "photo", picture: "x-4x3", text: "Our street" }))).toBe("Our street");
    expect(nameOf(pin({ kind: "photo", picture: "x-4x3", text: "" }))).toBe("");
  });
});

describe("free places", () => {
  it("hangs the first one in the middle, high up, and the next ones beside it", () => {
    const [a, b, c] = fill(3, { kind: "drawing", picture: "sea" });
    expect(Math.abs(middleOf(a).x - 500)).toBeLessThanOrEqual(1);
    expect(boxOf(a).y).toBeLessThan(80);
    expect(middleOf(b).x).toBeLessThan(middleOf(a).x);
    expect(middleOf(c).x).toBeGreaterThan(middleOf(a).x);
  });
  it("never puts one over another, and stays on the board", () => {
    const pins = fill(14, { kind: "drawing", picture: "books" });
    for (const a of pins) {
      expect(boxOf(a).x).toBeGreaterThanOrEqual(0);
      expect(boxOf(a).x + boxOf(a).w).toBeLessThanOrEqual(WIDE);
      for (const b of pins) if (a !== b) expect(apart(a, b)).toBe(true);
    }
  });
  it("fills what you see before it goes further down", () => {
    const seen = (x: Pin) => boxOf(x).y + boxOf(x).h <= SEEN.h, pins = fill(12, { kind: "drawing", picture: "sea" }), first = pins.findIndex((x) => !seen(x));
    expect(first).toBeGreaterThanOrEqual(6);
    expect(boardHigh(pins)).toBeGreaterThan(SEEN.h);
  });
  it("keeps to the part a phone shows", () => {
    const here = { x: 500, y: 0, w: 430, h: 700 }, boxes = fill(2, { kind: "drawing", picture: "house" }, here).map(boxOf);
    // The first one hangs in the middle, only the second one looks for a place.
    for (const b of boxes) {
      expect(b.x).toBeGreaterThanOrEqual(500);
      expect(b.x + b.w).toBeLessThanOrEqual(930);
    }
  });
  it("hangs the same thing the same way every time, never quite straight", () => {
    const paper = pin({ kind: "drawing", picture: "sea" });
    expect(hang(paper, "abc")).toEqual(hang(paper, "abc"));
    for (const id of ["a", "b", "c", "d", "e", "f"]) expect(Math.abs(hang(paper, id).turn)).toBeGreaterThanOrEqual(2);
  });
});

describe("by hand", () => {
  const one = pin({ kind: "drawing", picture: "sea", text: "", x: 300, y: 200, size: 300, turn: 4 });
  it("keeps it on the board, in whole numbers", () => {
    expect(settle({ ...one, x: -80.4, y: -3 })).toMatchObject({ x: 0, y: 0 });
    expect(settle({ ...one, x: 5000 })).toMatchObject({ x: WIDE - 300 });
    expect(settle({ ...one, size: 4, turn: 200 })).toMatchObject({ size: 90, turn: 45 });
    expect(settle({ ...one, x: 12.6, turn: 0.9 })).toMatchObject({ x: 13, turn: 0 });
  });
  it("grows around its middle", () => {
    const big = sized(one, 400);
    expect(big.size).toBe(400);
    expect(Math.abs(middleOf(big).x - middleOf(one).x)).toBeLessThanOrEqual(1);
    expect(Math.abs(middleOf(big).y - middleOf(one).y)).toBeLessThanOrEqual(1);
  });
  it("grows and turns with a corner that is pulled", () => {
    const m = middleOf(one), at = (r: number, deg: number) => ({ x: m.x + r * Math.cos((deg * Math.PI) / 180), y: m.y + r * Math.sin((deg * Math.PI) / 180) });
    const next = pinched(one, [m, at(100, 30)], [m, at(150, 40)]);
    expect(next).toMatchObject({ size: 450, turn: 14 });
    expect(Math.abs(middleOf(next).x - m.x)).toBeLessThanOrEqual(1);
  });
  it("goes where two fingers go", () => {
    const next = pinched(one, [{ x: 320, y: 220 }, { x: 520, y: 220 }], [{ x: 370, y: 260 }, { x: 570, y: 260 }]);
    expect(next).toMatchObject({ x: 350, y: 240, size: 300, turn: 4 });
  });
  it("turns the short way round", () => {
    const m = middleOf(one), left = (dy: number) => ({ x: m.x - 100, y: m.y + dy });
    expect(Math.abs(pinched(one, [m, left(5)], [m, left(-5)]).turn - 4)).toBeLessThan(10);
  });
  it("comes to the front once", () => {
    const pins = [pin({ id: "a", sort: 0 }), pin({ id: "b", sort: 5 })];
    expect(inFront(pins, pins[0]).sort).toBe(6);
    expect(inFront(pins, pins[1])).toBe(pins[1]);
  });
  it("is read in rows, from left to right", () => {
    const pins = [pin({ id: "d", x: 700, y: 470 }), pin({ id: "c", x: 100, y: 500 }), pin({ id: "b", x: 600, y: 60 }), pin({ id: "a", x: 50, y: 90 })];
    expect(inReadingOrder(pins).map((x) => x.id)).toEqual(["a", "b", "c", "d"]);
  });
});

describe("goals on the board", () => {
  const steps = [{ t: "Finish the kana", k: true }, { t: "Book the exam", k: false }];
  it("names the one that is due first", () => {
    const p = planner({ goals: [goal({ id: "a", steps }), goal({ id: "b", by: "2027-07-04", steps }), goal({ id: "c", by: "2027-03-01", steps })], pins: [pin({ goalId: "a" }), pin({ id: "q", goalId: "b" })] });
    expect(goalAhead(p)).toMatchObject({ goal: { id: "b" }, step: "Book the exam" });
  });
  it("never names a private one, or one that is done", () => {
    const p = planner({ goals: [goal({ id: "a", priv: true, steps }), goal({ id: "b", steps: [{ t: "Go", k: true }] })], pins: [pin({ goalId: "a" }), pin({ id: "q", goalId: "b" })] });
    expect(goalAhead(p)).toBeNull();
  });
  it("came true once every step is done", () => {
    expect(cameTrue(goal({ steps }))).toBe(false);
    expect(cameTrue(goal({ steps: [] }))).toBe(false);
    expect(cameTrue(goal({ steps: steps.map((s) => ({ ...s, k: true })) }))).toBe(true);
    expect(cameTrue(undefined)).toBe(false);
  });
});

it("knows a photo by its first bytes", () => {
  const text = (s: string) => new TextEncoder().encode(s);
  expect(photoType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
  expect(photoType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]))).toBe("image/png");
  expect(photoType(text("RIFF....WEBPVP8 "))).toBe("image/webp");
  expect(photoType(text("<svg onload=alert(1)>"))).toBeNull();
  expect(photoType(new Uint8Array())).toBeNull();
});
