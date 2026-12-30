import { clock, dayMonth, lengthText, many, nearDay, weekday, yearOf, type Day } from "@/lib/day";
import { daysText, REPEAT_TEXT, timesText } from "@/lib/planner/rules";
import type { Change, Goal, Habit, Mark, Planner, PlannerEvent, Todo, Tone } from "@/lib/planner/types";

/** What the add and change form holds while you fill it in. One draft for all four kinds, so switching keeps what you typed. */
export type FormKind = "todo" | "event" | "habit" | "goal";
export type Draft = {
  kind: FormKind; title: string;
  /** null until someone picks one; the kind's own look shows until then. */
  tile: Tone | null; icon: Mark | null;
  when: "date" | "inbox" | "someday"; date: Day; min: number | null; len: number;
  repeat: "" | "day" | "week" | "month" | "year";
  /** Of a weekly event. Until some are picked it is empty, and the event goes by the weekday of its day. */
  weekdays: number[];
  birthday: boolean; main: boolean; goalId: string | null;
  pattern: "days" | "times"; on: number[]; times: number; type: Habit["type"]; target: number; unit: string;
  by: Day | null; steps: Goal["steps"]; priv: boolean;
};
export type Prefill = Partial<Draft>;

export const LOOKS: Record<FormKind, { name: string; tile: Tone; icon: Mark; ask: string }> = {
  todo: { name: "To-do", tile: "slate", icon: "square-check-big", ask: "What needs doing?" },
  event: { name: "Event", tile: "violet", icon: "calendar-days", ask: "What’s happening?" },
  habit: { name: "Habit", tile: "teal", icon: "repeat", ask: "A habit to keep" },
  goal: { name: "Goal", tile: "orange", icon: "flag", ask: "What do you want?" },
};
export const toneOf = (d: Draft): Tone => d.tile ?? (d.kind === "event" && d.birthday ? "pink" : LOOKS[d.kind].tile);
export const markOf = (d: Draft): Mark => d.icon ?? (d.kind === "event" && d.birthday ? "cake" : LOOKS[d.kind].icon);
/** Which repeats a kind can have. */
export const REPEATS: Record<"todo" | "event", Draft["repeat"][]> = { todo: ["", "day", "week", "month"], event: ["", "week", "year"] };
/** Another kind's choice falls back to none, so switching keeps it. */
export const repeatOf = <K extends "todo" | "event">(d: Draft, kind: K) => (REPEATS[kind].includes(d.repeat) ? d.repeat : "") as K extends "todo" ? Todo["repeat"] : PlannerEvent["repeat"];
/** The weekdays of a weekly event. */
export const weekdaysOf = (d: Draft) => (d.weekdays.length ? d.weekdays : [weekday(d.date)]);

export type Row = { kind: "todo"; row: Todo } | { kind: "event"; row: PlannerEvent } | { kind: "habit"; row: Habit } | { kind: "goal"; row: Goal };
export function findRow(p: Planner, kind: FormKind, id: string): Row | null {
  const row = { todo: p.todos, event: p.events, habit: p.habits, goal: p.goals }[kind].find((x) => x.id === id);
  return row ? ({ kind, row } as Row) : null;
}

export function draftOf(kind: FormKind, today: Day, old: Row | null, pre: Prefill = {}): Draft {
  const blank: Draft = {
    kind, title: "", tile: null, icon: null, when: "date", date: today, min: null, len: 60, repeat: "", weekdays: [], birthday: false, main: false, goalId: null,
    pattern: "days", on: [0, 1, 2, 3, 4, 5, 6], times: 3, type: "yes", target: 10, unit: "", by: null, steps: [{ t: "", k: false }], priv: false, ...pre,
  };
  if (!old) return blank;
  const tiled = { tile: old.row.tile, icon: old.row.icon };
  switch (old.kind) {
    case "todo": { const t = old.row; return { ...blank, ...tiled, title: t.title, when: t.date ? "date" : t.list, date: t.date ?? today, min: t.min, repeat: t.repeat, main: t.main, goalId: t.goalId }; }
    case "event": { const e = old.row; return { ...blank, ...tiled, title: e.title, date: e.date, min: e.min, len: e.len, repeat: e.repeat, weekdays: e.days, birthday: e.birthday, goalId: e.goalId }; }
    case "habit": { const h = old.row; return { ...blank, ...tiled, title: h.name, pattern: h.pattern, on: h.on, times: h.times, type: h.type, target: h.type === "yes" ? 10 : h.target, unit: h.unit, min: h.min, goalId: h.goalId }; }
    case "goal": { const g = old.row; return { ...blank, ...tiled, title: g.name, by: g.by, steps: g.steps.length ? g.steps : blank.steps, priv: g.priv }; }
  }
}

function everyText(days: number[]): string {
  const t = daysText(days);
  return !t ? "No days yet" : t.startsWith("Every day") ? t : t === "Weekdays" ? "Every weekday" : t === "Weekends" ? "Every weekend" : `Every ${t}`;
}
/** The parts that are said in words. */
export type Part = "day" | "time" | "repeat" | "often" | "count" | "by" | "steps";
/** The line under the name: what will be saved, in words, part by part. */
export function partsOf(d: Draft, today: Day): { part: Part; text: string }[] {
  const at = d.min == null ? "" : clock(d.min), line = (...xs: [Part, string | false][]) => xs.flatMap(([part, text]) => (text ? [{ part, text }] : []));
  switch (d.kind) {
    case "habit":
      return line(["often", d.pattern === "times" ? timesText(d.times) : daysText(d.on) || "No days yet"], ["count", d.type === "mins" ? lengthText(d.target) : d.type === "count" && `${d.target} ${d.unit.trim() || "times"}`], ["time", at]);
    case "todo": {
      if (d.when !== "date") return line(["day", d.when === "inbox" ? "Inbox, sort it later" : "Someday"]);
      const repeat = repeatOf(d, "todo");
      return line(["day", nearDay(d.date, today)], ["time", at], ["repeat", repeat && REPEAT_TEXT[repeat]]);
    }
    case "event": {
      const repeat = repeatOf(d, "event");
      if (d.birthday) return line(["day", `Every ${dayMonth(d.date)}`]);
      const day = repeat === "year" ? `Every ${dayMonth(d.date)}` : repeat === "week" ? everyText(weekdaysOf(d)) : nearDay(d.date, today);
      return line([repeat ? "repeat" : "day", day], ["time", d.min == null ? "All day" : `${at} to ${clock((d.min + d.len) % 1440)}`]);
    }
    case "goal": {
      const n = d.steps.filter((s) => s.t.trim()).length;
      return line(["by", d.by ? `By ${dayMonth(d.by)} ${yearOf(d.by)}` : "No date"], ["steps", n > 0 && many(n, "step")]);
    }
  }
}

type Problem = { error: string };
/** Turns the draft into what to save, or says what is missing. */
export function changesOf(d: Draft, p: Planner, today: Day, old: Row | null, id: string): Change[] | Problem {
  const title = d.title.trim(), tiled = { id: old?.row.id ?? id, tile: toneOf(d), icon: markOf(d) };
  if (!title) return { error: "Give it a name first." };
  const sort = (xs: { sort: number }[]) => Math.max(-1, ...xs.map((x) => x.sort)) + 1;
  switch (d.kind) {
    case "todo": {
      const was = old?.kind === "todo" ? old.row : null, date = d.when === "date" ? d.date : null, repeat = date ? repeatOf(d, "todo") : "", same = !!was && was.date === date;
      const main = d.main && !!date;
      const row: Todo = {
        ...tiled, title, date, list: d.when === "someday" ? "someday" : "inbox", min: date ? d.min : null, repeat, anchor: repeat ? (same && was.repeat === repeat ? was.anchor ?? date : date) : null, main,
        movedFrom: same ? was.movedFrom : null, goalId: d.goalId, doneOn: was?.doneOn ?? null, nextId: was?.nextId ?? null,
      };
      // One main thing a day: a new one takes the place of the old one.
      const others = main ? p.todos.filter((t) => t.main && t.date === date && t.id !== row.id) : [];
      return [...others.map((t): Change => ({ do: "todo", row: { ...t, main: false } })), { do: "todo", row }];
    }
    case "event": {
      const repeat = d.birthday ? "year" : repeatOf(d, "event");
      return [{ do: "event", row: { ...tiled, title, date: d.date, min: d.birthday ? null : d.min, len: d.len, repeat, days: repeat === "week" ? [...weekdaysOf(d)].sort() : [], birthday: d.birthday, goalId: d.birthday ? null : d.goalId } }];
    }
    case "habit": {
      if (d.pattern === "days" && !d.on.length) return { error: "Pick at least one day." };
      const was = old?.kind === "habit" ? old.row : null;
      return [{
        do: "habit",
        row: {
          ...tiled, name: title, pattern: d.pattern, on: d.pattern === "days" ? [...d.on].sort() : [0, 1, 2, 3, 4, 5, 6], times: d.times, type: d.type, target: d.type === "yes" ? 1 : d.target, unit: d.type === "count" ? d.unit.trim() || "times" : "",
          min: d.min, goalId: d.goalId, startOn: was?.startOn ?? today, sort: was?.sort ?? sort(p.habits),
        },
      }];
    }
    case "goal": {
      const was = old?.kind === "goal" ? old.row : null;
      return [{ do: "goal", row: { ...tiled, name: title, by: d.by, note: was && was.by === d.by ? was.note : "", steps: d.steps.map((s) => ({ t: s.t.trim(), k: s.k })).filter((s) => s.t), priv: d.priv, sort: was?.sort ?? sort(p.goals) } }];
    }
  }
}

/** Everything that brings a deleted thing back, with what was linked to it. */
export function restoreOf(p: Planner, { kind, row }: Row): Change[] {
  const back = [{ do: kind, row } as Change];
  if (kind === "habit") for (const [date, l] of Object.entries(p.logs[row.id] ?? {})) back.push({ do: "log", habitId: row.id, date, ...l });
  if (kind === "event") for (const key of Object.keys(p.seen)) if (key.startsWith(`${row.id}@`)) back.push({ do: "seen", eventId: row.id, date: key.slice(row.id.length + 1), on: true });
  if (kind === "goal") {
    for (const t of p.todos) if (t.goalId === row.id) back.push({ do: "todo", row: t });
    for (const e of p.events) if (e.goalId === row.id) back.push({ do: "event", row: e });
    for (const h of p.habits) if (h.goalId === row.id) back.push({ do: "habit", row: h });
    for (const x of p.pins) if (x.goalId === row.id) back.push({ do: "pin", row: x });
  }
  return back;
}

/** One tap on − or +: by ones up to twelve, where people count things, then by fives. */
export const nudgeTarget = (n: number, up: boolean) => Math.max(1, up ? (n < 12 ? n + 1 : (Math.floor(n / 5) + 1) * 5) : n <= 12 ? n - 1 : Math.max(12, (Math.ceil(n / 5) - 1) * 5));
