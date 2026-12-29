import type { Goal, Habit, Planner, PlannerEvent, Todo } from "./types";

/** Builders for tests: only what a test is about has to be written down. */
export const TODAY = "2027-01-20"; // a Wednesday
const look = { tile: "slate", icon: "square-check-big" } as const;
export const todo = (x: Partial<Todo>): Todo => ({ id: "t", ...look, title: "Thing", date: null, list: "inbox", min: null, repeat: "", anchor: null, main: false, movedFrom: null, goalId: null, doneOn: null, nextId: null, ...x });
export const event = (x: Partial<PlannerEvent>): PlannerEvent => ({ id: "e", ...look, title: "Event", date: TODAY, min: null, len: 60, repeat: "", days: [], birthday: false, goalId: null, ...x });
export const habit = (x: Partial<Habit>): Habit => ({ id: "h", ...look, name: "Habit", pattern: "days", on: [0, 1, 2, 3, 4, 5, 6], times: 3, type: "yes", target: 1, unit: "", min: null, goalId: null, startOn: "2027-01-01", sort: 0, ...x });
export const goal = (x: Partial<Goal>): Goal => ({ id: "g", ...look, name: "Goal", by: null, note: "", steps: [], priv: false, sort: 0, ...x });
export const planner = (x: Partial<Planner> = {}): Planner => ({ profile: { name: "", startedOn: "2027-01-01", words: {}, lastDownload: null }, todos: [], events: [], habits: [], logs: {}, goals: [], days: {}, seen: {}, ...x });
/** Days of January 2027 done. */
export const logs = (...days: number[]) => Object.fromEntries(days.map((n) => [`2027-01-${String(n).padStart(2, "0")}`, { amount: 1, done: true }]));
