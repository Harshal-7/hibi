import { expect, test } from "vitest";

import { autoBills, billFrom, countedAt, dueAfter, dueBefore, fallsOn, lookOf, payBill, readBill, soonBill, timesUntil, unpayBill } from "./bills";
import { applyAll } from "./changes";
import { bill, flow, payment, planner, TODAY } from "./testing";
import type { Bill } from "./types";

test("the 31st stays the 31st after a short month", () => {
  const b = bill({ next: "2027-01-31" });
  expect(dueAfter(b, "2027-01-31")).toBe("2027-02-28");
  expect(dueAfter(b, "2027-02-28")).toBe("2027-03-31");
  expect(dueBefore({ ...b, next: "2027-03-31" })).toBe("2027-02-28");
  expect(dueBefore(b)).toBeNull();
  expect([fallsOn(b, "2027-02-28"), fallsOn(b, "2027-03-28"), fallsOn(b, "2027-03-31")]).toEqual([true, false, true]);
});
test("a yearly one on a leap day comes on the 28th until the next", () => {
  const b = bill({ next: "2028-02-29", every: "year" });
  expect(["2028-02-29", "2029-02-28", "2031-02-28"].map((d) => dueAfter(b, d))).toEqual(["2029-02-28", "2030-02-28", "2032-02-29"]);
});

test("paying puts it on the river once, and undo takes everything back", () => {
  const b = bill({ next: "2026-12-31" }), p = planner({ bills: [b] }), { now, undo } = payBill(p, b, "2026-12-30"), paid = applyAll(p, now);
  expect(paid.payments).toMatchObject([{ flowId: "bills", date: "2026-12-30", amount: 900, note: "Internet" }]);
  expect(paid.bills[0]).toMatchObject({ next: "2027-01-31", paidOn: "2026-12-30" });
  expect(applyAll(paid, now)).toEqual(paid);
  expect(applyAll(paid, undo)).toEqual(p);
  expect(applyAll(paid, unpayBill(paid.bills[0])).payments).toEqual([]);
});
test("a place with a monthly amount counts it already", () => {
  const net = flow({ id: "net", name: "Internet", monthly: [{ from: "2027-01", amount: 900 }] }), b = bill({ flowId: "net" }), p = planner({ flows: [net], bills: [b] });
  expect(applyAll(p, payBill(p, b, TODAY).now)).toMatchObject({ payments: [], flows: [net], bills: [{ next: "2027-02-20" }] });
});
test("what pays itself is booked for each day it was due, and only once", () => {
  const p = planner({ bills: [bill({ next: "2026-11-30", auto: true }), bill({ id: "me", next: "2027-01-02" })] }), now = autoBills(p, TODAY), then = applyAll(p, now);
  expect(then.payments.map((x) => x.date)).toEqual(["2026-11-30", "2026-12-30"]);
  expect(then.bills.map((b) => b.next)).toEqual(["2027-01-30", "2027-01-02"]);
  expect(applyAll(then, now)).toEqual(then);
  expect(autoBills(then, TODAY)).toEqual([]);
});
test("the line over Today comes a week before, until it was answered", () => {
  const b = bill({ next: "2027-01-27" }), of = (x: Partial<Bill>, today = TODAY) => soonBill({ bills: [{ ...b, ...x }] }, today)?.id;
  expect([of({}), of({}, "2027-01-19"), of({}, "2027-01-27"), of({ told: b.next }), of({ auto: true }), of({ auto: true, every: "year" })]).toEqual(["b", undefined, undefined, undefined, undefined, "b"]);
});
test("what is late is still to pay, with the ones after it", () => {
  expect(timesUntil(bill({ next: "2026-12-25" }), "2027-01-31")).toBe(2);
  expect(timesUntil(bill({ next: "2027-02-01" }), "2027-01-31")).toBe(0);
});

test.each<[string, string, number | null, string | null, Bill["every"]]>([
  ["Internet 900 on the 5th", "Internet", 900, "2027-02-05", "month"],
  ["insurance 9,800 12 April every year", "Insurance", 9800, "2027-04-12", "year"],
  ["website ₹1.1k yearly Jan 3rd", "Website", 1100, "2028-01-03", "year"],
  ["Rent 18000 on 20", "Rent", 18_000, TODAY, "month"],
  ["Flat 2 water 300 on the 31st", "Flat 2 water", 300, "2027-01-31", "month"],
  ["Sunday paper 200 tomorrow", "Sunday paper", 200, "2027-01-21", "month"],
  ["Market stall 500", "Market stall", 500, null, "month"],
  ["Club 700 29 feb yearly", "Club", 700, "2028-02-29", "year"],
  ["Club 700 31 feb", "Club", 700, null, "month"],
  ["Gym on the 5th", "Gym", null, "2027-02-05", "month"],
  ["900 on the 5th", "", 900, "2027-02-05", "month"],
])("“%s”", (text, name, amount, next, every) => expect(readBill(text, TODAY)).toEqual({ name, amount, next, every }));
test("the 31st waits for a month that has one", () => {
  expect(readBill("Phone 399 on the 31st", "2027-02-10").next).toBe("2027-03-31");
  expect(readBill("Phone 399 on the 5th", "2026-12-30").next).toBe("2027-01-05");
});
test("a name gives a colour and an icon", () => { expect(lookOf("Health insurance").icon).toBe("heart"); expect(lookOf("Milk").icon).toBe("repeat"); });

const filled = { name: " Internet ", tile: "slate", icon: "wifi", amount: 900, next: "2027-01-31", every: "month", auto: false } as const, none = { flows: [] };
test("a new bill begins on its first day", () => expect(billFrom(none, filled, TODAY, "n")).toMatchObject({ id: "n", name: "Internet", anchor: "2027-01-31", next: "2027-01-31", flowId: null, paidOn: null, told: null }));
test("another amount leaves the days alone, another day or rhythm begins anew", () => {
  const old = bill({ anchor: "2027-01-31", next: "2027-02-28", paidOn: "2027-01-31" }), of = (x: object) => billFrom(none, { ...filled, next: old.next, ...x }, "2027-02-02", "b", old);
  expect(of({ amount: 950 })).toMatchObject({ anchor: "2027-01-31", next: "2027-02-28", paidOn: "2027-01-31" });
  expect(of({ next: "2027-03-05" })).toMatchObject({ anchor: "2027-03-05", next: "2027-03-05", paidOn: null });
  expect(dueAfter(of({ every: "year" }), "2027-02-28")).toBe("2028-02-28");
});
test("what pays itself is not booked for a day that has passed", () => {
  const late = bill({ anchor: "2026-12-31", next: "2026-12-31" }), row = billFrom(none, { ...filled, next: late.next, auto: true }, TODAY, "b", late);
  expect(row).toMatchObject({ anchor: "2026-12-31", next: "2027-01-31" });
  expect(autoBills(planner({ bills: [row] }), TODAY)).toEqual([]);
  // One you pay yourself stays late until you say so.
  expect(billFrom(none, { ...filled, next: late.next }, TODAY, "b", late).next).toBe("2026-12-31");
  expect(billFrom(none, { ...filled, next: "2027-01-19" }, TODAY, "n").next).toBe("2027-02-19");
});
test("only a place with the same name and a monthly amount counts it", () => {
  const cafe = flow({ id: "cafe", name: "Internet cafe", monthly: [{ from: "2026-01", amount: 200 }] }), empty = flow({ id: "empty", name: "Internet" }), net = flow({ id: "net", name: "internet", monthly: [{ from: "2027-01", amount: 900 }] }), over = flow({ id: "over", name: "Phone", monthly: [{ from: "2026-01", amount: 399 }, { from: "2026-12", amount: 0 }] });
  const p = planner({ flows: [cafe, empty, net, over], payments: [payment({ flowId: "empty" })] });
  expect(countedAt(p, " Internet  ", TODAY)?.id).toBe("net");
  expect(countedAt(p, "Phone", TODAY)).toBeUndefined();
  expect(billFrom(p, filled, TODAY, "n").flowId).toBe("net");
  expect(billFrom({ flows: [cafe, empty] }, filled, TODAY, "n").flowId).toBeNull();
});
