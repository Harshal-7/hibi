import { describe, expect, it } from "vitest";

import { bill, event, follow, goal, interview, invite, link, planner, TODAY, todo } from "@/lib/planner/testing";
import type { Planner, Remind } from "@/lib/planner/types";

import { exampleOf, remindersBetween } from "./plan";

const at = (text: string) => Date.parse(`${text}:00+05:30`), only = (x: Partial<Remind>): Planner["profile"] => {
  const off = { on: false, at: 480 };
  return { ...planner().profile, remind: { morning: off, evening: off, before: off, bills: off, ...x } };
};
const BEFORE = only({ before: { on: true, at: 15 } }), BILLS = only({ bills: { on: true, at: 540 } });
/** "2027-01-20T16:00 An interview in 15 minutes" in India time */
const plan = (p: Planner, from: string, to: string) => remindersBetween(p, at(from), at(to)).map((x) => `${new Date(x.at + 5.5 * 36e5).toISOString().slice(0, 16)} ${x.say(x.at).title}`);

describe("the next day and a half", () => {
  it("has the plan for each morning, and the evening of days that are open", () => {
    const p = planner({ days: { [TODAY]: { closed: true, mood: null, line: "" } } });
    expect(plan(p, "2027-01-20T10:00", "2027-01-21T23:00")).toEqual(["2027-01-21T08:00 Good morning", "2027-01-21T22:30 How was today?"]);
    expect(plan(planner(), "2027-01-20T22:29", "2027-01-20T22:30")).toEqual(["2027-01-20T22:30 How was today?"]);
    expect(plan(planner(), "2027-01-20T22:30", "2027-01-20T23:30")).toEqual([]);
  });
  it("goes over the end of a month and a year", () => expect(plan(planner({ profile: only({ morning: { on: true, at: 480 } }) }), "2027-12-31T02:00", "2028-01-01T14:00")).toEqual(["2027-12-31T08:00 Good morning", "2028-01-01T08:00 Good morning"]));
  it("puts an evening after midnight on the day that is ending", () => {
    const p = planner({ profile: only({ evening: { on: true, at: 30 } }), days: { "2027-01-31": { closed: true, mood: null, line: "" } } });
    expect(plan(p, "2027-01-30T12:00", "2027-02-02T12:00")).toEqual(["2027-01-31T00:30 How was today?", "2027-02-02T00:30 How was today?"]);
  });
  it("speaks before your events, interviews and invites, by the real clock", () => {
    const p = planner({ profile: BEFORE, links: { google: link() }, events: [event({ title: "Class", min: 660, repeat: "week", date: "2027-01-06" }), event({ id: "late", title: "Call home", min: 5, date: "2027-01-31" }), event({ id: "day", min: null })], interviews: [interview({ min: 960 })], invites: [invite({ title: "Coffee with Ravi", place: "Corner House" })] });
    expect(plan(p, "2027-01-20T09:00", "2027-01-20T23:00")).toEqual(["2027-01-20T10:45 Class in 15 minutes", "2027-01-20T14:45 Coffee with Ravi in 15 minutes", "2027-01-20T15:45 An interview in 15 minutes"]);
    // Five past midnight at the end of the 31st is in February.
    expect(plan(p, "2027-01-31T20:00", "2027-02-01T03:00")).toEqual(["2027-01-31T23:50 Call home in 15 minutes"]);
    const [, coffee] = remindersBetween(p, at("2027-01-20T09:00"), at("2027-01-20T23:00"));
    expect([coffee.say(coffee.at), coffee.say(coffee.at + 14 * 6e4).title, coffee.say(coffee.at + 15 * 6e4).title]).toEqual([{ title: "Coffee with Ravi in 15 minutes", text: "Corner House", url: "/" }, "Coffee with Ravi in 1 minute", "Coffee with Ravi starts now"]);
  });
  it("says nothing of what is done, or of a paused Google", () => {
    const p = planner({ profile: BEFORE, links: { google: link({ on: false }) }, invites: [invite({})], interviews: [interview({ done: true })], events: [event({ min: 700 })], seen: { [`e@${TODAY}`]: true } });
    expect(plan(p, "2027-01-20T09:00", "2027-01-20T23:00")).toEqual([]);
  });
  it("speaks of a bill a week before and on the day", () => {
    const p = planner({ profile: BILLS, bills: [bill({ next: "2027-02-03" }), bill({ id: "auto", next: "2027-02-03", auto: true }), bill({ id: "year", next: "2027-02-05", auto: true, every: "year" }), bill({ id: "told", next: "2027-02-06", told: "2027-02-06" })] });
    expect(plan(p, "2027-01-20T12:00", "2027-02-06T12:00")).toEqual(["2027-01-27T09:00 A bill is due in a week", "2027-01-29T09:00 A bill is due in a week", "2027-02-03T09:00 A bill is due today", "2027-02-06T09:00 A bill is due today"]);
  });
  it("gives each a key that is the same every time, and new when it moves", () => {
    const keys = (min: number, before = 15, from = "2027-01-20T09:00") => remindersBetween(planner({ profile: only({ before: { on: true, at: before } }), events: [event({ min })] }), at(from), at("2027-01-20T23:00")).map((x) => x.key);
    expect(keys(660)).toEqual(["before:e@2027-01-20T05:15"]);
    expect(keys(660, 15, "2027-01-20T10:00")).toEqual(keys(660));
    expect(new Set([...keys(660), ...keys(690), ...keys(660, 30)]).size).toBe(3);
    const all = remindersBetween(planner({ events: [event({ min: 660 })], bills: [bill({})] }), at("2027-01-20T04:00"), at("2027-01-22T04:00")).map((x) => x.key);
    expect(new Set(all).size).toBe(all.length);
  });
});

describe("on a locked screen", () => {
  const p = planner({
    links: { google: link() }, goals: [goal({ priv: true, name: "A job in Tokyo" })], events: [event({ title: "Call the recruiter", min: 600, goalId: "g" })], interviews: [interview({ min: 960, round: "Round 2" })],
    invites: [invite({ id: "n1", title: "Kumo Studio and Asha", min: 1000 }), invite({ id: "n2", title: "Interview: second round", place: "Kumo office", min: 1100 })],
    follows: [follow({}), follow({ id: "f2", who: "Tin Kettle" })], todos: [todo({ date: TODAY, title: "Send the resume", goalId: "g" })], bills: [bill({ name: "Loan", amount: 45_000 })],
  });
  const all = remindersBetween(p, at("2027-01-20T04:00"), at("2027-01-21T03:00")).map((x) => x.say(x.at));
  it("no private name, company or amount is shown", () => {
    expect(JSON.stringify([...all, ...(["morning", "evening", "before", "bills"] as const).map((k) => exampleOf(p, k, at("2027-01-20T09:00")))])).not.toMatch(/kumo|kettle|crane|tokyo|recruiter|resume|loan|45|round/i);
    expect(all.map((x) => x.title)).toEqual(["Good morning", "A bill is due today", "An event in 15 minutes", "An interview in 15 minutes", "An event in 15 minutes", "An event in 15 minutes", "How was today?"]);
  });
  it("the morning says what is on, in one line", () => {
    expect(all[0].text).toBe("An event at 10:00 am, 2 follow-ups and 1 to-do.");
    const says = (x: Partial<Planner>) => exampleOf(planner(x), "morning", at("2027-01-20T09:00")).text;
    expect([says({}), says({ todos: [todo({ date: TODAY }), todo({ id: "b", date: "2027-01-18" }), todo({ id: "c", date: TODAY, doneOn: TODAY })] }), says({ events: [event({ title: "Dinner with Meera", min: 1200 })] })]).toEqual(["Your day is open. What is the one thing?", "2 to-dos.", "Dinner with Meera at 8:00 pm."]);
  });
  it("an example has something to show also with an empty plan", () => expect(exampleOf(planner(), "before", at("2027-01-20T09:00")).title).toMatch(/in 15 minutes$/));
});
