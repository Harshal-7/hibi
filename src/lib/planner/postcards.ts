import { addMonths, dayMonth, firstOfMonth, inYear, yearOf, type Day } from "@/lib/day";

import { ticksOn } from "./rules";
import type { Planner } from "./types";

/** Postcards: the line written when a day was closed comes back a month later, and once more after a year. */
export type Card = { day: Day; line: string; mood: number | null };

/** Every day with a line, the newest first. */
export const cards = (p: Planner): Card[] =>
  Object.entries(p.days).flatMap(([day, { line, mood }]) => (line.trim() ? [{ day, line: line.trim(), mood }] : [])).sort((a, b) => (a.day < b.day ? 1 : -1));

/** The two days a card comes back on. */
export const returns = (d: Day): [month: Day, year: Day] => [addMonths(d, 1), inYear(d, yearOf(d) + 1)];
/** The cards that come back on a day, the newest first. After a short month there can be more than one. */
export const backOn = (all: Card[], today: Day) => all.filter((c) => returns(c.day).includes(today));
/** When the next one comes back. */
export function nextBack(all: Card[], today: Day): Day | null {
  return all.flatMap((c) => returns(c.day).filter((d) => d > today)).sort()[0] ?? null;
}
/** The one to open with: what came back last, or the newest while nothing has come back yet. */
export function firstUp(all: Card[], today: Day): number {
  const last = all.map((c) => returns(c.day).findLast((d) => d <= today) ?? "").reduce((a, b) => (b > a ? b : a), "");
  return last ? all.findIndex((c) => returns(c.day).includes(last)) : 0;
}

export function byMonth(all: Card[]): { month: Day; cards: Card[] }[] {
  const out: { month: Day; cards: Card[] }[] = [];
  for (const c of all) {
    const month = firstOfMonth(c.day), last = out.at(-1);
    if (last?.month === month) last.cards.push(c); else out.push({ month, cards: [c] });
  }
  return out;
}

/** How far a day came: what was done of what there was. */
export function dayTrip(p: Planner, d: Day, today: Day): { done: number; total: number } {
  const xs = ticksOn(p, d, today);
  return { done: xs.filter((x) => x.done).length, total: xs.length };
}

/** Where a card stands between being written and coming back, seen from today. */
export function backText(d: Day, today: Day): string {
  const [month, year] = returns(d), on = (x: Day) => dayMonth(x, today);
  return month === today ? "Came back today, a month later" : year === today ? "Came back today, a year later" : today < month ? `Comes back on ${on(month)}` : today < year ? `Comes back again on ${on(year)}` : "";
}
