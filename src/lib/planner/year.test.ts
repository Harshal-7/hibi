import { describe, expect, it } from "vitest";

import { addDays, type Day } from "@/lib/day";

import { habit, logs, planner, TODAY } from "./testing";
import type { DayNote } from "./types";
import { daysIn, flowerOf, habitFacts, habitSpots, lastFilled, moodSpot, yearFacts, years, yearSays } from "./year";

/** Closed days in a row from `from`, one for each mood. null leaves a day open. */
const closed = (from: Day, moods: (number | null)[]): Record<Day, DayNote> => Object.fromEntries(moods.flatMap((mood, i) => (mood == null ? [] : [[addDays(from, i), { closed: true, mood, line: "" }]])));
const jan = (...moods: (number | null)[]) => planner({ days: closed("2027-01-01", moods) });
const says = (p: ReturnType<typeof planner>, today = TODAY) => yearSays(yearFacts(p, 2027, today), 2027, today);

describe("a year of moods", () => {
  it("has every day, also in a leap year", () => {
    expect([daysIn(2027).length, daysIn(2028).length, daysIn(2027)[0], daysIn(2027).at(-1)]).toEqual([365, 366, "2027-01-01", "2027-12-31"]);
  });
  it("tells a closed day from one that is open, today, still to come or before Hibi", () => {
    const p = planner({ profile: { ...planner().profile, startedOn: "2027-01-05" }, days: { "2027-01-06": { closed: true, mood: 0, line: "" }, "2027-01-07": { closed: true, mood: null, line: "" }, "2027-01-08": { closed: false, mood: 4, line: "" } } });
    expect(["2027-01-04", "2027-01-05", "2027-01-06", "2027-01-07", "2027-01-08", TODAY, "2027-01-21"].map((d) => moodSpot(p, d, TODAY))).toEqual(["none", "open", 0, "bud", "open", "now", "next"]);
  });
  it("gives every mood its own flower, and a bud to a day without one", () => expect([0, 1, 2, 3, 4, null].map(flowerOf)).toEqual([0, 1, 2, 3, 4, "bud"]));
  it("offers this year and every year with a closed day", () => {
    expect(years(planner(), TODAY)).toEqual([2027]);
    expect(years(planner({ days: { ...closed("2025-12-30", [1, 2, 3, 4]), "2024-05-01": { closed: false, mood: 3, line: "Opened again" } } }), TODAY)).toEqual([2025, 2026, 2027]);
  });
  it("opens at the last closed day, or at today", () => {
    expect(lastFilled(planner(), 2027, TODAY)).toBe(TODAY);
    expect(lastFilled(jan(3, 3, null, 2), 2027, TODAY)).toBe("2027-01-04");
    expect(lastFilled(planner({ days: closed("2026-11-28", [3]) }), 2026, TODAY)).toBe("2026-11-28");
  });
});

describe("what can be said about a year", () => {
  it("says nothing before the first day, and little after a few", () => {
    expect(says(planner())).toEqual([]);
    expect(says(jan(3), "2027-01-02")).toEqual(["The first day is filled in."]);
    expect(says(jan(3, 1, 2), "2027-01-04")).toEqual(["All 3 days are filled in."]);
  });
  it("keeps quiet about two good days in a row, and about a month with one", () => {
    expect(says(jan(3, 3, 1), "2027-01-04")).toEqual(["All 3 days are filled in."]);
    expect(says(planner({ days: { ...closed("2027-01-30", [3]), ...closed("2027-02-01", [3]) } }), "2027-02-03")).toEqual(["2 of 33 days are filled in."]);
    expect(says(jan(3), "2027-01-04")).toEqual(["1 of 3 days is filled in."]);
  });
  it("doesn't ask for today before it is over", () => {
    expect(yearFacts(jan(3, 3), 2027, "2027-01-03")).toMatchObject({ filled: 2, asked: 2 });
    expect(yearFacts(jan(3, 3, 3), 2027, "2027-01-03")).toMatchObject({ filled: 3, asked: 3 });
    expect(yearFacts(jan(3, null, 3), 2027, "2027-01-04")).toMatchObject({ filled: 2, asked: 3 });
  });
  it("finds the longest run of good days. A day that isn't filled in ends it, and of two the later one counts", () => {
    const p = jan(3, 4, 3, 1, 4, 4, null, 4, 3, 3, 0);
    expect(yearFacts(p, 2027, TODAY)).toMatchObject({ good: 8, run: { n: 3, from: "2027-01-08", to: "2027-01-10" } });
    expect(says(p)).toContain("The longest run of good days is 3 days, 8 to 10 January.");
  });
  it("names the month with the most good days once there are two to choose from", () => {
    const p = planner({ days: { ...closed("2027-01-28", [3, 3, 3, 3]), ...closed("2027-02-01", [4, 4, 1, 1]) } });
    expect(says(p, "2027-02-10")).toEqual(["8 of 40 days are filled in.", "The longest run of good days is 6 days, 28 January to 2 February.", "January had the most good days: 4."]);
    expect(says(planner({ days: { ...closed("2027-01-30", [3, 3]), ...closed("2027-02-01", [4, 4]) } }), "2027-02-03").at(-1)).toBe("January and February had the most good days: 2 each.");
  });
});

describe("a year of one habit", () => {
  const kanji = habit({ name: "Kanji", on: [0, 1, 2, 3, 4], startOn: "2027-01-04" }), p = planner({ habits: [kanji], logs: { h: logs(4, 5, 7, 8, 11, 14, 15, 18, 19) } });
  it("knows done, the free miss, missed, rest days and the time before", () => {
    const days = daysIn(2027).slice(2, 21);
    // 3 January, then Monday the 4th to Thursday the 21st
    expect(habitSpots(p, kanji, days, TODAY)).toEqual(["none", "on", "on", "free", "on", "on", "off", "off", "on", "free", "miss", "on", "on", "off", "off", "on", "on", "now", "next"]);
  });
  it("counts a run over rest days and the free miss, as everywhere in Hibi", () => {
    const f = habitFacts(p, kanji, 2027, TODAY);
    expect(f).toMatchObject({ filled: 9, asked: 12, run: { n: 5, from: "2027-01-04", to: "2027-01-11" } });
    expect(yearSays(f, 2027, TODAY, kanji)).toEqual(["Done on 9 of 12 days.", "The longest run: 5 times, 4 to 11 January."]);
  });
  it("leaves out missed days for a habit that is done some times a week", () => {
    const walk = habit({ pattern: "times", times: 3, startOn: "2027-01-04" }), q = planner({ habits: [walk], logs: { h: logs(4, 6, 8, 12) } });
    expect(yearSays(habitFacts(q, walk, 2027, TODAY), 2027, TODAY, walk)).toEqual(["Done on 4 days so far."]);
  });
});
