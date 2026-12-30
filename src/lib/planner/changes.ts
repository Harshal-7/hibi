import type { Change, Money, Planner, Profile, Remind } from "./types";

const upsert = <T extends { id: string }>(xs: T[], row: T): T[] => (xs.some((x) => x.id === row.id) ? xs.map((x) => (x.id === row.id ? row : x)) : [...xs, row]);
const without = <T>(record: Record<string, T>, drop: (key: string) => boolean): Record<string, T> => Object.fromEntries(Object.entries(record).filter(([k]) => !drop(k)));

/** How far one walk goes until someone says so, in km. */
export const ONE_WALK = 3;

/** What a planner starts with, and one from before there was a choice. */
export const NO_MONEY: Money = { savings: null, normal: null, leftOut: [], asked: null };
export const REMIND: Remind = { morning: { on: true, at: 480 }, evening: { on: true, at: 1350 }, before: { on: true, at: 15 }, bills: { on: true, at: 540 } };

type ProfileChange = Extract<Change, { do: "profile" | "look" | "shown" | "walk" | "money" | "limit" | "remind" }>;
/** The profile after a change to it. The server saves exactly this, so it can't drift from what the browser shows. */
export function nextProfile(me: Profile, c: ProfileChange): Profile {
  switch (c.do) {
    case "profile":
      return { ...me, name: c.name ?? me.name, words: c.word ? { ...me.words, [c.word.year]: c.word.word } : me.words, lastDownload: c.lastDownload ?? me.lastDownload };
    case "look": {
      const { do: _, ...picked } = c;
      return { ...me, look: { ...me.look, ...picked } };
    }
    case "shown":
      return { ...me, shown: c.habits };
    case "money": {
      const { do: _, ...set } = c;
      return { ...me, money: { ...me.money, ...set } };
    }
    case "remind": {
      const { do: _, ...set } = c;
      return { ...me, remind: { ...me.remind, ...set } };
    }
    case "limit": {
      const { [c.flowId]: _, ...rest } = me.limits;
      return { ...me, limits: c.amount ? { ...rest, [c.flowId]: c.amount } : rest };
    }
    case "walk": {
      const { do: _, from, ...set } = c, was = me.walk?.before ?? [], km = me.walk?.km ?? ONE_WALK;
      // Several steps on one day are one change: what counted before that day is what stays.
      const before = set.before ?? (from && km !== c.km && !was.some((x) => x.to >= from) ? [...was, { to: from, km }] : was);
      return { ...me, walk: { habitId: c.habitId, km: c.km, ...(before.length && { before }) } };
    }
  }
}

const inOrder = (a: { sort: number }, b: { sort: number }) => a.sort - b.sort;
/** The planner after one change. Never edits the one it is given. Applying a change twice is the same as once. */
export function applyChange(p: Planner, c: Change): Planner {
  switch (c.do) {
    case "todo":
      return { ...p, todos: upsert(p.todos, c.row) };
    case "event":
      return { ...p, events: upsert(p.events, c.row) };
    case "habit":
      return { ...p, habits: upsert(p.habits, c.row).sort(inOrder) };
    case "goal":
      return { ...p, goals: upsert(p.goals, c.row).sort(inOrder) };
    case "remove": {
      const keep = <T extends { id: string }>(xs: T[]) => xs.filter((x) => x.id !== c.id);
      if (c.kind === "todo") return { ...p, todos: keep(p.todos) };
      if (c.kind === "event") return { ...p, events: keep(p.events), seen: without(p.seen, (k) => k.startsWith(`${c.id}@`)) };
      if (c.kind === "habit") return { ...p, habits: keep(p.habits), logs: without(p.logs, (k) => k === c.id) };
      if (c.kind === "rare") return { ...p, rares: keep(p.rares), did: without(p.did, (k) => k === c.id) };
      if (c.kind === "flow") return { ...p, flows: keep(p.flows), payments: p.payments.filter((x) => x.flowId !== c.id) };
      if (c.kind === "payment") return { ...p, payments: keep(p.payments) };
      if (c.kind === "pin") return { ...p, pins: keep(p.pins) };
      if (c.kind === "follow") return { ...p, follows: keep(p.follows) };
      if (c.kind === "interview") return { ...p, interviews: keep(p.interviews) };
      if (c.kind === "win") return { ...p, wins: keep(p.wins) };
      if (c.kind === "bill") return { ...p, bills: keep(p.bills) };
      if (c.kind === "target") return { ...p, targets: keep(p.targets) };
      const free = <T extends { goalId: string | null }>(xs: T[]) => xs.map((x) => (x.goalId === c.id ? { ...x, goalId: null } : x));
      return { ...p, goals: keep(p.goals), todos: free(p.todos), events: free(p.events), habits: free(p.habits), pins: free(p.pins) };
    }
    case "log": {
      const { [c.date]: _, ...rest } = p.logs[c.habitId] ?? {};
      return { ...p, logs: { ...p.logs, [c.habitId]: c.amount > 0 ? { ...rest, [c.date]: { amount: c.amount, done: c.done } } : rest } };
    }
    case "seen": {
      const { [`${c.eventId}@${c.date}`]: _, ...rest } = p.seen;
      return { ...p, seen: c.on ? { ...rest, [`${c.eventId}@${c.date}`]: true } : rest };
    }
    case "day":
      return { ...p, days: { ...p.days, [c.date]: { closed: c.closed, mood: c.mood, line: c.line } } };
    case "profile":
    case "look":
    case "shown":
    case "walk":
    case "money":
    case "limit":
    case "remind":
      return { ...p, profile: nextProfile(p.profile, c) };
    case "night": {
      const { [c.date]: _, ...rest } = p.nights;
      return { ...p, nights: c.bed == null && c.up == null ? rest : { ...rest, [c.date]: { bed: c.bed, up: c.up } } };
    }
    case "rare":
      return { ...p, rares: upsert(p.rares, c.row).sort(inOrder) };
    case "did": {
      const { [c.rareId]: days = [], ...rest } = p.did, next = [...days.filter((d) => d !== c.date), ...(c.on ? [c.date] : [])].sort().reverse();
      return { ...p, did: next.length ? { ...rest, [c.rareId]: next } : rest };
    }
    case "flow":
      return { ...p, flows: upsert(p.flows, c.row).sort(inOrder) };
    case "payment":
      return { ...p, payments: upsert(p.payments, c.row) };
    case "pin":
      return { ...p, pins: upsert(p.pins, c.row).sort(inOrder) };
    case "follow":
      return { ...p, follows: upsert(p.follows, c.row) };
    case "interview":
      return { ...p, interviews: upsert(p.interviews, c.row) };
    case "win":
      return { ...p, wins: upsert(p.wins, c.row) };
    case "bill":
      return { ...p, bills: upsert(p.bills, c.row) };
    case "target":
      return { ...p, targets: upsert(p.targets, c.row) };
    case "link": {
      const link = p.links[c.name];
      return link ? { ...p, links: { ...p.links, [c.name]: { ...link, on: c.on } } } : p;
    }
    case "order":
      return { ...p, habits: p.habits.map((h) => (c.habits.includes(h.id) ? { ...h, sort: c.habits.indexOf(h.id) } : h)).sort(inOrder) };
  }
}
/** Puts one of them in another place, and gives the ones whose `sort` has to change for that. */
export function reordered<T extends { id: string; sort: number }>(rows: T[], id: string, to: number): T[] {
  const row = rows.find((x) => x.id === id), next = row ? rows.filter((x) => x !== row).toSpliced(to, 0, row) : rows;
  let last = -Infinity;
  // They share out the numbers they had. Two that were the same can't stay so.
  const sorts = rows.map((x) => x.sort).sort((a, b) => a - b).map((n) => (last = Math.max(n, last + 1)));
  return next.flatMap((x, i) => (x.sort === sorts[i] ? [] : [{ ...x, sort: sorts[i] }]));
}
export const applyAll = (p: Planner, changes: Change[]) => changes.reduce(applyChange, p);
