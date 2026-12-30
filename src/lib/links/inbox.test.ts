import { describe, expect, it } from "vitest";

import { changeSchema } from "@/lib/planner/change-schema";
import { applyAll } from "@/lib/planner/changes";
import { follow, habit, interview, planner, TODAY } from "@/lib/planner/testing";

import { michiHabit } from "./habit";
import { fromClaude, fromTracker, readMichi, tickHabit } from "./inbox";

const sent = {
  sent: 42, replied: 9, follow: [{ who: "Paper Crane Labs", why: "Sent 9 days ago", on: TODAY }, { who: "Tin Kettle", on: "2027-01-22" }],
  interviews: [{ who: "Kumo Studio", round: "First call", date: "2027-01-21", time: "16:00", minutes: 30, sheet: "https://example.com/kumo" }],
};
const empty = { follows: [], interviews: [] };

describe("the job tracker", () => {
  const first = applyAll(planner(), fromTracker(empty, sent).changes);
  it("brings numbers, follow-ups and interviews that can be saved", () => {
    const { numbers, changes } = fromTracker(empty, sent);
    expect(numbers).toEqual({ sent: 42, replied: 9 });
    expect(changes.every((c) => changeSchema.safeParse(c).success)).toBe(true);
    expect(first.follows.map((f) => [f.who, f.why, f.on, f.done])).toEqual([["Paper Crane Labs", "Sent 9 days ago", TODAY, null], ["Tin Kettle", "", "2027-01-22", null]]);
    expect(first.interviews[0]).toMatchObject({ who: "Kumo Studio", date: "2027-01-21", min: 960, len: 30, sheet: "https://example.com/kumo", list: [], done: false });
  });
  it("sent again changes nothing", () => expect(fromTracker(first, sent).changes).toEqual([]));
  it("doesn’t undo what was ticked or put off here", () => {
    const [a, b] = first.follows, mine = { ...first, follows: [{ ...a, done: TODAY }, { ...b, on: "2027-01-25" }] };
    expect(fromTracker(mine, sent).changes).toEqual([]);
    const { changes } = fromTracker(mine, { ...sent, follow: [{ ...sent.follow[0], why: "Sent 10 days ago" }, sent.follow[1]] });
    expect(changes).toEqual([{ do: "follow", row: { ...a, why: "Sent 10 days ago", done: TODAY } }]);
  });
  it("takes back only its own open follow-ups", () => {
    const [a, b] = first.follows, mine = { ...first, follows: [{ ...a, done: TODAY }, b, follow({ id: "my-own" })] };
    expect(fromTracker(mine, { ...sent, follow: [] }).changes).toEqual([{ do: "remove", kind: "follow", id: b.id }]);
  });
  it("moves an interview, and keeps its checklist, its tick and its own link", () => {
    const [x] = first.interviews, own = { ...x, list: [{ t: "Water", k: true }], done: true, sheet: "https://example.com/mine", tile: "pink" as const }, moved = { ...sent, interviews: [{ ...sent.interviews[0], date: "2027-01-25" }] };
    expect(fromTracker({ ...first, interviews: [own] }, moved).changes).toEqual([{ do: "interview", row: { ...own, date: "2027-01-25" } }]);
    expect(fromTracker({ ...first, interviews: [own, interview({ id: "other" })] }, { ...sent, interviews: [] }).changes).toEqual([]);
  });
  it("knows two rounds with one company apart", () => {
    const { changes } = fromTracker(empty, { ...sent, interviews: [sent.interviews[0], { ...sent.interviews[0], round: "Round 2" }] });
    expect(new Set(changes.flatMap((c) => (c.do === "interview" ? [c.row.id] : []))).size).toBe(2);
  });
  it("puts a call after midnight at the end of the day before", () => expect(fromTracker(empty, { ...sent, interviews: [{ who: "Far away", date: "2027-02-01", time: "1:30 am" }] }).changes.at(-1)).toMatchObject({ row: { date: "2027-01-31", min: 90 } }));
  it("says which part is wrong", () => {
    const says = (x: object) => { try { fromTracker(empty, { ...sent, ...x }); } catch (e) { return (e as Error).message; } };
    expect(says({ sent: "42" })).toMatch(/^sent: /);
    expect(says({ follow: [{ who: "A", on: "2027-02-30" }] })).toBe("follow.0.on: Write a day like 2027-01-31.");
    expect(says({ interviews: [{ who: "A", date: TODAY, time: "25:00" }] })).toBe("interviews.0.time: Write a time like 16:30.");
    expect(says({ interviews: [{ who: "A", date: TODAY, time: "16:00", sheet: "javascript:alert(1)" }] })).toMatch(/^interviews\.0\.sheet: /);
    expect(() => fromTracker(empty, undefined)).toThrow();
  });
});

describe("Michi", () => {
  it("finds its habit by name, then by its sign", () => {
    const [walk, sign, kanji, japanese] = [habit({ id: "w", name: "Walk" }), habit({ id: "s", name: "Cards", icon: "あ" }), habit({ id: "k", name: "kanji a day" }), habit({ id: "j", name: "Japanese" })];
    expect([[walk, sign, kanji, japanese], [walk, japanese, sign], [walk, japanese], [walk]].map((x) => michiHabit(x)?.id)).toEqual(["k", "s", "j", undefined]);
  });
  it("ticks a day, never makes it less, and leaves a done one alone", () => {
    const h = habit({ type: "count", target: 10 });
    expect(tickHabit(h, undefined, TODAY)).toEqual([{ do: "log", habitId: "h", date: TODAY, amount: 10, done: true }]);
    expect(tickHabit(h, { amount: 4, done: false }, TODAY)).toMatchObject([{ amount: 10 }]);
    expect(tickHabit(h, { amount: 12, done: false }, TODAY)).toMatchObject([{ amount: 12 }]);
    expect(tickHabit(h, { amount: 10, done: true }, TODAY)).toEqual([]);
  });
  it("takes only a day that can be", () => {
    expect(readMichi({ date: TODAY, cards: 30 }, TODAY)).toBe(TODAY);
    for (const bad of [{}, { date: "today" }, { date: "2027-03-01" }, { date: "2020-01-01" }, null]) expect(() => readMichi(bad, TODAY)).toThrow();
  });
});

describe("Claude", () => {
  let n = 0;
  const add = (...add: object[]) => fromClaude({ add }, TODAY, () => `new-${n++}`);
  it("adds to-dos, events and wins that can be saved", () => {
    const rows = add({ todo: "Call the bank" }, { todo: "Pay rent", date: "2027-02-01", time: "9 am" }, { event: "Dinner", date: "2027-01-21", time: "20:00", minutes: 90 }, { event: "Trip", date: "2027-01-23" }, { win: "Shipped it" });
    expect(rows.every((c) => changeSchema.safeParse(c).success)).toBe(true);
    expect(rows.map((c) => ("title" in c.row ? [c.row.title, c.row.date, c.row.min] : [c.row.text, c.row.date]))).toEqual([["Call the bank", null, null], ["Pay rent", "2027-02-01", 540], ["Dinner", "2027-01-21", 1200], ["Trip", "2027-01-23", null], ["Shipped it", TODAY]]);
  });
  it("makes the same id from the same id, but never one that could be there already", () => {
    const [a, b, c] = [add({ todo: "A", id: "main" }), add({ todo: "B", id: "main" }), add({ win: "C", id: "main" })].map(([x]) => x.row.id);
    expect(a).toBe(b);
    expect(new Set([a, c, "main"]).size).toBe(3);
    expect(add({ todo: "A" })[0].row.id).not.toBe(add({ todo: "A" })[0].row.id);
  });
  it("can do nothing else", () => {
    for (const bad of [{}, { add: [] }, { add: [{ do: "remove", kind: "todo", id: "main" }] }, { add: [{ goal: "Rich" }] }, { add: [{ todo: "A", doneOn: TODAY }] }, { add: [{ todo: "A" }], remove: ["main"] }]) expect(() => fromClaude(bad, TODAY, () => "x"), JSON.stringify(bad)).toThrow();
    expect(() => add({ todo: "A", time: "9:00" })).toThrow("A time needs a date.");
    expect(() => add({ event: "Dinner", date: "tomorrow" })).toThrow("add.0.date: Write a day like 2027-01-31.");
  });
});
