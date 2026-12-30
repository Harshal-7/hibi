import { describe, expect, it } from "vitest";

import { applyAll } from "./changes";
import { counted, stopAt, thingsOn, ticksOn, todayList, toggleItem } from "./rules";
import { bill, event, follow, interview, invite, link, planner, TODAY } from "./testing";
import { coming, followsToday, isReady, later, laterFollows, openFollows, past, until } from "./work";

const ids = (xs: { id: string }[]) => xs.map((x) => x.id).join(" "), id = () => "new";
const four = [follow({ id: "c", on: "2027-01-20" }), follow({ id: "a", on: "2027-01-12" }), follow({ id: "d", on: "2027-01-20" }), follow({ id: "b", on: "2027-01-19" })];

describe("who to write to", () => {
  it("is three a day at most, the longest wait first", () => {
    expect(ids(openFollows({ follows: four }, TODAY))).toBe("a b c");
    expect(ids(laterFollows({ follows: four }, TODAY))).toBe("d");
  });
  it("doesn’t fill up again on the same day, and nobody changes places", () => {
    const sent = { follows: four.map((f) => (f.id === "b" ? { ...f, done: TODAY } : f)) };
    expect(ids(openFollows(sent, TODAY))).toBe("a c");
    expect(ids(followsToday(sent, TODAY))).toBe("a b c");
    expect(ids(openFollows(sent, "2027-01-21"))).toBe("a c d");
    expect(ids(followsToday(sent, "2027-01-21"))).toBe("a c d");
  });
  it("comes back three days from today, also over the end of a month", () => {
    expect(later(four[1], TODAY).on).toBe("2027-01-23");
    expect(later(four[1], "2027-01-30").on).toBe("2027-02-02");
  });
});

describe("interviews", () => {
  const x = [interview({ id: "late", date: "2027-01-22", min: 900 }), interview({ id: "early", date: "2027-01-22", min: 600 }), interview({ id: "today", min: 960 }), interview({ id: "over", date: "2027-01-19" }), interview({ id: "done", done: true })];
  it("come in order of their time, until they are done or their day is over", () => {
    expect(ids(coming({ interviews: x }, TODAY))).toBe("today early late");
    expect(ids(past({ interviews: x }, TODAY))).toBe("done over");
  });
  it("are ready with every box ticked, and never without a list", () => {
    expect([interview({}), interview({ list: [{ t: "a", k: true }, { t: "b", k: false }] }), interview({ list: [{ t: "a", k: true }] })].map(isReady)).toEqual([false, false, true]);
  });
  it("say how long until then", () => {
    const at = (min: number, date = TODAY) => until({ date, min }, TODAY, 600);
    expect([at(710), at(660), at(659), at(601), at(600), at(300), at(60, "2027-01-21"), at(60, "2027-02-01")]).toEqual(["in 1 h 50 min", "in 1 h", "in 59 min", "in 1 min", "now", "now", "tomorrow", "in 12 days"]);
  });
});

describe("work, bills and Google on a day", () => {
  const p = planner({
    follows: four, interviews: [interview({ min: 960, list: [{ t: "a", k: true }, { t: "b", k: false }] })],
    invites: [invite({}), invite({ id: "whole", min: null })], links: { google: link() }, bills: [bill({}), bill({ id: "auto", auto: true })],
  });
  it("are one row for all messages, an interview, an invite with a time and a bill to pay", () => {
    expect(todayList(p, TODAY, TODAY).filter((x) => x.kind !== "close").map((x) => x.kind).sort()).toEqual(["bill", "follow", "interview", "invite"]);
    expect(todayList(p, TODAY, TODAY).find((x) => x.kind === "follow")!.title).toBe("3 follow-ups");
  });
  it("don’t count what is only read from Google", () => {
    expect(counted(todayList(p, TODAY, TODAY))).toHaveLength(4);
    expect(ticksOn(p, TODAY, TODAY).some((x) => x.kind === "invite")).toBe(false);
  });
  it("leave Google out while it is switched off or not connected", () => {
    for (const links of [{}, { google: link({ on: false }) }]) expect(thingsOn({ ...p, links }, TODAY, TODAY).some((x) => x.kind === "invite")).toBe(false);
  });
  it("go on to the next stop once an invite is over", () => {
    const stops = todayList({ ...p, follows: [], bills: [], events: [event({ id: "tea", min: 1080 })] }, TODAY, TODAY);
    expect([905, 935, 970].map((m) => stopAt(stops, m)?.kind)).toEqual(["invite", "interview", "interview"]);
  });
  it("tick an interview and a bill there and back, and nothing else of these", () => {
    const row = (q: typeof p, kind: string, d = TODAY) => thingsOn(q, d, TODAY).find((x) => x.kind === kind)!;
    for (const kind of ["interview", "bill"]) {
      const on = applyAll(p, toggleItem(p, row(p, kind), TODAY, TODAY, id));
      expect(row(on, kind).done).toBe(true);
      const off = applyAll(on, toggleItem(on, row(on, kind), TODAY, TODAY, id));
      expect(row(off, kind).done).toBe(false);
      expect(off.payments).toEqual([]);
    }
    for (const kind of ["follow", "invite"]) expect(toggleItem(p, row(p, kind), TODAY, TODAY, id)).toEqual([]);
  });
});
