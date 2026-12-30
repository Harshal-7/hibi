import { addDays, addMonths, dayFrom, daysBetween, firstOfMonth, yearOf, type Day } from "@/lib/day";

import { fixedIn, takeAmount } from "./money";
import { capital, MONTH, monthNumber } from "./parse";
import type { Bill, Change, Flow, Planner } from "./types";

type Money = Pick<Planner, "bills" | "flows">;

/** The day it is due `n` times after its first one. */
const nth = (b: Pick<Bill, "anchor" | "every">, n: number): Day => addMonths(b.anchor, n * (b.every === "month" ? 1 : 12));
/** The first day it is due after `d`. */
export function dueAfter(b: Pick<Bill, "anchor" | "every">, d: Day): Day {
  for (let n = 0; ; n++) { const x = nth(b, n); if (x > d) return x; }
}
/** The day it was due before `next`, or null for the first time. */
export function dueBefore(b: Pick<Bill, "anchor" | "every" | "next">): Day | null {
  let last: Day | null = null;
  for (let n = 0; ; n++) { const x = nth(b, n); if (x >= b.next) return last; last = x; }
}
/** Whether it is due on a day still to come, after `next`. */
export const fallsOn = (b: Bill, d: Day): boolean => d === b.next || (d > b.next && nth(b, monthsFrom(b, d)) === d);
/** How often it is due up to and with `last`. One that is late counts too. */
export function timesUntil(b: Bill, last: Day): number {
  let n = 0;
  for (let d = b.next; d <= last; d = dueAfter(b, d)) n++;
  return n;
}
const monthsFrom = (b: Bill, d: Day) => { const months = (+d.slice(0, 4) - +b.anchor.slice(0, 4)) * 12 + +d.slice(5, 7) - +b.anchor.slice(5, 7); return b.every === "month" ? months : Math.floor(months / 12); };

/** Where bills go on the river when they have no place of their own. */
const PLACE = { id: "bills", name: "Bills", tile: "slate", icon: "zap", way: "out", monthly: [] } as const satisfies Omit<Flow, "sort">;
export const placeOf = (p: Money, b: Pick<Bill, "flowId">): Flow | undefined =>
  p.flows.find((f) => f.id === b.flowId) ?? p.flows.find((f) => f.way === "out" && f.name.trim().toLowerCase() === "bills") ?? p.flows.find((f) => f.id === PLACE.id);
/** The same each time, so paying one twice is paying it once, on any device. */
const paymentId = (b: Bill, due: Day) => `bill-${b.id.slice(0, 48)}-${due}`;

/**
 * Pays a bill on the day `on`: the amount goes on the river, and the bill goes on to its next day. A place that has
 * a monthly amount counts it already, so nothing is added there.
 */
export function payBill(p: Money, b: Bill, on: Day): { now: Change[]; undo: Change[] } {
  const place = placeOf(p, b), flow: Flow = place ?? { ...PLACE, monthly: [], sort: Math.max(0, ...p.flows.map((f) => f.sort)) + 1 }, counted = fixedIn(flow, on) > 0, id = paymentId(b, b.next);
  return {
    now: [
      ...(place || counted ? [] : [{ do: "flow", row: flow } as const]),
      ...(counted ? [] : [{ do: "payment", row: { id, flowId: flow.id, date: on, amount: b.amount, note: b.name } } as const]),
      { do: "bill", row: { ...b, next: dueAfter(b, b.next), paidOn: on } },
    ],
    undo: [{ do: "bill", row: b }, ...(counted ? [] : [{ do: "remove", kind: "payment", id } as const]), ...(place || counted ? [] : [{ do: "remove", kind: "flow", id: flow.id } as const])],
  };
}
/** Takes the last payment back. */
export function unpayBill(b: Bill): Change[] {
  const due = dueBefore(b);
  return due ? [{ do: "remove", kind: "payment", id: paymentId(b, due) }, { do: "bill", row: { ...b, next: due, paidOn: null } }] : [];
}
/** Bills that are taken from the account go on the river on their own day, also when nobody looked for a while. */
export function autoBills(p: Money, today: Day): Change[] {
  const out: Change[] = [];
  let made = false;
  for (let b of p.bills) while (b.auto && b.next <= today) {
    const { now } = payBill(p, b, b.next);
    out.push(...now.filter((c) => c.do !== "flow" || !made));
    made ||= now.some((c) => c.do === "flow");
    b = { ...b, next: dueAfter(b, b.next), paidOn: b.next };
  }
  return out;
}

/** The bill to speak of over the list on Today: from a week before on, until someone says "Got it". What is taken every month by itself needs no word. */
export const soonBill = ({ bills }: Pick<Planner, "bills">, today: Day): Bill | undefined =>
  bills.filter((b) => { const n = daysBetween(today, b.next); return n > 0 && n < 8 && b.told !== b.next && !(b.auto && b.every === "month"); }).sort((a, b) => a.next.localeCompare(b.next))[0];
export const everyText = (b: Pick<Bill, "every">) => (b.every === "month" ? "Every month" : "Every year");

// ---------- Writing one down ----------
/** The ones most people have, to begin with one tap. */
export const COMMON: Pick<Bill, "name" | "tile" | "icon" | "every">[] = [
  { name: "Phone", tile: "blue", icon: "phone", every: "month" }, { name: "Internet", tile: "slate", icon: "wifi", every: "month" }, { name: "Electricity", tile: "orange", icon: "zap", every: "month" },
  { name: "Music", tile: "pink", icon: "music", every: "month" }, { name: "Insurance", tile: "red", icon: "heart", every: "year" }, { name: "Website", tile: "violet", icon: "globe", every: "year" },
];
/** The colour and the icon of a bill with a name like that. */
export function lookOf(name: string): Pick<Bill, "tile" | "icon"> {
  const { tile, icon } = COMMON.find((c) => name.toLowerCase().includes(c.name.toLowerCase())) ?? { tile: "teal" as const, icon: "repeat" as const };
  return { tile, icon };
}

const first = (n: number, day: (i: number) => Day | null, today: Day) => Array.from({ length: n }, (_, i) => day(i)).find((d) => d && d >= today) ?? null;
/** The next day with that number, today included. The 31st waits for a month that has one. */
const nextDay = (day: number, today: Day) => first(3, (i) => { const m = addMonths(firstOfMonth(today), i); return dayFrom(yearOf(m), +m.slice(5, 7), day); }, today);
/** The next one of a date. Eight years, for 29 February. */
const nextDate = (day: number, month: number, today: Day) => first(9, (i) => dayFrom(yearOf(today) + i, month, day), today);
const NO = "(0?[1-9]|[12]\\d|3[01])", TH = "(?:st|nd|rd|th)";
export type SaidBill = { name: string; amount: number | null; next: Day | null; every: Bill["every"] };
/** What a line says: "Internet 900 on the 5th", "Insurance 9800 12 April every year". */
export function readBill(text: string, today: Day): SaidBill {
  let rest = text, next: Day | null = null, every: Bill["every"] = "month";
  const take = (source: string, got: (m: string[]) => void) => {
    const m = new RegExp(`(?<![\\p{L}\\p{N}.,])(?:${source})(?![\\p{L}\\p{N}]|[.,]\\d)`, "iu").exec(rest);
    if (m) { got(m); rest = `${rest.slice(0, m.index)} ${rest.slice(m.index + m[0].length)}`; }
  };
  take("(?:every|a|per)\\s+year|yearly", () => { every = "year"; });
  take("(?:every|a|per)\\s+month|monthly", () => undefined);
  take(`(?:on\\s+)?(?:the\\s+)?(?:${NO}${TH}?\\s+(?:of\\s+)?(${MONTH})|(${MONTH})\\s+${NO}${TH}?)`, ([, a, m, n, b]) => { next = nextDate(+(a ?? b), monthNumber(m ?? n), today); });
  if (!next) take(`(?:on\\s+)?(?:the\\s+)?${NO}${TH}|on\\s+(?:the\\s+)?${NO}`, ([, a, b]) => { next = nextDay(+(a ?? b), today); });
  if (!next) take("today|tomorrow", ([said]) => { next = /^today$/i.test(said) ? today : addDays(today, 1); });
  const { amount, words } = takeAmount(rest);
  return { name: capital(words.replace(/(?:^|\s+)(?:on|on the)$/i, "")), amount, next, every };
}

const plain = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();
/** The place on the river that has this bill as its monthly amount already. */
export const countedAt = (p: Pick<Planner, "flows">, name: string, today: Day): Flow | undefined => p.flows.find((f) => f.way === "out" && plain(f.name) === plain(name) && fixedIn(f, today) > 0);

type Filled = Pick<Bill, "name" | "tile" | "icon" | "amount" | "next" | "every" | "auto">;
/**
 * The bill as it was filled in. A new day is a new beginning, and so is another rhythm. What pays itself is never
 * booked for a day before today: it goes on with the next one.
 */
export function billFrom(p: Pick<Planner, "flows">, { name, tile, icon, amount, next, every, auto }: Filled, today: Day, id: string, old?: Bill): Bill {
  const same = !!old && old.next === next && old.every === every, anchor = same ? old.anchor : next, missed = next < today && (auto || !old);
  return { id, name: name.trim(), tile, icon, amount, every, anchor, next: missed ? dueAfter({ anchor, every }, addDays(today, -1)) : next, auto, flowId: countedAt(p, name, today)?.id ?? null, paidOn: same ? old.paidOn : null, told: same ? old.told : null };
}
