/** What fills Hibi in: Google Calendar, which is read from here, and Michi, the job tracker and Claude, which send. */
import { and, eq, lt, sql } from "drizzle-orm";

import { sessionSecret } from "@/lib/auth/token";
import { dayOf } from "@/lib/day";
import { fetchCalendar, ownerOf } from "@/lib/links/google";
import { michiHabit } from "@/lib/links/habit";
import { readCalendar } from "@/lib/links/ical";
import { fromClaude, fromTracker, readMichi, tickHabit } from "@/lib/links/inbox";
import { hashKey, isKey, same, seal, unseal } from "@/lib/links/keys";
import { Trouble } from "@/lib/links/trouble";
import type { Change, Invite, LinkName } from "@/lib/planner/types";

import type { Db, DbOrTx } from "./client";
import { saveChanges } from "./planner";
import { events, follows, habitLogs, habits, interviews, invites, links, todos, wins } from "./schema";

export type Sender = Exclude<LinkName, "google">;
const set = (db: DbOrTx, name: LinkName, x: Partial<typeof links.$inferInsert>) => db.update(links).set(x).where(eq(links.name, name));

/** Makes a key the one of a link, and starts it. The key before it stops working. */
export async function saveKey(db: Db, name: Sender, key: string): Promise<void> {
  const x = { on: true, keyHash: hashKey(key), problem: "" };
  await db.insert(links).values({ name, ...x }).onConflictDoUpdate({ target: links.name, set: { ...x, updatedAt: new Date() } });
}
/** Its key or address is gone, and what only Google has. What it brought to you stays. */
export const forgetLink = (db: Db, name: LinkName): Promise<void> => db.transaction(async (tx) => {
  await tx.delete(links).where(eq(links.name, name));
  if (name === "google") await tx.delete(invites);
});

// ---------- Google ----------
/** The events are read again when they are older than this. */
export const STALE_MS = 15 * 60_000;
const calendarAt = async (address: string, now: number) => readCalendar(await fetchCalendar(address), dayOf(now), ownerOf(address));
async function putInvites(tx: DbOrTx, rows: Invite[]): Promise<void> {
  await tx.delete(invites);
  for (let i = 0; i < rows.length; i += 500) await tx.insert(invites).values(rows.slice(i, i + 500));
}
/** Reads the calendar once before anything is saved, so a wrong address is said right away. Throws Trouble. */
export async function connectGoogle(db: Db, address: string, now = Date.now()): Promise<void> {
  const secret = sessionSecret();
  if (!secret) throw new Trouble("The server has no SESSION_SECRET, so the address can’t be kept safely.");
  const rows = await calendarAt(address, now), x = { on: true, secret: seal(address, secret), at: new Date(now), problem: "", updatedAt: new Date(now) };
  await db.transaction(async (tx) => {
    await tx.insert(links).values({ name: "google", ...x }).onConflictDoUpdate({ target: links.name, set: x });
    await putInvites(tx, rows);
  });
}
/** Reads the calendar again. When that doesn't work the old events stay, and the link says why. False: there was no need. */
export async function readGoogle(db: Db, { force = false, now = Date.now() } = {}): Promise<boolean> {
  // Two devices that wake up together read it once: the first one says when it began.
  const [link] = await db.update(links).set({ updatedAt: new Date(now) }).where(and(eq(links.name, "google"), links.on, sql`${links.secret} is not null`, force ? undefined : lt(links.updatedAt, new Date(now - STALE_MS)))).returning({ secret: links.secret });
  if (!link?.secret) return false;
  const secret = sessionSecret(), address = secret && unseal(link.secret, secret);
  /** Someone may have given another address, or forgotten the link, while Google was answering. */
  const mine = and(eq(links.name, "google"), eq(links.secret, link.secret));
  try {
    if (!address) throw new Trouble("Hibi can’t open the saved address any more. Connect again with the secret address.");
    const rows = await calendarAt(address, now);
    await db.transaction(async (tx) => {
      const [still] = await tx.select({ name: links.name }).from(links).where(mine).for("update");
      if (!still) return;
      await putInvites(tx, rows);
      await set(tx, "google", { at: new Date(now), problem: "", updatedAt: new Date(now) });
    });
  } catch (e) {
    if (!(e instanceof Trouble)) throw e;
    await db.update(links).set({ problem: e.message, updatedAt: new Date(now) }).where(mine);
  }
  return true;
}

// ---------- The ones that send ----------
const TABLES = { todo: todos, event: events, win: wins };
/** What was sent, in the same transaction as the link. Throws Trouble when it can't be used. */
async function take(tx: DbOrTx, name: Sender, body: unknown, now: number): Promise<Change[]> {
  const today = dayOf(now);
  if (name === "claude") {
    const rows = fromClaude(body, today, () => crypto.randomUUID());
    // Only what isn't there yet: it can't change a thing, not even one it brought itself.
    for (const c of rows) await tx.insert(TABLES[c.do]).values({ ...c.row, createdAt: sql`clock_timestamp()` }).onConflictDoNothing();
    return rows;
  }
  if (name === "michi") {
    const date = readMichi(body, today), habit = michiHabit(await tx.select().from(habits).orderBy(habits.sort));
    if (!habit) throw new Trouble("Hibi has no habit for it yet. Make one with the name Kanji.");
    const [was] = await tx.select().from(habitLogs).where(and(eq(habitLogs.habitId, habit.id), eq(habitLogs.date, date))), changes = tickHabit(habit, was, date);
    await saveChanges(tx, changes);
    return changes;
  }
  const rows = { follows: await tx.select().from(follows).for("update"), interviews: await tx.select().from(interviews).for("update") }, { numbers, changes } = fromTracker(rows, body);
  await saveChanges(tx, changes);
  await set(tx, name, { numbers });
  return changes;
}
export type Answer = { status: 200 | 401 | 409 | 422; error?: string; changes?: Change[] };
/** Something came with a key. `body` is undefined when it wasn't JSON. */
export async function receive(db: Db, name: Sender, key: unknown, body: unknown, now = Date.now()): Promise<Answer> {
  const [link] = isKey(key) ? await db.select({ on: links.on, keyHash: links.keyHash }).from(links).where(eq(links.name, name)) : [];
  if (!isKey(key) || !link?.keyHash || !same(hashKey(key), link.keyHash)) return { status: 401, error: "This key isn’t right. Make a new one in Hibi: Settings, Connected." };
  if (!link.on) return { status: 409, error: "This link is paused in Hibi. Turn it on again in Settings, Connected." };
  try {
    if (body === undefined) throw new Trouble("This isn’t JSON.");
    const changes = await db.transaction(async (tx) => {
      // One at a time, so the same thing sent twice at once is taken once.
      await tx.select({ name: links.name }).from(links).where(eq(links.name, name)).for("update");
      const done = await take(tx, name, body, now);
      await set(tx, name, { at: new Date(now), problem: "" });
      return done;
    });
    return { status: 200, changes };
  } catch (e) {
    if (!(e instanceof Trouble)) throw e;
    await set(db, name, { problem: `What came last couldn’t be used. ${e.message}` });
    return { status: 422, error: e.message };
  }
}
