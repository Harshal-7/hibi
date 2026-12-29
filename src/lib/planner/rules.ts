import { addDays, addMonths, clock, DAY_NAMES, dayName, daysBetween, inYear, mondayOf, shortDay, weekday, weekOf, yearOf, type Day } from "@/lib/day";

import type { Change, Goal, Habit, HabitLog, Mark, Planner, PlannerEvent, Todo, Tone } from "./types";

// ---------- Streaks ----------
/** One day of a habit: done, the week's one free miss, a miss, not a day for it, today and open, still to come. */
export type DayState = "on" | "free" | "miss" | "off" | "now" | "next";
type Track = { due: (d: Day) => boolean; did: (d: Day) => boolean; start: Day; today: Day };

/** The first missed day of a week is free. A second one ends the run. */
function stateIn(t: Track, d: Day): DayState {
  if (t.did(d)) return "on";
  if (d < t.start || !t.due(d)) return "off";
  if (d === t.today) return "now";
  if (d > t.today) return "next";
  for (let x = mondayOf(d); x < d; x = addDays(x, 1)) if (x >= t.start && t.due(x) && !t.did(x)) return "miss";
  return "free";
}
/** Days done in a row, going back from today. Today only counts once it is done. */
function runIn(t: Track): number {
  let n = 0;
  for (let d = t.today; d >= t.start; d = addDays(d, -1)) {
    const s = stateIn(t, d);
    if (s === "on") n++;
    else if (s === "miss") break;
  }
  return n;
}

const logOf = (p: Planner, h: Habit): Record<Day, HabitLog> => p.logs[h.id] ?? {};
export const did = (p: Planner, h: Habit, d: Day) => !!logOf(p, h)[d]?.done;
export const amountOn = (p: Planner, h: Habit, d: Day) => logOf(p, h)[d]?.amount ?? 0;
export const weekCount = (p: Planner, h: Habit, d: Day) => weekOf(d).filter((x) => did(p, h, x)).length;
/** Whether a habit is asked for on a day. "3 times a week" is asked for until the week has its three. */
export function due(p: Planner, h: Habit, d: Day): boolean {
  if (d < h.startOn) return did(p, h, d);
  return h.pattern === "days" ? h.on.includes(weekday(d)) || did(p, h, d) : did(p, h, d) || weekCount(p, h, d) < h.times;
}
const track = (p: Planner, h: Habit, today: Day): Track => ({ due: (d) => h.on.includes(weekday(d)), did: (d) => did(p, h, d), start: earliest(p, h), today });
/** Filling in a day before the habit began pulls its start back to there. */
const earliest = (p: Planner, h: Habit): Day => Object.keys(logOf(p, h)).reduce((a, b) => (b < a ? b : a), h.startOn);

export function habitState(p: Planner, h: Habit, d: Day, today: Day): DayState {
  if (h.pattern === "days") return stateIn(track(p, h, today), d);
  return did(p, h, d) ? "on" : d === today ? (due(p, h, d) ? "now" : "off") : d > today ? "next" : "off";
}
/** In days, or in full weeks for "3 times a week" (this week joins once it has its three). */
export function habitRun(p: Planner, h: Habit, today: Day): number {
  if (h.pattern === "days") return runIn(track(p, h, today));
  let n = weekCount(p, h, today) >= h.times ? 1 : 0;
  for (let m = addDays(mondayOf(today), -7); weekCount(p, h, m) >= h.times; m = addDays(m, -7)) n++;
  return n;
}
/** Days closed in a row, by the same rule. */
export const dayStreak = (p: Planner, today: Day) => runIn({ due: () => true, did: (d) => !!p.days[d]?.closed, start: p.profile.startedOn, today });

export function daysText(on: number[]): string {
  const a = [...on].sort((x, y) => x - y).join("");
  return a === "0123456" ? "Every day" : a === "01234" ? "Weekdays" : a === "56" ? "Weekends" : [...on].sort((x, y) => x - y).map((i) => DAY_NAMES[i].slice(0, 3)).join(", ");
}
export const timesText = (n: number) => (n === 1 ? "Once a week" : `${n} times a week`);
export const patternText = (h: Habit) => (h.pattern === "times" ? timesText(h.times) : daysText(h.on));
export const amountText = (h: Habit) => (h.type === "yes" ? "" : `${h.target} ${h.type === "mins" ? "min" : h.unit}`);
/** How much one tap on + adds. */
export const stepOf = (target: number) => (target < 15 ? (target >= 10 ? 5 : 1) : Math.max(5, Math.round(target / 15) * 5));

// ---------- To-dos ----------
export const REPEAT_TEXT = { day: "Every day", week: "Every week", month: "Every month", year: "Every year" } as const;
/** Undone to-dos of days gone by belong to today until they are done or moved. */
export const overdue = (t: Todo, today: Day) => !!t.date && t.date < today && !t.doneOn;
export const onDay = (t: Todo, d: Day, today: Day) => (t.date ? (overdue(t, today) ? d === today || d === t.date : t.date === d) : false);
/** "yesterday", "Sunday" or "3 Jan": where an unfinished to-do comes from. */
export function fromText(t: Todo, today: Day): string {
  const from = t.movedFrom ?? (overdue(t, today) ? t.date : null);
  if (!from) return "";
  const n = daysBetween(from, today);
  return n === 1 ? "From yesterday" : n > 1 && n < 7 ? `From ${dayName(from)}` : n >= 7 ? `From ${shortDay(from).split(", ")[1]}` : "";
}

/** The next day of a repeating to-do after `after`, counted from its first day. */
export function nextRepeat(t: Pick<Todo, "repeat" | "anchor" | "date">, after: Day): Day | null {
  const from = t.anchor ?? t.date;
  if (!t.repeat || !from) return null;
  if (t.repeat === "month") {
    for (let n = 1; ; n++) { const d = addMonths(from, n); if (d > after) return d; }
  }
  const step = t.repeat === "day" ? 1 : 7;
  return addDays(from, step * (Math.floor(Math.max(0, daysBetween(from, after)) / step) + 1));
}

/** Ticks or unticks a to-do on `d`. Ticking a repeating one makes the next; unticking takes it away again. */
export function toggleTodo(p: Planner, t: Todo, d: Day, newId: () => string): Change[] {
  if (t.doneOn) {
    const next = t.nextId ? p.todos.find((x) => x.id === t.nextId) : null;
    const undo: Change[] = [{ do: "todo", row: { ...t, doneOn: null, nextId: null } }];
    return next && !next.doneOn ? [...undo, { do: "remove", kind: "todo", id: next.id }] : undo;
  }
  const late = !!t.date && t.date < d;
  const row: Todo = { ...t, doneOn: d, date: late ? d : t.date, movedFrom: late ? (t.movedFrom ?? t.date) : t.movedFrom };
  const date = nextRepeat(t, t.date && t.date > d ? t.date : d);
  if (!date) return [{ do: "todo", row }];
  const next: Todo = { ...t, id: newId(), date, anchor: t.anchor ?? t.date, main: false, movedFrom: null, doneOn: null, nextId: null };
  return [{ do: "todo", row: { ...row, nextId: next.id } }, { do: "todo", row: next }];
}

export const LISTS = ["inbox", "today", "soon", "someday"] as const;
export type ListName = (typeof LISTS)[number];
export function inList(p: Planner, list: ListName, today: Day): Todo[] {
  return p.todos
    .filter((t) => (list === "today" ? onDay(t, today, today) : list === "soon" ? !!t.date && t.date > today && !t.doneOn : !t.date && t.list === list))
    .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? "") || (a.min ?? 1140) - (b.min ?? 1140));
}

// ---------- Events ----------
export function falls(e: PlannerEvent, d: Day): boolean {
  if (d < e.date) return false;
  if (e.repeat === "week") return e.days.length ? e.days.includes(weekday(d)) : weekday(d) === weekday(e.date);
  if (e.repeat === "year") return inYear(e.date, yearOf(d)) === d;
  return d === e.date;
}
export type Birthday = { event: PlannerEvent; next: Day; in: number };
export function birthdays(p: Planner, today: Day): Birthday[] {
  return p.events
    .filter((e) => e.birthday)
    .map((event) => {
      const soon = inYear(event.date, yearOf(today)), next = soon >= today ? soon : inYear(event.date, yearOf(today) + 1);
      return { event, next, in: daysBetween(today, next) };
    })
    .sort((a, b) => a.in - b.in);
}
export const whose = (title: string) => title.replace(/[’']s birthday$/i, "");

// ---------- One day ----------
export type ItemKind = "todo" | "event" | "habit" | "birthday" | "close";
export type Item = {
  id: string; kind: ItemKind; title: string; tile: Tone; icon: Mark;
  /** Where it sits in the day. `at` is empty when it has no time of its own. */
  min: number; at: string; allDay: boolean; len: number; meta: string; done: boolean; main: boolean; priv: boolean;
};
const ANY_HABIT = 1290, ANY_TODO = 1140, CLOSE_AT = 1350;
export const isPrivate = (p: Planner, goalId: string | null) => !!goalId && !!p.goals.find((g) => g.id === goalId)?.priv;
export const partOf = (min: number) => (min < 720 ? 0 : min < 1020 ? 1 : 2);
const hours = (n: number) => (n >= 60 && n % 60 === 0 ? `${n / 60} hour${n === 60 ? "" : "s"}` : `${n} min`);

/** Everything on a day, in order: events, habits, to-dos and birthdays. */
export function thingsOn(p: Planner, d: Day, today: Day): Item[] {
  const events = p.events.filter((e) => falls(e, d)).map((e): Item => ({
    id: e.id, kind: e.birthday ? "birthday" : "event", title: e.title, tile: e.tile, icon: e.icon, min: e.min ?? -1, at: e.min == null ? "" : clock(e.min), allDay: e.min == null,
    len: e.len, meta: e.min == null ? "All day" : hours(e.len), done: !!p.seen[`${e.id}@${d}`], main: false, priv: isPrivate(p, e.goalId),
  }));
  const habits = p.habits.filter((h) => due(p, h, d)).map((h): Item => ({
    id: h.id, kind: "habit", title: h.name, tile: h.tile, icon: h.icon, min: h.min ?? ANY_HABIT, at: h.min == null ? "" : clock(h.min), allDay: h.min == null,
    len: h.type === "mins" ? h.target : 30, meta: h.type === "mins" ? hours(h.target) : amountText(h) || patternText(h), done: did(p, h, d), main: false, priv: isPrivate(p, h.goalId),
  }));
  const todos = p.todos.filter((t) => onDay(t, d, today)).map((t): Item => ({
    id: t.id, kind: "todo", title: t.title, tile: t.tile, icon: t.icon, min: t.min ?? ANY_TODO, at: t.min == null ? "" : clock(t.min), allDay: t.min == null, len: 30,
    meta: (d === today && fromText(t, today)) || (t.repeat ? REPEAT_TEXT[t.repeat] : p.goals.find((g) => g.id === t.goalId)?.name) || "To-do", done: !!t.doneOn, main: t.main, priv: isPrivate(p, t.goalId),
  }));
  return [...events, ...habits, ...todos].sort((a, b) => a.min - b.min);
}

/** The Today list: what can be ticked, ending with "Close the day". A closed day hides the habits and events nobody did. */
export function todayList(p: Planner, d: Day, today: Day): Item[] {
  const closed = !!p.days[d]?.closed;
  const xs = thingsOn(p, d, today).filter((x) => x.kind !== "birthday" && !(x.kind === "event" && x.allDay) && (!closed || x.done || x.kind === "todo"));
  const end: Item = { id: "close", kind: "close", title: "Close the day", tile: "night", icon: "moon-star", min: CLOSE_AT, at: clock(CLOSE_AT), allDay: false, len: 2, meta: "2 minutes", done: closed, main: false, priv: false };
  return d > today ? xs : [...xs, end].sort((a, b) => a.min - b.min);
}

/** What ticking or unticking a row does. A to-do of a coming day that is ticked early was done today. */
export function toggleItem(p: Planner, x: Item, d: Day, today: Day, newId: () => string): Change[] {
  if (x.kind === "habit") {
    const h = p.habits.find((y) => y.id === x.id);
    return h ? [{ do: "log", habitId: h.id, date: d, amount: did(p, h, d) ? 0 : Math.max(h.target, amountOn(p, h, d)), done: !did(p, h, d) }] : [];
  }
  if (x.kind === "todo") { const t = p.todos.find((y) => y.id === x.id); return t ? toggleTodo(p, t, d < today ? d : today, newId) : []; }
  if (x.kind === "close") return [{ do: "day", date: d, closed: !x.done, mood: p.days[d]?.mood ?? null, line: p.days[d]?.line ?? "" }];
  return [{ do: "seen", eventId: x.id, date: d, on: !x.done }];
}
export function bumpHabit(p: Planner, h: Habit, d: Day, by: number): Change {
  const amount = Math.max(0, amountOn(p, h, d) + by);
  return { do: "log", habitId: h.id, date: d, amount, done: amount >= h.target };
}

/** Closes a day: undone to-dos move to the next day (never into the past), the dropped ones go. */
export function closeDay(p: Planner, d: Day, today: Day, drop: Set<string>, mood: number | null, line: string): { changes: Change[]; moved: number } {
  const next = addDays(d, 1), to = next > today ? next : today;
  const open = p.todos.filter((t) => !t.doneOn && onDay(t, d, today));
  let taken = p.todos.some((t) => t.main && !t.doneOn && t.date === to);
  const changes: Change[] = open.map((t) => {
    if (drop.has(t.id)) return { do: "remove", kind: "todo", id: t.id };
    const main = t.main && !taken;
    taken ||= main;
    return { do: "todo", row: { ...t, date: to, movedFrom: t.movedFrom ?? t.date, main } };
  });
  return { changes: [...changes, { do: "day", date: d, closed: true, mood, line }], moved: open.filter((t) => !drop.has(t.id)).length };
}

// ---------- Goals ----------
export function goalFacts(p: Planner, g: Goal, today: Day) {
  const done = g.steps.filter((s) => s.k).length, now = g.steps.find((s) => !s.k), week = weekOf(today);
  const byDate = g.by ? Math.min(1, Math.max(0, daysBetween(p.profile.startedOn, today) / Math.max(1, daysBetween(p.profile.startedOn, g.by)))) : 0;
  const linked = p.todos.filter((t) => t.goalId === g.id);
  return {
    done, now, total: g.steps.length, days: g.by ? daysBetween(today, g.by) : null,
    // Steps say how far along you are. Before the first one is done, the date does.
    progress: g.by && !done ? byDate : g.steps.length ? done / g.steps.length : 0,
    habits: p.habits.filter((h) => h.goalId === g.id).map((habit) => ({ habit, days: weekCount(p, habit, today) })),
    todosDone: linked.filter((t) => t.doneOn && t.doneOn >= week[0] && t.doneOn <= week[6]).length,
    todosOpen: linked.filter((t) => !t.doneOn && t.date && t.date <= week[6]).length,
  };
}
