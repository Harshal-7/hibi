import type { Habit } from "@/lib/planner/types";

/** The habit that Michi ticks. */
export const michiHabit = <T extends Pick<Habit, "name" | "icon">>(habits: T[]): T | undefined => habits.find((h) => /kanji/i.test(h.name)) ?? habits.find((h) => h.icon === "あ") ?? habits.find((h) => /japanese/i.test(h.name));
