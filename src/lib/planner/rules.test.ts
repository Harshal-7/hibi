import { describe, expect, it } from "vitest";

import { addDays } from "@/lib/day";

import { applyAll } from "./changes";
import { birthdays, bumpHabit, closeDay, dayStreak, daysText, due, falls, fromText, goalFacts, habitRun, habitsOnToday, habitState, inList, nextRepeat, partOf, patternText, stepOf, stopAt, stopsOf, thingsOn, todayList, toggleItem, toggleTodo } from "./rules";
import { event, flow, goal, habit, logs, pin, planner, rare, TODAY, todo } from "./testing";

const ids = (() => { let n = 0; return () => `new${++n}`; })();
const range = (a: number, b: number, but: number[] = []) => Array.from({ length: b - a + 1 }, (_, i) => a + i).filter((x) => !but.includes(x));

describe("streaks", () => {
  it("forgives one missed day a week, not two", () => {
    const h = habit({}), p = planner({ habits: [h], logs: { h: logs(...range(1, 19, [12, 14])) } });
    expect(habitState(p, h, "2027-01-12", TODAY)).toBe("free");
    expect(habitState(p, h, "2027-01-14", TODAY)).toBe("miss");
    expect(habitRun(p, h, TODAY)).toBe(5); // 15 to 19
  });
  it("goes on over a free miss and counts today once it is done", () => {
    const h = habit({}), before = planner({ habits: [h], logs: { h: logs(...range(1, 19, [12])) } });
    expect(habitRun(before, h, TODAY)).toBe(18);
    expect(habitRun({ ...before, logs: { h: logs(...range(1, 20, [12])) } }, h, TODAY)).toBe(19);
  });
  it("only counts the habit's own days", () => {
    const h = habit({ on: [0, 1, 2, 3, 4] }), p = planner({ habits: [h], logs: { h: logs(1, 4, 5, 6, 7, 8, 11, 12, 13, 14, 15, 18, 19) } });
    expect(habitState(p, h, "2027-01-16", TODAY)).toBe("off");
    expect(habitRun(p, h, TODAY)).toBe(13);
  });
  it("never counts days before the habit began as missed", () => {
    const h = habit({ startOn: "2027-01-18" }), p = planner({ habits: [h], logs: { h: logs(18, 19) } });
    expect(habitState(p, h, "2027-01-10", TODAY)).toBe("off");
    expect(habitRun(p, h, TODAY)).toBe(2);
    // filling in an earlier day pulls the start back
    expect(habitRun({ ...p, logs: { h: logs(17, 18, 19) } }, h, TODAY)).toBe(3);
  });
  it("counts full weeks for a times-a-week habit", () => {
    const h = habit({ pattern: "times", times: 3 }), p = planner({ habits: [h], logs: { h: logs(4, 6, 8, 11, 13, 16, 18) } });
    expect(habitRun(p, h, TODAY)).toBe(2);
    expect(habitRun({ ...p, logs: { h: logs(4, 6, 8, 11, 13, 16, 18, 19, 20) } }, h, TODAY)).toBe(3);
    expect(due(planner({ habits: [h], logs: { h: logs(18, 19, 20) } }), h, "2027-01-21")).toBe(false);
  });
  it("uses the same rule for closed days", () => {
    const closed = (...ns: number[]) => Object.fromEntries(ns.map((n) => [`2027-01-${String(n).padStart(2, "0")}`, { closed: true, mood: null, line: "" }]));
    expect(dayStreak(planner({ days: closed(...range(1, 19)) }), TODAY)).toBe(19);
    expect(dayStreak(planner({ days: closed(...range(1, 19, [18, 19])) }), TODAY)).toBe(0);
    expect(dayStreak(planner(), TODAY)).toBe(0);
  });
  it("keeps days done when the target changes later", () => {
    const h = habit({ type: "count", target: 10 }), p = planner({ habits: [h] });
    const after = applyAll(p, [bumpHabit(p, h, TODAY, 10), { do: "habit", row: { ...h, target: 50 } }]);
    expect(habitState(after, after.habits[0], TODAY, TODAY)).toBe("on");
  });
  it("reaches every target in nine taps at most, with round numbers", () => {
    expect([1, 10, 30, 60, 150, 2000, 10_000].map(stepOf)).toEqual([1, 5, 10, 20, 50, 500, 2000]);
    expect(Math.max(...range(1, 20_000).map((n) => Math.ceil(n / stepOf(n))))).toBe(9);
  });
});

describe("the days in words", () => {
  const week = [0, 1, 2, 3, 4, 5, 6];
  it("names the day that is missing of six, whichever it is and in whatever order they were picked", () => {
    expect(week.map((off) => daysText(week.filter((d) => d !== off).reverse()))).toEqual(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((name) => `Every day but ${name}`));
    expect(patternText(habit({ on: [0, 1, 2, 3, 4, 5] }))).toBe("Every day but Sunday");
  });
  it("says the rest as before", () => {
    expect([week, [0, 1, 2, 3, 4], [6, 5], [0, 1, 2, 3, 5], [3, 0], [2], []].map(daysText)).toEqual(["Every day", "Weekdays", "Weekends", "Mon, Tue, Wed, Thu, Sat", "Mon, Thu", "Wed", ""]);
    expect(patternText(habit({ pattern: "times", on: [0, 1, 2, 3, 4, 5] }))).toBe("3 times a week");
  });
});

describe("to-dos", () => {
  it("carries undone ones into today by themselves", () => {
    const t = todo({ date: "2027-01-18" }), p = planner({ todos: [t] });
    expect(inList(p, "today", TODAY)).toHaveLength(1);
    expect(fromText(t, TODAY)).toBe("From Monday");
    expect(thingsOn(p, "2027-01-18", TODAY)).toHaveLength(1);
    expect(thingsOn(p, "2027-01-19", TODAY)).toHaveLength(0);
    const done = applyAll(p, toggleTodo(p, t, TODAY, ids));
    expect(done.todos[0]).toMatchObject({ doneOn: TODAY, date: TODAY, movedFrom: "2027-01-18" });
  });
  it("keeps a ticked one in its list until the day is over", () => {
    const t = todo({ date: null, list: "inbox" }), done = applyAll(planner({ todos: [t] }), toggleTodo(planner({ todos: [t] }), t, TODAY, ids));
    expect(inList(done, "inbox", TODAY)).toHaveLength(1);
    expect(inList(done, "inbox", addDays(TODAY, 1))).toHaveLength(0);
  });
  it("makes the next repeat, and takes it back when unticked", () => {
    const t = todo({ date: "2027-01-24", anchor: "2027-01-24", repeat: "week" }), p = planner({ todos: [t] });
    const done = applyAll(p, toggleTodo(p, t, TODAY, ids));
    expect(done.todos.map((x) => [x.date, x.doneOn])).toEqual([["2027-01-24", TODAY], ["2027-01-31", null]]);
    expect(applyAll(done, toggleTodo(done, done.todos[0], TODAY, ids)).todos).toEqual([t]);
  });
  it("keeps its weekday after being carried over", () => {
    const t = todo({ date: "2027-01-20", anchor: "2027-01-17", repeat: "week", movedFrom: "2027-01-17" });
    expect(nextRepeat(t, TODAY)).toBe("2027-01-24");
  });
  it("repeats monthly from the 31st without drifting", () => {
    const t = { repeat: "month", anchor: "2027-01-31", date: "2027-02-28" } as const;
    expect(nextRepeat(t, "2027-01-31")).toBe("2027-02-28");
    expect(nextRepeat(t, "2027-02-28")).toBe("2027-03-31");
  });
  it("skips the ones long gone", () => expect(nextRepeat({ repeat: "day", anchor: "2027-01-01", date: "2027-01-01" }, TODAY)).toBe("2027-01-21"));
});

describe("events", () => {
  it("falls on its weekdays from its first day", () => {
    const e = event({ date: "2027-01-02", repeat: "week", days: [5, 6] });
    expect(["2026-12-27", "2027-01-02", "2027-01-03", "2027-01-04", "2027-12-26"].map((d) => falls(e, d))).toEqual([false, true, true, false, true]);
  });
  it("counts down to the next birthday, over New Year and leap days", () => {
    const p = planner({ events: [event({ id: "a", date: "1995-01-19", repeat: "year", birthday: true }), event({ id: "b", date: "1996-02-29", repeat: "year", birthday: true })] });
    expect(birthdays(p, TODAY).map((b) => [b.event.id, b.next, b.in])).toEqual([["b", "2027-02-28", 39], ["a", "2028-01-19", 364]]);
    expect(falls(p.events[1], "2027-02-28")).toBe(true);
  });
});

describe("a day", () => {
  const p = planner({
    todos: [todo({ id: "a", title: "Main", date: TODAY, main: true }), todo({ id: "b", date: TODAY }), todo({ id: "z", date: "2027-01-21", main: true })],
    habits: [habit({ min: 450 })], events: [event({ min: 840 }), event({ id: "hol", title: "Holiday" })],
  });
  it("lists what can be ticked, in order, ending with closing the day", () => {
    expect(todayList(p, TODAY, TODAY).map((x) => x.id)).toEqual(["h", "e", "a", "b", "close"]);
    expect(todayList(p, "2027-01-21", TODAY).some((x) => x.id === "close")).toBe(false);
  });
  it("ticks every kind and back", () => {
    for (const x of todayList(p, TODAY, TODAY)) {
      const on = applyAll(p, toggleItem(p, x, TODAY, TODAY, ids)), y = todayList(on, TODAY, TODAY).find((i) => i.id === x.id)!;
      expect(y.done).toBe(true);
      expect(todayList(applyAll(on, toggleItem(on, y, TODAY, TODAY, ids)), TODAY, TODAY).find((i) => i.id === x.id)!.done).toBe(false);
    }
  });
  it("closes: moves or drops to-dos, keeps one main thing, hides habits nobody did", () => {
    const { changes, moved } = closeDay(p, TODAY, TODAY, new Set(["b"]), 3, "Good one"), after = applyAll(p, changes);
    expect(moved).toBe(1);
    expect(after.todos.map((t) => [t.id, t.date, t.main])).toEqual([["a", "2027-01-21", false], ["z", "2027-01-21", true]]);
    expect(after.days[TODAY]).toEqual({ closed: true, mood: 3, line: "Good one" });
    expect(todayList(after, TODAY, TODAY).map((x) => x.id)).toEqual(["close"]);
  });
  it("closes a past day into today, never into the past", () => {
    const q = planner({ todos: [todo({ date: "2027-01-15" })] });
    expect(applyAll(q, closeDay(q, "2027-01-15", TODAY, new Set(), null, "").changes).todos[0]).toMatchObject({ date: TODAY, movedFrom: "2027-01-15" });
  });
  it("shows a to-do added after closing", () => {
    const closed = applyAll(p, [...closeDay(p, TODAY, TODAY, new Set(), null, "").changes, { do: "todo", row: todo({ id: "late", date: TODAY }) }]);
    expect(todayList(closed, TODAY, TODAY).map((x) => x.id)).toEqual(["late", "close"]);
  });
});

it("frees everything linked when a goal goes", () => {
  const p = planner({ goals: [goal({})], todos: [todo({ goalId: "g" })], habits: [habit({ goalId: "g" })], events: [event({ goalId: "g" })] });
  const after = applyAll(p, [{ do: "remove", kind: "goal", id: "g" }]);
  expect([after.todos[0].goalId, after.habits[0].goalId, after.events[0].goalId, after.goals.length]).toEqual([null, null, null, 0]);
});
it("says how a goal is going this week", () => {
  const g = goal({ by: "2027-07-04", steps: [{ t: "a", k: true }, { t: "b", k: false }] });
  const p = planner({ goals: [g], habits: [habit({ goalId: "g" })], logs: { h: logs(17, 18, 19) }, todos: [todo({ goalId: "g", date: TODAY, doneOn: "2027-01-18" }), todo({ id: "u", goalId: "g", date: TODAY }), todo({ id: "v", goalId: "g" })] });
  expect(goalFacts(p, g, TODAY)).toMatchObject({ days: 165, done: 1, total: 2, progress: 0.5, todosDone: 1, todosOpen: 1, habits: [{ days: 2 }] });
});

describe("times after midnight", () => {
  it("are the end of the day, which goes on until 4 am", () => {
    const day = todayList(planner({ habits: [habit({ id: "late", min: 30 }), habit({ id: "early", min: 300 })], todos: [todo({ id: "ten", date: TODAY, min: 1320 })] }), TODAY, TODAY);
    expect(day.map((x) => x.id)).toEqual(["early", "ten", "close", "late"]);
    expect(day.map((x) => partOf(x.min))).toEqual([0, 2, 2, 2]);
    expect([1330, 1440 + 20].map((minute) => stopAt(day.filter((x) => x.id !== "close"), minute)?.id)).toEqual(["ten", "late"]);
  });
});

describe("the day as a route", () => {
  const at = (id: string, min: number | null, more = {}) => todo({ id, title: id, date: TODAY, min, ...more });
  const stops = (...todos: ReturnType<typeof todo>[]) => stopsOf(todayList(planner({ todos }), TODAY, TODAY)), ids = (xs: { id: string }[]) => xs.map((x) => x.id);
  it("goes by the clock, then what has no time, then closes", () => {
    expect(ids(stops(at("any", null), at("main", null, { main: true }), at("four", 960), at("nine", 540)))).toEqual(["nine", "four", "main", "any", "close"]);
  });
  it("stops at what is going on, then at what comes next", () => {
    const day = stopsOf(todayList(planner({ events: [event({ id: "class", date: TODAY, min: 660, len: 90 })], todos: [at("call", 690), at("four", 960)] }), TODAY, TODAY));
    expect([600, 670, 700, 730, 760].map((m) => stopAt(day, m)?.id)).toEqual(["class", "class", "call", "class", "four"]);
  });
  it("passes by what is over, and comes back to it when nothing else is left", () => {
    const day = stops(at("nine", 540));
    expect([1000, 1400].map((m) => stopAt(day, m)?.id)).toEqual(["close", "close"]);
    expect(stopAt(day.map((x) => ({ ...x, done: x.id === "close" })), 1000)?.id).toBe("nine");
    expect(stopAt(day.map((x) => ({ ...x, done: true })), 1000)).toBeUndefined();
  });
});

describe("the habits card on Today", () => {
  const p = planner({ habits: ["a", "b", "c", "d"].map((id, sort) => habit({ id, sort })) }), shown = (x: typeof p) => habitsOnToday(x).map((h) => h.id).join("");
  it("shows the first three until someone chooses", () => {
    expect(shown(p)).toBe("abc");
    expect(shown(applyAll(p, [{ do: "shown", habits: ["d", "a"] }]))).toBe("ad");
    expect(shown(applyAll(p, [{ do: "shown", habits: [] }]))).toBe("");
  });
  it("follows a new order, and forgets a habit that is gone", () => {
    const moved = applyAll(p, [{ do: "order", habits: ["d", "c", "b", "a"] }]);
    expect(moved.habits.map((h) => `${h.id}${h.sort}`)).toEqual(["d0", "c1", "b2", "a3"]);
    expect(shown(moved)).toBe("dcb");
    expect(shown(applyAll(moved, [{ do: "shown", habits: ["a", "c"] }, { do: "remove", kind: "habit", id: "c" }]))).toBe("a");
  });
});

it("puts back what was removed in its old place", () => {
  const next = { id: "2", sort: 1 }, p = planner({ habits: [habit({}), habit(next)], goals: [goal({}), goal(next)], rares: [rare({}), rare(next)], flows: [flow({}), flow(next)], pins: [pin({}), pin(next)] });
  for (const c of [{ do: "habit", row: p.habits[0] }, { do: "goal", row: p.goals[0] }, { do: "rare", row: p.rares[0] }, { do: "flow", row: p.flows[0] }, { do: "pin", row: p.pins[0] }] as const)
    expect(applyAll(p, [{ do: "remove", kind: c.do, id: c.row.id }, c])).toEqual(p);
});
