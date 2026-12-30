import { readLook } from "@/lib/look";

import { NO_MONEY, REMIND } from "./changes";
import type { Bill, Flow, FollowUp, Goal, Habit, Interview, Invite, Link, Payment, Pin, Planner, PlannerEvent, Rare, Target, Todo, Win } from "./types";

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
export const follow = (x: Partial<FollowUp>): FollowUp => ({ id: "fu", who: "Paper Crane Labs", why: "", on: TODAY, done: null, ...x });
export const interview = (x: Partial<Interview>): Interview => ({ id: "i", tile: "red", icon: "briefcase", who: "Kumo Studio", round: "", date: TODAY, min: 960, len: 45, sheet: "", list: [], done: false, ...x });
export const win = (x: Partial<Win>): Win => ({ id: "w", text: "Shipped it", date: TODAY, ...x });
export const bill = (x: Partial<Bill>): Bill => ({ id: "b", ...tiled, name: "Internet", amount: 900, every: "month", anchor: x.next ?? TODAY, next: TODAY, auto: false, flowId: null, paidOn: null, told: null, ...x });
export const target = (x: Partial<Target>): Target => ({ id: "s", ...tiled, name: "A laptop", has: 0, needs: 80_000, by: null, ...x });
export const invite = (x: Partial<Invite>): Invite => ({ id: "n", title: "Design review", date: TODAY, min: 900, len: 30, place: "", ...x });
export const link = (x: Partial<Link> = {}): Link => ({ on: true, at: null, problem: "", numbers: null, ...x });
export const planner = (x: Partial<Planner> = {}): Planner => ({ profile: { name: "", startedOn: "2027-01-01", words: {}, lastDownload: null, look: readLook(null), shown: null, walk: null, money: NO_MONEY, limits: {}, remind: REMIND }, todos: [], events: [], habits: [], logs: {}, goals: [], days: {}, seen: {}, nights: {}, rares: [], did: {}, flows: [], payments: [], pins: [], follows: [], interviews: [], wins: [], bills: [], targets: [], invites: [], links: {}, ...x });
/** Days of January 2027 done. */
export const logs = (...days: number[]) => Object.fromEntries(days.map((n) => [`2027-01-${String(n).padStart(2, "0")}`, { amount: 1, done: true }]));
