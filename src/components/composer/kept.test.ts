import { describe, expect, it } from "vitest";

import { TODAY } from "@/lib/planner/testing";

import { draftOf, type Draft, type FormKind, type Prefill } from "../composer-draft";
import { bringBack, type Kept } from "./kept";
import { read, type Slot } from "./read";

// TODAY is Wednesday, 20 January 2027.
const THURSDAY = "2027-01-21", FRIDAY = "2027-01-22", SLOT = { date: THURSDAY, min: 900 };
/** A form that was opened with `pre`, filled in with `x` and put away. */
const kept = (kind: FormKind, pre: Prefill, x: Partial<Draft>, hand: Slot[] = []): Kept => ({ kind, today: TODAY, own: { ...draftOf(kind, TODAY, null, pre), ...x }, hand, plain: [], pre });
/** What the form shows when it is opened again. */
const again = (was: Kept, pre?: Prefill, kind = was.kind, today = TODAY) => {
  const back = bringBack(was, kind, today, pre);
  if (!back) return null;
  const { name, d } = read(back.own.title, { d: back.own, today, hand: back.hand, plain: back.plain });
  return { name, when: d.when, date: d.date, min: d.min, main: d.main };
};

describe("a new thing that was put away half written", () => {
  it("comes back as it was", () => {
    const was = kept("event", { date: TODAY }, { title: "Piano", date: FRIDAY, min: 1020 }, ["day", "time"]);
    for (const pre of [{ date: TODAY }, {}, undefined]) expect(bringBack(was, "event", TODAY, pre)).toMatchObject({ own: was.own, hand: was.hand });
    expect(again(kept("event", SLOT, { title: "Piano", min: 1020 }), SLOT)).toMatchObject({ date: THURSDAY, min: 1020 });
  });
  it("goes to a day or a time that was tapped since", () => {
    const was = kept("event", { date: TODAY }, { title: "Piano", date: FRIDAY, min: 1020 }, ["day", "time"]);
    expect(again(was, { date: THURSDAY })).toMatchObject({ name: "Piano", date: THURSDAY, min: 1020 });
    expect(again(was, SLOT)).toMatchObject({ name: "Piano", date: THURSDAY, min: 900 });
    expect(again(was, { date: TODAY, min: 900 })).toMatchObject({ date: TODAY, min: 900 });
  });
  it("also when words said another one", () => {
    expect(again(kept("event", { date: TODAY }, { title: "Piano friday 5pm" }), SLOT)).toMatchObject({ name: "Piano", date: THURSDAY, min: 900 });
    expect(again(kept("event", { date: TODAY }, { title: "Piano friday 5pm" }), { date: THURSDAY })).toMatchObject({ name: "Piano", date: THURSDAY, min: 1020 });
  });
  it("isn’t moved by what a page starts with", () => {
    const inbox = kept("todo", { when: "inbox" }, { title: "Buy a cap", when: "someday" }, ["day"]);
    expect(again(inbox, { date: TODAY })).toMatchObject({ when: "someday" });
    expect(again(inbox, { date: THURSDAY })).toMatchObject({ when: "date", date: THURSDAY });
    expect(again(kept("todo", { date: TODAY }, { title: "Buy a cap", date: FRIDAY }, ["day"]), { when: "inbox" })).toMatchObject({ when: "date", date: FRIDAY });
  });
  it("remembers the day it had, however often it is opened", () => {
    const was = kept("todo", { date: THURSDAY }, { title: "Buy a cap", date: FRIDAY }, ["day"]), twice = bringBack(was, "todo", TODAY, { when: "inbox" })!;
    expect(again(twice, { date: THURSDAY })).toMatchObject({ date: FRIDAY });
  });
  it("becomes the main thing when that was asked for", () => expect(again(kept("todo", { when: "inbox" }, { title: "Buy a cap", when: "inbox" }), { date: TODAY, main: true })).toMatchObject({ when: "date", date: TODAY, main: true }));
  it("stays away from another kind, a birthday, a form with a name, and the next day", () => {
    const was = kept("event", { date: TODAY }, { title: "Piano" });
    expect([again(was, {}, "todo"), again(was, { birthday: true }), again(was, { title: "Walk" }), again(was, {}, "event", THURSDAY), bringBack(null, "event", TODAY)]).toEqual([null, null, null, null, null]);
    expect(again(kept("event", { birthday: true }, { title: "Meera" }), { birthday: true })).toMatchObject({ name: "Meera" });
  });
  it("leaves the words of a habit or a goal alone", () => expect(again(kept("event", { date: TODAY }, { kind: "goal", title: "Swim by June" }), { date: THURSDAY })).toMatchObject({ name: "Swim" }));
});
