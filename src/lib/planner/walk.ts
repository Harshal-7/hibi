import { weekOf, type Day } from "@/lib/day";

import { ONE_WALK } from "./changes";
import type { Habit, HabitLog, Planner } from "./types";

/** A stop on the way around the island. `the` is its name inside a sentence, `km` how far it is from home. */
export type Stop = { name: string; the: string; km: number };
/** Each stop with its way from the one before. */
const LEGS: [name: string, the: string, km: number][] = [
  ["Home", "home", 0], ["Stone bridge", "the stone bridge", 5], ["Little station", "the little station", 4], ["Harbour", "the harbour", 4], ["Palm beach", "Palm beach", 5], ["Turtle bay", "Turtle bay", 4],
  ["Old banyan", "the old banyan", 4], ["Temple steps", "the temple steps", 5], ["Tea stall", "the tea stall", 5], ["Lantern cave", "the lantern cave", 4], ["The fort", "the fort", 6], ["Rope bridge", "the rope bridge", 5],
  ["Waterfall", "the waterfall", 4], ["Hot spring", "the hot spring", 5], ["Snow hut", "the snow hut", 5], ["Red gate", "the red gate", 5], ["Blossom lane", "Blossom lane", 5], ["Bamboo wood", "the bamboo wood", 6],
  ["Rice steps", "the rice steps", 4], ["Windmills", "the windmills", 5], ["Star hill", "Star hill", 5], ["Lighthouse", "the lighthouse", 7], ["Sunflower field", "the sunflower field", 6], ["Beach hut", "the beach hut", 6],
];
/** Once around the island. From the beach hut it is 6 km home. */
export const ROUND = 120;
export const STOPS: Stop[] = LEGS.map(([name, the], i) => ({ name, the, km: LEGS.slice(0, i + 1).reduce((n, leg) => n + leg[2], 0) }));

/** The habit that moves you: the chosen one, the first with footsteps on it, or the first that is called a walk. */
export const walkHabit = ({ habits, profile: { walk } }: Planner): Habit | null => habits.find((h) => h.id === walk?.habitId) ?? habits.find((h) => h.icon === "footprints") ?? habits.find((h) => /\bwalk/i.test(h.name)) ?? null;
/** What one time of a habit goes that only says yes: now, or on a day before it was changed. */
export const eachWalk = ({ profile: { walk } }: Planner, day?: Day) => (day && walk?.before?.find((x) => day < x.to)?.km) || (walk?.km ?? ONE_WALK);
/** How much of a habit is one km, when it says by itself how far it went: 12 minutes, 1300 steps. Else null, and one time goes as far as is set. */
export const perKm = (h: Habit): number | null => (h.type === "mins" ? 12 : h.type !== "count" ? null : /^(km|kilomet)/i.test(h.unit.trim()) ? 1 : /^step/i.test(h.unit.trim()) ? 1300 : null);
/** A day that was done with a small part of today's goal, or with many times of it, was counted in something else then: the habit was changed since. */
const otherUnit = (h: Habit, { amount, done }: HabitLog, per: number) => done && ((amount === 1 && h.target > 1) || amount * 5 < h.target || (amount > h.target * 5 && amount / per > 15));
function kmOf(h: Habit, log: HabitLog, each: number): number {
  const per = perKm(h);
  return per && !otherUnit(h, log, per) ? log.amount / per : log.done ? each : 0;
}

export type Walked = {
  habit: Habit | null;
  /** In all, and on each day with a walk, the oldest first. */
  km: number; days: [Day, number][];
  /** Full rounds so far, and how far this one has come. */
  rounds: number; at: number;
  /** The stop you passed last, the one that is next (24 is home again), and how far it is. */
  last: number; next: number; left: number;
  /** How many more walks that is, going by the last few. */
  walks: number;
};
const round2 = (n: number) => Math.round(n * 100) / 100;
export function walked(p: Planner): Walked {
  const habit = walkHabit(p), each = eachWalk(p), days = habit ? Object.entries(p.logs[habit.id] ?? {}).map(([d, log]): [Day, number] => [d, kmOf(habit, log, eachWalk(p, d))]).filter(([, km]) => km > 0).sort(([a], [b]) => (a < b ? -1 : 1)) : [];
  const km = round2(days.reduce((n, [, x]) => n + x, 0)), rounds = Math.floor(km / ROUND), at = round2(km - rounds * ROUND), last = STOPS.findLastIndex((s) => s.km <= at), left = round2((STOPS[last + 1]?.km ?? ROUND) - at);
  const recent = days.slice(-5), usual = recent.length ? recent.reduce((n, [, x]) => n + x, 0) / recent.length : each;
  return { habit, km, days, rounds, at, last, next: last + 1, left, walks: Math.max(1, Math.ceil(round2(left / usual))) };
}
/** The next `n` stops, and how far each is from here. */
export const ahead = ({ last, at }: Walked, n: number) => Array.from({ length: n }, (_, i) => { const k = last + 1 + i; return { stop: k % STOPS.length, km: round2(STOPS[k % STOPS.length].km + (k >= STOPS.length ? ROUND : 0) - at) }; });
/** The day each stop was reached for the first time. Home counts from the first walk. */
export function reachedOn({ days }: Walked): (Day | null)[] {
  let km = 0;
  const sums = days.map(([d, x]): [Day, number] => [d, (km = round2(km + x))]);
  return STOPS.map((s) => sums.find(([, n]) => n >= s.km)?.[0] ?? null);
}
/** How far it went on each day of this week, Monday to Sunday. */
export const weekWalks = ({ days }: Walked, today: Day) => weekOf(today).map((d) => ({ d, km: days.find(([x]) => x === d)?.[1] ?? 0 }));
/** What a walk brought: the stop it reached, or a full round. Nothing when it ends on the way. */
export function walkNews(before: Planner, after: Planner): string | null {
  const a = walked(before), b = walked(after), of = (w: Walked) => w.rounds * STOPS.length + w.last;
  if (b.km <= a.km || of(b) <= of(a)) return null;
  return b.rounds > a.rounds ? "You walked all the way around the island." : `You reached ${STOPS[b.last].the}.`;
}
/** "3 km", "2.4 km". Never 0 for what is still to go. */
export const kmText = (km: number) => `${Math.max(0.1, Math.round(km * 10) / 10)} km`;
