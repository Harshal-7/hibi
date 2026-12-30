import { after } from "next/server";

import type { Db } from "@/db/client";
import { planReminders, remindReady } from "@/db/reminders";
import type { Change } from "@/lib/planner/types";

/** Changes that can bring a new reminder. What was taken away or done is noticed when its time comes. */
const MATTERS: Change["do"][] = ["event", "interview", "bill", "remind", "link"];

/** Plans the reminders again once the answer is out. Without `changes` in any case, else only when one of them matters. */
export function planSoon(db: Db, changes?: Change[]): void {
  if (!remindReady() || (changes && !changes.some((c) => MATTERS.includes(c.do)))) return;
  after(async () => {
    try { await planReminders(db); } catch (e) { console.error("The reminders couldn’t be planned.", e instanceof Error ? e.message : ""); }
  });
}
