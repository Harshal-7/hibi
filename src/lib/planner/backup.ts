import { z } from "zod";

import { isDay, type Day } from "@/lib/day";

import { changeSchema } from "./changes";
import type { Change, Planner } from "./types";

/** The file that "Download everything" and the weekly backup write. */
export type Backup = { app: "hibi"; version: 1; savedAt: string; planner: Planner };
export const backupOf = (planner: Planner, now = new Date()): Backup => ({ app: "hibi", version: 1, savedAt: now.toISOString(), planner });

const fileSchema = z.object({ app: z.literal("hibi"), version: z.literal(1), planner: z.looseObject({ profile: z.looseObject({ startedOn: z.string().refine(isDay) }) }) });

/** Every change that builds the planner in a backup file again. Refuses the whole file if one thing in it is wrong. */
export function changesFromBackup(file: unknown): { startedOn: Day; changes: Change[] } {
  const p = fileSchema.parse(file).planner as unknown as Planner;
  const list: Change[] = [
    { do: "profile", name: p.profile.name, ...(p.profile.lastDownload ? { lastDownload: p.profile.lastDownload } : {}) },
    ...Object.entries(p.profile.words).map(([year, word]): Change => ({ do: "profile", word: { year, word } })),
    ...p.goals.map((row): Change => ({ do: "goal", row })),
    ...p.habits.map((row): Change => ({ do: "habit", row })),
    ...p.events.map((row): Change => ({ do: "event", row })),
    ...p.todos.map((row): Change => ({ do: "todo", row })),
    ...Object.entries(p.logs).flatMap(([habitId, days]) => Object.entries(days).map(([date, l]): Change => ({ do: "log", habitId, date, ...l }))),
    ...Object.keys(p.seen).map((key): Change => ({ do: "seen", eventId: key.slice(0, key.lastIndexOf("@")), date: key.slice(key.lastIndexOf("@") + 1), on: true })),
    ...Object.entries(p.days).map(([date, note]): Change => ({ do: "day", date, ...note })),
  ];
  return { startedOn: p.profile.startedOn, changes: z.array(changeSchema).parse(list) };
}

/** Which weekly copies to delete: all but the newest `keep`. Names sort by day. */
export const oldCopies = (names: string[], keep = 26): string[] => [...names].sort().slice(0, Math.max(0, names.length - keep));
