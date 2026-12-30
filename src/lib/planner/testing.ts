import { readLook } from "@/lib/look";

import type { Flow, Goal, Habit, Payment, Pin, Planner, PlannerEvent, Rare, Todo } from "./types";

/** Builders for tests: only what a test is about has to be written down. */
export const TODAY = "2027-01-20"; // a Wednesday
const tiled = { tile: "slate", icon: "square-check-big" } as const;
export const todo = (x: Partial<Todo>): Todo => ({ id: "t", ...tiled, title: "Thing", date: null, list: "inbox", min: null, repeat: "", anchor: null, main: false, movedFrom: null, goalId: null, doneOn: null, nextId: null, ...x });
export const event = (x: Partial<PlannerEvent>): PlannerEvent => ({ id: "e", ...tiled, title: "Event", date: TODAY, min: null, len: 60, repeat: "", days: [], birthday: false, goalId: null, ...x });
export const habit = (x: Partial<Habit>): Habit => ({ id: "h", ...tiled, name: "Habit", pattern: "days", on: [0, 1, 2, 3, 4, 5, 6], times: 3, type: "yes", target: 1, unit: "", min: null, goalId: null, startOn: "2027-01-01", sort: 0, ...x });
export const goal = (x: Partial<Goal>): Goal => ({ id: "g", ...tiled, name: "Goal", by: null, note: "", steps: [], priv: false, sort: 0, ...x });
export const rare = (x: Partial<Rare>): Rare => ({ id: "r", ...tiled, name: "Rare", every: null, sort: 0, plant: null, ...x });
export const flow = (x: Partial<Flow>): Flow => ({ id: "f", ...tiled, name: "Food", way: "out", monthly: [], sort: 0, ...x });
export const payment = (x: Partial<Payment>): Payment => ({ id: "m", flowId: "f", date: TODAY, amount: 100, note: "", ...x });
export const pin = (x: Partial<Pin>): Pin => ({ id: "p", kind: "note", picture: null, text: "Steady", tile: "orange", goalId: null, x: 100, y: 100, size: 200, turn: 0, sort: 0, ...x });
export const planner = (x: Partial<Planner> = {}): Planner => ({ profile: { name: "", startedOn: "2027-01-01", words: {}, lastDownload: null, look: readLook(null), shown: null, walk: null }, todos: [], events: [], habits: [], logs: {}, goals: [], days: {}, seen: {}, nights: {}, rares: [], did: {}, flows: [], payments: [], pins: [], ...x });
/** Days of January 2027 done. */
export const logs = (...days: number[]) => Object.fromEntries(days.map((n) => [`2027-01-${String(n).padStart(2, "0")}`, { amount: 1, done: true }]));
