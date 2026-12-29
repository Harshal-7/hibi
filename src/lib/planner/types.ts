import type { Day } from "@/lib/day";

/**
 * Everything the app knows, as plain data. The browser keeps all of it (a year is a few thousand
 * small rows), so every page opens at once and a tick shows before it is saved.
 */
export const TONES = ["teal", "blue", "violet", "pink", "red", "orange", "slate", "night"] as const;
export type Tone = (typeof TONES)[number];

/** Icons a person can pick. "あ" is drawn as a letter, the others are Lucide icons (components/icon.tsx). */
export const MARKS = [
  "square-check-big", "repeat", "calendar-days", "flag", "book-open", "graduation-cap", "code-xml", "send", "video", "phone", "dumbbell", "footprints",
  "heart", "coffee", "music", "plane", "shopping-basket", "wallet", "zap", "globe", "cake", "moon-star", "sun", "あ",
] as const;
export type Mark = (typeof MARKS)[number];

type Look = { id: string; tile: Tone; icon: Mark };

export type Todo = Look & {
  title: string;
  /** null when it isn't planned yet; `list` then says where it waits. */
  date: Day | null;
  list: "inbox" | "someday";
  min: number | null;
  repeat: "" | "day" | "week" | "month";
  /** The first day of a repeating to-do. Later ones are counted from here, so carrying one over doesn't shift the rest. */
  anchor: Day | null;
  main: boolean;
  /** The day it was first left undone and moved on from. */
  movedFrom: Day | null;
  goalId: string | null;
  doneOn: Day | null;
  /** The next one, made when a repeating to-do is ticked. */
  nextId: string | null;
};

export type PlannerEvent = Look & {
  title: string;
  date: Day;
  min: number | null;
  len: number;
  repeat: "" | "week" | "year";
  /** Weekdays (0 is Monday) of a weekly event. */
  days: number[];
  birthday: boolean;
  goalId: string | null;
};

export type Habit = Look & {
  name: string;
  /** "days": on the weekdays in `on`. "times": any `times` days of the week. */
  pattern: "days" | "times";
  on: number[];
  times: number;
  type: "yes" | "count" | "mins";
  target: number;
  unit: string;
  min: number | null;
  goalId: string | null;
  /** Days before this never count as missed. */
  startOn: Day;
  sort: number;
};
/** `done` is kept with the day, so changing a target later doesn't undo days already done. */
export type HabitLog = { amount: number; done: boolean };

export type Goal = Look & {
  name: string;
  by: Day | null;
  /** A word after the date, such as "expected". */
  note: string;
  steps: { t: string; k: boolean }[];
  /** Blurred, with everything linked to it, while private things are hidden. */
  priv: boolean;
  sort: number;
};

export type DayNote = { closed: boolean; mood: number | null; line: string };

export type Profile = {
  name: string;
  /** The first day that counts. */
  startedOn: Day;
  /** The word of each year. */
  words: Record<string, string>;
  lastDownload: Day | null;
};

export type Planner = {
  profile: Profile;
  todos: Todo[];
  events: PlannerEvent[];
  habits: Habit[];
  logs: Record<string, Record<Day, HabitLog>>;
  goals: Goal[];
  days: Record<Day, DayNote>;
  /** Events ticked as attended: "<event id>@<day>". */
  seen: Record<string, true>;
};

/** What happens to the planner. The browser and the server both apply the same list of these. */
export type Change =
  | { do: "todo"; row: Todo }
  | { do: "event"; row: PlannerEvent }
  | { do: "habit"; row: Habit }
  | { do: "goal"; row: Goal }
  | { do: "remove"; kind: "todo" | "event" | "habit" | "goal"; id: string }
  | { do: "log"; habitId: string; date: Day; amount: number; done: boolean }
  | { do: "seen"; eventId: string; date: Day; on: boolean }
  | { do: "day"; date: Day; closed: boolean; mood: number | null; line: string }
  | { do: "profile"; name?: string; word?: { year: string; word: string }; lastDownload?: Day };
