/** Reads the whole planner and saves changes to it. */
import { and, eq, getTableColumns, sql, type SQL } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";

import { dayOf, type Day } from "@/lib/day";
import { changesFromBackup } from "@/lib/planner/backup";
import type { Change, Planner, Profile } from "@/lib/planner/types";

import type { Db, DbOrTx } from "./client";
import { days, events, eventsSeen, goals, habitLogs, habits, profile, todos } from "./schema";

/** The year Hibi is for starts on 1 January 2027; opened before that, it starts the day it is first opened. */
const FIRST_DAY: Day = "2027-01-01";

function plain<T extends { createdAt: Date; updatedAt: Date }>({ createdAt: _, updatedAt: __, ...row }: T): Omit<T, "createdAt" | "updatedAt"> {
  return row;
}

async function loadProfile(db: DbOrTx, now: number): Promise<Profile> {
  const [row] = await db.select().from(profile).where(eq(profile.id, 1));
  if (row) return row.data;
  const today = dayOf(now), data: Profile = { name: "", startedOn: today < FIRST_DAY ? today : FIRST_DAY, words: {}, lastDownload: null };
  await db.insert(profile).values({ id: 1, data }).onConflictDoNothing();
  return data;
}

export async function loadPlanner(db: DbOrTx, now = Date.now()): Promise<Planner> {
  const [me, t, e, seen, h, logs, g, d] = await Promise.all([
    loadProfile(db, now),
    db.select().from(todos).orderBy(todos.createdAt),
    db.select().from(events).orderBy(events.createdAt),
    db.select().from(eventsSeen),
    db.select().from(habits).orderBy(habits.sort),
    db.select().from(habitLogs),
    db.select().from(goals).orderBy(goals.sort),
    db.select().from(days),
  ]);
  const byHabit: Planner["logs"] = {};
  for (const l of logs) (byHabit[l.habitId] ??= {})[l.date] = { amount: l.amount, done: l.done };
  return {
    profile: me, todos: t.map(plain), events: e.map(plain), habits: h.map(plain), goals: g.map(plain), logs: byHabit,
    seen: Object.fromEntries(seen.map((s) => [`${s.eventId}@${s.date}`, true as const])),
    days: Object.fromEntries(d.map((x) => [x.date, { closed: x.closed, mood: x.mood, line: x.line }])),
  };
}

/** `set` for an upsert: every column takes the new value, except the key and when it was made. */
function fresh(table: PgTable): Record<string, SQL> {
  const snake = (k: string) => k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
  return Object.fromEntries(Object.keys(getTableColumns(table)).filter((k) => !["id", "createdAt", "updatedAt"].includes(k)).map((k) => [k, sql.raw(`excluded."${snake(k)}"`)]));
}
const TABLES = { todo: todos, event: events, habit: habits, goal: goals };

async function save(tx: DbOrTx, c: Change): Promise<void> {
  const updatedAt = new Date();
  switch (c.do) {
    case "todo":
      await tx.insert(todos).values(c.row).onConflictDoUpdate({ target: todos.id, set: { ...fresh(todos), updatedAt } });
      return;
    case "event":
      await tx.insert(events).values(c.row).onConflictDoUpdate({ target: events.id, set: { ...fresh(events), updatedAt } });
      return;
    case "habit":
      await tx.insert(habits).values(c.row).onConflictDoUpdate({ target: habits.id, set: { ...fresh(habits), updatedAt } });
      return;
    case "goal":
      await tx.insert(goals).values(c.row).onConflictDoUpdate({ target: goals.id, set: { ...fresh(goals), updatedAt } });
      return;
    case "remove": {
      const table = TABLES[c.kind];
      await tx.delete(table).where(eq(table.id, c.id));
      if (c.kind === "event") await tx.delete(eventsSeen).where(eq(eventsSeen.eventId, c.id));
      if (c.kind === "habit") await tx.delete(habitLogs).where(eq(habitLogs.habitId, c.id));
      if (c.kind === "goal") for (const linked of [todos, events, habits]) await tx.update(linked).set({ goalId: null }).where(eq(linked.goalId, c.id));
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
    case "profile": {
      const old = await loadProfile(tx, Date.now());
      const data: Profile = { ...old, name: c.name ?? old.name, words: c.word ? { ...old.words, [c.word.year]: c.word.word } : old.words, lastDownload: c.lastDownload ?? old.lastDownload };
      await tx.update(profile).set({ data }).where(eq(profile.id, 1));
      return;
    }
  }
}

/** All of them or none, in order. */
export async function saveChanges(db: Db, changes: Change[]): Promise<void> {
  await db.transaction(async (tx) => {
    for (const c of changes) await save(tx, c);
  });
}

/** Fills an empty planner from a backup file. One with things in it is never touched. */
export async function restorePlanner(db: Db, file: unknown): Promise<number> {
  const { startedOn, changes } = changesFromBackup(file), now = await loadPlanner(db);
  if (now.todos.length + now.events.length + now.habits.length + now.goals.length + Object.keys(now.days).length > 0) throw new Error("The planner already has things in it. Nothing was changed.");
  await db.transaction(async (tx) => {
    for (const c of changes) await save(tx, c);
    await tx.update(profile).set({ data: { ...(await loadProfile(tx, Date.now())), startedOn } }).where(eq(profile.id, 1));
  });
  return changes.length;
}
