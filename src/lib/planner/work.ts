import { addDays, daysBetween, type Day } from "@/lib/day";

import type { FollowUp, Interview, Planner } from "./types";

/** At most three messages a day. More would only wait on the list. */
export const FEW = 3;
const byDay = (a: FollowUp, b: FollowUp) => a.on.localeCompare(b.on);
/** Who to write to today, still open. Three a day, with the ones already sent. */
export function openFollows({ follows }: Pick<Planner, "follows">, today: Day): FollowUp[] {
  const sent = follows.filter((f) => f.done === today).length;
  return follows.filter((f) => !f.done && f.on <= today).sort(byDay).slice(0, Math.max(0, FEW - sent));
}
/** The ones of today, sent or not, in an order that doesn't jump when one is ticked. */
export function followsToday(p: Pick<Planner, "follows">, today: Day): FollowUp[] {
  const open = openFollows(p, today);
  return p.follows.filter((f) => f.done === today || open.includes(f)).sort(byDay);
}
/** The ones that wait for another day. */
export const laterFollows = (p: Pick<Planner, "follows">, today: Day): FollowUp[] => { const open = openFollows(p, today); return p.follows.filter((f) => !f.done && !open.includes(f)).sort(byDay); };
/** Writing to someone who has the interview behind them can wait three days. */
export const LATER = 3;
export const later = (f: FollowUp, today: Day): FollowUp => ({ ...f, on: addDays(today, LATER) });

/** The interviews still to come, the next one first. */
export const coming = ({ interviews }: Pick<Planner, "interviews">, today: Day): Interview[] => interviews.filter((x) => x.date >= today && !x.done).sort((a, b) => a.date.localeCompare(b.date) || a.min - b.min);
/** The ones that are over, the last one first. */
export const past = ({ interviews }: Pick<Planner, "interviews">, today: Day): Interview[] => interviews.filter((x) => x.date < today || x.done).sort((a, b) => b.date.localeCompare(a.date) || b.min - a.min);
export const readyOf = (x: Interview) => x.list.filter((y) => y.k).length;
/** Everything on its list is ticked. Without a list nobody knows. */
export const isReady = (x: Interview) => x.list.length > 0 && readyOf(x) === x.list.length;
/** "in 1 h 50 min", "now", "tomorrow", "in 6 days" */
export function until(x: Pick<Interview, "date" | "min">, today: Day, minute: number): string {
  const days = daysBetween(today, x.date), left = x.min - minute;
  if (days) return days === 1 ? "tomorrow" : `in ${days} days`;
  return left > 59 ? `in ${Math.floor(left / 60)} h${left % 60 ? ` ${left % 60} min` : ""}` : left > 0 ? `in ${left} min` : "now";
}
