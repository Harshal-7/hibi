import { z } from "zod";

import { isDay } from "@/lib/day";

import { MARKS, TONES, type Change, type Planner } from "./types";

// ---------- What the server accepts ----------
const day = z.string().refine(isDay, "Not a day");
const id = z.string().min(1).max(64);
const minute = z.number().int().min(0).max(1439);
const weekdays = z.array(z.number().int().min(0).max(6)).max(7);
const look = { id, tile: z.enum(TONES), icon: z.enum(MARKS) };
const text = z.string().trim().min(1).max(200);

const rows = {
  todo: z.object({ ...look, title: text, date: day.nullable(), list: z.enum(["inbox", "someday"]), min: minute.nullable(), repeat: z.enum(["", "day", "week", "month"]), anchor: day.nullable(), main: z.boolean(), movedFrom: day.nullable(), goalId: id.nullable(), doneOn: day.nullable(), nextId: id.nullable() }),
  event: z.object({ ...look, title: text, date: day, min: minute.nullable(), len: z.number().int().min(5).max(1440), repeat: z.enum(["", "week", "year"]), days: weekdays, birthday: z.boolean(), goalId: id.nullable() }),
  habit: z.object({ ...look, name: text, pattern: z.enum(["days", "times"]), on: weekdays, times: z.number().int().min(1).max(7), type: z.enum(["yes", "count", "mins"]), target: z.number().int().min(1).max(1e6), unit: z.string().max(24), min: minute.nullable(), goalId: id.nullable(), startOn: day, sort: z.number().int() }),
  goal: z.object({ ...look, name: text, by: day.nullable(), note: z.string().max(60), steps: z.array(z.object({ t: text, k: z.boolean() })).max(50), priv: z.boolean(), sort: z.number().int() }),
};

export const changeSchema: z.ZodType<Change> = z.discriminatedUnion("do", [
  z.object({ do: z.literal("todo"), row: rows.todo }),
  z.object({ do: z.literal("event"), row: rows.event }),
  z.object({ do: z.literal("habit"), row: rows.habit }),
  z.object({ do: z.literal("goal"), row: rows.goal }),
  z.object({ do: z.literal("remove"), kind: z.enum(["todo", "event", "habit", "goal"]), id }),
  z.object({ do: z.literal("log"), habitId: id, date: day, amount: z.number().int().min(0).max(1e6), done: z.boolean() }),
  z.object({ do: z.literal("seen"), eventId: id, date: day, on: z.boolean() }),
  z.object({ do: z.literal("day"), date: day, closed: z.boolean(), mood: z.number().int().min(0).max(4).nullable(), line: z.string().max(500) }),
  z.object({ do: z.literal("profile"), name: z.string().trim().max(40).optional(), word: z.object({ year: z.string().regex(/^\d{4}$/), word: z.string().trim().max(24) }).optional(), lastDownload: day.optional() }),
]);

// ---------- What a change does ----------
const upsert = <T extends { id: string }>(xs: T[], row: T): T[] => (xs.some((x) => x.id === row.id) ? xs.map((x) => (x.id === row.id ? row : x)) : [...xs, row]);
const without = <T>(record: Record<string, T>, drop: (key: string) => boolean): Record<string, T> => Object.fromEntries(Object.entries(record).filter(([k]) => !drop(k)));

/** The planner after one change. Never edits the one it is given. Applying a change twice is the same as once. */
export function applyChange(p: Planner, c: Change): Planner {
  switch (c.do) {
    case "todo":
      return { ...p, todos: upsert(p.todos, c.row) };
    case "event":
      return { ...p, events: upsert(p.events, c.row) };
    case "habit":
      return { ...p, habits: upsert(p.habits, c.row) };
    case "goal":
      return { ...p, goals: upsert(p.goals, c.row) };
    case "remove": {
      const keep = <T extends { id: string }>(xs: T[]) => xs.filter((x) => x.id !== c.id);
      if (c.kind === "todo") return { ...p, todos: keep(p.todos) };
      if (c.kind === "event") return { ...p, events: keep(p.events), seen: without(p.seen, (k) => k.startsWith(`${c.id}@`)) };
      if (c.kind === "habit") return { ...p, habits: keep(p.habits), logs: without(p.logs, (k) => k === c.id) };
      const free = <T extends { goalId: string | null }>(xs: T[]) => xs.map((x) => (x.goalId === c.id ? { ...x, goalId: null } : x));
      return { ...p, goals: keep(p.goals), todos: free(p.todos), events: free(p.events), habits: free(p.habits) };
    }
    case "log": {
      const { [c.date]: _, ...rest } = p.logs[c.habitId] ?? {};
      return { ...p, logs: { ...p.logs, [c.habitId]: c.amount > 0 ? { ...rest, [c.date]: { amount: c.amount, done: c.done } } : rest } };
    }
    case "seen": {
      const { [`${c.eventId}@${c.date}`]: _, ...rest } = p.seen;
      return { ...p, seen: c.on ? { ...rest, [`${c.eventId}@${c.date}`]: true } : rest };
    }
    case "day":
      return { ...p, days: { ...p.days, [c.date]: { closed: c.closed, mood: c.mood, line: c.line } } };
    case "profile":
      return {
        ...p,
        profile: { ...p.profile, name: c.name ?? p.profile.name, words: c.word ? { ...p.profile.words, [c.word.year]: c.word.word } : p.profile.words, lastDownload: c.lastDownload ?? p.profile.lastDownload },
      };
  }
}
export const applyAll = (p: Planner, changes: Change[]) => changes.reduce(applyChange, p);
