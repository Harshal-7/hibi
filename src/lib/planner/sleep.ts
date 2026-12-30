import { addDays, afterMidnight, clock, inDay, shortClock, type Day } from "@/lib/day";

import type { Change, Planner } from "./types";

/** How much of the moon is lit: eight hours of sleep are a full one. */
export const litOf = (len: number) => Math.min(1, len / 480);
/** A night with both its times. Like `Night`, they count from the midnight before getting up. */
export type Slept = { bed: number; up: number; len: number };
/** Nobody would feel a quarter of an hour. */
export const alike = (more: number) => Math.abs(more) < 15;
export function sleptOn(p: Planner, date: Day): Slept | null {
  const { bed = null, up = null } = p.nights[date] ?? {};
  return bed != null && up != null && up > bed ? { bed, up, len: up - bed } : null;
}
/** The nights of the last `n` days up to this one that are filled in, the oldest first. */
export const sleptTo = (p: Planner, date: Day, n: number): Slept[] => Array.from({ length: n }, (_, i) => sleptOn(p, addDays(date, i - n + 1))).filter((x) => x != null);

/** To five minutes. */
const five = (min: number) => Math.round(min / 5) * 5;
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const middle = (xs: number[]) => { const s = xs.toSorted((a, b) => a - b), half = s.length >> 1; return s.length % 2 ? s[half] : (s[half - 1] + s[half]) / 2; };

/** What nights are mostly like: the middle of the last thirty. Eight of ten times to bed are between `early` and `late`. Nothing until there are three nights. */
export function usual(p: Planner, today: Day): { bed: number; early: number; late: number; up: number; len: number } | null {
  const xs = sleptTo(p, today, 30), beds = xs.map((x) => x.bed).toSorted((a, b) => a - b), tenth = Math.floor(beds.length / 10);
  if (xs.length < 3) return null;
  return { bed: five(middle(beds)), early: Math.floor(beds[tenth] / 15) * 15, late: Math.ceil(beds[beds.length - 1 - tenth] / 15) * 15, up: five(middle(xs.map((x) => x.up))), len: five(middle(xs.map((x) => x.len))) };
}
/** How much longer the last seven nights were than those of the four weeks before. Nothing while there are too few to say. */
export function lately(p: Planner, today: Day): number | null {
  const week = sleptTo(p, today, 7).map((x) => x.len), before = sleptTo(p, addDays(today, -7), 28).map((x) => x.len);
  return week.length < 3 || before.length < 5 ? null : five(mean(week) - mean(before));
}

/** Closing the day this late means going to bed. Earlier it says nothing about the night. */
const bedAt = (minute: number): number | null => (afterMidnight(minute) ? five(minute) : minute >= 1260 ? five(minute) - 1440 : null);
/** What closing a day says about the night after it. Nothing when that day is over already, or the night is filled in. */
export function bedOf(p: Planner, closed: Day, today: Day, minute: number): Change[] {
  const date = addDays(closed, 1), bed = closed === today ? bedAt(minute) : null;
  return bed == null || sleptOn(p, date) ? [] : [{ do: "night", date, bed, up: null }];
}
/** Puts a night back as it is now. */
export const nightBack = (p: Planner, date: Day): Change => ({ do: "night", date, bed: p.nights[date]?.bed ?? null, up: p.nights[date]?.up ?? null });

/** When someone may be getting up: from an hour before the usual time to two hours after it. Without one, from 4 to 10 am. */
const rising = (often: { up: number } | null): [from: number, to: number] => (often ? [often.up - 60, often.up + 120] : [240, 600]);
/**
 * A night before anyone said how it was: from when the day before was closed, and for last night to the first look at Hibi that can
 * have been getting up. The usual times where that is missing. Not later than `now`, unless that leaves less than an hour of sleep.
 */
export function guess(p: Planner, date: Day, today: Day, looks: number[], now: number): { bed: number; up: number } {
  const often = usual(p, today), closed = p.nights[date]?.bed, [from, to] = rising(often);
  // Who closes the day long before the usual hours stays up afterwards.
  const bed = closed != null && (!often || closed >= often.early - 30) ? closed : (often?.bed ?? -60), up = often?.up ?? 420;
  const look = looks.find((min) => min >= Math.max(from, bed + 120) && min <= to);
  return { bed, up: Math.max(bed + 60, date === today ? five(Math.min(look ?? up, inDay(now))) : up) };
}
/** Today asks about last night in the morning, once Hibi knows something: the day was closed, or nights were filled in lately. */
export function asks(p: Planner, today: Day, minute: number): boolean {
  const [from, to] = rising(usual(p, today));
  return !afterMidnight(minute) && minute >= from && minute < Math.max(720, to) && !sleptOn(p, today) && (p.nights[today]?.bed != null || sleptTo(p, today, 14).length > 0);
}

/** Where a night may lie: to bed from 6 pm on, up by 6 pm, and a quarter of an hour at least. */
const EARLIEST = -360, LATEST = 1080, LEAST = 15;
/** The next quarter of an hour. A time between two of them goes to the nearer one on its way. */
export const quarter = (min: number, on: boolean) => (on ? Math.floor(min / 15) + 1 : Math.ceil(min / 15) - 1) * 15;
/** A night with one time changed. The other one stays, so the changed one stops short of it. */
export const withBed = ({ up }: { up: number }, bed: number) => ({ up, bed: Math.min(up - LEAST, Math.max(EARLIEST, bed)) });
export const withUp = ({ bed }: { bed: number }, up: number) => ({ bed, up: Math.max(bed + LEAST, Math.min(LATEST, up)) });

/** A line may break before a time, never inside one. */
const whole = (text: string) => text.replaceAll(" ", "\u00a0"), onClock = (min: number) => (min + 1440) % 1440;
/** -20 -> "11:40 pm" */
export const clockOf = (min: number) => whole(clock(onClock(min)));
/** The same in a sentence: "11 pm", "midnight". */
export const timeText = (min: number) => ({ 0: "midnight", 720: "noon" })[onClock(min)] ?? whole(shortClock(onClock(min)));
/** 430 -> "7 h 10" */
export const hours = (len: number) => whole(len < 60 ? `${len} min` : `${Math.floor(len / 60)} h${len % 60 ? ` ${len % 60}` : ""}`);
