import { addDays, addMonths, clock, DAY_NAMES, dayName, daysBetween, inDay, inYear, lengthText, many, mondayOf, shortDate, weekday, weekOf, yearOf, type Day } from "@/lib/day";

import { fallsOn, payBill, unpayBill } from "./bills";
import { rupees } from "./money";
import type { Change, Goal, Habit, HabitLog, Mark, Planner, PlannerEvent, Todo, Tone } from "./types";
import { followsToday } from "./work";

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
export const earliest = (p: Planner, h: Habit): Day => Object.keys(logOf(p, h)).reduce((a, b) => (b < a ? b : a), h.startOn);

/** The same for many days: where the habit starts is looked up once. */
export function habitStates(p: Planner, h: Habit, days: Day[], today: Day): DayState[] {
  const t = track(p, h, today);
  return days.map((d) => (h.pattern === "days" ? stateIn(t, d) : t.did(d) ? "on" : d === today ? (due(p, h, d) ? "now" : "off") : d > today ? "next" : "off"));
}
export const habitState = (p: Planner, h: Habit, d: Day, today: Day): DayState => habitStates(p, h, [d], today)[0];
/** In days, or in full weeks for "3 times a week" (this week joins once it has its three). */
export function habitRun(p: Planner, h: Habit, today: Day): number {
  if (h.pattern === "days") return runIn(track(p, h, today));
  let n = weekCount(p, h, today) >= h.times ? 1 : 0;
  for (let m = addDays(mondayOf(today), -7); weekCount(p, h, m) >= h.times; m = addDays(m, -7)) n++;
  return n;
}
/** Days closed in a row, by the same rule. */
export const dayStreak = (p: Planner, today: Day) => runIn({ due: () => true, did: (d) => !!p.days[d]?.closed, start: p.profile.startedOn, today });

/** Weekdays in words, the same everywhere: "Weekdays", "Mon, Thu". Of six days it names the one that is missing. */
export function daysText(on: number[]): string {
  const days = [...on].sort((x, y) => x - y), a = days.join("");
  if (days.length === 6) return `Every day but ${DAY_NAMES.find((_, i) => !on.includes(i))}`;
  return a === "0123456" ? "Every day" : a === "01234" ? "Weekdays" : a === "56" ? "Weekends" : days.map((i) => DAY_NAMES[i].slice(0, 3)).join(", ");
}
export const timesText = (n: number) => (n === 1 ? "Once a week" : `${n} times a week`);
export const patternText = (h: Habit) => (h.pattern === "times" ? timesText(h.times) : daysText(h.on));
/** The habits on the card on Today: the chosen ones, or the first three. */
export const habitsOnToday = ({ habits, profile: { shown } }: Planner) => (shown ? habits.filter((h) => shown.includes(h.id)) : habits.slice(0, 3));
export const amountText = (h: Habit) => (h.type === "yes" ? "" : h.type === "mins" ? lengthText(h.target) : `${h.target} ${h.unit}`);
/** How much one tap on + adds. A few taps reach the target, with round numbers when it is large. */
export const stepOf = (target: number) => {
  if (target < 15) return target >= 10 ? 5 : 1;
  if (target < 150) return Math.max(5, Math.round(target / 15) * 5);
  const ten = 10 ** Math.floor(Math.log10(target / 3));
  return ([5, 2].find((n) => n * ten <= target / 3) ?? 1) * ten;
};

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
  return n === 1 ? "From yesterday" : n > 1 && n < 7 ? `From ${dayName(from)}` : n >= 7 ? `From ${shortDate(from)}` : "";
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
/** A ticked one stays in its list until the day is over, so a slip can be taken back. */
export function inList(p: Planner, list: ListName, today: Day): Todo[] {
  const here = (t: Todo) => (list === "soon" ? !!t.date && t.date > today : !t.date && t.list === list) && (!t.doneOn || t.doneOn === today);
  return p.todos
    .filter((t) => (list === "today" ? onDay(t, today, today) : here(t)))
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
/** "follow": one row for everyone to write to on that day. "invite": from Google, only to look at. */
export type ItemKind = "todo" | "event" | "habit" | "birthday" | "close" | "interview" | "follow" | "bill" | "invite";
export type Item = {
  id: string; kind: ItemKind; title: string; tile: Tone; icon: Mark;
  /** Where it sits in the day. `at` is empty when it has no time of its own. */
  min: number; at: string; allDay: boolean; len: number; meta: string; done: boolean; main: boolean; priv: boolean;
};
const ANY_HABIT = 1290, ANY_TODO = 1140, ANY_BILL = 1145, FOLLOWS_AT = 765, CLOSE_AT = 1350;
export const isPrivate = (p: Planner, goalId: string | null) => !!goalId && !!p.goals.find((g) => g.id === goalId)?.priv;
/** Morning, afternoon or evening. */
export const partOf = (min: number) => (inDay(min) < 720 ? 0 : inDay(min) < 1020 ? 1 : 2);
const byClock = (a: Item, b: Item) => inDay(a.min) - inDay(b.min);

/** Interviews, people to write to, bills and what Google has on a day. Work is private: nobody else needs to see where you apply. */
function restOn(p: Planner, d: Day, today: Day): Item[] {
  const base = { allDay: false, done: false, main: false, priv: false }, untimed = { ...base, at: "", allDay: true };
  const interviews = p.interviews.filter((x) => x.date === d).map((x): Item => ({ ...base, id: x.id, kind: "interview", title: x.who, tile: x.tile, icon: x.icon, min: x.min, at: clock(x.min), len: x.len, meta: "Interview", done: x.done, priv: true }));
  const people = d === today ? followsToday(p, today) : p.follows.filter((f) => (d > today ? !f.done && f.on === d : f.done === d)), open = people.filter((f) => !f.done);
  const follow: Item[] = people.length ? [{ ...untimed, id: "follow", kind: "follow", title: open.length ? many(open.length, "follow-up") : "Follow-ups", tile: "teal", icon: "send", min: FOLLOWS_AT, len: 15, meta: !open.length ? "All sent" : open.length > 1 ? "Worth a short message" : open[0].who, done: !open.length, priv: open.length === 1 }] : [];
  const bills = p.bills.flatMap((b): Item[] => {
    // One that was not paid in time stays on Today until it is.
    const paid = b.paidOn === d && !(d === today && b.next <= today), late = d === today && b.next < today;
    return paid || late || (d >= today && fallsOn(b, d)) ? [{ ...untimed, id: b.id, kind: "bill", title: b.name, tile: b.tile, icon: b.icon, min: ANY_BILL, len: 5, meta: rupees(b.amount), done: paid }] : [];
  });
  const google = p.links.google?.on ? p.invites.filter((g) => g.date === d).map((g): Item => ({ ...base, id: g.id, kind: "invite", title: g.title, tile: "blue", icon: "calendar-days", min: g.min ?? -1, at: g.min == null ? "" : clock(g.min), allDay: g.min == null, len: g.len, meta: g.min == null ? "All day" : lengthText(g.len) })) : [];
  return [...interviews, ...follow, ...bills, ...google];
}

/** Everything on a day, in order: events, habits, to-dos, birthdays, work, bills and what Google has. */
export function thingsOn(p: Planner, d: Day, today: Day): Item[] {
  const events = p.events.filter((e) => falls(e, d)).map((e): Item => ({
    id: e.id, kind: e.birthday ? "birthday" : "event", title: e.title, tile: e.tile, icon: e.icon, min: e.min ?? -1, at: e.min == null ? "" : clock(e.min), allDay: e.min == null,
    len: e.len, meta: e.min == null ? "All day" : lengthText(e.len), done: !!p.seen[`${e.id}@${d}`], main: false, priv: isPrivate(p, e.goalId),
  }));
  const habits = p.habits.filter((h) => due(p, h, d)).map((h): Item => ({
    id: h.id, kind: "habit", title: h.name, tile: h.tile, icon: h.icon, min: h.min ?? ANY_HABIT, at: h.min == null ? "" : clock(h.min), allDay: h.min == null,
    len: h.type === "mins" ? h.target : 30, meta: amountText(h) || patternText(h), done: did(p, h, d), main: false, priv: isPrivate(p, h.goalId),
  }));
  const todos = p.todos.filter((t) => onDay(t, d, today)).map((t): Item => ({
    id: t.id, kind: "todo", title: t.title, tile: t.tile, icon: t.icon, min: t.min ?? ANY_TODO, at: t.min == null ? "" : clock(t.min), allDay: t.min == null, len: 30,
    meta: (d === today && fromText(t, today)) || (t.repeat ? REPEAT_TEXT[t.repeat] : p.goals.find((g) => g.id === t.goalId)?.name) || "To-do", done: !!t.doneOn, main: t.main, priv: isPrivate(p, t.goalId),
  }));
  return [...events, ...habits, ...todos, ...restOn(p, d, today)].sort(byClock);
}

/** What stands on Today: no birthdays, nothing that lasts all day, and no bill that pays itself. */
const listed = (p: Planner, x: Item) => x.kind !== "birthday" && !((x.kind === "event" || x.kind === "invite") && x.allDay) && !(x.kind === "bill" && p.bills.find((b) => b.id === x.id)?.auto);
/** What can be ticked of these. An invite is only shown: Google keeps it. */
export const counted = (items: Item[]) => items.filter((x) => x.kind !== "invite");
export const ticksOn = (p: Planner, d: Day, today: Day) => counted(thingsOn(p, d, today)).filter((x) => listed(p, x));
/** The Today list, ending with "Close the day". A closed day hides what nobody did, but for the to-dos. */
export function todayList(p: Planner, d: Day, today: Day): Item[] {
  const closed = !!p.days[d]?.closed;
  const xs = thingsOn(p, d, today).filter((x) => listed(p, x) && (!closed || x.done || x.kind === "todo" || x.kind === "invite"));
  const end: Item = { id: "close", kind: "close", title: "Close the day", tile: "night", icon: "moon-star", min: CLOSE_AT, at: clock(CLOSE_AT), allDay: false, len: 2, meta: "2 minutes", done: closed, main: false, priv: false };
  return d > today ? xs : [...xs, end].sort(byClock);
}

/** A day as stops on a route: by the clock, then what has no time (the main thing first), then the end of the day. */
export function stopsOf(items: Item[]): Item[] {
  const place = (x: Item) => (x.kind === "close" ? 3 : !x.allDay ? 0 : x.main ? 1 : 2);
  return [...items].sort((a, b) => place(a) - place(b));
}
/** The stop for now: what is going on, or else what comes next. What is over is passed by, done or not. */
export function stopAt(stops: Item[], minute: number): Item | undefined {
  // An invite can't be ticked, so it is passed by once it is over.
  const open = stops.filter((x) => !x.done && !(x.kind === "invite" && minute >= inDay(x.min) + x.len));
  return open.findLast((x) => !x.allDay && inDay(x.min) <= minute && minute < inDay(x.min) + x.len) ?? open.find((x) => x.allDay || x.kind === "close" || inDay(x.min) > minute) ?? open[0];
}

/** What ticking or unticking a row does. A to-do of a coming day that is ticked early was done today. */
export function toggleItem(p: Planner, x: Item, d: Day, today: Day, newId: () => string): Change[] {
  if (x.kind === "habit") {
    const h = p.habits.find((y) => y.id === x.id);
    return h ? [{ do: "log", habitId: h.id, date: d, amount: did(p, h, d) ? 0 : Math.max(h.target, amountOn(p, h, d)), done: !did(p, h, d) }] : [];
  }
  if (x.kind === "todo") { const t = p.todos.find((y) => y.id === x.id); return t ? toggleTodo(p, t, d < today ? d : today, newId) : []; }
  if (x.kind === "close") return [{ do: "day", date: d, closed: !x.done, mood: p.days[d]?.mood ?? null, line: p.days[d]?.line ?? "" }];
  if (x.kind === "interview") { const row = p.interviews.find((y) => y.id === x.id); return row ? [{ do: "interview", row: { ...row, done: !row.done } }] : []; }
  if (x.kind === "bill") { const b = p.bills.find((y) => y.id === x.id); return !b ? [] : x.done ? unpayBill(b) : payBill(p, b, d).now; }
  if (x.kind === "invite" || x.kind === "follow") return [];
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
/** Ticks a step of a goal, or unticks it. */
export const tickStep = (g: Goal, i: number): Change => ({ do: "goal", row: { ...g, steps: g.steps.map((s, j) => (j === i ? { ...s, k: !s.k } : s)) } });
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
