import type { Day } from "@/lib/day";

import type { Draft, FormKind, Prefill } from "../composer-draft";
import { put, read, type Slot } from "./read";

/** What was typed for a new thing when its form was put away with a tap outside or Escape, and what that form was opened with. */
export type Kept = { kind: FormKind; today: Day; own: Draft; hand: Slot[]; plain: string[]; pre: Prefill };

/**
 * Brings it back the next time, that day. A day, a time or "main" that was picked since then takes the place of the old one, also of
 * words that said it. What plus or a page starts with by itself isn't picked: then all of it is as it was. A birthday has a form of its own.
 */
export function bringBack(kept: Kept | null, kind: FormKind, today: Day, pre: Prefill = {}): Kept | null {
  if (kept?.kind !== kind || kept.today !== today || pre.title || !!pre.birthday !== !!kept.pre.birthday) return null;
  const { own, hand, plain, pre: was } = kept, { date, min, main } = pre, now = { ...kept, pre: { ...was, ...pre } };
  const picked = (!!date && date !== (was.date ?? today)) || (min != null && min !== was.min) || (!!main && !was.main);
  if (!picked || (own.kind !== "todo" && own.kind !== "event")) return now;
  const set: Partial<Draft> = { ...(date && { date, when: "date" }), ...(min != null && { min }), ...(main && { main }) };
  return { ...now, own: put(own, read(own.title, { d: own, today, hand, plain }).words, set).d };
}
