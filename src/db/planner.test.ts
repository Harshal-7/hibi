import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { backupOf } from "@/lib/planner/backup";
import { applyAll, changeSchema } from "@/lib/planner/changes";
import { event, goal, habit, TODAY, todo } from "@/lib/planner/testing";
import type { Change } from "@/lib/planner/types";

import type { Db } from "./client";
import { loadPlanner, restorePlanner, saveChanges } from "./planner";
import { createTestDb } from "./test/test-db";

let db: Db, drop: () => Promise<void>;
beforeAll(async () => ({ db, drop } = await createTestDb()));
afterAll(() => drop());

describe("saving the planner", () => {
  it("starts on the day it is first opened, but never after 1 January 2027", async () => {
    expect((await loadPlanner(db, Date.parse("2026-12-30T10:00:00+05:30"))).profile.startedOn).toBe("2026-12-30");
    expect((await loadPlanner(db, Date.parse("2027-03-01T10:00:00+05:30"))).profile.startedOn).toBe("2026-12-30");
  });

  // The browser shows a change before it is saved, so both sides have to agree on what it does.
  const steps: Change[] = [
    { do: "goal", row: goal({ steps: [{ t: "One", k: false }], by: "2027-07-04" }) },
    { do: "todo", row: todo({ goalId: "g", date: TODAY, min: 990, repeat: "week", anchor: TODAY }) },
    { do: "todo", row: todo({ goalId: "g", date: TODAY, title: "Renamed", doneOn: TODAY, nextId: "n" }) },
    { do: "event", row: event({ goalId: "g", days: [5, 6], repeat: "week" }) },
    { do: "seen", eventId: "e", date: TODAY, on: true },
    { do: "habit", row: habit({ goalId: "g", on: [0, 2], sort: 1_800_000_000_000 }) },
    { do: "log", habitId: "h", date: TODAY, amount: 5, done: false },
    { do: "log", habitId: "h", date: TODAY, amount: 10, done: true },
    { do: "log", habitId: "h", date: "2027-01-19", amount: 3, done: true },
    { do: "log", habitId: "h", date: "2027-01-19", amount: 0, done: false },
    { do: "day", date: TODAY, closed: true, mood: 4, line: "Line" },
    { do: "profile", name: "Someone", word: { year: "2027", word: "Steady" } },
    { do: "profile", lastDownload: TODAY },
    { do: "remove", kind: "goal", id: "g" },
    { do: "remove", kind: "habit", id: "h" },
    { do: "remove", kind: "event", id: "e" },
  ];
  it("does the same as the browser, one change at a time, and twice is once", async () => {
    let here = await loadPlanner(db);
    for (const c of steps) {
      expect(changeSchema.safeParse(c).success).toBe(true);
      here = applyAll(here, [c]);
      await saveChanges(db, [c]);
      await saveChanges(db, [c]);
      expect(await loadPlanner(db)).toEqual({ ...here, logs: Object.fromEntries(Object.entries(here.logs).filter(([, v]) => Object.keys(v).length)) });
    }
  });
  it("saves a batch whole or not at all", async () => {
    const before = await loadPlanner(db), bad = { do: "todo", row: { ...todo({ id: "x" }), title: null } } as unknown as Change;
    await expect(saveChanges(db, [{ do: "todo", row: todo({ id: "y" }) }, bad])).rejects.toThrow();
    expect(await loadPlanner(db)).toEqual(before);
  });
  it("refuses what isn't a change", () => {
    for (const c of [{ do: "todo", row: { ...todo({}), date: "2027-02-30" } }, { do: "todo", row: { ...todo({}), title: " " } }, { do: "habit", row: { ...habit({}), on: [7] } }, { do: "drop" }, null]) expect(changeSchema.safeParse(c).success).toBe(false);
  });
});

describe("restoring a backup", () => {
  it("fills an empty planner, and never touches a full one", async () => {
    const other = await createTestDb();
    try {
      const from = await loadPlanner(other.db);
      const file = backupOf({ ...from, profile: { ...from.profile, name: "Asha", startedOn: "2026-12-20" }, habits: [habit({})], logs: { h: { [TODAY]: { amount: 1, done: true } } } });
      expect(await restorePlanner(other.db, file)).toBe(3);
      expect(await loadPlanner(other.db)).toEqual(file.planner);
      await expect(restorePlanner(other.db, file)).rejects.toThrow(/already has things/);
    } finally {
      await other.drop();
    }
  });
});
