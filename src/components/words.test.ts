import { isValidElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { addDays } from "@/lib/day";
import { flow, goal, habit, payment, pin, planner, rare, TODAY } from "@/lib/planner/testing";
import type { Planner } from "@/lib/planner/types";

import type { View } from "./app-context";
import { Priv } from "./bits";
import { boardFact, boardWords } from "./board";
import { lastTimeFact, lastTimeWords } from "./last-time";
import { moneyFact, moneyWords } from "./money";
import { moreWords } from "./more";
import { postcardsFact, postcardsWords } from "./postcards";
import { sleepFact, sleepWords } from "./sleep";
import { walkFact, walkWords } from "./walk";
import { yearFact, yearWords } from "./year";

/** What someone reads there. */
function read(x: ReactNode): string {
  if (Array.isArray(x)) return x.map(read).join("");
  if (!isValidElement<{ children?: ReactNode }>(x)) return x == null || typeof x === "boolean" ? "" : String(x);
  // It asks whether private things are hidden, and that only works on a page.
  if (x.type === Priv) return read(x.props.children);
  return read(typeof x.type === "function" ? (x.type as (props: object) => ReactNode)(x.props) : x.props.children);
}
/** The big line, the small one, and the words on More. */
const say = (words: (view: View) => readonly [ReactNode, string], fact: (view: View) => ReactNode, x: Partial<Planner>, today = TODAY) => {
  const view = { p: planner(x), date: today, today }, [title, sub] = words(view);
  return [title, sub, fact(view)].map((x) => read(x).replaceAll("\u00a0", " "));
};
const ago = (n: number) => addDays(TODAY, -n), closed = (line = "", mood = 3) => ({ closed: true, mood, line });

describe("the lines at the top, and the words on More", () => {
  it("of Sleep", () => {
    const usual = { [ago(1)]: { bed: -30, up: 390 }, [ago(2)]: { bed: -30, up: 390 }, [ago(3)]: { bed: -30, up: 390 } }, last = (bed: number, up: number) => say(sleepWords, sleepFact, { nights: { ...usual, [TODAY]: { bed, up } } });
    expect(say(sleepWords, sleepFact, {})).toEqual(["How was last night?", "Eight hours is a full moon.", "No nights yet"]);
    expect(say(sleepWords, sleepFact, { nights: usual })).toEqual(["How was last night?", "You usually sleep about 7 h.", "Last night?"]);
    expect(last(-20, 410)).toEqual(["7 h 10 last night", "About as long as usual.", "7 h 10 last night"]);
    expect(last(-60, 430)).toEqual(["8 h 10 last night", "A full moon. 1 h 10 longer than usual.", "8 h 10 last night"]);
  });
  it("of When did I last", () => {
    const shelf = (...xs: [string, number, number[]][]) => say(lastTimeWords, lastTimeFact, { rares: xs.map(([name, every], i) => rare({ id: name, name, every, sort: i })), did: Object.fromEntries(xs.map(([name, , days]) => [name, days.map(ago)])) });
    expect(say(lastTimeWords, lastTimeFact, {})[2]).toBe("Nothing here yet");
    expect(shelf(["Water filter", 30, [40]], ["Dentist", 30, [35]], ["Haircut", 30, [31]])).toEqual(["When did I last…", "It’s about time: water filter, dentist and 1 more.", "3 are thirsty"]);
    expect(shelf(["Haircut", 30, [29]])).toEqual(["When did I last…", "Nothing needs you now. Next: haircut, tomorrow.", "Next: tomorrow"]);
    expect(say(lastTimeWords, lastTimeFact, { rares: [rare({})] })[2]).toBe("1 thing");
  });
  it("of Money", () => {
    const places = [flow({ id: "in", name: "Salary", way: "in", monthly: [{ from: "2027-01", amount: 6000 }] }), flow({ id: "f" })], month = (spent: number, today = TODAY) => say(moneyWords, moneyFact, { flows: places, payments: spent ? [payment({ amount: spent, date: "2027-01-02" })] : [] }, today);
    expect(say(moneyWords, moneyFact, {})).toEqual(["Money", "Say what comes in, and see what you have for each day.", "What comes in, and where it goes"]);
    expect(month(0, "2027-01-01")).toEqual(["₹193 a day", "for the 31 days of January.", "₹193 a day"]);
    expect(month(1200)).toEqual(["₹400 a day", "for the 12 days left in January.", "₹400 a day"]);
    expect(month(1200, "2027-01-31")).toEqual(["The last day", "of January. A new month starts tomorrow.", "₹4,800 left"]);
    expect(month(5990)).toEqual(["₹10 left", "for the 12 days left in January.", "₹10 left"]);
    expect(month(6000)).toEqual(["Nothing left", "All that came in this January has gone out.", "Nothing left"]);
    expect(month(7000)).toEqual(["₹1,000 over", "More went out than came in this January.", "More out than in"]);
  });
  it("of the board", () => {
    const steps = [{ t: "Book the exam", k: false }], pins = [pin({ goalId: "g" })];
    expect(say(boardWords, boardFact, {})).toEqual(["Vision board", "Nothing on it yet.", "Nothing on it yet"]);
    expect(say(boardWords, boardFact, { pins, goals: [goal({ name: "Japanese N4", steps })] })).toEqual(["Vision board", "Next for Japanese N4: book the exam.", "1 thing you want"]);
    // Someone's own question mark ends the sentence.
    expect(say(boardWords, boardFact, { pins, goals: [goal({ name: "Japanese N4", steps: [{ t: "Which school?", k: false }] })] })[1]).toBe("Next for Japanese N4: which school?");
    expect(say(boardWords, boardFact, { pins, goals: [goal({ steps: [{ t: "Book the exam", k: true }] })] })).toEqual(["Vision board", "1 of 1 came true.", "1 of 1 came true"]);
    // A private goal is not named where anyone can read it.
    expect(say(boardWords, boardFact, { pins, goals: [goal({ name: "Secret", steps, priv: true })] })[1]).toBe("1 thing you want.");
  });
  it("of Walk", () => {
    expect(say(walkWords, walkFact, {})[2]).toBe("No walks yet");
    expect(say(walkWords, walkFact, { habits: [habit({ icon: "footprints" })] })[1]).toMatch(/^[\d.]+ km from home\. Every walk takes you further\.$/);
  });
  it("of the year and the postcards", () => {
    const days = { [ago(1)]: closed("Swam before breakfast."), [ago(2)]: closed("", 0) };
    expect(say(yearWords, yearFact, {})).toEqual(["The year in colours", "Every day you close grows a flower.", "No days closed yet"]);
    expect(say(yearWords, yearFact, { days })).toEqual(["The year in colours", "1 good day so far.", "2 days in colour"]);
    // On 1 January the flowers of the year before are still there.
    expect(say(yearWords, yearFact, { days: { "2026-12-31": closed("First evening with Hibi.") } }, "2027-01-01")).toEqual(["The year in colours", "A new year. Last year’s flowers are one arrow back.", "1 day in colour"]);
    expect(say(yearWords, yearFact, { days: { [ago(1)]: closed("", 0) } })[1]).toBe("1 flower so far.");
    expect(say(postcardsWords, postcardsFact, {})).toEqual(["Postcards", "A line you write comes back a month later.", "No postcards yet"]);
    expect(say(postcardsWords, postcardsFact, { days })).toEqual(["Postcards", "The next one comes back on 19 February.", "Next: 19 February"]);
  });
  it("of More, which tells the demo from your own planner", () => {
    const view = { p: planner(), date: TODAY, today: TODAY };
    expect([view, { ...view, demo: true }].map((v) => moreWords(v)[1])).toEqual(["The rest of Hibi.", "Made-up data. Yours isn’t touched."]);
  });
});
