import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { backupOf } from "@/lib/planner/backup";
import { changeSchema } from "@/lib/planner/change-schema";
import { applyAll } from "@/lib/planner/changes";
import { bill, event, flow, follow, goal, habit, interview, payment, pin, planner, rare, target, TODAY, todo, win } from "@/lib/planner/testing";
import type { Change } from "@/lib/planner/types";

import type { Db } from "./client";
import { dropLoosePhotos, loadPhoto, photoFiles, savePhoto, saveSmall } from "./photos";
import { isEmpty, loadPlanner, restorePlanner, saveChanges } from "./planner";
import { profile } from "./schema";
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
    { do: "look", scene: "fort", light: "night", layout: "top", letters: "round" },
    { do: "look", layout: "around" },
    { do: "habit", row: habit({ id: "h2", sort: 1_800_000_000_001 }) },
    { do: "order", habits: ["h2", "h"] },
    { do: "shown", habits: ["h2", "gone"] },
    { do: "night", date: TODAY, bed: -20, up: null },
    { do: "night", date: TODAY, bed: -20, up: 410 },
    { do: "night", date: "2027-01-19", bed: 30, up: 400 },
    { do: "night", date: "2027-01-19", bed: null, up: null },
    { do: "walk", habitId: "h", km: 2.5 },
    { do: "walk", habitId: "h", km: 4, from: TODAY },
    { do: "rare", row: rare({ every: null, sort: 1_800_000_000_001 }) },
    { do: "rare", row: rare({ id: "r2", every: 90, plant: 3 }) },
    { do: "did", rareId: "r", date: "2027-01-03", on: true },
    { do: "did", rareId: "r", date: TODAY, on: true },
    { do: "did", rareId: "r", date: "2027-01-10", on: true },
    { do: "did", rareId: "r", date: "2027-01-10", on: false },
    { do: "did", rareId: "r2", date: TODAY, on: true },
    { do: "flow", row: flow({ monthly: [{ from: "2027-01", amount: 18_000 }] }) },
    { do: "flow", row: flow({ id: "f2", way: "in", sort: 1 }) },
    { do: "payment", row: payment({ note: "Lunch" }) },
    { do: "payment", row: payment({ amount: 250, note: "" }) },
    { do: "payment", row: payment({ id: "m2", flowId: "f2" }) },
    { do: "pin", row: pin({ goalId: "g", sort: 5 }) },
    { do: "pin", row: pin({ id: "p2", kind: "photo", picture: "photo-1", x: -40, turn: -4 }) },
    { do: "follow", row: follow({}) },
    { do: "follow", row: follow({ id: "fu2", done: TODAY }) },
    { do: "interview", row: interview({ list: [{ t: "Water", k: false }], sheet: "https://example.com/prep" }) },
    { do: "interview", row: interview({ done: true }) },
    { do: "interview", row: interview({ id: "i2" }) },
    { do: "win", row: win({}) },
    { do: "win", row: win({ id: "w2", date: "2027-01-02" }) },
    { do: "bill", row: bill({}) },
    { do: "bill", row: bill({ id: "b2", every: "year", auto: true, flowId: "f", paidOn: TODAY, told: "2027-02-20" }) },
    { do: "target", row: target({ by: "2027-08-01" }) },
    { do: "target", row: target({ id: "s2", has: 500 }) },
    { do: "money", savings: 290_000 },
    { do: "money", normal: 24_000, leftOut: ["m"], asked: "2026-12" },
    { do: "limit", flowId: "f", amount: 9000 },
    { do: "limit", flowId: "f2", amount: 100 },
    { do: "limit", flowId: "f2", amount: null },
    { do: "remind", morning: { on: false, at: 480 } },
    { do: "remove", kind: "goal", id: "g" },
    { do: "remove", kind: "follow", id: "fu2" },
    { do: "remove", kind: "interview", id: "i2" },
    { do: "remove", kind: "win", id: "w2" },
    { do: "remove", kind: "bill", id: "b2" },
    { do: "remove", kind: "target", id: "s2" },
    { do: "remove", kind: "rare", id: "r2" },
    { do: "remove", kind: "payment", id: "m" },
    { do: "remove", kind: "flow", id: "f2" },
    { do: "remove", kind: "pin", id: "p2" },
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
  it("gives a planner from before there was a choice the first look and the first three habits", async () => {
    const { look: _, shown: __, walk: ___, ...old } = (await loadPlanner(db)).profile;
    await db.update(profile).set({ data: old });
    expect((await loadPlanner(db)).profile).toEqual({ ...old, look: { scene: "road", light: "clock", layout: "around", letters: "clean" }, shown: null, walk: null });
  });
  it("saves a batch whole or not at all", async () => {
    const before = await loadPlanner(db), bad = { do: "todo", row: { ...todo({ id: "x" }), title: null } } as unknown as Change;
    await expect(saveChanges(db, [{ do: "todo", row: todo({ id: "y" }) }, bad])).rejects.toThrow();
    expect(await loadPlanner(db)).toEqual(before);
  });
  it("refuses what isn't a change", () => {
    for (const c of [{ do: "todo", row: { ...todo({}), date: "2027-02-30" } }, { do: "todo", row: { ...todo({}), title: " " } }, { do: "habit", row: { ...habit({}), on: [7] } }, { do: "look", scene: "moon" }, { do: "look", light: "noon" }, { do: "drop" }, null]) expect(changeSchema.safeParse(c).success).toBe(false);
  });
});

describe("photos of the board", () => {
  it("stay while a pin shows them, and in the first week", async () => {
    const data = Buffer.from("x"), type = "image/webp", ids = async () => (await photoFiles(db)).map((x) => x.id).sort();
    for (const id of ["shown", "loose", "loose"]) await savePhoto(db, { id, type, data });
    await saveChanges(db, [{ do: "pin", row: pin({ id: "p3", kind: "photo", picture: "shown" }) }]);
    await dropLoosePhotos(db);
    expect(await ids()).toEqual(["loose", "shown"]);
    await dropLoosePhotos(db, Date.now() + 8 * 864e5);
    expect(await ids()).toEqual(["shown"]);
  });
  it("have a small copy, or stand in for it themselves", async () => {
    const [whole, small] = [Buffer.from("whole"), Buffer.from("small")];
    await savePhoto(db, { id: "two", type: "image/webp", data: whole });
    expect((await loadPhoto(db, "two", true))?.data).toEqual(whole);
    await saveSmall(db, "two", small);
    await saveSmall(db, "none", small);
    expect([(await loadPhoto(db, "two", true))?.data, (await loadPhoto(db, "two"))?.data, await loadPhoto(db, "none", true)]).toEqual([small, whole, undefined]);
  });
});

it("keeps the order of things that are saved together", async () => {
  const ids = ["z9", "a1", "m5", "b2", "y8", "c3"];
  await saveChanges(db, ids.map((id): Change => ({ do: "todo", row: todo({ id, title: id }) })));
  expect((await loadPlanner(db)).todos.map((t) => t.id).filter((id) => ids.includes(id))).toEqual(ids);
});

describe("restoring a backup", () => {
  it("takes the photos that lie beside a weekly copy, or nothing at all", async () => {
    const other = await createTestDb(), photo = Buffer.from("RIFF0000WEBPVP8 ");
    try {
      const file = { ...backupOf(planner({ profile: (await loadPlanner(other.db)).profile, pins: [pin({ kind: "photo", picture: "a-1x1" })] })), apart: ["a-1x1", "b-1x1"] };
      await expect(restorePlanner(other.db, file, (id) => (id === "a-1x1" ? photo : null))).rejects.toThrow(/1 of 2 photos/);
      expect(isEmpty(await loadPlanner(other.db))).toBe(true);
      await restorePlanner(other.db, file, () => photo);
      expect((await photoFiles(other.db)).map((x) => x.id).sort()).toEqual(["a-1x1", "b-1x1"]);
    } finally {
      await other.drop();
    }
  });
  it("fills an empty planner, and never touches a full one", async () => {
    const other = await createTestDb();
    try {
      const from = await loadPlanner(other.db);
      const file = backupOf({ ...from, profile: { ...from.profile, name: "Asha", startedOn: "2026-12-20", look: { scene: "train", light: "morning", layout: "top", letters: "round" }, shown: ["h"] }, habits: [habit({})], logs: { h: { [TODAY]: { amount: 1, done: true } } } }, [{ id: "a", type: "image/webp", data: Buffer.from("RIFF0000WEBPhibi").toString("base64") }]);
      expect(await restorePlanner(other.db, file)).toBe(7);
      expect(await loadPlanner(other.db)).toEqual(file.planner);
      expect(await photoFiles(other.db)).toEqual(file.photos);
      await expect(restorePlanner(other.db, file)).rejects.toThrow(/already has things/);
      expect([planner(), planner({ nights: { [TODAY]: { bed: 0, up: 400 } } })].map(isEmpty)).toEqual([true, false]);
    } finally {
      await other.drop();
    }
  });
});
