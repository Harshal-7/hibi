import { describe, expect, it } from "vitest";

import { backOn, backText, byMonth, cards, dayTrip, firstUp, nextBack, returns } from "./postcards";
import { event, habit, logs, planner, TODAY, todo } from "./testing";
import type { DayNote } from "./types";

const lines = (...days: string[]) => planner({ days: Object.fromEntries(days.map((d): [string, DayNote] => [d, { closed: true, mood: 3, line: `Line of ${d}` }])) });

describe("postcards", () => {
  it("are the days with a line, the newest first", () => {
    const p = planner({ days: { "2026-12-20": { closed: true, mood: 1, line: " Rain. " }, "2027-01-10": { closed: true, mood: null, line: "Sun." }, "2027-01-11": { closed: true, mood: 4, line: "  " } } });
    expect(cards(p)).toEqual([{ day: "2027-01-10", line: "Sun.", mood: null }, { day: "2026-12-20", line: "Rain.", mood: 1 }]);
  });
  it("come back a month later, and after a year", () => {
    expect(returns("2026-12-20")).toEqual(["2027-01-20", "2027-12-20"]);
    expect(backOn(cards(lines("2026-12-20", "2026-12-21", "2026-01-20")), TODAY).map((c) => c.day)).toEqual(["2026-12-20", "2026-01-20"]);
  });
  it("don't get lost at the end of a short month or on 29 February", () => {
    expect(backOn(cards(lines("2027-01-28", "2027-01-29", "2027-01-30", "2027-01-31")), "2027-02-28")).toHaveLength(4);
    expect(returns("2028-02-29")).toEqual(["2028-03-29", "2029-02-28"]);
  });
  it("says when the next one comes back", () => {
    expect(nextBack([], TODAY)).toBeNull();
    expect(nextBack(cards(lines("2026-12-20", "2026-12-25", "2026-12-23")), TODAY)).toBe("2027-01-23");
    // All of them have been back after a month, so the next is one after a year.
    expect(nextBack(cards(lines("2026-06-01", "2026-05-01")), TODAY)).toBe("2027-05-01");
  });
  it("opens with the one that came back last, or with the newest while none has", () => {
    const all = cards(lines("2027-01-19", "2026-12-22", "2026-12-18", "2026-11-30"));
    expect(all[firstUp(all, TODAY)].day).toBe("2026-12-18");
    expect(firstUp(cards(lines("2027-01-19", "2027-01-05")), TODAY)).toBe(0);
    const old = cards(lines("2027-01-02", "2026-12-10", "2026-01-15"));
    expect(old[firstUp(old, TODAY)].day).toBe("2026-01-15");
  });
  it("lie by month", () => {
    expect(byMonth(cards(lines("2027-01-02", "2026-12-31", "2026-12-01", "2025-12-05"))).map((m) => [m.month, m.cards.length])).toEqual([["2027-01-01", 1], ["2026-12-01", 2], ["2025-12-01", 1]]);
  });
  it("tell where they are on their way", () => {
    expect(["2027-01-19", "2026-12-20", "2026-12-01", "2026-01-20", "2025-06-01"].map((d) => backText(d, TODAY))).toEqual(["Comes back on 19 February", "Came back today, a month later", "Comes back again on 1 December 2027", "Came back today, a year later", ""]);
    expect(backText("2027-01-10", "2027-03-01")).toBe("Comes back again on 10 January 2028");
  });
  it("show how far the day came", () => {
    const d = "2027-01-19", p = planner({
      habits: [habit({ id: "h" }), habit({ id: "i" })], logs: { h: logs(19) }, todos: [todo({ id: "a", date: d, doneOn: d }), todo({ id: "b", date: d, doneOn: d })],
      events: [event({ id: "e", date: d, min: 600 }), event({ id: "all", date: d }), event({ id: "bday", date: d, birthday: true, repeat: "year" })],
    });
    expect(dayTrip(p, d, TODAY)).toEqual({ done: 3, total: 5 });
    expect(dayTrip(planner(), d, TODAY)).toEqual({ done: 0, total: 0 });
  });
});
