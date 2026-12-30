import { addDays, addMonths, DAY_NAMES, dayFrom, dayNo, daysBetween, daysInMonth, firstOfMonth, lastOfMonth, weekday, yearOf, type Day } from "@/lib/day";

import { capital, dayIndex, MONTH, monthNumber, SHORT_DAY } from "./parse";
import type { Change, Flow, Payment, Planner } from "./types";

type Money = Pick<Planner, "flows" | "payments">;

/** 120000 -> "₹1,20,000" */
export const rupees = (n: number) => `₹${Math.abs(n).toLocaleString("en-IN")}`;
/** The same where there is little room: from one lakh on "₹1.2 lakh" and "₹1.2 crore". */
export const shortRupees = (n: number) => { const [one, word] = Math.abs(n) >= 1e7 ? [1e7, "crore"] : [1e5, "lakh"]; return Math.abs(n) < 1e5 ? rupees(n) : `₹${+(Math.abs(n) / one).toFixed(1)}\u00a0${word}`; };

// ---------- One month ----------
// A month is written as its first day, so all of day.ts works on it.
/** What comes or goes by itself in a month: the newest amount that had begun by then. */
export const fixedIn = (f: Pick<Flow, "monthly">, month: Day): number => f.monthly.filter((x) => x.from <= month.slice(0, 7)).at(-1)?.amount ?? 0;
/** The monthly amounts with a new one from `month` on. Months before it keep theirs. */
export function fixedFrom(f: Pick<Flow, "monthly">, month: Day, amount: number): Flow["monthly"] {
  const from = month.slice(0, 7), before = f.monthly.filter((x) => x.from < from);
  return amount === (before.at(-1)?.amount ?? 0) ? before : [...before, { from, amount }];
}

export type Share = { flow: Flow; amount: number };
export type Month = {
  month: Day; ins: Share[]; outs: Share[];
  got: number; gone: number;
  /** Below zero when more went out than came in. */
  left: number;
  /** Days still to come with today, 0 once the month is over. `aDay` is what each of them has. */
  days: number; aDay: number;
};
/** Everything about a month. What repeats comes first, as it leaves on the first day. An earlier month only has the places that were used. */
export function monthOf(p: Money, month: Day, today: Day): Month {
  const first = firstOfMonth(month), last = lastOfMonth(month), now = first === firstOfMonth(today), paid = new Map<string, number>();
  for (const x of p.payments) if (x.date >= first && x.date <= last) paid.set(x.flowId, (paid.get(x.flowId) ?? 0) + x.amount);
  const streams = p.flows.map((flow) => ({ flow, fixed: fixedIn(flow, first), amount: fixedIn(flow, first) + (paid.get(flow.id) ?? 0) })).filter((s) => now || s.amount > 0).sort((a, b) => Number(b.fixed > 0) - Number(a.fixed > 0) || a.flow.sort - b.flow.sort);
  const side = (way: Flow["way"]) => streams.filter((s) => s.flow.way === way).map(({ flow, amount }): Share => ({ flow, amount })), sum = (xs: Share[]) => xs.reduce((n, s) => n + s.amount, 0);
  const ins = side("in"), outs = side("out"), got = sum(ins), gone = sum(outs), left = got - gone, days = now ? daysBetween(today, last) + 1 : 0;
  return { month: first, ins, outs, got, gone, left, days, aDay: days ? Math.floor(Math.max(0, left) / days) : 0 };
}
/** How full a river is that nothing came into yet: what went out, next to all there was the month before. */
export function fullness(p: Money, m: Month, today: Day): number {
  if (m.got || !m.gone) return 1;
  const before = monthOf(p, addMonths(m.month, -1), today), usual = Math.max(before.got, before.gone);
  return usual ? Math.min(1, m.gone / usual) : 0.25;
}
/** The first month there is anything in. Going back ends there. */
export const firstMonth = (p: Money, today: Day): Day => firstOfMonth([...p.payments.map((x) => x.date), ...p.flows.flatMap((f) => f.monthly.map((x) => `${x.from}-01`))].reduce((a, b) => (b < a ? b : a), today));

export type MoneyDay = { day: Day; rows: { payment: Payment; flow: Flow }[]; spent: number };
/** What was logged in a month, by day, the newest first. */
export function byDay(p: Money, month: Day): MoneyDay[] {
  const flows = new Map(p.flows.map((f) => [f.id, f])), days = new Map<Day, MoneyDay>();
  for (const payment of p.payments.toReversed()) {
    const flow = flows.get(payment.flowId);
    if (!flow || firstOfMonth(payment.date) !== firstOfMonth(month)) continue;
    const day = days.get(payment.date) ?? { day: payment.date, rows: [], spent: 0 };
    day.rows.push({ payment, flow });
    if (flow.way === "out") day.spent += payment.amount;
    days.set(payment.date, day);
  }
  return [...days.values()].sort((a, b) => b.day.localeCompare(a.day));
}
/** What a place had by this day of the month before, to compare with. */
export function byNowBefore(p: Money, flow: Flow, today: Day): number {
  const first = addMonths(firstOfMonth(today), -1), to = addDays(first, Math.min(dayNo(today), daysInMonth(first)) - 1);
  return fixedIn(flow, first) + p.payments.filter((x) => x.flowId === flow.id && x.date >= first && x.date <= to).reduce((n, x) => n + x.amount, 0);
}

/** Everything that brings a deleted place back. */
export const restoreFlow = (p: Money, flow: Flow): Change[] => [{ do: "flow", row: flow }, ...p.payments.filter((x) => x.flowId === flow.id).map((row): Change => ({ do: "payment", row }))];

// ---------- One line: "coffee 120" ----------
const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** Words that say nothing about where money goes. */
const SMALL = new Set(["and", "for", "from", "the", "with"]);
/** The place something goes to: one that is named, or else where the same words went the last time. */
export function placeFor(words: string, p: Money): Flow | null {
  const said = plain(words), keys = said.split(" ").filter((w) => w.length > 2 && !SMALL.has(w));
  if (!said) return null;
  const named = p.flows.find((f) => ` ${said} `.includes(` ${plain(f.name)} `));
  if (named) return named;
  const newest = p.payments.filter((x) => x.note).toReversed().sort((a, b) => b.date.localeCompare(a.date));
  const last = newest.find((x) => plain(x.note) === said) ?? newest.find((x) => plain(x.note).split(" ").some((w) => keys.includes(w)));
  return p.flows.find((f) => f.id === last?.flowId) ?? null;
}

const WEEK = DAY_NAMES.join("|"), DATE = "(0?[1-9]|[12]\\d|3[01])(?:st|nd|rd|th)?", COUNT: Record<string, number> = { a: 1, two: 2, three: 3 };
/** Money is written down afterwards, so "Friday" and "5 Jan" are the last ones there were. */
const WHEN: [string, (m: string[], today: Day) => Day | null][] = [
  ["(?:the\\s+)?day\\s+before\\s+yesterday", (_, t) => addDays(t, -2)],
  ["(\\d{1,2}|a|two|three)\\s+(day|week)s?\\s+ago", ([, n, unit], t) => addDays(t, -(COUNT[n.toLowerCase()] ?? +n) * (/w/i.test(unit) ? 7 : 1))],
  ["yesterday", (_, t) => addDays(t, -1)],
  ["today", (_, t) => t],
  // A short name only counts at the end, or after "on": "sun cream 200".
  [`(?:(?:on|last)\\s+)?(${WEEK})|(?:on|last)\\s+(${SHORT_DAY})|(${SHORT_DAY})(?=\\s*$)`, (m, t) => addDays(t, -((weekday(t) - dayIndex(m.slice(1).find((x) => x)!) + 7) % 7))],
  [`(?:on\\s+)?(?:${DATE}\\s+(${MONTH})|(${MONTH})\\s+${DATE})`, ([, a, m, n, b], t) => [0, -1, -2, -3, -4].map((y) => dayFrom(yearOf(t) + y, monthNumber(m ?? n), +(a ?? b))).find((d) => d && d <= t) ?? null],
];
const TIMES: Record<string, number> = { k: 1e3, l: 1e5, c: 1e7 };
// "₹", "Rs." and "/-" beside a number, and the words for a large one.
const SIGN = "(?:₹|rs\\.?(?!\\p{L})|inr(?!\\p{L}))", AFTER = "(?:₹|rs\\.?|rupees?|inr|/-)", LARGE = "lakhs?|lacs?|crores?|cr";
/** The most a single amount can be. The server checks it too. */
export const MOST = 1e9;
const AMOUNT = new RegExp(`^\\s*${SIGN}?\\s*(\\d[\\d,]*(?:\\.\\d+)?)\\s*(k|l|${LARGE})?\\s*${AFTER}?\\s*$`, "iu");
/** "1,200", "₹1200", "250 rs", "18k" or "1.2 lakh" in whole rupees, or null. */
export function readAmount(text: string): number | null {
  const m = AMOUNT.exec(text), n = m ? Math.round(+m[1].replaceAll(",", "") * (TIMES[m[2]?.[0].toLowerCase() ?? ""] ?? 1)) : 0;
  return n >= 1 && n <= MOST ? n : null;
}

/** "1 200" and "1 20 000" are one number too. Three figures before a space are not: "bus 500 240". */
const joined = (s: string) => s.replace(/(?<![\p{L}\p{N}.,/-])\d{1,2}(?: \d{2})* \d{3}(?![\p{L}\p{N}/]| \d{2,3}(?!\d)|[.,]\d)/gu, (x) => x.replaceAll(" ", ""));
/** A number in a line that can be an amount: not a part of a word, of "5/1" or of "-50". */
const NUMBER = new RegExp(`(?<![\\p{L}\\p{N}.,/₹]|(?:^|\\s)-)(?:${SIGN}\\s*)?\\d[\\d,]*(?:\\.\\d+)?(?:\\s*(?:k|l|${LARGE}))?(?:\\s*${AFTER})?(?![\\p{L}\\p{N}/]|\\.\\d)`, "giu");

/** The amount in a line, and the words around it. */
export function takeAmount(text: string): { amount: number | null; words: string } {
  const all = joined(text);
  // "2 coffees 240": the amount has a sign, or it is the last word, or the largest. "2l" is milk, so a single l has to be a capital.
  const numbers = [...all.matchAll(NUMBER)].filter((m) => !/\dl$/.test(m[0])).map((m) => ({ at: m.index, said: m[0], sign: !/^\d[\d,.]*$/.test(m[0]), n: readAmount(m[0]) ?? 0 }));
  const one = numbers.find((n) => n.sign) ?? numbers.find((n) => !all.slice(n.at + n.said.length).trim()) ?? numbers.toSorted((a, b) => b.n - a.n)[0];
  return { amount: one ? readAmount(one.said) : null, words: (one ? `${all.slice(0, one.at)} ${all.slice(one.at + one.said.length)}` : all).replace(/\s+/g, " ").trim() };
}

export type Said = { amount: number | null; note: string; date: Day; flow: Flow | null };
/** What a line says: "coffee 120", "₹1,200 dinner yesterday", "rent 18k". Without a day it is for `on`. */
export function readSpend(text: string, p: Money, today: Day, on = today): Said {
  let rest = text, date = on;
  for (const [source, find] of WHEN) {
    const m = new RegExp(`(?<![\\p{L}\\p{N}])(?:${source})(?![\\p{L}\\p{N}])`, "iu").exec(rest), d = m && find(m, today);
    if (m && d) { date = d; rest = `${rest.slice(0, m.index)} ${rest.slice(m.index + m[0].length)}`; break; }
  }
  const { amount, words } = takeAmount(rest), flow = placeFor(words, p);
  const name = flow && plain(flow.name).split(" ").map((w) => w.replace(/[^\p{L}\p{N}]/gu, "")).join("[^\\p{L}\\p{N}]+");
  const note = (name ? words.replace(new RegExp(`(?<![\\p{L}\\p{N}])${name}(?![\\p{L}\\p{N}])`, "iu"), " ") : words).replace(/\s+/g, " ").trim().replace(/^(?:for|on|at|to|in|from)(?:\s+|$)|(?:^|\s+)(?:for|on|at|to|in|from)$/gi, "").replace(/^[\s,.;:-]+|[\s,;:-]+$/g, "");
  return { amount, note: capital(note), date, flow };
}
