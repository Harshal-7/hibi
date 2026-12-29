import { describe, expect, it } from "vitest";

import { backupOf, changesFromBackup, oldCopies } from "./backup";
import { applyAll } from "./changes";
import { event, goal, habit, logs, planner, TODAY, todo } from "./testing";

describe("backups", () => {
  const full = planner({
    goals: [goal({})], habits: [habit({ goalId: "g" })], events: [event({ goalId: "g", repeat: "week", days: [5] })], todos: [todo({ goalId: "g" })],
    logs: { h: logs(1, 2) }, seen: { [`e@${TODAY}`]: true }, days: { [TODAY]: { closed: true, mood: 0, line: "A line" } },
  });
  it("bring back every single thing", () => {
    const { startedOn, changes } = changesFromBackup(JSON.parse(JSON.stringify(backupOf(full))));
    expect(applyAll({ ...planner(), profile: { ...full.profile, name: "", words: {}, lastDownload: null } }, changes)).toEqual(full);
    expect(startedOn).toBe(full.profile.startedOn);
  });
  it("refuse a wrong or broken file", () => {
    expect(() => changesFromBackup({ planner: full })).toThrow();
    expect(() => changesFromBackup({ ...backupOf(full), planner: { ...full, todos: [{ id: "x" }] } })).toThrow();
  });
  it("keep the newest copies", () => {
    expect(oldCopies(["b/2027-01-10", "b/2026-12-27", "b/2027-01-03"], 2)).toEqual(["b/2026-12-27"]);
    expect(oldCopies(["b/2027-01-10"], 2)).toEqual([]);
  });
});
