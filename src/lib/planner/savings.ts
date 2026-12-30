import { addDays, addMonths, dayNo, daysInMonth, firstOfMonth, lastOfMonth, monthName, monthText, yearOf, type Day } from "@/lib/day";

import { monthOf } from "./money";
import type { Flow, Payment, Planner, Target } from "./types";

type River = Pick<Planner, "flows" | "payments">;
type Mine = River & Pick<Planner, "profile">;

// ---------- A normal month ----------
export type NormalMonth = { month: Day; gone: number; /** Single payments so large that they may be a thing of once. */ large: Payment[]; /** What went out without the ones that are left out. */ counted: number };
/** A sum nobody has to be exact about. */
const about = (n: number) => (n < 1000 ? Math.round(n) : Math.round(n / 100) * 100);
/**
 * What usually goes out: the average of the last three full months. The month in which someone began to write things
 * down is only full when that was in its first week.
 */
export function normalOf(p: Mine, today: Day): { months: NormalMonth[]; each: number | null } {
  const outs = new Set(p.flows.filter((f) => f.way === "out").map((f) => f.id)), paid = p.payments.filter((x) => outs.has(x.flowId)), began = paid.reduce<Day | null>((a, x) => (a && a < x.date ? a : x.date), null);
  const months = [-3, -2, -1].map((n) => addMonths(firstOfMonth(today), n)).flatMap((month): NormalMonth[] => {
    const { gone } = monthOf(p, month, today);
    if (!gone || (began && began >= addDays(month, 7))) return [];
    const large = paid.filter((x) => firstOfMonth(x.date) === month && x.amount > gone / 4).sort((a, b) => b.amount - a.amount);
    return [{ month, gone, large, counted: gone - large.filter((x) => p.profile.money.leftOut.includes(x.id)).reduce((n, x) => n + x.amount, 0) }];
  });
  return { months, each: months.length ? about(months.reduce((n, m) => n + m.counted, 0) / months.length) : null };
}

/** Longer than this nobody can say. */
const MOST_MONTHS = 600;
/** How many months the savings last, or null while that isn't known. */
export function lastsFor(p: Mine, today: Day): number | null {
  const { savings, normal } = p.profile.money, each = normal ?? normalOf(p, today).each;
  return savings && each ? Math.min(MOST_MONTHS, savings / each) : null;
}
/** 7.4 -> "7½ months" */
export function monthsText(n: number): string {
  const h = Math.round(n * 2);
  return !h ? "A few days" : n >= 24 ? `More than ${Math.floor(n / 12)} years` : `${h > 1 ? h >> 1 : ""}${h % 2 ? `${h > 1 ? "\u200a" : ""}½` : ""} ${h < 3 ? "month" : "months"}`;
}
/** The day the savings end, counted from the first of next month. */
export function endOf(n: number, today: Day): Day {
  const m = addMonths(firstOfMonth(today), 1 + Math.floor(n));
  return addDays(m, Math.floor((n % 1) * daysInMonth(m)));
}
/** "the middle of September" */
export function endText(n: number, today: Day): string {
  const e = endOf(n, today), day = dayNo(e);
  return `${day < 11 ? "the start" : day < 21 ? "the middle" : "the end"} of ${monthText(e, today)}`;
}

/** In the first days of a month: what was left of the one before, while nobody has said where that goes. */
export function leftOver(p: Mine, today: Day): { month: Day; left: number } | null {
  const { savings, asked } = p.profile.money, month = addMonths(firstOfMonth(today), -1);
  if (dayNo(today) > 7 || savings == null || asked === month.slice(0, 7)) return null;
  const { left } = monthOf(p, month, today);
  return left > 0 ? { month, left } : null;
}

// ---------- Budget ----------
export type Limit = { flow: Flow; of: number; gone: number; /** Below zero when it is over. */ left: number };
/** What the places with a limit still have this month. */
export function limitsOf(p: Mine, today: Day): Limit[] {
  return monthOf(p, today, today).outs.flatMap(({ flow, amount: gone }) => { const of = p.profile.limits[flow.id]; return of ? [{ flow, of, gone, left: of - gone }] : []; });
}
/** What usually goes to a place in a month, as a round number: the middle one of the last three. 0 when nothing did. */
export function usualAt(p: River, flowId: string, today: Day): { near: number; step: number } {
  const was = [-3, -2, -1].map((n) => monthOf(p, addMonths(firstOfMonth(today), n), today).outs.find((x) => x.flow.id === flowId)?.amount ?? 0).filter(Boolean).sort((a, b) => a - b), usual = was[was.length >> 1] ?? 0, step = usual > 5000 ? 500 : 100;
  return { near: Math.round(usual / step) * step, step };
}
/** What to put aside each month, this one too, to have it all by then. */
export function eachMonth({ has, needs, by }: Pick<Target, "has" | "needs" | "by">, today: Day): number {
  const left = Math.max(0, needs - has);
  if (!by || !left) return 0;
  const months = Math.max(1, (yearOf(by) - yearOf(today)) * 12 + +by.slice(5, 7) - +today.slice(5, 7) + 1);
  return Math.min(left, Math.ceil(left / months / 100) * 100);
}
/** The end of the month `n` months from the one `by` is in. */
export const monthEnd = (by: Day, n: number): Day => lastOfMonth(addMonths(firstOfMonth(by), n));
/** "October, November and December" */
export const namesOf = (months: NormalMonth[]) => { const names = months.map((m) => monthName(m.month)); return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? ""); };
