import { describe, expect, it } from "vitest";

import { addMonths, clock, dayOf, daysBetween, inYear, isDay, lengthText, minuteOf, mondayOf, nearDay, weekday } from "./day";

describe("days", () => {
  it("runs from 4 am to 4 am in India", () => {
    expect(dayOf(Date.parse("2027-01-20T03:59:00+05:30"))).toBe("2027-01-19");
    expect(dayOf(Date.parse("2027-01-20T04:00:00+05:30"))).toBe("2027-01-20");
    expect(minuteOf(Date.parse("2027-01-20T00:30:00+05:30"))).toBe(30);
    expect(minuteOf(Date.parse("2027-01-20T18:05:00+05:30"))).toBe(1085);
  });
  it("starts weeks on Monday, across months and years", () => {
    expect(weekday("2027-01-18")).toBe(0);
    expect(weekday("2027-01-24")).toBe(6);
    expect(mondayOf("2027-01-01")).toBe("2026-12-28");
    expect(daysBetween("2027-01-20", "2027-07-04")).toBe(165);
  });
  it("keeps month ends real", () => {
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
    expect(addMonths("2027-12-31", 2)).toBe("2028-02-29");
    expect(inYear("2024-02-29", 2027)).toBe("2027-02-28");
    expect(inYear("2024-02-29", 2028)).toBe("2028-02-29");
  });
  it("rejects dates that don't exist", () => {
    expect(isDay("2027-02-28")).toBe(true);
    for (const x of ["2027-02-30", "2027-2-3", "", null, "2027-13-01"]) expect(isDay(x)).toBe(false);
  });
  it("says days and times plainly", () => {
    expect(nearDay("2027-01-21", "2027-01-20")).toBe("Tomorrow");
    expect(nearDay("2027-01-22", "2027-01-20")).toBe("Fri, 22 Jan");
    expect(nearDay("2028-01-22", "2027-01-20")).toBe("Sat, 22 Jan 2028");
    expect([clock(0), clock(720), clock(1110)]).toEqual(["12:00 am", "12:00 pm", "6:30 pm"]);
    expect([lengthText(45), lengthText(60), lengthText(75)]).toEqual(["45 min", "1 h", "1 h 15 min"]);
  });
});
