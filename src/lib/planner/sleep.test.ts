import { describe, expect, it } from "vitest";

import { addDays } from "@/lib/day";

import { applyAll } from "./changes";
import { asks, bedOf, clockOf, guess, hours, lately, litOf, nightBack, quarter, sleptOn, sleptTo, timeText, usual, withBed, withUp } from "./sleep";
import { planner, TODAY } from "./testing";
import type { Night, Planner } from "./types";

/** The last nights, with last night at the end. A null is a night nobody filled in. */
const nights = (...xs: (Night | null)[]) => planner({ nights: Object.fromEntries(xs.flatMap((x, i) => (x ? [[addDays(TODAY, i - xs.length + 1), x]] : []))) });
const night = (bed: number | null, up: number | null): Night => ({ bed, up });
const same = (n: number, bed = -20, up = 410) => Array.from({ length: n }, () => night(bed, up));

const whole = (text: string) => text.replaceAll("_", "\u00a0");

describe("nights", () => {
  it("are long from bed to getting up, across midnight", () => {
    expect(sleptOn(nights(night(-20, 410)), TODAY)).toEqual({ bed: -20, up: 410, len: 430 });
    expect(sleptOn(nights(night(45, 450)), TODAY)?.len).toBe(405);
  });
  it("don't count while one of the times is missing", () => {
    for (const x of [night(-20, null), night(null, 410), night(400, 400), null]) expect(sleptOn(nights(x), TODAY)).toBeNull();
    expect(sleptTo(nights(night(0, 400), night(-20, null), null, night(10, 420)), TODAY, 7).map((x) => x.len)).toEqual([400, 410]);
  });
  it("light the moon: eight hours are a full one", () => {
    expect([0, 240, 480, 600].map(litOf)).toEqual([0, 0.5, 1, 1]);
  });
  it("say their times and length in few words that stay on one line", () => {
    expect([430, 480, 45, 605].map(hours)).toEqual(["7_h_10", "8_h", "45_min", "10_h_5"].map(whole));
    expect([-20, 0, 410, 730].map(clockOf)).toEqual(["11:40_pm", "12:00_am", "6:50_am", "12:10_pm"].map(whole));
    expect([-60, -20, 0, 60, 720].map(timeText)).toEqual(["11_pm", "11:40_pm", "midnight", "1_am", "noon"].map(whole));
  });
});

describe("what is usual", () => {
  it("needs three nights", () => {
    expect(usual(nights(...same(2)), TODAY)).toBeNull();
    expect(usual(nights(...same(3)), TODAY)).toEqual({ bed: -20, early: -30, late: -15, up: 410, len: 430 });
  });
  it("isn't moved by one wild night", () => {
    expect(usual(nights(...same(6), night(240, 700)), TODAY)).toMatchObject({ bed: -20, up: 410, len: 430 });
  });
  it("says between which times bed mostly is, without the odd night", () => {
    const beds = [-200, -50, -30, -15, 0, 15, 30, 45, 55, 240];
    expect(usual(nights(...beds.map((b) => night(b, 420))), TODAY)).toMatchObject({ bed: 10, early: -60, late: 60 });
    expect(usual(nights(...beds.slice(1, 6).map((b) => night(b, 420))), TODAY)).toMatchObject({ early: -60, late: 15 });
  });
  it("forgets nights older than thirty days", () => {
    expect(usual(nights(...same(40, -120), ...same(30, 0)), TODAY)?.bed).toBe(0);
  });
});

describe("the last seven nights", () => {
  it("are compared with the four weeks before", () => {
    expect(lately(nights(...same(28, 0, 420), ...same(7, 0, 440)), TODAY)).toBe(20);
    expect(lately(nights(...same(28, 0, 420), ...same(7, 0, 390)), TODAY)).toBe(-30);
  });
  it("say nothing while there is nothing to compare with", () => {
    expect(lately(nights(...same(7)), TODAY)).toBeNull();
    expect(lately(nights(...same(2)), TODAY)).toBeNull();
  });
});

describe("last night fills itself in", () => {
  it("starts when the day is closed late", () => {
    const next = addDays(TODAY, 1), bed = (minute: number) => bedOf(planner(), TODAY, TODAY, minute).map((c) => c.do === "night" && c.bed)[0];
    expect(bedOf(planner(), TODAY, TODAY, 1418)).toEqual([{ do: "night", date: next, bed: -20, up: null }]);
    expect([1260, 1439, 0, 32, 239].map(bed)).toEqual([-180, 0, 0, 30, 240]);
    expect([1100, 1259, 700, 240].map(bed)).toEqual([undefined, undefined, undefined, undefined]);
  });
  it("isn't touched by closing a day that is over, or when it is filled in", () => {
    const next = addDays(TODAY, 1), full = planner({ nights: { [next]: night(-60, 400) } });
    expect(bedOf(planner(), addDays(TODAY, -1), TODAY, 1418)).toEqual([]);
    expect(bedOf(full, TODAY, TODAY, 1418)).toEqual([]);
  });
  it("can be put back as it was", () => {
    const p = nights(night(-35, null)), after = applyAll(p, bedOf(p, addDays(TODAY, -1), addDays(TODAY, -1), 1418));
    expect(after.nights[TODAY]).toEqual(night(-20, null));
    expect(applyAll(after, [nightBack(p, TODAY)]).nights).toEqual(p.nights);
    expect(applyAll(after, [nightBack(planner(), TODAY)]).nights).toEqual({});
  });
  /** Last night as Hibi would fill it in at 9 am, after these looks at it. */
  const last = (p: Planner, ...looks: number[]) => guess(p, TODAY, TODAY, looks, 540);
  it("ends with the first look at Hibi", () => {
    expect(last(nights(...same(5), night(-35, null)), 423, 480)).toEqual({ bed: -35, up: 425 });
  });
  it("lasts two hours before a look can end it", () => {
    const p = nights(...same(5), night(300, null));
    expect([last(p, 415).up, last(p, 425).up]).toEqual([410, 425]);
  });
  it("isn't fooled by a look in the middle of the night, or late in the morning", () => {
    const p = nights(...same(5), night(-35, null));
    expect(last(p, 250, 300, 415)).toEqual({ bed: -35, up: 415 });
    expect(last(p, 250)).toEqual({ bed: -35, up: 410 });
    expect(guess(p, TODAY, TODAY, [660], 700)).toEqual({ bed: -35, up: 410 });
  });
  it("doesn't end in the future, but lasts an hour at least", () => {
    expect(guess(nights(...same(5), null), TODAY, TODAY, [], 270)).toEqual({ bed: -20, up: 270 });
    expect(guess(nights(night(390, null)), TODAY, TODAY, [400], 400)).toEqual({ bed: 390, up: 450 });
  });
  it("is the usual one when someone looks after midnight, before going to bed", () => {
    expect(guess(nights(...same(5), null), TODAY, TODAY, [], 50)).toEqual({ bed: -20, up: 410 });
  });
  it("starts at the usual time when the day was closed long before that", () => {
    const p = (closed: number) => nights(...same(5, -20), night(closed, null));
    expect([-120, -55, 90].map((x) => last(p(x)).bed)).toEqual([-20, -55, 90]);
    expect(last(nights(night(-120, null))).bed).toBe(-120);
  });
  it("has nothing to do with today's looks, for the nights before", () => {
    expect(guess(nights(...same(5), null, night(0, 480)), addDays(TODAY, -1), TODAY, [400], 400)).toEqual({ bed: -20, up: 410 });
  });
  it("is eight hours for someone new, who may get up between 4 and 10 am", () => {
    expect(last(planner())).toEqual({ bed: -60, up: 420 });
    expect([239, 240, 600, 601].map((look) => guess(planner(), TODAY, TODAY, [look], 700).up)).toEqual([420, 240, 600, 420]);
    expect(last(planner(), 447)).toEqual({ bed: -60, up: 445 });
  });
  it("is asked about in the morning, and only once there is something to go by", () => {
    const p = nights(...same(5), null), at = (...ms: number[]) => ms.map((m) => asks(p, TODAY, m));
    expect(at(350, 480, 719)).toEqual([true, true, true]);
    expect(at(30, 270, 349, 720, 1300)).toEqual([false, false, false, false, false]);
    expect(asks(nights(night(-20, null)), TODAY, 480)).toBe(true);
    expect(asks(nights(...same(5)), TODAY, 480)).toBe(false);
    expect(asks(planner(), TODAY, 480)).toBe(false);
    expect(asks(nights(...same(3), ...Array.from({ length: 14 }, () => null)), TODAY, 480)).toBe(false);
  });
  it("waits for someone who sleeps through the morning", () => {
    const p = nights(...same(5, 420, 900), null);
    expect([600, 850, 1000, 1030].map((m) => asks(p, TODAY, m))).toEqual([false, true, true, false]);
  });
});

describe("changing a night", () => {
  it("goes by quarters of an hour", () => {
    expect([quarter(-20, true), quarter(-20, false), quarter(-15, true), quarter(-15, false), quarter(0, false)]).toEqual([-15, -30, 0, -30, -15]);
  });
  it("keeps bed before getting up, and both within reach", () => {
    expect(withBed({ up: 60 }, 90)).toEqual({ up: 60, bed: 45 });
    expect(withBed({ up: 400 }, -500)).toEqual({ up: 400, bed: -360 });
    expect(withUp({ bed: 60 }, 30)).toEqual({ bed: 60, up: 75 });
    expect(withUp({ bed: 60 }, 2000)).toEqual({ bed: 60, up: 1080 });
  });
});
