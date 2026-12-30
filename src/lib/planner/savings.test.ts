import { expect, test } from "vitest";

import { applyAll, NO_MONEY } from "./changes";
import { eachMonth, endOf, endText, lastsFor, leftOver, limitsOf, monthEnd, monthsText, namesOf, normalOf, usualAt } from "./savings";
import { flow, payment, planner, target, TODAY } from "./testing";
import type { Money, Planner } from "./types";

const pay = (id: string, date: string, amount: number, flowId = "food") => payment({ id, flowId, date, amount });
const FLOWS = [flow({ id: "pay", name: "Salary", way: "in", monthly: [{ from: "2026-10", amount: 50_000 }] }), flow({ id: "rent", name: "Rent", monthly: [{ from: "2026-10", amount: 18_000 }], sort: 1 }), flow({ id: "food", name: "Food", sort: 2 })];
const YEAR_END = [pay("a", "2026-10-02", 9000), pay("b", "2026-11-10", 6000), pay("c", "2026-12-05", 5000), pay("fix", "2026-12-20", 16_000), pay("now", "2027-01-04", 4000)];
const mine = (money: Partial<Money> = {}, x: Partial<Planner> = {}) => { const p = planner({ flows: FLOWS, payments: YEAR_END, ...x }); return { ...p, profile: { ...p.profile, money: { ...NO_MONEY, ...money } } }; };

test("a normal month is the average of the last three full ones, over the end of a year", () => {
  const { months, each } = normalOf(mine(), TODAY);
  expect(months.map((m) => [m.month, m.gone, m.counted])).toEqual([["2026-10-01", 27_000, 27_000], ["2026-11-01", 24_000, 24_000], ["2026-12-01", 39_000, 39_000]]);
  expect(each).toBe(30_000);
  expect(namesOf(months)).toBe("October, November and December");
});
test("something of once can be left out", () => {
  const { months, each } = normalOf(mine({ leftOut: ["fix"] }), TODAY);
  expect(months.map((m) => m.large.map((x) => x.id))).toEqual([["a"], [], ["fix"]]);
  expect(months[2].counted).toBe(23_000);
  expect(each).toBe(24_700);
});
test("what came in is never one of the large ones", () => expect(normalOf(mine({}, { payments: [...YEAR_END, pay("gift", "2026-12-24", 40_000, "pay")] }), TODAY).months[2].large.map((x) => x.id)).toEqual(["fix"]));
test("one full month is enough, and the one it began in the middle of is not full", () => {
  const later = YEAR_END.map((x) => (x.id === "a" ? { ...x, date: "2026-11-12" } : x)), { months, each } = normalOf(mine({}, { payments: later }), TODAY);
  expect(months.map((m) => m.month)).toEqual(["2026-12-01"]);
  expect(each).toBe(39_000);
});
test("a month counts when it began in its first week, and without anything written down only what repeats does", () => {
  expect(normalOf(mine({}, { payments: [pay("c", "2026-12-07", 5000)] }), TODAY).months.map((m) => m.gone)).toEqual([23_000]);
  expect(normalOf(mine({}, { payments: [pay("c", "2026-12-08", 5000)] }), TODAY).months).toEqual([]);
  expect(normalOf(mine({}, { payments: [] }), TODAY).each).toBe(18_000);
});
test("with nothing there is nothing to say", () => {
  expect(normalOf(planner(), TODAY)).toEqual({ months: [], each: null });
  expect(lastsFor(planner(), TODAY)).toBeNull();
  expect(lastsFor(mine({ savings: 0 }), TODAY)).toBeNull();
});
test("savings last as long as normal months fit in, and a typed month goes first", () => {
  expect(lastsFor(mine({ savings: 225_000 }), TODAY)).toBe(7.5);
  expect(lastsFor(mine({ savings: 225_000, normal: 45_000 }), TODAY)).toBe(5);
  expect(endText(lastsFor(mine({ savings: 1e9, normal: 1 }), TODAY)!, TODAY)).toMatch(/2077$/);
});
test("months in words", () => {
  expect([0.1, 0.5, 1, 1.4, 7.4, 8, 24, 61].map(monthsText)).toEqual(["A few days", "½ month", "1 month", "1\u200a½ months", "7\u200a½ months", "8 months", "More than 2 years", "More than 5 years"]);
});
test("they end counted from the first of next month", () => {
  expect(endOf(0, TODAY)).toBe("2027-02-01");
  expect(endOf(7.5, TODAY)).toBe("2027-09-16");
  expect(endText(7.5, TODAY)).toBe("the middle of September");
  expect(endText(0.2, "2026-12-30")).toBe("the start of January 2027");
  // Into a leap day, from the 31st.
  expect(endOf(0.99, "2028-01-31")).toBe("2028-02-29");
});

test("it asks for what was left in the first week, once", () => {
  const p = mine({ savings: 100_000 });
  expect(leftOver(p, "2027-01-01")).toEqual({ month: "2026-12-01", left: 11_000 });
  expect(leftOver(p, "2027-01-07")).not.toBeNull();
  expect(leftOver(p, "2027-01-08")).toBeNull();
  expect(leftOver(mine(), "2027-01-01")).toBeNull();
  expect(leftOver(mine({ savings: 0 }), "2027-01-01")).not.toBeNull();
  expect(leftOver(applyAll(p, [{ do: "money", asked: "2026-12" }]), "2027-01-01")).toBeNull();
  expect(leftOver(mine({ savings: 1, asked: "2026-11" }), "2027-01-01")).not.toBeNull();
});
test("not when nothing was left", () => expect(leftOver(mine({ savings: 1 }, { payments: [pay("x", "2026-12-05", 32_000)] }), "2027-01-02")).toBeNull());

test("what a limit still has", () => {
  const p = applyAll(mine(), [{ do: "limit", flowId: "food", amount: 3000 }, { do: "limit", flowId: "gone", amount: 10 }]);
  expect(limitsOf(p, TODAY).map(({ flow, of, gone, left }) => [flow.id, of, gone, left])).toEqual([["food", 3000, 4000, -1000]]);
  expect(limitsOf(p, "2027-02-01")[0].left).toBe(3000);
});
test("what usually goes to a place is the middle of three months", () => {
  expect(usualAt(mine(), "food", TODAY)).toEqual({ near: 9000, step: 500 });
  expect(usualAt(mine({}, { payments: [pay("a", "2026-12-02", 1240)] }), "food", TODAY)).toEqual({ near: 1200, step: 100 });
  expect(usualAt(mine(), "none", TODAY).near).toBe(0);
});
test("what to put aside each month", () => {
  expect(eachMonth(target({ has: 48_000, needs: 80_000, by: "2027-06-30" }), TODAY)).toBe(5400);
  expect(eachMonth(target({ needs: 50, by: "2027-06-30" }), TODAY)).toBe(50);
  expect(eachMonth(target({ has: 90, needs: 50, by: "2027-06-30" }), TODAY)).toBe(0);
  expect(eachMonth(target({ needs: 1000, by: "2026-12-31" }), TODAY)).toBe(1000);
  expect(eachMonth(target({ needs: 1000 }), TODAY)).toBe(0);
});
test("the end of a month a few months on", () => { expect(monthEnd("2027-01-31", 1)).toBe("2027-02-28"); expect(monthEnd("2027-11-30", 3)).toBe("2028-02-29"); });
