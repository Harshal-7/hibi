import { createHash } from "node:crypto";

import { z } from "zod";

import { addDays, afterMidnight, isDay, type Day } from "@/lib/day";
import { readTime } from "@/lib/planner/parse";
import { TONES, type Change, type FollowUp, type Habit, type HabitLog, type Interview } from "@/lib/planner/types";

import { Trouble } from "./trouble";

/**
 * What Michi, the job tracker and Claude may send, and what it does. An id is made from what the thing is, so
 * sending something again changes nothing. A time is one of the ordinary calendar: 1 am on the 21st is the end of
 * the 20th in Hibi.
 */
const words = (most: number) => z.string().overwrite((s) => s.replace(/\p{Cc}+/gu, " ")).trim().max(most), text = words(200).min(1);
const day = z.string().refine(isDay, "Write a day like 2027-01-31."), time = z.string().refine((s) => readTime(s) != null, "Write a time like 16:30."), minutes = z.number().int().min(5).max(1440);
const count = z.number().int().min(0).max(100_000), link = z.string().max(500).refine((s) => !s || /^https?:\/\/\S+$/i.test(s), "Use a link that starts with https.");

const trackerSchema = z.object({
  sent: count, replied: count,
  follow: z.array(z.object({ who: text, why: words(200).default(""), on: day })).max(200).default([]),
  interviews: z.array(z.object({ who: text, round: words(200).default(""), date: day, time, minutes: minutes.default(45), sheet: link.default("") })).max(100).default([]),
});
const michiSchema = z.object({ date: day });
const id = z.string().trim().min(1).max(200).optional(), when = { date: day.optional(), time: time.optional() };
/** Strict: a word that Hibi doesn't know is said, and not quietly dropped. */
const claudeSchema = z.object({
  add: z.array(z.union([
    z.strictObject({ todo: text, ...when, id }).refine((x) => !x.time || x.date, "A time needs a date."),
    z.strictObject({ event: text, date: day, time: time.optional(), minutes: minutes.default(60), id }),
    z.strictObject({ win: text, date: day.optional(), id }),
  ])).min(1).max(50),
}).strict();

/** Reads what was sent, or says which part of it is wrong. */
function read<T>(schema: z.ZodType<T>, body: unknown): T {
  const x = schema.safeParse(body);
  if (x.success) return x.data;
  // Of the three kinds of things, the one that was meant is the one with the fewest mistakes.
  let [issue] = x.error.issues, path = issue.path;
  while (issue.code === "invalid_union" && issue.errors.length) { [issue] = issue.errors.reduce((a, b) => (b.length < a.length ? b : a)); path = [...path, ...issue.path]; }
  throw new Trouble(`${path.join(".") || "The whole of it"}: ${issue.message}`);
}
const named = (kind: string, ...of: string[]) => `${kind}-${createHash("sha256").update(of.map((x) => x.trim().toLowerCase()).join("\n")).digest("base64url").slice(0, 22)}`;
/** A time of the ordinary calendar, in a day of the app. */
const placed = (date: Day, at: string) => { const min = readTime(at)!; return { date: afterMidnight(min) ? addDays(date, -1) : date, min }; };

// ---------- The job tracker ----------
/** Follow-ups that came from the tracker start like this, so the ones you wrote yourself are never taken away. */
const FOLLOW = "tracker-f";
export function fromTracker(p: { follows: FollowUp[]; interviews: Interview[] }, body: unknown): { numbers: { sent: number; replied: number }; changes: Change[] } {
  const { sent, replied, follow, interviews } = read(trackerSchema, body), changes: Change[] = [], ids = new Set<string>();
  for (const { who, why, on } of follow) {
    const id = named(FOLLOW, who, on), was = p.follows.find((f) => f.id === id);
    ids.add(id);
    // Ticked or put off in Hibi, it stays so.
    if (!was || was.who !== who || was.why !== why) changes.push({ do: "follow", row: { id, who, why, on: was?.on ?? on, done: was?.done ?? null } });
  }
  for (const f of p.follows) if (f.id.startsWith(`${FOLLOW}-`) && !f.done && !ids.has(f.id)) changes.push({ do: "remove", kind: "follow", id: f.id });
  for (const x of interviews) {
    // With the round: a company can have two of them. A new time for the same round moves it.
    const id = named("tracker-i", x.who, x.round), was = p.interviews.find((y) => y.id === id), { tile, icon, list, done, sheet } = was ?? { tile: TONES[id.charCodeAt(id.length - 1) % 6], icon: "briefcase" as const, list: [], done: false, sheet: "" };
    const row: Interview = { id, tile, icon, who: x.who, round: x.round, ...placed(x.date, x.time), len: x.minutes, sheet: sheet || x.sheet, list, done };
    if (!was || (Object.keys(row) as (keyof Interview)[]).some((k) => k !== "list" && row[k] !== was[k])) changes.push({ do: "interview", row });
  }
  return { numbers: { sent, replied }, changes };
}

// ---------- Michi ----------
export const readMichi = (body: unknown, today: Day): Day => {
  const { date } = read(michiSchema, body);
  if (date > addDays(today, 1) || date < addDays(today, -400)) throw new Trouble("date: This day is too far away.");
  return date;
};
/** Ticks it, or does nothing when it is ticked. What was counted already is never made less. */
export const tickHabit = (h: Pick<Habit, "id" | "target">, was: HabitLog | undefined, date: Day): Change[] => (was?.done ? [] : [{ do: "log", habitId: h.id, date, amount: Math.max(h.target, was?.amount ?? 0), done: true }]);

// ---------- Claude ----------
export type Added = Extract<Change, { do: "todo" | "event" | "win" }>;
/** `newId` is for what comes without an id. An id of the caller gets a name of its own, so it can't be the one of a row that is there. */
export function fromClaude(body: unknown, today: Day, newId: () => string): Added[] {
  return read(claudeSchema, body).add.map((x): Added => {
    const kind = "todo" in x ? "todo" : "event" in x ? "event" : "win", id = named("claude", kind, x.id ?? newId());
    if ("win" in x) return { do: "win", row: { id, text: x.win, date: x.date ?? today } };
    const at = x.date ? (x.time ? placed(x.date, x.time) : { date: x.date, min: null }) : { date: null, min: null };
    if ("todo" in x) return { do: "todo", row: { id, tile: "slate", icon: "square-check-big", title: x.todo, ...at, list: "inbox", repeat: "", anchor: null, main: false, movedFrom: null, goalId: null, doneOn: null, nextId: null } };
    return { do: "event", row: { id, tile: "violet", icon: "calendar-days", title: x.event, date: at.date ?? x.date, min: at.min, len: x.minutes, repeat: "", days: [], birthday: false, goalId: null } };
  });
}
