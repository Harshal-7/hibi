import { addDays, atMinute, clock, dayOf, inDay, many, type Day } from "@/lib/day";
import { falls, isPrivate, onDay } from "@/lib/planner/rules";
import type { Bill, Invite, Planner, Reminder } from "@/lib/planner/types";
import { openFollows } from "@/lib/planner/work";

/** What a device shows. */
export type Note = { title: string; text: string; url: string };
export type Due = {
  /** The same each time it is worked out. The time is in it: something that moved gets a new one. */
  key: string;
  at: number;
  /** After this it helps nobody any more. */
  until: number;
  say: (now: number) => Note;
};
type Start = { id: string; date: Day; min: number; name: string; place: string; url: string };

/**
 * These words stand on a locked screen, where others can read them. So no amounts, no names of companies, and
 * nothing that belongs to a private goal.
 */
const AN_EVENT = "An event", AN_INTERVIEW = "An interview";
/** An invite to an interview often has the company in its name. */
const veiled = (p: Planner, g: Invite) => /interview/i.test(g.title) || [...p.interviews, ...p.follows].some(({ who }) => who.length > 2 && `${g.title} ${g.place}`.toLowerCase().includes(who.toLowerCase()));

/** What begins at a time on a day: your own events, interviews and what Google has. Not what is done, and no day-long things. */
function startsOn(p: Planner, d: Day): Start[] {
  const interviews = p.interviews.filter((x) => x.date === d && !x.done).map((x) => ({ id: x.id, date: d, min: x.min, name: AN_INTERVIEW, place: "Tap for your checklist.", url: "/work" }));
  const events = p.events.flatMap((e) => (e.min == null || !falls(e, d) || p.seen[`${e.id}@${d}`] ? [] : [{ id: e.id, date: d, min: e.min, name: isPrivate(p, e.goalId) ? AN_EVENT : e.title, place: "", url: "/" }]));
  const invites = !p.links.google?.on ? [] : p.invites.flatMap((g) => {
    if (g.date !== d || g.min == null) return [];
    const hide = veiled(p, g);
    // The tracker and Google both know of an interview. Once is enough.
    return hide && interviews.some((x) => x.min === g.min) ? [] : [{ id: g.id, date: d, min: g.min, name: hide ? AN_EVENT : g.title, place: hide ? "" : g.place, url: "/" }];
  });
  return [...interviews, ...events, ...invites].sort((a, b) => inDay(a.min) - inDay(b.min));
}
const and = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs[0]);

function morning(p: Planner, d: Day): Note {
  const [first] = startsOn(p, d), follows = openFollows(p, d).length, todos = p.todos.filter((t) => !t.doneOn && onDay(t, d, d)).length;
  const on = [...(first ? [`${first.name} at ${clock(first.min)}`] : []), ...(follows ? [many(follows, "follow-up")] : []), ...(todos ? [many(todos, "to-do")] : [])];
  return { title: "Good morning", text: on.length ? `${and(on)}.` : "Your day is open. What is the one thing?", url: "/" };
}
const evening = (): Note => ({ title: "How was today?", text: "Pick a face, and the day is closed.", url: "/" });
const before = (x: Start) => (now: number): Note => {
  const n = Math.round((atMinute(x.date, inDay(x.min)) - now) / 6e4);
  return { title: n > 0 ? `${x.name} in ${many(n, "minute")}` : `${x.name} starts now`, text: x.place || `At ${clock(x.min)}.`, url: x.url };
};
const bills = (today: Bill[], week: Bill[]): Note => ({
  title: today.length ? (today.length > 1 ? `${today.length} bills are due today` : "A bill is due today") : week.length > 1 ? `${week.length} bills are due in a week` : "A bill is due in a week",
  text: today.length ? "Tap to tick it when it’s paid." : "Tap to see which one.", url: "/money/bills",
});

const HOUR = 36e5;
/** Every reminder after `from`, up to `to`, the first one first. */
export function remindersBetween(p: Planner, from: number, to: number): Due[] {
  const { remind } = p.profile, out: Due[] = [];
  const add = (key: string, at: number, until: number, say: Due["say"]) => { if (at > from && at <= to) out.push({ key: `${key}@${new Date(at).toISOString().slice(0, 16)}`, at, until, say }); };
  for (let d = addDays(dayOf(from), -1), last = addDays(dayOf(to), 1); d <= last; d = addDays(d, 1)) {
    if (remind.morning.on) { const at = atMinute(d, remind.morning.at); add("morning", at, at + 4 * HOUR, () => morning(p, d)); }
    // Set to half past midnight, it still speaks of the day before.
    if (remind.evening.on && !p.days[d]?.closed) { const at = atMinute(d, inDay(remind.evening.at)); add("evening", at, Math.min(at + 4 * HOUR, atMinute(d, 1440 + 240)), evening); }
    if (remind.before.on) for (const x of startsOn(p, d)) { const start = atMinute(d, inDay(x.min)); add(`before:${x.id}`, start - remind.before.at * 6e4, start + 2 * 6e4, before(x)); }
    if (remind.bills.on) {
      const due = p.bills.filter((b) => b.next === d && !b.auto), week = p.bills.filter((b) => b.next === addDays(d, 7) && b.told !== b.next && !(b.auto && b.every === "month"));
      if (due.length || week.length) { const at = atMinute(d, remind.bills.at); add("bills", at, at + 12 * HOUR, () => bills(due, week)); }
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

/** What a reminder looks like: with what is next on the plan, or with something made up. */
export function exampleOf(p: Planner, kind: Reminder, now: number): Note {
  if (kind === "morning") return morning(p, dayOf(now));
  if (kind === "evening") return evening();
  if (kind === "bills") return { title: "A bill is due today", text: "Tap to tick it when it’s paid.", url: "/money/bills" };
  const today = dayOf(now), next = [0, 1, 2, 3, 4, 5, 6].flatMap((n) => startsOn(p, addDays(today, n))).find((x) => atMinute(x.date, inDay(x.min)) > now), early = p.profile.remind.before.at;
  return next ? before(next)(atMinute(next.date, inDay(next.min)) - early * 6e4) : { title: `Coffee with Ravi in ${many(early, "minute")}`, text: "Corner House", url: "/" };
}
