import { addDays, daysBetween, many, type Day } from "@/lib/day";

import type { Change, Mark, Planner, Rare, Tone } from "./types";

/** Only the last gaps count, so a rhythm of years ago fades. */
const MEMORY = 9;

/** The days from one time to the next, the newest first. */
export const gapsOf = (days: Day[]): number[] => days.slice(1).map((d, i) => daysBetween(d, days[i]));
/** How many days usually lie between two times: what was set, or the middle one of the gaps. Of two in the middle it is the longer one, so Hibi asks later rather than sooner. */
function usual({ every }: Rare, days: Day[]): number | null {
  const gaps = gapsOf(days).slice(0, MEMORY).sort((a, b) => a - b);
  return every ?? gaps[Math.floor(gaps.length / 2)] ?? null;
}

export type RareFacts = {
  rare: Rare;
  /** The days it was done, the newest first. */
  days: Day[];
  /** Days since the last time. null when it wasn't done yet. */
  ago: number | null;
  /** Its rhythm in days. null while there is nothing to go by. */
  every: number | null;
  /** How far through its rhythm it is: 1 when it is time again. null without a rhythm: then it only counts, and never asks. */
  age: number | null;
  /** It is time again. */
  due: boolean;
};
export function rareFacts(p: Planner, rare: Rare, today: Day): RareFacts {
  const days = p.did[rare.id] ?? [], ago = days.length ? daysBetween(days[0], today) : null, every = usual(rare, days), age = ago == null || every == null ? null : ago / every;
  return { rare, days, ago, every, age, due: age != null && age >= 1 };
}
const allFacts = (p: Planner, today: Day) => p.rares.map((r) => rareFacts(p, r, today));

/** What it is time for, the longest past its rhythm first. */
export const dueRares = (p: Planner, today: Day): RareFacts[] => allFacts(p, today).filter((f) => f.due).sort((a, b) => b.age! - a.age!);
/** What it is time for next, and in how many days. */
export function nextRare(p: Planner, today: Day): { rare: Rare; in: number } | null {
  const coming = allFacts(p, today).filter((f) => f.age != null && !f.due).map((f) => ({ rare: f.rare, in: f.every! - f.ago! }));
  return coming.sort((a, b) => a.in - b.in)[0] ?? null;
}
/** For Today: something whose time went by yesterday. It is said once, and never when it was done in time. */
export const rareToday = (p: Planner, today: Day): RareFacts | null => dueRares(p, today).find((f) => f.ago === f.every! + 1) ?? null;

/** How thirsty its plant looks, from 0 to 1: it starts to hang after seven tenths of its rhythm, half hangs when it is time, and is all the way down half a rhythm later. */
export const thirst = (age: number | null): number => (age == null ? 0 : Math.min(1, Math.max(0, age < 1 ? (age - 0.7) / 0.6 : age - 0.5)));

export const didOn = (rare: Rare, date: Day, on = true): Change => ({ do: "did", rareId: rare.id, date, on });
/** Everything that brings a deleted one back. */
export const rareBack = ({ rare, days }: Pick<RareFacts, "rare" | "days">): Change[] => [{ do: "rare", row: rare }, ...days.map((d) => didOn(rare, d))];

/** A number of days the way people say it: "12 days", "a month", "5 weeks", "8 months", "2 years". */
export function spanText(n: number): string {
  if (n === 7) return "a week";
  if (n < 14) return many(n, "day");
  if (n >= 28 && n <= 31) return "a month";
  if (n < 60) return many(Math.round(n / 7), "week");
  if (n >= 350 && n <= 380) return "a year";
  return n < 700 ? many(Math.round(n / 30.44), "month") : many(Math.round(n / 365.25), "year");
}
export const agoText = (n: number | null) => (n == null ? "Not yet" : n === 0 ? "Today" : n === 1 ? "Yesterday" : `${spanText(n)} ago`.replace(/^a/, "A"));
/** Its rhythm in words: what someone set exactly, what Hibi learned roughly. */
export const rhythmText = ({ rare, every }: Pick<RareFacts, "rare" | "every">) => (rare.every ? `You want it ${everyText(rare.every)}.` : every ? `Usually every ${spanText(every).replace(/^(a|1) /, "")}.` : "");

const UNITS = [[365, "year"], [30, "month"], [7, "week"], [1, "day"]] as const;
/** "1 week", "3 months", "45 days": exact, for what someone set. */
export function exactText(n: number): string {
  const [size, unit] = UNITS.find(([size]) => n % size === 0)!;
  return many(n / size, unit);
}
/** "every week", "every 3 months" */
export const everyText = (n: number) => `every ${exactText(n).replace(/^1 /, "")}`;
/** "10", "6 weeks" or "2 months" as days. null when it isn't one of these. */
export function readEvery(text: string): number | null {
  const [, n, unit = "d"] = text.trim().toLowerCase().match(/^(\d{1,4})\s*([dwmy])?[a-z]*$/) ?? [], size = UNITS.find(([, name]) => name[0] === unit)?.[0];
  const days = size && n ? +n * size : 0;
  return days >= 1 && days <= 3650 ? days : null;
}

/** The look of common things, by a word in their name. The first match counts. */
const KNOWN: [RegExp, Tone, Mark][] = [
  [/\b(call|ring|phone|text)\b/i, "slate", "phone"],
  [/\b(bed|sheets?|pillows?|mattress|blankets?)\b/i, "violet", "bed"],
  [/\b(hair|haircut|barber|beard|nails?)\b/i, "pink", "scissors"],
  [/\b(dentist|teeth|tooth|toothbrush)\b/i, "blue", "smile"],
  [/\b(plants?|garden|flowers?|repot)\b/i, "teal", "sprout"],
  [/\b(filters?|purifier|tank|kettle|bathroom|shower)\b/i, "teal", "droplets"],
  [/\b(back ?up|laptop|computer|phone photos|disk)\b/i, "red", "hard-drive"],
  [/\b(bike|bicycle|cycle|scooter)\b/i, "orange", "bike"],
  [/\b(car|oil|tyres?|tires?|service|repair)\b/i, "orange", "wrench"],
  [/\b(doctor|blood|check-?up|medicine|vaccine|vitamins?)\b/i, "red", "pill"],
  [/\b(eyes?|glasses|lenses)\b/i, "blue", "glasses"],
  [/\b(dogs?|cats?|vet|pet)\b/i, "orange", "paw-print"],
  [/\b(laundry|washing|curtains?|towels?)\b/i, "blue", "washing-machine"],
  [/\b(clothes|wardrobe|shoes|jackets?)\b/i, "violet", "shirt"],
  [/\b(passwords?|keys?|locks?)\b/i, "slate", "key-round"],
  [/\b(fridge|kitchen|oven|stove|cook)\b/i, "orange", "utensils"],
  [/\b(bank|tax|taxes|bills?)\b/i, "teal", "banknote"],
  [/\b(home|house|room|floors?|windows?|vacuum|tidy|dust)\b/i, "teal", "house"],
];
export const lookFor = (name: string): { tile: Tone; icon: Mark } => {
  const known = KNOWN.find(([word]) => word.test(name));
  return known ? { tile: known[1], icon: known[2] } : { tile: "teal", icon: "sprout" };
};
/** To start with on an empty shelf. */
export const COMMON = ["Change the sheets", "Haircut", "Dentist", "Water filter", "Back up the laptop", "Call home"];
/** Rough answers to "When was it?", for a day nobody knows exactly. */
export const roughly = (today: Day): [string, Day][] => [0, 1, 7, 30].map((n) => [agoText(n), addDays(today, -n)]);
