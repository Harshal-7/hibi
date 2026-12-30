import { z } from "zod";

import { isDay } from "@/lib/day";
import { LAYOUTS, LETTERS, LIGHTS, SCENE_IDS } from "@/lib/look";

import { MOST } from "./money";
import { LINKS, MARKS, MORE_MARKS, TONES, type Change } from "./types";

const day = z.string().refine(isDay, "Not a day");
const id = z.string().min(1).max(64);
/** "2027-01" */
const MONTH_KEY = /^\d{4}-(0[1-9]|1[0-2])$/;
const minute = z.number().int().min(0).max(1439);
const weekdays = z.array(z.number().int().min(0).max(6)).max(7);
const tiled = { id, tile: z.enum(TONES), icon: z.enum([...MARKS, ...MORE_MARKS]) };
/** Words. A pasted name can hold characters that can't be saved or seen. */
const words = z.string().overwrite((s) => s.replace(/\p{Cc}/gu, " ")).trim(), text = words.min(1).max(200);
const far = z.number().min(0.1).max(100), sort = z.number().int(), amount = z.number().int().max(MOST), night = z.number().int().min(-720).max(1439).nullable();

const checks = z.array(z.object({ t: text, k: z.boolean() })).max(50), rupees = amount.min(1), reminder = z.object({ on: z.boolean(), at: minute });
/** Only a link that a browser opens as a page. */
const sheet = z.string().max(500).refine((s) => !s || /^https?:\/\/\S+$/i.test(s), "Not a link");

const rows = {
  todo: z.object({ ...tiled, title: text, date: day.nullable(), list: z.enum(["inbox", "someday"]), min: minute.nullable(), repeat: z.enum(["", "day", "week", "month"]), anchor: day.nullable(), main: z.boolean(), movedFrom: day.nullable(), goalId: id.nullable(), doneOn: day.nullable(), nextId: id.nullable() }),
  event: z.object({ ...tiled, title: text, date: day, min: minute.nullable(), len: z.number().int().min(5).max(1440), repeat: z.enum(["", "week", "year"]), days: weekdays, birthday: z.boolean(), goalId: id.nullable() }),
  habit: z.object({ ...tiled, name: text, pattern: z.enum(["days", "times"]), on: weekdays, times: z.number().int().min(1).max(7), type: z.enum(["yes", "count", "mins"]), target: z.number().int().min(1).max(1e6), unit: words.max(24), min: minute.nullable(), goalId: id.nullable(), startOn: day, sort }),
  goal: z.object({ ...tiled, name: text, by: day.nullable(), note: words.max(60), steps: checks, priv: z.boolean(), sort }),
  rare: z.object({ ...tiled, name: text, every: z.number().int().min(1).max(3650).nullable(), sort, plant: sort.nullable().default(null) }),
  flow: z.object({ ...tiled, name: text, way: z.enum(["in", "out"]), monthly: z.array(z.object({ from: z.string().regex(MONTH_KEY), amount: amount.min(0) })).max(240), sort }),
  payment: z.object({ id, flowId: id, date: day, amount: amount.min(1), note: words.max(200) }),
  follow: z.object({ id, who: text, why: words.max(200), on: day, done: day.nullable() }),
  interview: z.object({ ...tiled, who: text, round: words.max(200), date: day, min: minute, len: z.number().int().min(5).max(1440), sheet, list: checks, done: z.boolean() }),
  win: z.object({ id, text, date: day }),
  bill: z.object({ ...tiled, name: text, amount: rupees, every: z.enum(["month", "year"]), anchor: day, next: day, auto: z.boolean(), flowId: id.nullable(), paidOn: day.nullable(), told: day.nullable() }),
  target: z.object({ ...tiled, name: text, has: amount.min(0), needs: rupees, by: day.nullable() }),
  pin: z.object({ id, kind: z.enum(["photo", "drawing", "note"]), picture: z.string().min(1).max(64).nullable(), text: words.max(200), tile: z.enum(TONES), goalId: id.nullable(), x: z.number().int().min(-200).max(1200), y: z.number().int().min(-200).max(20_000), size: z.number().int().min(40).max(1000), turn: z.number().int().min(-45).max(45), sort }),
};

/** What the server accepts. In a file of its own: the browser doesn't need it, and zod is large. */
export const changeSchema: z.ZodType<Change> = z.discriminatedUnion("do", [
  z.object({ do: z.literal("todo"), row: rows.todo }),
  z.object({ do: z.literal("event"), row: rows.event }),
  z.object({ do: z.literal("habit"), row: rows.habit }),
  z.object({ do: z.literal("goal"), row: rows.goal }),
  z.object({ do: z.literal("remove"), kind: z.enum(["todo", "event", "habit", "goal", "rare", "flow", "payment", "pin", "follow", "interview", "win", "bill", "target"]), id }),
  z.object({ do: z.literal("log"), habitId: id, date: day, amount: z.number().int().min(0).max(1e6), done: z.boolean() }),
  z.object({ do: z.literal("seen"), eventId: id, date: day, on: z.boolean() }),
  z.object({ do: z.literal("day"), date: day, closed: z.boolean(), mood: z.number().int().min(0).max(4).nullable(), line: words.max(500) }),
  z.object({ do: z.literal("profile"), name: words.max(40).optional(), word: z.object({ year: z.string().regex(/^\d{4}$/), word: words.max(24) }).optional(), lastDownload: day.optional() }),
  z.object({ do: z.literal("look"), scene: z.enum(SCENE_IDS).optional(), light: z.enum(LIGHTS).optional(), layout: z.enum(LAYOUTS).optional(), letters: z.enum(LETTERS).optional() }),
  z.object({ do: z.literal("order"), habits: z.array(id).max(200) }),
  z.object({ do: z.literal("shown"), habits: z.array(id).max(200) }),
  z.object({ do: z.literal("night"), date: day, bed: night, up: night }),
  z.object({ do: z.literal("walk"), habitId: id.nullable(), km: far, from: day.optional(), before: z.array(z.object({ to: day, km: far })).max(400).optional() }),
  z.object({ do: z.literal("rare"), row: rows.rare }),
  z.object({ do: z.literal("did"), rareId: id, date: day, on: z.boolean() }),
  z.object({ do: z.literal("flow"), row: rows.flow }),
  z.object({ do: z.literal("payment"), row: rows.payment }),
  z.object({ do: z.literal("pin"), row: rows.pin }),
  z.object({ do: z.literal("follow"), row: rows.follow }),
  z.object({ do: z.literal("interview"), row: rows.interview }),
  z.object({ do: z.literal("win"), row: rows.win }),
  z.object({ do: z.literal("bill"), row: rows.bill }),
  z.object({ do: z.literal("target"), row: rows.target }),
  z.object({ do: z.literal("money"), savings: amount.min(0).nullable().optional(), normal: rupees.nullable().optional(), leftOut: z.array(id).max(200).optional(), asked: z.string().regex(MONTH_KEY).nullable().optional() }),
  z.object({ do: z.literal("limit"), flowId: id, amount: rupees.nullable() }),
  z.object({ do: z.literal("remind"), morning: reminder.optional(), evening: reminder.optional(), before: reminder.optional(), bills: reminder.optional() }),
  z.object({ do: z.literal("link"), name: z.enum(LINKS), on: z.boolean() }),
]);
