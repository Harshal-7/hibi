/** Which devices want reminders, which reminders are on their way, and which were sent. */
import { eq, isNull, lt } from "drizzle-orm";

import { remindersBetween, type Note } from "@/lib/remind/plan";
import { type Device, send, vapid } from "@/lib/remind/push";
import { clockReady, publish } from "@/lib/remind/qstash";

import type { Db } from "./client";
import { loadPlanner } from "./planner";
import { pushDevices, reminders } from "./schema";

/** A bit more than a day, so one night without the daily plan is no harm. */
const AHEAD_MS = 36 * 36e5, KEEP_MS = 3 * 864e5;
/** The most that are handed over at once. QStash takes 1,000 messages a day for free. */
const MOST = 60;
export const remindReady = () => clockReady() && !!vapid();

export async function addDevice(db: Db, x: Device & { device: string }): Promise<void> {
  await db.insert(pushDevices).values(x).onConflictDoUpdate({ target: pushDevices.endpoint, set: { p256dh: x.p256dh, auth: x.auth, device: x.device } });
}
export const dropDevice = async (db: Db, endpoint: string): Promise<void> => { await db.delete(pushDevices).where(eq(pushDevices.endpoint, endpoint)); };

/** Sends it to one device or to all of them, and forgets those that are gone. */
export async function tell(db: Db, note: Note, seconds: number, only?: string): Promise<{ sent: number; failed: number }> {
  const devices = await db.select().from(pushDevices).where(only ? eq(pushDevices.endpoint, only) : undefined);
  const how = await Promise.all(devices.map(async (x) => { const done = await send(x, note, seconds); if (done === "gone") await dropDevice(db, x.endpoint); return done; }));
  return { sent: how.filter((x) => x === "sent").length, failed: how.filter((x) => x === "failed").length };
}

/** Hands the reminders of the next day and a half to QStash. Each one only once: the table knows which are on their way. */
export async function planReminders(db: Db, now = Date.now()): Promise<number> {
  if (!remindReady() || !(await db.$count(pushDevices))) return 0;
  const due = remindersBetween(await loadPlanner(db, now), now, now + AHEAD_MS).slice(0, MOST);
  await db.delete(reminders).where(lt(reminders.at, new Date(now - KEEP_MS)));
  if (!due.length) return 0;
  // In one transaction: if QStash doesn't take them, they aren't written down, and the next plan tries again.
  return db.transaction(async (tx) => {
    const fresh = await tx.insert(reminders).values(due.map(({ key, at }) => ({ key, at: new Date(at) }))).onConflictDoNothing().returning({ key: reminders.key });
    const mine = due.filter((x) => fresh.some((y) => y.key === x.key));
    if (mine.length) await publish(mine);
    return mine.length;
  });
}

/** It is time for one. It is only sent when the planner still asks for it. False: no device could be reached, so try again. */
export async function deliver(db: Db, key: string, now = Date.now()): Promise<boolean> {
  // What moved, was done or was switched off isn't in the list any more.
  const due = remindersBetween(await loadPlanner(db, now), now - 13 * 36e5, now + 6e4).find((x) => x.key === key);
  if (!due || now > due.until) return true;
  const [mine] = await db.insert(reminders).values({ key, at: new Date(due.at), sentAt: new Date(now) }).onConflictDoUpdate({ target: reminders.key, set: { sentAt: new Date(now) }, setWhere: isNull(reminders.sentAt) }).returning({ key: reminders.key });
  if (!mine) return true;
  const { sent, failed } = await tell(db, due.say(now), (due.until - now) / 1000);
  if (sent || !failed) return true;
  await db.update(reminders).set({ sentAt: null }).where(eq(reminders.key, key));
  return false;
}
