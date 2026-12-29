import { bigint, boolean, date, index, integer, jsonb, pgTable, primaryKey, smallint, text, timestamp } from "drizzle-orm/pg-core";

import type { Goal, Mark, Profile, Tone } from "@/lib/planner/types";

/**
 * Ids are made in the browser, so a change can be shown before it is saved and sent twice without harm.
 * Links between rows (goal_id, habit_id) have no foreign keys on purpose: two devices can save in any
 * order, and one refused row would block everything queued behind it. src/db/planner.ts clears them.
 */
const day = () => date({ mode: "string" });
const createdAt = () => timestamp({ withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp({ withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date());
const look = () => ({ id: text().primaryKey(), tile: text().$type<Tone>().notNull(), icon: text().$type<Mark>().notNull(), createdAt: createdAt(), updatedAt: updatedAt() });

export const todos = pgTable("todos", {
  ...look(),
  title: text().notNull(),
  date: day(),
  list: text().$type<"inbox" | "someday">().notNull(),
  min: smallint(),
  repeat: text().$type<"" | "day" | "week" | "month">().notNull(),
  anchor: day(),
  main: boolean().notNull(),
  movedFrom: day(),
  goalId: text(),
  doneOn: day(),
  nextId: text(),
}, (t) => [index().on(t.date)]);

export const events = pgTable("events", {
  ...look(),
  title: text().notNull(),
  date: day().notNull(),
  min: smallint(),
  len: smallint().notNull(),
  repeat: text().$type<"" | "week" | "year">().notNull(),
  days: jsonb().$type<number[]>().notNull(),
  birthday: boolean().notNull(),
  goalId: text(),
});
/** Events ticked as attended. */
export const eventsSeen = pgTable("events_seen", { eventId: text().notNull(), date: day().notNull() }, (t) => [primaryKey({ columns: [t.eventId, t.date] })]);

export const habits = pgTable("habits", {
  ...look(),
  name: text().notNull(),
  pattern: text().$type<"days" | "times">().notNull(),
  on: jsonb().$type<number[]>().notNull(),
  times: smallint().notNull(),
  type: text().$type<"yes" | "count" | "mins">().notNull(),
  target: integer().notNull(),
  unit: text().notNull(),
  min: smallint(),
  goalId: text(),
  startOn: day().notNull(),
  sort: bigint({ mode: "number" }).notNull(),
});
export const habitLogs = pgTable("habit_logs", { habitId: text().notNull(), date: day().notNull(), amount: integer().notNull(), done: boolean().notNull(), updatedAt: updatedAt() }, (t) => [primaryKey({ columns: [t.habitId, t.date] })]);

export const goals = pgTable("goals", {
  ...look(),
  name: text().notNull(),
  by: day(),
  note: text().notNull(),
  steps: jsonb().$type<Goal["steps"]>().notNull(),
  priv: boolean().notNull(),
  sort: bigint({ mode: "number" }).notNull(),
});

/** One row per day that was closed: the mood and the line are the start of the journal (round 3). */
export const days = pgTable("days", { date: day().primaryKey(), closed: boolean().notNull(), mood: smallint(), line: text().notNull(), updatedAt: updatedAt() });

/** One row: the name in the greeting, the words of the years, the first day. */
export const profile = pgTable("profile", { id: integer().primaryKey().default(1), data: jsonb().$type<Profile>().notNull(), updatedAt: updatedAt() });

/** Signed-in devices. The cookie's id is kept only as a hash. */
export const authSessions = pgTable("auth_sessions", {
  idHash: text().primaryKey(),
  /** "phone", "laptop" or "device", from the browser at sign-in. */
  device: text().notNull().default("device"),
  createdAt: createdAt(),
  lastSeenAt: createdAt(),
  expiresAt: timestamp({ withTimezone: true }).notNull(),
}, (t) => [index().on(t.expiresAt)]);

/** Recent sign-in tries, for the limit. Rows older than a day are cleared on sign-in. */
export const signInAttempts = pgTable("sign_in_attempts", { id: integer().primaryKey().generatedAlwaysAsIdentity(), /** The IP address. */ key: text().notNull(), ok: boolean().notNull(), at: createdAt() }, (t) => [index().on(t.key, t.at), index().on(t.at)]);
