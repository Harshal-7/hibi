import { describe, expect, it } from "vitest";

import { TODAY } from "@/lib/planner/testing";

import { draftOf, weekdaysOf, type Draft, type FormKind } from "../composer-draft";
import { read, setBy, type Slot } from "./read";

// TODAY is Wednesday, 20 January 2027.
type More = { hand?: Slot[]; plain?: string[]; typing?: boolean } & Partial<Draft>;
const say = (kind: FormKind, text: string, { hand, plain, typing, ...d }: More = {}) => {
  const { name, words } = read(text, { d: { ...draftOf(kind, TODAY, null), ...d }, today: TODAY, hand, plain, typing });
  return { name, set: setBy(words), marked: words.map((w) => text.slice(w.from, w.to)) };
};
const understood = (kind: FormKind, text: string, more?: More) => { const { name, set } = say(kind, text, more); return [name, set]; };
const all = [0, 1, 2, 3, 4, 5, 6], daily = { pattern: "days", on: all } as const;

describe("words that count by themselves", () => {
  it.each<[FormKind, string, string, Partial<Draft>]>([
    ["todo", "Call bank tomorrow 4pm", "Call bank", { date: "2027-01-21", min: 960 }],
    ["todo", "send photos fri 6:30pm", "Send photos", { date: "2027-01-22", min: 1110 }],
    ["todo", "Finish the report by Friday", "Finish the report", { date: "2027-01-22" }],
    ["todo", "Tomorrow call Rohan at 9", "Call Rohan", { date: "2027-01-21", min: 540 }],
    ["todo", "Water the plants every Sunday", "Water the plants", { repeat: "week", date: "2027-01-24" }],
    ["todo", "Take the bins out every day", "Take the bins out", { repeat: "day" }],
    ["todo", "Pay the rent monthly", "Pay the rent", { repeat: "month" }],
    ["todo", "Call Meera tonight", "Call Meera", { date: TODAY, min: 1140 }],
    ["todo", "Tidy up this evening at 8", "Tidy up", { date: TODAY, min: 1200 }],
    ["todo", "Call bank tomorrow in the morning", "Call bank", { date: "2027-01-21", min: 480 }],
    ["todo", "Gym @ 5pm", "Gym", { min: 1020 }],
    ["todo", "No sugar from tomorrow", "No sugar", { date: "2027-01-21" }],
    ["todo", "Friday, call about tomorrow", "Call about tomorrow", { date: "2027-01-22" }],
    ["todo", "Pay the electricity bill by 5th", "Pay the electricity bill", { date: "2027-02-05" }],
    ["todo", "Friday call the bank about the card", "Call the bank about the card", { date: "2027-01-22" }],
    ["todo", "Call the bank friday about the card", "Call the bank about the card", { date: "2027-01-22" }],
    ["event", "Dentist friday 11:15am", "Dentist", { date: "2027-01-22", min: 675 }],
    ["event", "Dentist on 14 February at 4 pm for 45 minutes", "Dentist", { date: "2027-02-14", min: 960, len: 45 }],
    ["event", "Gym every Monday and Thursday 6:30pm for an hour", "Gym", { repeat: "week", weekdays: [0, 3], min: 1110, len: 60 }],
    ["event", "Standup Monday to Friday 9:30", "Standup", { repeat: "week", weekdays: [0, 1, 2, 3, 4], min: 570 }],
    ["event", "Meera’s birthday 14 March", "Meera’s birthday", { birthday: true, date: "2027-03-14" }],
    ["event", "rohans birthday", "Rohans birthday", { birthday: true }],
    ["habit", "Study weekdays 9 pm", "Study", { pattern: "days", on: [0, 1, 2, 3, 4], min: 1260 }],
    ["habit", "Yoga mon wed fri 7pm", "Yoga", { pattern: "days", on: [0, 2, 4], min: 1140 }],
    ["habit", "Drink 8 glasses of water every day", "Drink water", { ...daily, type: "count", target: 8, unit: "glasses" }],
    ["habit", "Meditate for 10 minutes every morning", "Meditate", { ...daily, type: "mins", target: 10, min: 480 }],
    ["habit", "Walk 3 times a week", "Walk", { pattern: "times", times: 3 }],
    ["habit", "10,000 steps every day", "", { ...daily, type: "count", target: 10000, unit: "steps" }],
    ["goal", "Learn to swim by June", "Learn to swim", { by: "2027-06-30" }],
    ["goal", "Swim 1 km by 30 June", "Swim 1 km", { by: "2027-06-30" }],
    ["goal", "Read twelve books by the end of the year", "Read twelve books", { by: "2027-12-31" }],
  ])("%s: %s", (kind, text, name, set) => expect(understood(kind, text)).toEqual([name, set]));
  it("starts a name with a capital, unless it has its own", () => {
    expect(understood("todo", "call bank")[0]).toBe("Call bank");
    expect(understood("todo", "élan class")[0]).toBe("Élan class");
    expect(understood("todo", "iPhone case friday")[0]).toBe("iPhone case");
  });
  it("shows which words they were", () => expect(say("event", "Dentist on friday at 4 for 1h 15").marked).toEqual(["on friday", "at 4", "for 1h 15"]));
  it("sets what they say, and gives a thing without a day today", () => {
    const inbox = { ...draftOf("todo", TODAY, null), when: "inbox" } as const;
    expect(read("Gym 6pm", { d: inbox, today: TODAY }).d).toMatchObject({ when: "date", date: TODAY, min: 1080 });
    expect(read("Gym", { d: inbox, today: TODAY }).d).toEqual(inbox);
  });
  it.each([
    ["Piano friday 5pm every week", "2027-01-22", [4]], ["Gym weekly on Friday", "2027-01-22", [4]], ["Class tomorrow, weekly", "2027-01-21", [3]], ["Piano every week", TODAY, [2]], ["Piano every Friday 5pm", TODAY, [4]],
  ])("repeats on the day that was said: %s", (text, date, days) => {
    const { d } = read(text, { d: draftOf("event", TODAY, null), today: TODAY });
    expect([d.repeat, d.date, weekdaysOf(d)]).toEqual(["week", date, days]);
  });
  it("lets a word say something once", () => expect(understood("todo", "Friday, call Meera tomorrow")).toEqual(["Friday, call Meera", { date: "2027-01-21" }]));
});

describe("when it isn’t sure it leaves the words alone", () => {
  it.each(["Buy sun cream", "Read chapter 4", "Version 30 feb", "Bus 45pm", "Look at 3 flats", "Watch Friday Night Lights", "Good Friday service", "Buy tickets for Saturday", "Team call every other day", "Water it every 3 days", "Holiday Monday to Friday", "Learn one song on the guitar",
    "Spend 2 hours on taxes", "Call Meera in 30 minutes", "Meet on the 2nd floor", "Buy a gift for Meera’s birthday", "Watch the monthly report", "Send the weekly report", "Move to Marseille", "May the fourth party", "Wait until Friday", "Fix the 7:15:30 clock", "Read 20 pages", "Table for 4", "Festival Saturday and Sunday", "Trip in June",
    "Prepare the Monday meeting", "Buy friday dinner", "Read in the sun", "Move the 4pm call", "Plan next week", "Review tomorrow", "Book a table for 8pm", "No phone after 10 pm", "Meera’s birthday party",
    "Cook for tonight", "Buy a gift for this Friday", "Ask about Friday", "Photos from last Friday", "Visit Goa around Friday", "Renew Monday.com plan", "Call Meera today or tomorrow", "Medicine 8am and 8pm", "Move the call to 5pm", "Cancel 4pm call", "Call before noon",
    "Holiday from 5 March to 9 March", "Trip 5 to 9 March", "Trip tomorrow to Friday", "Conference 3-5 May"])("%s", (text) => {
    expect(understood("todo", text)).toEqual([text, {}]);
    expect(understood("event", text)).toEqual([text, {}]);
  });
  it.each([["habit", "Take the tomorrow pill"], ["goal", "Run a race on 4 July"], ["goal", "Gym at 6 pm"], ["todo", "Yoga every Monday and Friday"], ["todo", "Swim for an hour"], ["todo", "Study 5 to 6pm"]] as const)("a %s can’t hold it: %s", (kind, text) => expect(understood(kind, text)).toEqual([text, {}]));
  it("waits until a short last word is finished", () => {
    expect(say("todo", "Meet fri", { typing: true }).marked).toEqual([]);
    expect(say("todo", "Meet fri").marked).toEqual(["fri"]);
    expect(say("todo", "Tea at 4", { typing: true }).marked).toEqual([]);
    expect(say("todo", "Tea at 4 pm", { typing: true }).marked).toEqual(["at 4 pm"]);
    expect(say("todo", "Tea friday", { typing: true }).marked).toEqual(["friday"]);
  });
  it("keeps the words someone wants to keep", () => expect(understood("todo", "Read tomorrow 4pm", { plain: ["tomorrow"] })).toEqual(["Read tomorrow", { min: 960 }]));
  it("doesn’t change what was set by hand", () => {
    expect(understood("todo", "Gym at 7 pm friday", { hand: ["time"], min: 1080 })).toEqual(["Gym at 7 pm", { date: "2027-01-22" }]);
    expect(understood("todo", "Call Rohan 4pm", { hand: ["day"], when: "someday" })).toEqual(["Call Rohan 4pm", {}]);
  });
});

describe("days", () => {
  it.each([
    ["today", "2027-01-20"], ["day after tomorrow", "2027-01-22"], ["on Wednesday", "2027-01-27"], ["this Friday", "2027-01-22"], ["next Friday", "2027-01-29"], ["next week", "2027-01-25"], ["in 3 days", "2027-01-23"], ["in 2 weeks", "2027-02-03"], ["in a month", "2027-02-20"],
    ["on the 14th", "2027-02-14"], ["on the 31st", "2027-01-31"], ["14 january", "2028-01-14"], ["March 3rd", "2027-03-03"], ["Friday, 5 Feb", "2027-02-05"], ["3 Feb 2028", "2028-02-03"],
  ])("%s", (words, date) => expect(understood("event", `Visit Hampi ${words}`)).toEqual(["Visit Hampi", { date }]));
  it("knows the parts of a day", () => {
    expect(understood("event", "Piano tomorrow evening")).toEqual(["Piano", { date: "2027-01-21", min: 1140 }]);
    expect(understood("event", "Piano friday night at 8")).toEqual(["Piano", { date: "2027-01-22", min: 1200 }]);
  });
});

describe("times", () => {
  it.each([["at 4", 960], ["at 9", 540], ["at 6:15", 1095], ["6 pm", 1080], ["6:30 a.m.", 390], ["at 18:30", 1110], ["09:15", 555], ["at noon", 720], ["at 8 in the evening", 1200], ["by 5pm", 1020], ["at 4 with Rohan", 960]])("%s", (words, min) => expect(say("event", `Piano ${words}`).set).toEqual({ min }));
  it("lets the other words decide between morning and evening", () => {
    expect(say("event", "Dinner with Meera at 8").set).toEqual({ min: 1200 });
    expect(say("event", "Breakfast with Rohan at 8").set).toEqual({ min: 480 });
    expect(say("habit", "Wake up at 6").set).toEqual({ min: 360 });
  });
  it.each([["from 6 to 7:30 pm", 1080, 90], ["5-6pm", 1020, 60], ["11 to 1pm", 660, 120], ["5pm-6:30pm", 1020, 90], ["from 10 to 11", 600, 60], ["at 6 for 1 h 15 min", 1080, 75], ["at 6 for half an hour", 1080, 30]])("%s", (words, min, len) => expect(understood("event", `Piano ${words}`)).toEqual(["Piano", { min, len }]));
});
