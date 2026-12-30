import { createContext, use } from "react";

import { addDays, addMonths, clock, daysBetween, daysInMonth, firstOfMonth, inDay, lengthText, many, monthName, type Day } from "@/lib/day";
import { monthOf } from "@/lib/planner/money";
import { thingsOn, todayList, type Item } from "@/lib/planner/rules";
import type { Change, Payment, Planner } from "@/lib/planner/types";

import { useApp, type AppPage } from "@/components/app-context";

import type { Bill, FollowUp, Interview, Round2 } from "./data";

export type PageName = AppPage | "Work";
export type MoneyTab = "month" | "savings" | "bills" | "budget";
export type SettingsTab = "look" | "habits" | "reminders" | "connected";
export type Open = { is: "interview" | "invite" | "win"; id?: string } | { is: "bill"; id?: string; name?: string } | { is: "limit"; id: string } | { is: "target"; id?: string } | { is: "put"; id: string } | { is: "add" };
type Round = {
  s: Round2;
  /** Changes round 2 things, and the planner when needed, and says so with an Undo. */
  act(says: string, next: (s: Round2) => Partial<Round2>, planner?: { now: Change[]; undo: Change[] }): void;
  /** The same without a word. */
  set(next: (s: Round2) => Partial<Round2>): void;
  goTo(page: PageName, tab?: MoneyTab | SettingsTab): void;
  page: PageName; tab: MoneyTab; part: SettingsTab;
  show(open: Open): void;
  /** As narrow as a phone. */
  small: boolean;
  /** Shows a reminder as the device would. */
  ring(title: string, text: string): void;
};
export const RoundContext = createContext<Round | null>(null);
export function useRound(): Round {
  const r = use(RoundContext);
  if (!r) throw new Error("useRound outside the frame");
  return r;
}

// ---------- Work ----------
/** At most three follow-ups a day. More would only wait on the list. */
export const FEW = 3;
export const dueFollow = (s: Round2, today: Day): FollowUp[] => s.follow.filter((f) => !f.done && f.on <= today).slice(0, FEW);
/** The ones for today, ticked or not. */
export const followToday = (s: Round2, today: Day): FollowUp[] => { const open = dueFollow(s, today); return s.follow.filter((f) => f.on <= today && (f.done || open.includes(f))); };
export const coming = (s: Round2, today: Day): Interview[] => s.interviews.filter((x) => x.date >= today && !x.done).sort((a, b) => a.date.localeCompare(b.date) || a.min - b.min);
/** "in 1 h 50 min", "tomorrow", "in 6 days" */
export function until(x: { date: Day; min: number }, today: Day, minute: number): string {
  const days = daysBetween(today, x.date), left = x.min - minute;
  if (days) return days === 1 ? "tomorrow" : `in ${days} days`;
  return left > 59 ? `in ${Math.floor(left / 60)} h${left % 60 ? ` ${left % 60} min` : ""}` : left > 0 ? `in ${left} min` : "now";
}

// ---------- Bills ----------
export const nextOf = (b: Bill): Day => addMonths(b.next, b.every === "month" ? 1 : 12);
export const lastOf = (b: Bill): Day => addMonths(b.next, b.every === "month" ? -1 : -12);
export const everyText = (b: Pick<Bill, "every">) => (b.every === "month" ? "Every month" : "Every year");
/** Paying puts the amount on the river, in the place Bills, and the bill goes on to its next date. */
export function usePay() {
  const { p, today } = useApp(), { act } = useRound();
  return (b: Bill, says: string) => {
    const place = p.flows.find((f) => f.id === "bills"), row: Payment = { id: crypto.randomUUID(), flowId: "bills", date: today, amount: b.amount, note: b.name };
    act(says, (s) => ({ bills: s.bills.map((x) => (x.id === b.id ? { ...x, next: nextOf(x) } : x)), paid: { ...s.paid, [b.id]: today } }), place && { now: [{ do: "payment", row }], undo: [{ do: "remove", kind: "payment", id: row.id }] });
  };
}

// ---------- Savings ----------
export type Normal = { months: { month: Day; gone: number; large: Payment[]; counted: number }[]; each: number | null };
/** What usually goes out: the middle ground of the last three full months. One large thing can be left out. */
export function normalOf(p: Planner, s: Pick<Round2, "leftOut">, today: Day): Normal {
  const months = [-3, -2, -1].map((n) => addMonths(firstOfMonth(today), n)).flatMap((month) => {
    const { gone } = monthOf(p, month, today), large = p.payments.filter((x) => firstOfMonth(x.date) === month && x.amount > gone / 4);
    return gone ? [{ month, gone, large, counted: gone - large.filter((x) => s.leftOut.includes(x.id)).reduce((n, x) => n + x.amount, 0) }] : [];
  });
  return { months, each: months.length ? Math.round(months.reduce((n, m) => n + m.counted, 0) / months.length / 100) * 100 : null };
}
/** 7.4 -> "7½" */
export const halves = (n: number) => { const h = Math.round(n * 2); return `${h > 1 || !h ? h >> 1 : ""}${h % 2 ? `${h > 1 ? "\u200a" : ""}½` : ""}`; };
export const monthsText = (n: number) => { const t = halves(n); return `${t} ${n < 1.25 && n >= 0.25 ? "month" : "months"}`; };
/** The day savings end, counted from the first of next month. */
export const endOf = (n: number, today: Day): Day => { const m = addMonths(firstOfMonth(today), 1 + Math.floor(n)); return addDays(m, Math.floor((n % 1) * daysInMonth(m))); };
export function endText(n: number, today: Day): string {
  const e = endOf(n, today), day = +e.slice(8), y = e.slice(0, 4);
  return `${day < 11 ? "the start" : day < 21 ? "the middle" : "the end"} of ${monthName(e)}${y === today.slice(0, 4) ? "" : ` ${y}`}`;
}

// ---------- One day, with everything round 2 puts on it ----------
export type Extra = Item & { more?: "interview" | "follow" | "bill" | "invite"; ref?: string };
const base = { allDay: false, done: false, main: false, priv: false, kind: "event" as const };
/** Interviews, follow-ups, bills and Google invites of a day. */
export function extrasOn(s: Round2, d: Day, today: Day): Extra[] {
  const xs: Extra[] = [];
  for (const x of s.interviews) if (x.date === d) xs.push({ ...base, id: `i-${x.id}`, ref: x.id, more: "interview", title: x.who, tile: x.tile, icon: "briefcase", min: x.min, at: clock(x.min), len: x.len, meta: "Interview", done: x.done });
  const follow = d === today ? followToday(s, today) : s.follow.filter((f) => !f.done && f.on === d && d > today), left = follow.filter((f) => !f.done).length;
  if (follow.length) xs.push({ ...base, id: `f-${d}`, more: "follow", title: left ? many(left, "follow-up") : "Follow-ups", tile: "teal", icon: "send", min: 765, at: "", allDay: true, len: 15, meta: left ? (left === 1 ? follow.find((f) => !f.done)!.who : "Worth a short message") : "All sent", done: !left });
  for (const b of s.bills) {
    const paid = s.paid[b.id] === d;
    if (b.next === d || paid) xs.push({ ...base, id: `b-${b.id}`, ref: b.id, more: "bill", title: b.name, tile: b.tile, icon: b.icon, min: 1145, at: "", allDay: true, len: 5, meta: "", done: paid });
    else if (b.next < d && (b.every === "month" ? b.next.slice(8) === d.slice(8) : b.next.slice(5) === d.slice(5))) xs.push({ ...base, id: `b-${b.id}`, ref: b.id, more: "bill", title: b.name, tile: b.tile, icon: b.icon, min: 1145, at: "", allDay: true, len: 5, meta: "" });
  }
  if (s.links.google.on) for (const g of s.invites) if (g.date === d) xs.push({ ...base, id: `g-${g.id}`, ref: g.id, more: "invite", title: g.title, tile: "blue", icon: "calendar-days", min: g.min ?? -1, at: g.min == null ? "" : clock(g.min), allDay: g.min == null, len: g.len, meta: g.min == null ? "All day" : lengthText(g.len) });
  return xs;
}
const byClock = (a: Item, b: Item) => inDay(a.min) - inDay(b.min);
export const calendarOn = (p: Planner, s: Round2, d: Day, today: Day): Extra[] => [...(thingsOn(p, d, today) as Extra[]), ...extrasOn(s, d, today)].sort(byClock);
export function dayOf2(p: Planner, s: Round2, d: Day, today: Day): Extra[] {
  // A bill that is taken from the account needs nobody, and what lasts all day isn't a thing to do.
  const more = extrasOn(s, d, today).filter((x) => !(x.more === "invite" && x.allDay) && !(x.more === "bill" && s.bills.find((b) => b.id === x.ref)?.auto));
  return [...(todayList(p, d, today) as Extra[]), ...more].sort(byClock);
}
/** What counts for the day. An invite is only shown: Google keeps it, so there is nothing to tick. */
export const counts = (xs: Extra[]) => xs.filter((x) => x.more !== "invite");
