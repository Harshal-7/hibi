import { describe, expect, it } from "vitest";

import { changeSchema } from "./change-schema";
import { applyAll } from "./changes";
import { byNowBefore, byDay, firstMonth, fixedFrom, fixedIn, fullness, monthOf, placeFor, readAmount, readSpend, restoreFlow, rupees, shortRupees } from "./money";
import { flow, payment, planner, TODAY } from "./testing";

const salary = flow({ id: "salary", name: "Salary", way: "in", monthly: [{ from: "2026-11", amount: 50_000 }, { from: "2027-01", amount: 60_000 }], sort: 0 });
const food = flow({ id: "food", name: "Food", sort: 1 }), travel = flow({ id: "travel", name: "Travel", sort: 2 }), rent = flow({ id: "rent", name: "Rent", monthly: [{ from: "2026-12", amount: 18_000 }], sort: 3 });
const p = planner({
  flows: [salary, food, travel, rent],
  payments: [
    payment({ id: "a", flowId: "food", date: "2026-12-05", amount: 400, note: "Coffee" }), payment({ id: "b", flowId: "food", date: "2026-12-28", amount: 900 }),
    payment({ id: "c", flowId: "food", date: "2027-01-03", amount: 250, note: "Vegetables" }), payment({ id: "d", flowId: "travel", date: "2027-01-19", amount: 120, note: "Train to Pune" }), payment({ id: "e", flowId: "food", date: "2027-01-19", amount: 80, note: "Coffee" }),
  ],
});

describe("rupees", () => {
  it("are grouped the Indian way", () => expect([rupees(900), rupees(18_000), rupees(120_000), rupees(12_345_678)]).toEqual(["₹900", "₹18,000", "₹1,20,000", "₹1,23,45,678"]));
  it("get short when they are long", () => expect([99_999, 120_000, 1_234_567, 10_000_000, 123_456_789].map(shortRupees)).toEqual(["₹99,999", "₹1.2\u00a0lakh", "₹12.3\u00a0lakh", "₹1\u00a0crore", "₹12.3\u00a0crore"]));
});

it("saves whatever fits in the line", () => {
  const { amount, note, date } = readSpend(`${"Lunch with everyone ".repeat(10).slice(0, 195)} 240`, p, TODAY);
  expect([amount, note.length > 120, changeSchema.safeParse({ do: "payment", row: payment({ amount: amount!, note, date }) }).success]).toEqual([240, true, true]);
});

describe("a month", () => {
  it("adds what repeats to what was logged", () => {
    const m = monthOf(p, TODAY, TODAY);
    expect(m.outs.map((s) => [s.flow.name, s.amount])).toEqual([["Rent", 18_000], ["Food", 330], ["Travel", 120]]);
    expect([m.got, m.gone, m.left]).toEqual([60_000, 18_450, 41_550]);
  });
  it("shares what is left between the days still to come, today with them", () => {
    expect(monthOf(p, TODAY, TODAY)).toMatchObject({ days: 12, aDay: 3462 });
    expect(monthOf(p, TODAY, "2027-01-31")).toMatchObject({ days: 1, aDay: 41_550 });
  });
  it("keeps what was true then", () => {
    const december = monthOf(p, "2026-12-01", TODAY), november = monthOf(p, "2026-11-15", TODAY);
    expect([december.got, december.gone, december.days, december.aDay]).toEqual([50_000, 19_300, 0, 0]);
    expect([november.got, november.outs.length]).toEqual([50_000, 0]);
  });
  it("says how much is missing", () => {
    const poor = { ...p, payments: [...p.payments, payment({ id: "z", flowId: "travel", amount: 50_000 })] };
    expect(monthOf(poor, TODAY, TODAY)).toMatchObject({ left: -8450, aDay: 0 });
  });
  it("starts with nothing", () => {
    expect(monthOf(planner(), TODAY, TODAY)).toMatchObject({ ins: [], outs: [], left: 0, aDay: 0 });
    expect(firstMonth(planner(), TODAY)).toBe("2027-01-01");
  });
  it("fills the river only as far as is usual, until something comes in", () => {
    const late = { flows: [{ ...salary, monthly: [] }, food], payments: [payment({ id: "x", flowId: "salary", date: "2026-12-01", amount: 50_000 }), payment({ id: "y", flowId: "food", date: TODAY, amount: 500 })] };
    expect(fullness(late, monthOf(late, TODAY, TODAY), TODAY)).toBe(0.01);
    expect(fullness({ ...late, payments: late.payments.slice(1) }, monthOf({ ...late, payments: late.payments.slice(1) }, TODAY, TODAY), TODAY)).toBe(0.25);
    expect(fullness(p, monthOf(p, TODAY, TODAY), TODAY)).toBe(1);
  });
  it("goes back to the first one there is", () => expect(firstMonth(p, TODAY)).toBe("2026-11-01"));
  it("compares with the same day of the month before", () => {
    expect(byNowBefore(p, food, TODAY)).toBe(400);
    expect(byNowBefore(p, food, "2027-01-31")).toBe(1300);
    expect(byNowBefore(p, rent, "2027-01-01")).toBe(18_000);
  });
});

describe("a monthly amount", () => {
  it("changes from a month on", () => {
    const monthly = fixedFrom(rent, "2027-02-01", 20_000);
    expect(monthly).toEqual([{ from: "2026-12", amount: 18_000 }, { from: "2027-02", amount: 20_000 }]);
    expect(["2026-11-01", "2027-01-01", "2027-02-01"].map((m) => fixedIn({ monthly }, m))).toEqual([0, 18_000, 20_000]);
  });
  it("is replaced within its month, and ends with nothing", () => {
    expect(fixedFrom(rent, "2026-12-01", 17_000)).toEqual([{ from: "2026-12", amount: 17_000 }]);
    expect(fixedFrom(rent, "2027-01-01", 18_000)).toEqual(rent.monthly);
    expect(fixedFrom(rent, "2026-12-01", 0)).toEqual([]);
    expect(fixedFrom(rent, "2027-01-01", 0)).toEqual([...rent.monthly, { from: "2027-01", amount: 0 }]);
  });
});

describe("the days of a month", () => {
  it("come newest first, and so do the things on a day", () => {
    expect(byDay(p, TODAY).map((d) => [d.day, d.spent, d.rows.map((r) => r.payment.id).join()])).toEqual([["2027-01-19", 200, "e,d"], ["2027-01-03", 250, "c"]]);
  });
  it("don't count what came in as spent", () => {
    const more = { ...p, payments: [payment({ flowId: "salary", date: TODAY, amount: 5000 })] };
    expect(byDay(more, TODAY)[0]).toMatchObject({ day: TODAY, spent: 0 });
  });
});

it("a deleted place comes back with all that was in it", () => {
  const gone = applyAll(p, [{ do: "remove", kind: "flow", id: "food" }]);
  expect([gone.flows.length, gone.payments.length]).toEqual([3, 1]);
  const back = applyAll(gone, restoreFlow(p, food));
  expect(back.flows).toEqual(p.flows);
  expect(monthOf(back, TODAY, TODAY)).toEqual(monthOf(p, TODAY, TODAY));
});

describe("where it goes", () => {
  it("is the place that is named", () => expect(placeFor("food for the party", p)?.id).toBe("food"));
  it("is where the same words went the last time", () => {
    expect(placeFor("coffee", p)?.id).toBe("food");
    expect(placeFor("the train home", p)?.id).toBe("travel");
    expect(placeFor("coffee", { ...p, payments: [...p.payments, payment({ id: "n", flowId: "travel", date: TODAY, note: "coffee" })] })?.id).toBe("travel");
  });
  it("is asked for when it is new", () => { expect(placeFor("a haircut", p)).toBeNull(); expect(placeFor("  ", p)).toBeNull(); });
  it("isn't found by words that say nothing", () => {
    const said = planner({ flows: p.flows, payments: [payment({ flowId: "food", note: "Rice for the week" })] });
    expect(["rice", "for you", "the bus"].map((x) => placeFor(x, said)?.id ?? null)).toEqual(["food", null, null]);
  });
});

describe("an amount", () => {
  it("is read as people write it", () => expect(["1,200", "₹1200", " 18k ", "1.2 lakh", "2 L", "99.50", "Rs. 40", "250 rs", "250/-", "1.5 crore", "2 cr"].map(readAmount)).toEqual([1200, 1200, 18_000, 120_000, 200_000, 100, 40, 250, 250, 15_000_000, 20_000_000]));
  it("is nothing when it isn't one", () => expect(["", "abc", "0", "-5", "12 34", "9999999999"].map(readAmount)).toEqual([null, null, null, null, null, null]));
});

describe("a line", () => {
  const say = (text: string) => { const { amount, note, date, flow } = readSpend(text, p, TODAY); return [amount, note, date, flow?.id ?? null]; };
  it("has an amount, and what it was", () => {
    expect(say("coffee 120")).toEqual([120, "Coffee", TODAY, "food"]);
    expect(say("₹1,200 dinner")).toEqual([1200, "Dinner", TODAY, null]);
    expect(say("120")).toEqual([120, "", TODAY, null]);
    expect(say("coffee")).toEqual([null, "Coffee", TODAY, "food"]);
  });
  it("can name the place", () => {
    expect(say("food 300")).toEqual([300, "", TODAY, "food"]);
    expect(say("rent 18k")).toEqual([18_000, "", TODAY, "rent"]);
    expect(say("mangoes for food 240")).toEqual([240, "Mangoes", TODAY, "food"]);
  });
  it("can have other numbers in it", () => {
    expect(say("2 coffees 240")).toEqual([240, "2 coffees", TODAY, null]);
    expect(say("2l milk 130")).toEqual([130, "2l milk", TODAY, null]);
    expect(say("₹90 for 3 bananas")).toEqual([90, "3 bananas", TODAY, null]);
    expect([say("food 1 200"), say("1 20 000 car"), say("food 1 200 5/1")].map((x) => x[0])).toEqual([1200, 120_000, 1200]);
    expect([say("bus 500 240"), say("2 coffees 240"), say("12 34 rice"), say("food 1 200 300")].map((x) => x[0])).toEqual([240, 240, 34, 300]);
    expect(say("7up 40")).toEqual([40, "7up", TODAY, null]);
    expect(say("2 coffees 240 food")).toEqual([240, "2 coffees", TODAY, "food"]);
    expect(say("food 120 5/1")).toEqual([120, "5/1", TODAY, "food"]);
    expect(say("dinner ₹900 for 4 people")).toEqual([900, "Dinner for 4 people", TODAY, null]);
  });
  it("can say rupees and large amounts in every way", () => {
    expect(["Rs.250 rice", "rice 250rs", "rice 250/-", "rice ₹ 250", "rice rs 250"].map((x) => say(x).slice(0, 2))).toEqual(Array(5).fill([250, "Rice"]));
    expect([say("a flat 1.5 crore")[0], say("2L for a car")[0], say("2l milk 60")[0]]).toEqual([15_000_000, 200_000, 60]);
  });
  it("isn't an amount after a minus", () => {
    expect(say("food -50")[0]).toBeNull();
    expect(say("coffee - 120")).toEqual([120, "Coffee", TODAY, "food"]);
  });
  it("can say another day, which is behind us", () => {
    expect(say("coffee 120 yesterday")).toEqual([120, "Coffee", "2027-01-19", "food"]);
    expect(say("coffee 90 on friday")).toEqual([90, "Coffee", "2027-01-15", "food"]);
    expect(say("wednesday coffee 90")).toEqual([90, "Coffee", TODAY, "food"]);
    expect(say("28 dec coffee 90")).toEqual([90, "Coffee", "2026-12-28", "food"]);
    expect(say("coffee 90 jan 15th")).toEqual([90, "Coffee", "2027-01-15", "food"]);
    // Never a day to come: the list of a month that isn't there yet can't be opened.
    expect(say("coffee 90 jan 25th")).toEqual([90, "Coffee", "2026-01-25", "food"]);
    expect(say("sunday roast 900")).toEqual([900, "Roast", "2027-01-17", null]);
    expect(say("coffee 120 2 days ago")).toEqual([120, "Coffee", "2027-01-18", "food"]);
    expect(say("a week ago coffee 120")).toEqual([120, "Coffee", "2027-01-13", "food"]);
    expect(say("coffee 120 fri")).toEqual([120, "Coffee", "2027-01-15", "food"]);
    expect(say("coffee on sat 120")).toEqual([120, "Coffee", "2027-01-16", "food"]);
  });
  it("leaves short names of days alone in the middle", () => {
    expect(say("sun cream 200")).toEqual([200, "Sun cream", TODAY, null]);
    expect([readSpend("coffee 90", p, TODAY, "2026-12-31").date, readSpend("coffee 90 today", p, TODAY, "2026-12-31").date]).toEqual(["2026-12-31", TODAY]);
  });
});
