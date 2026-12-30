import { addDays, addMonths, firstOfMonth, type Day } from "@/lib/day";
import { applyAll } from "@/lib/planner/changes";
import { event, flow, goal, habit, payment, planner, todo } from "@/lib/planner/testing";
import type { Change, Flow, Mark, Planner, Tone } from "@/lib/planner/types";

import { more, year, YEAR } from "../../../e2e/fill-more.mjs";

/** A made-up afternoon: Wednesday, 20 January 2027, ten past two in India. Asha and everything around her is made up. */
export const NOW = Date.parse("2027-01-20T08:40:00Z");
export const TODAY: Day = "2027-01-20";
const d = (n: number) => addDays(TODAY, n);

// ---------- What round 2 adds to the planner ----------
export type FollowUp = { id: string; who: string; why: string; on: Day; done: boolean; tile: Tone };
export type Interview = { id: string; who: string; round: string; date: Day; min: number; len: number; /** The link to the prep sheet. */ sheet: string; list: { t: string; k: boolean }[]; tile: Tone; done: boolean };
export type Win = { id: string; text: string; date: Day };
export type Bill = { id: string; name: string; tile: Tone; icon: Mark; amount: number; next: Day; every: "month" | "year"; /** It is taken from the account by itself. */ auto: boolean };
export type Target = { id: string; name: string; tile: Tone; icon: Mark; has: number; needs: number; by: Day | null };
export type Invite = { id: string; title: string; date: Day; min: number | null; len: number; where: string };
export type LinkName = "google" | "michi" | "tracker" | "claude";
export type Round2 = {
  /** From the job tracker, with when it last sent them. */
  numbers: { sent: number; replied: number; at: string } | null;
  follow: FollowUp[]; interviews: Interview[]; wins: Win[];
  savings: number | null;
  /** A normal month, set by hand. null: Hibi works it out. */
  normal: number | null;
  /** Large single payments that are left out of a normal month. */
  leftOut: string[];
  bills: Bill[]; paid: Record<string, Day>; told: string[];
  limits: Record<string, number>; targets: Target[];
  remind: { here: boolean; morning: { on: boolean; at: number }; evening: { on: boolean; at: number }; before: { on: boolean; at: number }; bills: { on: boolean; at: number } };
  links: Record<LinkName, { on: boolean; at: string }>;
  invites: Invite[];
};

const INTERVIEWS: Interview[] = [
  { id: "kumo", who: "Kumo Studio", round: "Round 2, with the design team", date: TODAY, min: 960, len: 45, sheet: "Kumo Studio, prep sheet", tile: "red", done: false, list: [{ t: "Look at their last three projects", k: true }, { t: "Two stories about hard bugs", k: true }, { t: "Three questions for them", k: true }, { t: "Test the camera and the sound", k: false }, { t: "Water and a pen", k: false }] },
  { id: "north", who: "Northwind", round: "First call", date: d(1), min: 660, len: 30, sheet: "Northwind, prep sheet", tile: "blue", done: false, list: [{ t: "Read what they do", k: true }, { t: "One minute about me", k: false }, { t: "What I want to ask", k: false }] },
  { id: "blue", who: "Blue Lantern", round: "Last round, a small talk", date: d(6), min: 900, len: 60, sheet: "", tile: "violet", done: false, list: [] },
];
const FOLLOW: FollowUp[] = [
  { id: "crane", who: "Paper Crane Labs", why: "Sent 9 days ago, no answer yet", on: TODAY, done: false, tile: "teal" },
  { id: "osprey", who: "Osprey Lane", why: "They wanted to write on Monday", on: TODAY, done: false, tile: "orange" },
  { id: "kettle", who: "Tin Kettle", why: "Say thanks for yesterday’s call", on: TODAY, done: false, tile: "pink" },
  { id: "fern", who: "Fern and Field", why: "Sent 6 days ago, no answer yet", on: d(2), done: false, tile: "blue" },
];
const WINS: Win[] = [
  { id: "w1", text: "Fixed the slow search. It is four times faster now.", date: d(-1) },
  { id: "w2", text: "Showed the new team around for a day", date: d(-5) },
  { id: "w3", text: "My talk about small pictures went well", date: d(-9) },
  { id: "w4", text: "Shipped the new sign-up page", date: d(-27) },
  { id: "w5", text: "A customer wrote to say thank you", date: d(-34) },
];
const BILLS: Bill[] = [
  { id: "power", name: "Electricity", tile: "orange", icon: "zap", amount: 1840, next: TODAY, every: "month", auto: false },
  { id: "phone", name: "Phone", tile: "blue", icon: "phone", amount: 399, next: d(4), every: "month", auto: true },
  { id: "domain", name: "Website", tile: "violet", icon: "globe", amount: 1099, next: d(7), every: "year", auto: false },
  { id: "net", name: "Internet", tile: "slate", icon: "wifi", amount: 900, next: d(16), every: "month", auto: true },
  { id: "music", name: "Music", tile: "pink", icon: "music", amount: 119, next: d(19), every: "month", auto: true },
  { id: "health", name: "Health insurance", tile: "red", icon: "heart", amount: 11_400, next: "2027-04-12", every: "year", auto: false },
];
const INVITES: Invite[] = [
  { id: "g1", title: "Design review", date: TODAY, min: 900, len: 30, where: "Video call" },
  { id: "g2", title: "Coffee with Ravi", date: d(1), min: 1020, len: 60, where: "Corner House" },
  { id: "g3", title: "Team lunch", date: d(2), min: 780, len: 60, where: "" },
  { id: "g4", title: "Republic Day", date: d(6), min: null, len: 0, where: "" },
  { id: "g5", title: "Design review", date: d(7), min: 900, len: 30, where: "Video call" },
  { id: "g6", title: "Yoga with Meera", date: d(-4), min: 480, len: 60, where: "" },
  { id: "g7", title: "Design review", date: d(-7), min: 900, len: 30, where: "Video call" },
];
const REMIND: Round2["remind"] = { here: true, morning: { on: true, at: 480 }, evening: { on: true, at: 1350 }, before: { on: true, at: 15 }, bills: { on: true, at: 540 } };

export const filled = (): Round2 => ({
  numbers: { sent: 42, replied: 9, at: "9:04 am" }, follow: FOLLOW, interviews: INTERVIEWS, wins: WINS,
  savings: 290_000, normal: null, leftOut: [], bills: BILLS, paid: {}, told: [],
  limits: { food: 9000, travel: 2500, fun: 2000 },
  targets: [{ id: "laptop", name: "A new laptop", tile: "slate", icon: "code-xml", has: 48_000, needs: 80_000, by: "2027-06-30" }, { id: "sea", name: "A week by the sea", tile: "teal", icon: "plane", has: 6000, needs: 25_000, by: null }],
  remind: REMIND,
  links: { google: { on: true, at: "Updated today at 1:55 pm" }, michi: { on: true, at: "Updated yesterday at 9:40 pm" }, tracker: { on: true, at: "Updated today at 9:04 am" }, claude: { on: false, at: "" } },
  invites: INVITES,
});
/** The first visit: nothing is connected, nothing is written down. */
export const empty = (): Round2 => ({
  numbers: null, follow: [], interviews: [], wins: [], savings: null, normal: null, leftOut: [], bills: [], paid: {}, told: [], limits: {}, targets: [],
  remind: { here: false, morning: { on: false, at: 480 }, evening: { on: false, at: 1350 }, before: { on: false, at: 15 }, bills: { on: false, at: 540 } },
  links: { google: { on: false, at: "" }, michi: { on: false, at: "" }, tracker: { on: false, at: "" }, claude: { on: false, at: "" } },
  invites: INVITES,
});
/** What the tracker sends when it is connected. */
export const fromTracker = (): Pick<Round2, "numbers" | "follow" | "interviews"> => { const { numbers, follow, interviews } = filled(); return { numbers, follow, interviews }; };

// ---------- The planner as it is today ----------
function money(first: boolean): Change[] {
  const from = first ? TODAY.slice(0, 7) : "2026-10", flows: Partial<Flow>[] = [
    { id: "salary", name: "Salary", way: "in", tile: "teal", icon: "banknote", monthly: [{ from, amount: 70_000 }] },
    { id: "rent", name: "Rent", tile: "violet", icon: "house", monthly: [{ from, amount: 18_000 }] },
    { id: "food", name: "Food", tile: "orange", icon: "shopping-basket" },
    { id: "travel", name: "Travel", tile: "blue", icon: "bus" },
    { id: "fun", name: "Fun", tile: "pink", icon: "clapperboard" },
    { id: "bills", name: "Bills", tile: "slate", icon: "zap" },
  ];
  const out: Change[] = flows.map((row, sort) => ({ do: "flow", row: flow({ ...row, sort }) })), start = first ? firstOfMonth(TODAY) : "2026-10-01";
  const pay = (flowId: string, date: Day, amount: number, note = "") => { if (date >= start && date <= TODAY) out.push({ do: "payment", row: payment({ id: `${flowId}${date}`, flowId, date, amount, note }) }); };
  for (let n = 0; n < 112; n += 2) pay("food", d(-n), 210 + ((n * 37) % 11) * 65, n % 6 ? "" : "Vegetables");
  for (let n = 1; n < 112; n += 5) pay("travel", d(-n), 120 + ((n * 7) % 5) * 90, n % 3 ? "" : "Train");
  for (const [n, amount, note] of [[3, 640, "Cinema"], [11, 1450, "Dinner out"], [33, 1200, "Museum and lunch"], [47, 700, "A game"], [58, 1500, "Concert"], [75, 900, "Books"], [96, 2100, "Dinner with everyone"]] as const) pay("fun", d(-n), amount, note);
  pay("fun", "2026-12-12", 16_500, "Laptop repair");
  for (let k = 0; k < 4; k++) { const m = addMonths("2026-10-01", k), on = (day: number) => addDays(m, day - 1); pay("bills", on(5), 900, "Internet"); pay("bills", on(8), 119, "Music"); if (k < 3) { pay("bills", on(20), 1650 + k * 90, "Electricity"); pay("bills", on(24), 399, "Phone"); } }
  return out;
}

export function asha(first: boolean): Planner {
  const daily = { startOn: d(-60) };
  const habits = [
    habit({ id: "code", name: "Coding practice", tile: "blue", icon: "code-xml", type: "mins", target: 60, min: 1080, goalId: "job", sort: 0, ...daily }),
    habit({ id: "kanji", name: "Kanji", tile: "red", icon: "あ", type: "count", target: 10, unit: "cards", goalId: "n4", sort: 1, ...daily }),
    habit({ id: "read", name: "Read before bed", tile: "violet", icon: "book-open", min: 1320, sort: 2, ...daily }),
  ];
  const changes: Change[] = [
    { do: "profile", name: "Asha", word: { year: "2027", word: "Steady" } },
    { do: "goal", row: goal({ id: "job", name: "A job in Tokyo", by: d(120), priv: true, sort: 0, steps: [{ t: "Update the resume", k: true }, { t: "Apply to ten places", k: true }, { t: "First interview", k: false }] }) },
    { do: "goal", row: goal({ id: "n4", name: "Japanese N4", by: d(165), note: "exam day", tile: "red", icon: "あ", sort: 1, steps: [{ t: "Finish the kana", k: true }, { t: "300 kanji", k: true }, { t: "Book the exam", k: false }, { t: "Two mock tests", k: false }] }) },
    ...habits.map((row): Change => ({ do: "habit", row })),
    { do: "event", row: event({ id: "class", title: "Japanese class", tile: "red", icon: "あ", date: d(-21), min: 660, len: 90, repeat: "week", days: [2, 5], goalId: "n4" }) },
    { do: "event", row: event({ id: "bday", title: "Rohan’s birthday", tile: "pink", icon: "cake", date: d(12), repeat: "year", birthday: true }) },
    { do: "event", row: event({ id: "dinner", title: "Dinner with Meera", tile: "orange", icon: "coffee", date: d(3), min: 1200, len: 90 }) },
    { do: "todo", row: todo({ id: "main", title: "Send the two applications", tile: "orange", icon: "send", date: TODAY, main: true, min: 600, goalId: "job", doneOn: TODAY }) },
    { do: "todo", row: todo({ id: "bank", title: "Call the bank", icon: "phone", date: TODAY, min: 1050 }) },
    { do: "todo", row: todo({ id: "plants", title: "Water the plants", tile: "teal", icon: "sun", date: d(2), repeat: "week", anchor: d(2) }) },
    { do: "todo", row: todo({ id: "cap", title: "Buy a warm cap" }) },
    { do: "seen", eventId: "class", date: TODAY, on: true },
    { do: "night", date: TODAY, bed: -15, up: 430 },
    ...more(TODAY).filter((c) => c.do !== "flow" && c.do !== "payment"),
    ...year(TODAY), ...money(first),
  ];
  for (let n = -40; n < 0; n++) {
    if (n !== -9) changes.push({ do: "day", date: d(n), closed: true, mood: (n + 50) % 5, line: "" });
    for (const h of habits) if ((n * 7 + h.sort * 5) % 11) changes.push({ do: "log", habitId: h.id, date: d(n), amount: h.target, done: true });
  }
  const start = planner();
  return applyAll({ ...start, profile: { ...start.profile, startedOn: d(-YEAR) } }, changes);
}
