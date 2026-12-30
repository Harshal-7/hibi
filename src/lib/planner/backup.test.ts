import { describe, expect, it } from "vitest";

import { backupOf, changesFromBackup, oldCopies, oldPhotos } from "./backup";
import { copyText } from "./backup-text";
import { applyAll } from "./changes";
import { bill, event, flow, follow, goal, habit, interview, logs, payment, pin, planner, rare, target, TODAY, todo, win } from "./testing";

describe("backups", () => {
  const full = planner({
    profile: { ...planner().profile, look: { scene: "fort", light: "night", layout: "route", letters: "round" }, shown: ["h"], walk: { habitId: "h", km: 2.5, before: [{ to: "2027-01-10", km: 3 }] }, money: { savings: 5000, normal: null, leftOut: ["m"], asked: "2026-12" }, limits: { f: 900 }, remind: { ...planner().profile.remind, bills: { on: false, at: 540 } } },
    goals: [goal({})], habits: [habit({ goalId: "g" })], events: [event({ goalId: "g", repeat: "week", days: [5] })], todos: [todo({ goalId: "g" })],
    logs: { h: logs(1, 2) }, seen: { [`e@${TODAY}`]: true }, days: { [TODAY]: { closed: true, mood: 0, line: "A line" } },
    nights: { [TODAY]: { bed: -20, up: 410 } }, rares: [rare({})], did: { r: [TODAY, "2027-01-02"] }, flows: [flow({ monthly: [{ from: "2027-01", amount: 900 }] })], payments: [payment({})], pins: [pin({ goalId: "g" })],
    follows: [follow({ done: TODAY })], interviews: [interview({ list: [{ t: "Water", k: true }] })], wins: [win({})], bills: [bill({ flowId: "f", paidOn: TODAY })], targets: [target({ has: 5 })],
  });
  const photos = [{ id: "a", type: "image/webp", data: "aGliaQ==" }];
  it("bring back every single thing", () => {
    const { startedOn, changes, photos: pictures } = changesFromBackup(JSON.parse(JSON.stringify(backupOf(full, photos))));
    expect(applyAll({ ...planner(), profile: { ...planner().profile, startedOn: full.profile.startedOn } }, changes)).toEqual(full);
    expect(startedOn).toBe(full.profile.startedOn);
    expect(pictures).toEqual(photos);
  });
  it("still read files from before there was a look to choose, or a board and the rest", () => {
    const { look: _, shown: __, walk: ___, money: _8, limits: _9, remind: _10, ...old } = full.profile, { nights: _1, rares: _2, did: _3, flows: _4, payments: _5, pins: _6, follows: _11, interviews: _12, wins: _13, bills: _14, targets: _15, invites: _16, links: _17, ...before } = full, { photos: _7, ...file } = backupOf(full);
    const back = changesFromBackup({ ...file, planner: { ...before, profile: old } });
    expect(applyAll(planner(), back.changes)).toEqual({ ...planner(), ...before, profile: planner().profile });
    expect(back.photos).toEqual([]);
  });
  it("still read files with a picture there no longer is", () => {
    const { changes } = changesFromBackup({ ...backupOf(full), planner: { ...full, profile: { ...full.profile, look: { scene: "moon", layout: "top", letters: "book" } } } });
    expect(applyAll(planner(), changes).profile.look).toEqual({ scene: "road", light: "clock", layout: "top", letters: "book" });
  });
  it("refuse a wrong or broken file", () => {
    expect(() => changesFromBackup({ planner: full })).toThrow();
    expect(() => changesFromBackup({ ...backupOf(full), planner: { ...full, todos: [{ id: "x" }] } })).toThrow();
  });
  it("say which photos lie beside them", () => {
    expect(changesFromBackup({ ...backupOf(full), apart: ["a-10x20"] }).apart).toEqual(["a-10x20"]);
    // It becomes a file name.
    expect(() => changesFromBackup({ ...backupOf(full), apart: ["../secret"] })).toThrow();
  });
  it("keep a photo as long as the board or a copy needs it", () => expect(oldPhotos(["a", "b", "c", "d"], ["a"], [{ apart: ["b"] }, {}, { apart: ["b", "c"] }])).toEqual(["d"]));
  it("say when the last one was, and that one was missed", () => {
    expect(copyText(undefined, TODAY, "2027-01-15")).toEqual({ text: "Made every Sunday. The first one will show here.", missed: false });
    expect(copyText(undefined, TODAY, "2027-01-04")).toEqual({ text: "None was made yet. One was missed.", missed: true });
    expect(copyText(TODAY, TODAY, "2027-01-04").text).toBe("Made today. The next one is on Sunday.");
    expect(copyText("2027-01-17", TODAY, "2027-01-04")).toEqual({ text: "Made on Sun, 17 Jan. The next one is on Sunday.", missed: false });
    expect(copyText("2027-01-10", TODAY, "2027-01-04")).toEqual({ text: "The last one is from Sun, 10 Jan. One was missed.", missed: true });
  });
  it("keep the newest copies", () => {
    expect(oldCopies(["b/2027-01-10", "b/2026-12-27", "b/2027-01-03"], 2)).toEqual(["b/2026-12-27"]);
    expect(oldCopies(["b/2027-01-10"], 2)).toEqual([]);
  });
});
