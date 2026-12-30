import { z } from "zod";

import { isDay, type Day } from "@/lib/day";
import { readLook } from "@/lib/look";

import { changeSchema } from "./change-schema";
import type { Change, Older, Planner } from "./types";

/** The file that "Download everything" and the weekly backup write. */
export type Backup = {
  app: "hibi"; version: 1; savedAt: string; planner: Planner; photos: PhotoFile[];
  /** Photos that lie beside the file, each in a file of its own named by its id. The weekly copies share them, so each is kept once. */
  apart?: string[];
};
/** A photo of the vision board, written as base64. */
export type PhotoFile = { id: string; type: string; data: string };
export const backupOf = (planner: Planner, photos: PhotoFile[] = [], now = new Date()): Backup => ({ app: "hibi", version: 1, savedAt: now.toISOString(), // Google keeps its events, and a link needs its key: neither comes back from a file.
  planner: { ...planner, invites: [], links: {} }, photos });

const photoSchema = z.object({ id: z.string().min(1).max(64), type: z.string().startsWith("image/"), data: z.base64() });
const fileSchema = z.object({ app: z.literal("hibi"), version: z.literal(1), photos: z.array(photoSchema).default([]), apart: z.array(z.string().regex(/^[\w-]{1,64}$/)).default([]), planner: z.looseObject({ profile: z.looseObject({ startedOn: z.string().refine(isDay) }) }) });

/** Every change that builds the planner in a backup file again. Refuses the whole file if one thing in it is wrong. */
export function changesFromBackup(file: unknown): { startedOn: Day; changes: Change[]; photos: PhotoFile[]; apart: string[] } {
  const { planner, photos, apart } = fileSchema.parse(file), p = planner as unknown as Older<Planner, "nights" | "rares" | "did" | "flows" | "payments" | "pins" | "follows" | "interviews" | "wins" | "bills" | "targets">;
  const list: Change[] = [
    { do: "profile", name: p.profile.name, ...(p.profile.lastDownload ? { lastDownload: p.profile.lastDownload } : {}) },
    { do: "look", ...readLook(p.profile.look) },
    ...(p.profile.shown ? [{ do: "shown", habits: p.profile.shown } as const] : []),
    ...Object.entries(p.profile.words).map(([year, word]): Change => ({ do: "profile", word: { year, word } })),
    ...p.goals.map((row): Change => ({ do: "goal", row })),
    ...p.habits.map((row): Change => ({ do: "habit", row })),
    ...p.events.map((row): Change => ({ do: "event", row })),
    ...p.todos.map((row): Change => ({ do: "todo", row })),
    ...Object.entries(p.logs).flatMap(([habitId, days]) => Object.entries(days).map(([date, l]): Change => ({ do: "log", habitId, date, ...l }))),
    ...Object.keys(p.seen).map((key): Change => ({ do: "seen", eventId: key.slice(0, key.lastIndexOf("@")), date: key.slice(key.lastIndexOf("@") + 1), on: true })),
    ...Object.entries(p.days).map(([date, note]): Change => ({ do: "day", date, ...note })),
    ...(p.profile.walk ? [{ do: "walk", ...p.profile.walk } as const] : []),
    ...Object.entries(p.nights ?? {}).map(([date, night]): Change => ({ do: "night", date, ...night })),
    ...(p.rares ?? []).map((row): Change => ({ do: "rare", row })),
    ...Object.entries(p.did ?? {}).flatMap(([rareId, days]) => days.map((date): Change => ({ do: "did", rareId, date, on: true }))),
    ...(p.flows ?? []).map((row): Change => ({ do: "flow", row })),
    ...(p.payments ?? []).map((row): Change => ({ do: "payment", row })),
    ...(p.pins ?? []).map((row): Change => ({ do: "pin", row })),
    ...(p.follows ?? []).map((row): Change => ({ do: "follow", row })),
    ...(p.interviews ?? []).map((row): Change => ({ do: "interview", row })),
    ...(p.wins ?? []).map((row): Change => ({ do: "win", row })),
    ...(p.bills ?? []).map((row): Change => ({ do: "bill", row })),
    ...(p.targets ?? []).map((row): Change => ({ do: "target", row })),
    ...(p.profile.money ? [{ do: "money", ...p.profile.money } as const] : []),
    ...(p.profile.remind ? [{ do: "remind", ...p.profile.remind } as const] : []),
    ...Object.entries(p.profile.limits ?? {}).map(([flowId, amount]): Change => ({ do: "limit", flowId, amount })),
  ];
  return { startedOn: p.profile.startedOn, changes: z.array(changeSchema).parse(list), photos, apart };
}

/** Which weekly copies to delete: all but the newest `keep`. Names sort by day. */
export const oldCopies = (names: string[], keep = 26): string[] => [...names].sort().slice(0, Math.max(0, names.length - keep));
/** Which photos beside the copies to delete: those that are gone from the board, and that no kept copy needs. */
export const oldPhotos = (kept: string[], onBoard: string[], copies: { apart?: string[] }[]): string[] => { const needed = new Set([...onBoard, ...copies.flatMap((x) => x.apart ?? [])]); return kept.filter((id) => !needed.has(id)); };
