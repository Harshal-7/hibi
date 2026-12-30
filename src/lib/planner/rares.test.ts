import { describe, expect, it } from "vitest";

import { addDays } from "@/lib/day";

import { applyAll } from "./changes";
import { agoText, COMMON, didOn, dueRares, everyText, gapsOf, lookFor, nextRare, rareBack, rareFacts, rareToday, readEvery, rhythmText, thirst } from "./rares";
import { planner, rare, TODAY } from "./testing";
import type { Rare } from "./types";

const ago = (...n: number[]) => n.map((x) => addDays(TODAY, -x));
const facts = (x: Partial<Rare>, ...n: number[]) => rareFacts(planner({ rares: [rare(x)], did: { r: ago(...n) } }), rare(x), TODAY);

describe("the rhythm of a thing", () => {
  it("is the middle one of the gaps, not the average", () => {
    expect(gapsOf(ago(12, 25, 40, 54))).toEqual([13, 15, 14]);
    expect(facts({}, 12, 25, 40, 54).every).toBe(14);
    expect(facts({}, 3, 13, 23, 223).every).toBe(10);
  });
  it("is the longer one of two in the middle, so it asks later", () => {
    expect(facts({}, 36, 70, 103).every).toBe(34);
  });
  it("follows the last nine gaps", () => {
    const weekly = Array.from({ length: 10 }, (_, i) => i * 7), before = Array.from({ length: 10 }, (_, i) => 63 + (i + 1) * 30);
    expect(facts({}, ...weekly, ...before).every).toBe(7);
    // Four weeks and then five months: with a tenth gap the months would win.
    const turned = [0, 7, 14, 21, 28, 58, 88, 118, 148, 178, 208, 238];
    expect(facts({}, ...turned).every).toBe(30);
    expect(facts({}, 0, 7, 14, 21, 28, 35, 65, 95, 125, 155, 185, 215).every).toBe(7);
  });
  it("is what someone set, however it went", () => {
    expect(facts({ every: 180 }, 241).every).toBe(180);
    expect(facts({ every: 7 }, 8, 18, 28).every).toBe(7);
  });
  it("only counts with one time or none, and never asks", () => {
    expect(facts({}, 400)).toMatchObject({ ago: 400, every: null, age: null, due: false });
    expect(facts({})).toMatchObject({ ago: null, every: null, age: null, due: false });
    expect(facts({ every: 7 })).toMatchObject({ ago: null, every: 7, age: null, due: false });
  });
  it("is due on the day it comes round, not before", () => {
    expect(facts({ every: 7 }, 6).due).toBe(false);
    expect(facts({ every: 7 }, 7).due).toBe(true);
  });
});

describe("what needs you", () => {
  const p = planner({ rares: [rare({ id: "a", every: 10 }), rare({ id: "b", every: 10 }), rare({ id: "c", every: 30 }), rare({ id: "d", every: 5 }), rare({ id: "e" })], did: { a: ago(12), b: ago(25), c: ago(20), d: ago(1), e: ago(90) } });
  it("comes with the longest past its rhythm first", () => {
    expect(dueRares(p, TODAY).map((f) => f.rare.id)).toEqual(["b", "a"]);
  });
  it("knows what is next, and when", () => {
    expect(nextRare(p, TODAY)).toMatchObject({ rare: { id: "d" }, in: 4 });
    expect(nextRare(planner({ rares: [rare({})] }), TODAY)).toBeNull();
  });
  it("is said on Today the day after its time, and not again", () => {
    const q = planner({ rares: [rare({ every: 7 })], did: { r: ago(8) } });
    expect(rareToday(q, addDays(TODAY, -1))).toBeNull();
    expect(rareToday(q, TODAY)?.rare.id).toBe("r");
    expect(rareToday(q, addDays(TODAY, 1))).toBeNull();
  });
  it("is one thing at most, and gone once it is done", () => {
    const q = planner({ rares: [rare({ every: 7 }), rare({ id: "s", every: 20 })], did: { r: ago(8), s: ago(21) } });
    expect(rareToday(q, TODAY)?.rare.id).toBe("r");
    expect(rareToday(applyAll(q, [didOn(q.rares[0], TODAY), didOn(q.rares[1], TODAY)]), TODAY)).toBeNull();
  });
});

describe("how thirsty a plant looks", () => {
  it("stays fresh for seven tenths of its rhythm, hangs halfway when it is time, and all the way half a rhythm later", () => {
    expect([null, 0, 0.7, 1, 1.5, 9].map(thirst)).toEqual([0, 0, 0, 0.5, 1, 1]);
    expect(thirst(0.999)).toBeCloseTo(0.5, 1);
  });
});

it("brings a deleted one back with its days", () => {
  const p = planner({ rares: [rare({})], did: { r: ago(3, 20) } }), back = rareBack(rareFacts(p, p.rares[0], TODAY));
  expect(applyAll(p, [{ do: "remove", kind: "rare", id: "r" }, ...back])).toEqual(p);
});

describe("the words", () => {
  it("say how long ago the way people do", () => {
    expect([null, 0, 1, 2, 7, 8, 14, 30, 36, 59, 60, 124, 241, 365, 400, 730].map(agoText)).toEqual([
      "Not yet", "Today", "Yesterday", "2 days ago", "A week ago", "8 days ago", "2 weeks ago", "A month ago", "5 weeks ago", "8 weeks ago", "2 months ago", "4 months ago", "8 months ago", "A year ago", "13 months ago", "2 years ago",
    ]);
  });
  it("say a rhythm: exactly when it was set, roughly when it was learned", () => {
    expect([facts({ every: 45 }, 3), facts({}, 36, 70, 103), facts({}, 3, 10), facts({}, 3, 4), facts({}, 5, 35), facts({}, 5)].map(rhythmText)).toEqual(["You want it every 45 days.", "Usually every 5 weeks.", "Usually every week.", "Usually every day.", "Usually every month.", ""]);
  });
  it("say a set rhythm exactly", () => {
    expect([1, 7, 10, 14, 30, 45, 90, 180, 365, 730].map(everyText)).toEqual(["every day", "every week", "every 10 days", "every 2 weeks", "every month", "every 45 days", "every 3 months", "every 6 months", "every year", "every 2 years"]);
  });
  it("read what is typed", () => {
    expect(["10", "10 days", "6 weeks", "3 m", "2 months", "1 year", "1w"].map(readEvery)).toEqual([10, 10, 42, 90, 60, 365, 7]);
    expect(["", "0", "often", "every week", "99 years", "-3"].map(readEvery)).toEqual([null, null, null, null, null, null]);
    expect([1, 7, 10, 45, 90, 365].map((n) => readEvery(everyText(n).replace(/^every (?=\D)/, "1 ").replace("every ", "")))).toEqual([1, 7, 10, 45, 90, 365]);
  });
});

it("gives common things their look", () => {
  expect(COMMON.map((n) => lookFor(n).icon)).toEqual(["bed", "scissors", "smile", "droplets", "hard-drive", "phone"]);
  expect(lookFor("call the DENTIST").icon).toBe("phone");
  expect(lookFor("Carpentry")).toEqual({ tile: "teal", icon: "sprout" });
});
