import { addMonths, daysBetween, type Day } from "@/lib/day";

import { fixedIn } from "./money";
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
