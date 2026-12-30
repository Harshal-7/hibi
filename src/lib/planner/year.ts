import { addDays, dayMonth, daysBetween, many, MONTH_NAMES, yearOf, type Day } from "@/lib/day";

import { earliest, habitStates } from "./rules";
import type { Habit, Planner } from "./types";

/** The year in colours: what each day of a year shows, and what can be said about the year so far. */

/** A mood from 0 (rough) to 4 (great) counts as a good day from here on. */
const GOOD = 3;
/** A closed day has its mood, or "bud" without one. The others: a day gone by that is still open, today, still to come, before Hibi. */
type MoodSpot = 0 | 1 | 2 | 3 | 4 | "bud" | "open" | "now" | "next" | "none";
/** Done, the week's free miss, missed, a rest day. */
export type HabitSpot = "on" | "free" | "miss" | "off" | "now" | "next" | "none";
export type Spot = MoodSpot | HabitSpot;

export const daysIn = (year: number): Day[] => Array.from({ length: daysBetween(`${year}-01-01`, `${year + 1}-01-01`) }, (_, i) => addDays(`${year}-01-01`, i));

const FLOWERS = [0, 1, 2, 3, 4] as const;
/** The flower of a mood. A closed day without one stays a bud. */
export const flowerOf = (mood: number | null) => (mood == null ? "bud" : (FLOWERS[mood] ?? "bud"));

export function moodSpot(p: Planner, d: Day, today: Day): MoodSpot {
  const note = p.days[d];
  if (note?.closed) return flowerOf(note.mood);
  return d > today ? "next" : d === today ? "now" : d < p.profile.startedOn ? "none" : "open";
}
export function habitSpots(p: Planner, h: Habit, days: Day[], today: Day): HabitSpot[] {
  const from = earliest(p, h), states = habitStates(p, h, days, today);
  return days.map((d, i) => (d < from ? "none" : states[i]));
}

/** The first day that can be opened in a year: the first one in Hibi, or an earlier one that was filled in. */
export const firstDay = (p: Planner, year: number): Day => daysIn(year).find((d) => d >= p.profile.startedOn || p.days[d]?.closed) ?? `${year}-01-01`;
/** The years to look at, the oldest first: this one, and every year with a closed day. */
export function years(p: Planner, today: Day): number[] {
  const all = new Set([yearOf(today)]);
  for (const d in p.days) if (p.days[d].closed) all.add(yearOf(d));
  return [...all].sort();
}
/** The day a year opens at: the last one that was closed, or else today. */
export function lastFilled(p: Planner, year: number, today: Day): Day {
  const closed = daysIn(year).filter((d) => d <= today && p.days[d]?.closed);
  return closed.at(-1) ?? (yearOf(today) === year ? today : `${year}-12-31`);
}

type Run = { n: number; from: Day; to: Day };
/** The longest row of days that count. A day that is passed over neither counts nor ends it. Of two equal rows the later one. */
function longest(days: Day[], how: (d: Day) => "counts" | "over" | "ends"): Run | null {
  let best: Run | null = null, n = 0, from = "";
  for (const d of days) {
    const is = how(d);
    if (is === "ends") n = 0;
    if (is !== "counts") continue;
    if (!n++) from = d;
    if (n >= (best?.n ?? 0)) best = { n, from, to: d };
  }
  return best;
}
/** The month with the most of something, or two that share the first place. Nothing while there is only one month to choose from. */
function fullest(days: Day[], is: (d: Day) => boolean, counts: (d: Day) => boolean): { months: number[]; n: number } | null {
  const n = Array<number>(12).fill(0), seen = new Set<number>();
  for (const d of days) { const m = +d.slice(5, 7) - 1; if (counts(d)) seen.add(m); if (is(d)) n[m]++; }
  const most = Math.max(...n), months = n.flatMap((x, m) => (x === most ? [m] : []));
  return seen.size > 1 && most > 1 && months.length < 3 ? { months, n: most } : null;
}
const spanText = (from: Day, to: Day) => (from.slice(5, 7) === to.slice(5, 7) ? `${+from.slice(8)} to ${dayMonth(to)}` : `${dayMonth(from)} to ${dayMonth(to)}`);

type YearFacts = { filled: number; asked: number; good: number; run: Run | null; best: { months: number[]; n: number } | null };
export function yearFacts(p: Planner, year: number, today: Day): YearFacts {
  const days = daysIn(year).filter((d) => d <= today), closed = (d: Day) => !!p.days[d]?.closed, good = (d: Day) => closed(d) && (p.days[d].mood ?? -1) >= GOOD;
  return {
    filled: days.filter(closed).length,
    // Today is only asked for once it is done.
    asked: days.filter((d) => closed(d) || (d >= p.profile.startedOn && d < today)).length,
    good: days.filter(good).length, run: longest(days, (d) => (good(d) ? "counts" : "ends")), best: fullest(days, good, closed),
  };
}
/** The same for one habit. Its run goes on over a free miss, as everywhere in Hibi. */
export function habitFacts(p: Planner, h: Habit, year: number, today: Day): YearFacts {
  const days = daysIn(year).filter((d) => d <= today), spots = habitSpots(p, h, days, today), at = new Map(days.map((d, i) => [d, spots[i]])), on = (d: Day) => at.get(d) === "on", counts = (d: Day) => ["on", "miss", "free"].includes(at.get(d) ?? "");
  const n = days.filter(on).length;
  return { filled: n, asked: days.filter(counts).length, good: n, run: longest(days, (d) => (on(d) ? "counts" : at.get(d) === "miss" ? "ends" : "over")), best: fullest(days, on, counts) };
}

/** A few true sentences. Only what there are enough days for. */
export function yearSays(f: YearFacts, year: number, today: Day, habit?: Habit): string[] {
  const over = year < yearOf(today), out: string[] = [];
  if (!f.filled) return out;
  if (habit?.pattern === "times") out.push(`Done on ${many(f.filled, "day")}${over ? "" : " so far"}.`);
  else if (habit) out.push(f.filled === f.asked ? `Done every time, ${many(f.filled, "day")}${over ? "" : " so far"}.` : `Done on ${f.filled} of ${f.asked} days.`);
  else out.push(f.filled === f.asked ? `${f.filled === 1 ? "The first day is" : `All ${f.filled} days are`} filled in.` : `${f.filled} of ${f.asked} days ${f.filled === 1 ? "is" : "are"} filled in.`);
  if (f.run && f.run.n > 2 && (!habit || habit.pattern === "days")) out.push(`The longest run${habit ? `: ${f.run.n} times` : ` of good days is ${f.run.n} days`}, ${spanText(f.run.from, f.run.to)}.`);
  if (f.best) out.push(`${f.best.months.map((m) => MONTH_NAMES[m]).join(" and ")} had the most${habit ? "" : " good days"}: ${f.best.n}${f.best.months.length > 1 ? " each" : ""}.`);
  return out;
}
