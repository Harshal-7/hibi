/** Reads the whole planner and saves changes to it. */
import { and, desc, eq, getTableColumns, sql, type SQL } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";

import { dayOf, type Day } from "@/lib/day";
import { readLook } from "@/lib/look";
import { changesFromBackup } from "@/lib/planner/backup";
import { photoType } from "@/lib/planner/board";
import { NO_MONEY, nextProfile, REMIND } from "@/lib/planner/changes";
import type { Change, Planner, Profile } from "@/lib/planner/types";

import type { Db, DbOrTx } from "./client";
import { savePhoto } from "./photos";
import { bills, days, events, eventsSeen, flows, follows, goals, habitLogs, habits, interviews, invites, links, nights, payments, pins, profile, rareDays, rares, targets, todos, wins } from "./schema";

/** The year Hibi is for starts on 1 January 2027; opened before that, it starts the day it is first opened. */
const FIRST_DAY: Day = "2027-01-01";

function plain<T extends { createdAt: Date; updatedAt: Date }>({ createdAt: _, updatedAt: __, ...row }: T): Omit<T, "createdAt" | "updatedAt"> {
  return row;
}

/** `lock` keeps other devices from changing it until this one is done. */
async function loadProfile(db: DbOrTx, now: number, lock = false): Promise<Profile> {
  const mine = db.select().from(profile).where(eq(profile.id, 1)), [row] = await (lock ? mine.for("update") : mine);
  // Planners saved before there was a choice don't have these.
  if (row) return { ...row.data, money: row.data.money ?? NO_MONEY, limits: row.data.limits ?? {}, remind: row.data.remind ?? REMIND, look: readLook(row.data.look), shown: row.data.shown ?? null, walk: row.data.walk ?? null };
  const today = dayOf(now), data: Profile = { name: "", startedOn: today < FIRST_DAY ? today : FIRST_DAY, words: {}, lastDownload: null, look: readLook(null), shown: null, walk: null, money: NO_MONEY, limits: {}, remind: REMIND };
  await db.insert(profile).values({ id: 1, data }).onConflictDoNothing();
  return data;
}

export async function loadPlanner(db: DbOrTx, now = Date.now()): Promise<Planner> {
  const [me, t, e, seen, h, logs, g, d, n, r, did, f, money, board, follow, talks, won, due, saving, google, linked] = await Promise.all([
    loadProfile(db, now),
    db.select().from(todos).orderBy(todos.createdAt, todos.id),
    db.select().from(events).orderBy(events.createdAt, events.id),
    db.select().from(eventsSeen),
    db.select().from(habits).orderBy(habits.sort),
    db.select().from(habitLogs),
    db.select().from(goals).orderBy(goals.sort),
    db.select().from(days),
    db.select().from(nights),
    db.select().from(rares).orderBy(rares.sort),
    db.select().from(rareDays).orderBy(desc(rareDays.date)),
    db.select().from(flows).orderBy(flows.sort),
    db.select().from(payments).orderBy(payments.createdAt, payments.id),
    db.select().from(pins).orderBy(pins.sort),
    db.select().from(follows).orderBy(follows.createdAt, follows.id),
    db.select().from(interviews).orderBy(interviews.createdAt, interviews.id),
    db.select().from(wins).orderBy(wins.createdAt, wins.id),
    db.select().from(bills).orderBy(bills.createdAt, bills.id),
    db.select().from(targets).orderBy(targets.createdAt, targets.id),
    db.select().from(invites).orderBy(invites.date, invites.min, invites.id),
    db.select({ name: links.name, on: links.on, at: links.at, problem: links.problem, numbers: links.numbers }).from(links),
  ]);
  const byHabit: Planner["logs"] = {};
  for (const l of logs) (byHabit[l.habitId] ??= {})[l.date] = { amount: l.amount, done: l.done };
  const byRare: Planner["did"] = {};
  for (const x of did) (byRare[x.rareId] ??= []).push(x.date);
  return {
    profile: me, todos: t.map(plain), events: e.map(plain), habits: h.map(plain), goals: g.map(plain), logs: byHabit,
    seen: Object.fromEntries(seen.map((s) => [`${s.eventId}@${s.date}`, true as const])),
    days: Object.fromEntries(d.map((x) => [x.date, { closed: x.closed, mood: x.mood, line: x.line }])),
    nights: Object.fromEntries(n.map((x) => [x.date, { bed: x.bed, up: x.up }])),
    rares: r.map(plain), did: byRare, flows: f.map(plain), payments: money.map(plain), pins: board.map(plain),
    follows: follow.map(plain), interviews: talks.map(plain), wins: won.map(plain), bills: due.map(plain), targets: saving.map(plain), invites: google,
    links: Object.fromEntries(linked.map(({ name, at, ...x }) => [name, { ...x, at: at?.toISOString() ?? null }])),
  };
}

/** `set` for an upsert: every column takes the new value, except the key and when it was made. */
function fresh(table: PgTable): Record<string, SQL> {
  const snake = (k: string) => k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
  return Object.fromEntries(Object.keys(getTableColumns(table)).filter((k) => !["id", "createdAt", "updatedAt"].includes(k)).map((k) => [k, sql.raw(`excluded."${snake(k)}"`)]));
}
const TABLES = { todo: todos, event: events, habit: habits, goal: goals, rare: rares, flow: flows, payment: payments, pin: pins, follow: follows, interview: interviews, win: wins, bill: bills, target: targets };

async function save(tx: DbOrTx, c: Change): Promise<void> {
  const updatedAt = new Date();
  switch (c.do) {
    case "todo": case "event": case "habit": case "goal": case "rare": case "flow": case "payment": case "pin": case "follow": case "interview": case "win": case "bill": case "target": {
      const table = TABLES[c.do];
      // Things saved together keep their order: `now()` is the same for all of them.
      await tx.insert(table).values({ ...c.row, createdAt: sql`clock_timestamp()` }).onConflictDoUpdate({ target: table.id, set: { ...fresh(table), updatedAt } });
      return;
    }
    case "remove": {
      const table = TABLES[c.kind];
      await tx.delete(table).where(eq(table.id, c.id));
      if (c.kind === "event") await tx.delete(eventsSeen).where(eq(eventsSeen.eventId, c.id));
      if (c.kind === "habit") await tx.delete(habitLogs).where(eq(habitLogs.habitId, c.id));
      if (c.kind === "rare") await tx.delete(rareDays).where(eq(rareDays.rareId, c.id));
      if (c.kind === "flow") await tx.delete(payments).where(eq(payments.flowId, c.id));
      if (c.kind === "goal") for (const linked of [todos, events, habits, pins]) await tx.update(linked).set({ goalId: null }).where(eq(linked.goalId, c.id));
      return;
    }
    case "log": {
      const { habitId, date, amount, done } = c;
      if (amount > 0) await tx.insert(habitLogs).values({ habitId, date, amount, done }).onConflictDoUpdate({ target: [habitLogs.habitId, habitLogs.date], set: { amount, done, updatedAt } });
      else await tx.delete(habitLogs).where(and(eq(habitLogs.habitId, habitId), eq(habitLogs.date, date)));
      return;
    }
    case "seen":
      if (c.on) await tx.insert(eventsSeen).values({ eventId: c.eventId, date: c.date }).onConflictDoNothing();
      else await tx.delete(eventsSeen).where(and(eq(eventsSeen.eventId, c.eventId), eq(eventsSeen.date, c.date)));
      return;
    case "day": {
      const { date, closed, mood, line } = c;
      await tx.insert(days).values({ date, closed, mood, line }).onConflictDoUpdate({ target: days.date, set: { closed, mood, line, updatedAt } });
      return;
    }
    case "night": {
      const { date, bed, up } = c;
      if (bed == null && up == null) await tx.delete(nights).where(eq(nights.date, date));
      else await tx.insert(nights).values({ date, bed, up }).onConflictDoUpdate({ target: nights.date, set: { bed, up, updatedAt } });
      return;
    }
    case "did":
      if (c.on) await tx.insert(rareDays).values({ rareId: c.rareId, date: c.date }).onConflictDoNothing();
      else await tx.delete(rareDays).where(and(eq(rareDays.rareId, c.rareId), eq(rareDays.date, c.date)));
      return;
    case "walk":
    case "profile":
    case "look":
    case "shown":
    case "money":
    case "limit":
    case "remind":
      await tx.update(profile).set({ data: nextProfile(await loadProfile(tx, Date.now(), true), c) }).where(eq(profile.id, 1));
      return;
    case "link":
      await tx.update(links).set({ on: c.on, updatedAt }).where(eq(links.name, c.name));
      return;
    case "order":
      for (const [sort, id] of c.habits.entries()) await tx.update(habits).set({ sort, updatedAt }).where(eq(habits.id, id));
      return;
  }
}

/** All of them or none, in order. */
export async function saveChanges(db: DbOrTx, changes: Change[]): Promise<void> {
  await db.transaction(async (tx) => {
    for (const c of changes) await save(tx, c);
  });
}

/** Writes down that a weekly copy was made. */
export const noteCopy = (db: Db, lastBackup: Day): Promise<void> => db.transaction(async (tx) => { await tx.update(profile).set({ data: { ...(await loadProfile(tx, Date.now(), true)), lastBackup } }).where(eq(profile.id, 1)); });

/** There is nothing in it but the profile. */
export const isEmpty = ({ profile: _, ...rest }: Planner) => Object.values(rest).every((x) => !Object.keys(x).length);
/** Fills an empty planner from a backup file. One with things in it is never touched. `beside` reads a photo that lies beside the file. */
export async function restorePlanner(db: Db, file: unknown, beside: (id: string) => Buffer | null = () => null): Promise<number> {
  const { startedOn, changes, photos, apart } = changesFromBackup(file), now = await loadPlanner(db), apartNow = apart.map((id) => ({ id, bytes: beside(id) })), missing = apartNow.filter((x) => !x.bytes).length;
  if (missing) throw new Error(`${missing} of ${apart.length} photos aren’t beside the file, in a folder “photos”. Nothing was changed.`);
  if (!isEmpty(now)) throw new Error("The planner already has things in it. Nothing was changed.");
  await db.transaction(async (tx) => {
    for (const c of changes) await save(tx, c);
    for (const { id, bytes } of [...photos.map(({ id, data }) => ({ id, bytes: Buffer.from(data, "base64") })), ...apartNow]) {
      const type = bytes && photoType(bytes);
      if (!type) throw new Error("A photo in the file isn’t one. Nothing was changed.");
      await savePhoto(tx, { id, type, data: bytes });
    }
    await tx.update(profile).set({ data: { ...(await loadProfile(tx, Date.now())), startedOn } }).where(eq(profile.id, 1));
  });
  return changes.length;
}
