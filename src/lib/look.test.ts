import { describe, expect, it } from "vitest";

import { lightOf, lookFromCookie, lookToCookie, readLook, type Look } from "./look";

const FIRST: Look = { scene: "road", light: "clock", layout: "around", letters: "clean" };
describe("the look", () => {
  it("falls back, part by part, to the first of each kind", () => {
    for (const bad of [null, undefined, "fort", 7, {}]) expect(readLook(bad)).toEqual(FIRST);
    expect(readLook({ scene: "moon", layout: "top" })).toEqual({ ...FIRST, layout: "top" });
  });
  it("survives the cookie, and a cookie someone broke", () => {
    const look: Look = { scene: "train", light: "evening", layout: "route", letters: "round" };
    expect(lookFromCookie(lookToCookie(look))).toEqual(look);
    // One from before the light could be chosen.
    expect(lookFromCookie("train.route.round")).toEqual({ ...look, light: "clock" });
    for (const bad of [undefined, "", "a.b.c.d", "<script>"]) expect(lookFromCookie(bad)).toEqual(FIRST);
  });
  it("has the light of the hour, or the one that was chosen", () => {
    const turns = [[0, "night"], [299, "night"], [300, "morning"], [659, "morning"], [660, "day"], [989, "day"], [990, "evening"], [1139, "evening"], [1140, "night"], [1439, "night"]] as const;
    expect(turns.map(([minute]) => lightOf(FIRST, minute))).toEqual(turns.map(([, light]) => light));
    for (const [minute] of turns) expect(lightOf({ ...FIRST, light: "evening" }, minute)).toBe("evening");
  });
});
