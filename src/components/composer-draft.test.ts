import { describe, expect, it } from "vitest";

import { applyAll } from "@/lib/planner/changes";
import { event, goal, habit, logs, planner, TODAY, todo } from "@/lib/planner/testing";
import type { Change } from "@/lib/planner/types";

import { changesOf, draftOf, findRow, nudgeTarget, partsOf, restoreOf, type FormKind, type Prefill } from "./composer-draft";

const fill = (kind: FormKind, x: Prefill) => ({ ...draftOf(kind, TODAY, null), title: "Thing", ...x });
const save = (kind: FormKind, x: Prefill, p = planner()) => changesOf(fill(kind, x), p, TODAY, null, "new") as Change[];

describe("the add form", () => {
  it("says in words what it will save, and which part each word is", () => {
    const say = (kind: FormKind, x: Prefill) => partsOf(fill(kind, x), TODAY).map(({ part, text }) => `${part}: ${text}`);
    expect(say("habit", { on: [0, 1, 2, 3, 4], type: "count", target: 6000, unit: "steps", min: 450 })).toEqual(["often: Weekdays", "count: 6000 steps", "time: 7:30 am"]);
    expect(say("habit", { pattern: "times", times: 1, type: "mins", target: 60 })).toEqual(["often: Once a week", "count: 1 hour"]);
    expect(say("event", { date: "2027-01-22", min: 1020, len: 75 })).toEqual(["day: Fri, 22 Jan", "time: 5:00 pm to 6:15 pm"]);
    expect(say("event", { repeat: "week", weekdays: [5, 6] })).toEqual(["repeat: Every weekend", "time: All day"]);
    expect(say("event", { repeat: "week", weekdays: [0, 1, 2, 3, 4, 5] })).toEqual(["repeat: Every day but Sunday", "time: All day"]);
    expect(say("habit", { on: [0, 1, 3, 4, 5, 6] })).toEqual(["often: Every day but Wednesday"]);
    expect(say("todo", { repeat: "week" })).toEqual(["day: Today", "repeat: Every week"]);
    expect(say("todo", { when: "someday", min: 540, repeat: "week" })).toEqual(["day: Someday"]);
    expect(say("goal", { by: "2027-07-04", steps: [{ t: "a", k: false }, { t: " ", k: false }] })).toEqual(["by: By 4 July 2027", "steps: 1 step"]);
  });
  it("asks for what is missing", () => {
    expect(save("todo", { title: "  " })).toHaveProperty("error");
    expect(save("habit", { on: [] })).toHaveProperty("error");
  });
  it("repeats a weekly event on the weekday of its day, until others are picked", () => {
    const days = (x: Prefill) => save("event", { repeat: "week", ...x })[0];
    expect(partsOf(fill("event", { repeat: "week", date: "2027-01-22" }), TODAY)[0].text).toBe("Every Fri");
    expect(days({})).toMatchObject({ row: { days: [2] } });
    expect(days({ date: "2027-01-22" })).toMatchObject({ row: { date: "2027-01-22", days: [4] } });
    expect(days({ date: "2027-01-22", weekdays: [3, 0] })).toMatchObject({ row: { days: [0, 3] } });
    const old = { kind: "event", row: event({ date: TODAY }) } as const;
    expect(changesOf({ ...draftOf("event", TODAY, old), date: "2027-01-23", repeat: "week" }, planner(), TODAY, old, "x")).toMatchObject([{ row: { days: [5] } }]);
  });
  it("drops what another kind had chosen", () => {
    expect(save("event", { repeat: "month" })[0]).toMatchObject({ row: { repeat: "" } });
    expect(save("todo", { repeat: "year", when: "inbox", min: 600, main: true })[0]).toMatchObject({ row: { repeat: "", date: null, min: null, main: false } });
    expect(save("event", { birthday: true, min: 600 })[0]).toMatchObject({ row: { repeat: "year", min: null, tile: "pink", icon: "cake" } });
  });
  it("keeps one main thing a day", () => {
    const p = planner({ todos: [todo({ id: "old", date: TODAY, main: true }), todo({ id: "other", date: "2027-01-21", main: true })] });
    expect(applyAll(p, save("todo", { main: true }, p)).todos.map((t) => [t.id, t.main])).toEqual([["old", false], ["other", true], ["new", true]]);
  });
  it("changes only what was changed", () => {
    const p = planner({
      todos: [todo({ date: TODAY, repeat: "week", anchor: "2027-01-17", movedFrom: "2027-01-17", main: true })], events: [event({ repeat: "week", days: [5, 6] })],
      habits: [habit({ type: "count", target: 10, unit: "pages", startOn: "2027-01-05", sort: 3 })], goals: [goal({ by: "2027-07-04", note: "expected", steps: [{ t: "a", k: true }], sort: 2 })],
    });
    for (const [kind, id] of [["todo", "t"], ["event", "e"], ["habit", "h"], ["goal", "g"]] as const) {
      const old = findRow(p, kind, id)!;
      expect(applyAll(p, changesOf(draftOf(kind, TODAY, old), p, TODAY, old, "x") as Change[])).toEqual(p);
    }
  });
  it("starts a new repeat when the day changes", () => {
    const old = { kind: "todo", row: todo({ date: TODAY, repeat: "week", anchor: "2027-01-17", movedFrom: "2027-01-17" }) } as const;
    expect(changesOf({ ...draftOf("todo", TODAY, old), date: "2027-01-25" }, planner(), TODAY, old, "x")).toMatchObject([{ row: { anchor: "2027-01-25", movedFrom: null } }]);
  });
  it("brings back a deleted thing with everything on it", () => {
    const p = planner({ goals: [goal({})], habits: [habit({ goalId: "g" })], logs: { h: logs(1, 2) }, events: [event({ goalId: "g" })], seen: { [`e@${TODAY}`]: true }, todos: [todo({ goalId: "g" })] });
    for (const [kind, id] of [["goal", "g"], ["habit", "h"], ["event", "e"], ["todo", "t"]] as const) expect(applyAll(applyAll(p, [{ do: "remove", kind, id }]), restoreOf(p, findRow(p, kind, id)!))).toEqual(p);
  });
  it("steps targets by one, then by five", () => {
    expect([1, 7, 11, 12, 30].map((n) => nudgeTarget(n, true))).toEqual([2, 8, 12, 15, 35]);
    expect([1, 8, 12, 15, 30].map((n) => nudgeTarget(n, false))).toEqual([1, 7, 11, 12, 25]);
  });
});
