import { expect, test } from "vitest";

import { applyChange } from "./changes";
import { habit, logs, planner, TODAY } from "./testing";
import type { Habit, Planner } from "./types";
import { ahead, kmText, perKm, reachedOn, ROUND, STOPS, walked, walkHabit, walkNews, weekWalks } from "./walk";

const walk = habit({ id: "w", name: "Walk", icon: "footprints" });
const went = (days: number[], h: Partial<Habit> = {}, me: Partial<Planner["profile"]> = {}) => { const p = planner({ habits: [{ ...walk, ...h }], logs: { w: logs(...days) } }); return { ...p, profile: { ...p.profile, ...me } }; };
const amounts = (h: Partial<Habit>, ...list: [day: number, amount: number, done?: boolean][]) => planner({ habits: [{ ...walk, ...h }], logs: { w: Object.fromEntries(list.map(([d, amount, done = true]) => [`2027-01-${String(d).padStart(2, "0")}`, { amount, done }])) } });
const days = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

test("one round is 120 km, past 24 stops with different names", () => {
  expect(STOPS).toHaveLength(24);
  expect(new Set(STOPS.map((s) => s.name)).size).toBe(24);
  expect(STOPS.at(-1)!.km + 6).toBe(ROUND);
  for (let i = 1; i < 24; i++) expect(STOPS[i].km).toBeGreaterThan(STOPS[i - 1].km);
});
test("the chosen habit moves you, or the first one with footsteps, or one that is called a walk", () => {
  const p = planner({ habits: [habit({ id: "a" }), walk, habit({ id: "b", icon: "footprints" })] });
  expect(walkHabit(p)?.id).toBe("w");
  expect(walkHabit({ ...p, profile: { ...p.profile, walk: { habitId: "a", km: 3 } } })?.id).toBe("a");
  // The chosen one was deleted.
  expect(walkHabit({ ...p, profile: { ...p.profile, walk: { habitId: "gone", km: 3 } } })?.id).toBe("w");
  expect(walkHabit(planner({ habits: [habit({ id: "a", name: "Sidewalk art" }), habit({ id: "b", name: "Evening walk" })] }))?.id).toBe("b");
  expect(walkHabit(planner({ habits: [habit({ name: "Read" })] }))).toBeNull();
});
test("one time goes 3 km, or as far as was set", () => {
  expect(walked(went([4, 6]))).toMatchObject({ km: 6, last: 1, next: 2, left: 3, walks: 1, rounds: 0 });
  expect(walked(went([4, 6], {}, { walk: { habitId: null, km: 2.5 } })).km).toBe(5);
});
test("a new distance leaves the walks before it as they were", () => {
  const set = (p: Planner, km: number, from?: string) => applyChange(p, { do: "walk", habitId: "w", km, from }), p = went([4, 6, 20]);
  const twice = set(set(p, 3.5, TODAY), 4, TODAY);
  expect(twice.profile.walk).toEqual({ habitId: "w", km: 4, before: [{ to: TODAY, km: 3 }] });
  expect(walked(twice).days).toEqual([["2027-01-04", 3], ["2027-01-06", 3], [TODAY, 4]]);
  // Sent again, it is the same.
  expect(set(set(twice, 3.5, TODAY), 4, TODAY)).toEqual(twice);
  // Another one later, and choosing another habit in between.
  const later = set(set(twice, 4), 5, "2027-01-25"), more = applyChange(later, { do: "log", habitId: "w", date: "2027-01-26", amount: 1, done: true });
  expect(walked(more).days.map(([, km]) => km)).toEqual([3, 3, 4, 5]);
});
test("minutes go 5 km an hour, km and steps count as they are, even below the target", () => {
  expect(walked(amounts({ type: "mins", target: 60 }, [4, 30, false], [5, 60])).km).toBe(7.5);
  expect(walked(amounts({ type: "count", unit: "km", target: 5 }, [4, 2.2, false], [5, 6])).km).toBe(8.2);
  expect(walked(amounts({ type: "count", unit: "steps", target: 8000 }, [4, 6500, false])).km).toBe(5);
  // Anything else that is counted goes once a day.
  expect(walked(amounts({ type: "count", unit: "rounds", target: 4 }, [4, 2, false], [5, 4])).km).toBe(3);
  expect([perKm({ ...walk, type: "mins" }), perKm({ ...walk, type: "count", unit: " Steps" }), perKm(walk)]).toEqual([12, 1300, null]);
});
test("nothing walked yet, and no habit for it", () => {
  expect(walked(planner())).toMatchObject({ habit: null, km: 0, last: 0, next: 1, left: 5, days: [] });
  expect(walked(went([]))).toMatchObject({ km: 0, left: 5, walks: 2 });
});
test("days counted in another unit are one walk each: the habit was changed since", () => {
  const days: [number, number][] = [[1, 3], [2, 3], [3, 4]], done = (x: Partial<Habit>, ...xs: [number, number][]) => planner({ habits: [habit({ id: "w", icon: "footprints", ...x })], logs: { w: Object.fromEntries(xs.map(([d, amount]) => [`2027-01-0${d}`, { amount, done: true }])) } });
  // From km to minutes, from minutes to km, from steps to km, and from a plain tick to km.
  expect(walked(done({ type: "mins", target: 60 }, ...days)).km).toBe(9);
  expect(walked(done({ type: "count", unit: "km", target: 3 }, [1, 30], [2, 45])).km).toBe(6);
  expect(walked(done({ type: "count", unit: "km", target: 3 }, [1, 6000])).km).toBe(3);
  expect(walked(done({ type: "count", unit: "km", target: 3 }, [1, 1])).km).toBe(3);
  // A long day stays as long as it was, and so does one from before the goal went up.
  expect(walked(done({ type: "count", unit: "km", target: 2 }, [1, 12])).km).toBe(12);
  expect(walked(done({ type: "mins", target: 60 }, [1, 24])).km).toBe(2);
});
test("how many more walks there are goes by the last five", () => {
  // One long walk, then short ones: 3 km more are two of those.
  const w = walked(amounts({ type: "count", unit: "km", target: 2 }, [1, 13], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2]));
  expect(w).toMatchObject({ km: 23, left: 3, walks: 2 });
});
test("exactly at a stop it is the last one, and the next one is a whole leg away", () => {
  expect(walked(went([1, 2, 3]))).toMatchObject({ km: 9, last: 2, next: 3, left: 4 });
});
test("a full round starts the next one from home", () => {
  const p = went([1, 2], {}, { walk: { habitId: null, km: 60 } });
  expect(walked(p)).toMatchObject({ km: 120, rounds: 1, at: 0, last: 0, next: 1, left: 5 });
  const near = went([1], {}, { walk: { habitId: null, km: 100 } }), far = went([1, 2], {}, { walk: { habitId: null, km: 62 } });
  expect(walked(near)).toMatchObject({ rounds: 0, at: 100 });
  expect(walked(far)).toMatchObject({ rounds: 1, at: 4 });
});
test("before home comes 24, and the stops after it are counted on", () => {
  const w = walked(went([1], {}, { walk: { habitId: null, km: 100 } })), late = { ...w, at: 115, last: 23, next: 24, left: 5 };
  expect(ahead(late, 3)).toEqual([{ stop: 0, km: 5 }, { stop: 1, km: 10 }, { stop: 2, km: 14 }]);
});
test("the day each stop was reached", () => {
  const on = reachedOn(walked(went([4, 6, 9])));
  expect(on.slice(0, 4)).toEqual(["2027-01-04", "2027-01-06", "2027-01-09", null]);
});
test("this week, Monday to Sunday", () => {
  const w = weekWalks(walked(went([10, 18, 20])), TODAY);
  expect(w).toHaveLength(7);
  expect(w[0]).toEqual({ d: "2027-01-18", km: 3 });
  expect(w.map((x) => x.km)).toEqual([3, 0, 3, 0, 0, 0, 0]);
});
test("a walk says which stop it reached, and nothing on the way or when it is taken back", () => {
  expect(walkNews(went([]), went([1]))).toBeNull();
  expect(walkNews(went([1]), went([1, 2]))).toBe("You reached the stone bridge.");
  expect(walkNews(went(days(2)), went([1]))).toBeNull();
  const far = { walk: { habitId: null, km: 13 } };
  expect(walkNews(went([], {}, far), went([1], {}, far))).toBe("You reached the harbour.");
  const all = { walk: { habitId: null, km: 61 } };
  expect(walkNews(went([1], {}, all), went([1, 2], {}, all))).toBe("You walked all the way around the island.");
});
test("km without needless zeros", () => {
  expect([3, 2.44, 0.01, 12.96].map(kmText)).toEqual(["3 km", "2.4 km", "0.1 km", "13 km"]);
});
