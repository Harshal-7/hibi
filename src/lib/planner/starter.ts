import { z } from "zod";

import type { Day } from "@/lib/day";

import { changeSchema } from "./change-schema";
import type { Change, Goal, Habit, PlannerEvent, Todo } from "./types";

/** The starter file only names what differs from these. See data/starter.example.json. */
const rows = z.array(z.record(z.string(), z.unknown())).default([]);
const fileSchema = z.object({ name: z.string().default(""), word: z.object({ year: z.string(), word: z.string() }).optional(), goals: rows, habits: rows, events: rows, todos: rows });

export function changesFromStarter(input: unknown, today: Day): Change[] {
  const f = fileSchema.parse(input), id = (kind: string, i: number) => `start-${kind}-${i + 1}`;
  const goal = { note: "", by: null, steps: [], priv: false, tile: "orange", icon: "flag" } satisfies Partial<Goal>;
  const habit = { pattern: "days", on: [0, 1, 2, 3, 4, 5, 6], times: 3, type: "yes", target: 1, unit: "", min: null, goalId: null, startOn: today, tile: "teal", icon: "repeat" } satisfies Partial<Habit>;
  const event = { min: null, len: 60, repeat: "", days: [], birthday: false, goalId: null, tile: "violet", icon: "calendar-days" } satisfies Partial<PlannerEvent>;
  const todo = { date: null, list: "inbox", min: null, repeat: "", main: false, movedFrom: null, goalId: null, doneOn: null, nextId: null, tile: "slate", icon: "square-check-big" } satisfies Partial<Todo>;
  const list = [
    ...(f.name || f.word ? [{ do: "profile", name: f.name, word: f.word }] : []),
    ...f.goals.map((x, i) => ({ do: "goal", row: { id: id("goal", i), sort: i, ...goal, ...x } })),
    ...f.habits.map((x, i) => ({ do: "habit", row: { id: id("habit", i), sort: i, ...habit, ...x } })),
    ...f.events.map((x, i) => ({ do: "event", row: { id: id("event", i), ...event, ...x } })),
    ...f.todos.map((x, i) => ({ do: "todo", row: { id: id("todo", i), anchor: x.repeat ? x.date : null, ...todo, ...x } })),
  ];
  return z.array(changeSchema).parse(list);
}
