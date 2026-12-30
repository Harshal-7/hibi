import type { Day } from "@/lib/day";
import type { Look } from "@/lib/look";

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
/** More of them, for what isn't added with the add form. */
export const MORE_MARKS = [
  "house", "bed", "scissors", "smile", "droplets", "hard-drive", "bike", "bus", "clapperboard", "shirt", "pill", "wrench",
  "gift", "piggy-bank", "utensils", "fuel", "wifi", "paw-print", "sprout", "glasses", "key-round", "washing-machine", "banknote", "briefcase",
] as const;
export type Mark = (typeof MARKS)[number] | (typeof MORE_MARKS)[number];

type Tiled = { id: string; tile: Tone; icon: Mark };

export type Todo = Tiled & {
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

export type PlannerEvent = Tiled & {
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

export type Habit = Tiled & {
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

export type Goal = Tiled & {
  name: string;
  by: Day | null;
  /** A word after the date, such as "expected". */
  note: string;
  steps: { t: string; k: boolean }[];
  /** Blurred, with everything linked to it, while private things are hidden. */
  priv: boolean;
  sort: number;
};

/** How a day was, from 0 to 4. */
export const MOODS = ["Rough", "Low", "Okay", "Good", "Great"];
export type DayNote = { closed: boolean; mood: number | null; line: string };

/** The night before a day, by the clock: minutes from that day's midnight. Going to bed at 11:40 pm the evening before is -20. */
export type Night = { bed: number | null; up: number | null };

/** Something done once in a while, such as changing the sheets. */
export type Rare = Tiled & {
  name: string;
  /** How many days between two times. null: Hibi learns it from the days it was done. */
  every: number | null;
  sort: number;
  /** Which plant it is, once it was moved. Until then its place says so. */
  plant: number | null;
};

/** Where money comes from, or where it goes. */
export type Flow = Tiled & {
  name: string;
  way: "in" | "out";
  /** What comes or goes every month by itself, such as rent. Each amount counts from its month ("2027-01") on, so older months keep theirs. */
  monthly: { from: string; amount: number }[];
  sort: number;
};
export type Payment = { id: string; flowId: string; date: Day; amount: number; note: string };

/** Something on the vision board. Places and sizes are in thousandths of the board's width. */
export type Pin = {
  id: string;
  kind: "photo" | "drawing" | "note";
  /** The id of the photo, or the name of the drawing. */
  picture: string | null;
  text: string;
  tile: Tone;
  goalId: string | null;
  x: number; y: number; size: number;
  /** In degrees. */
  turn: number;
  sort: number;
};

/** Someone worth a message, from the job tracker. */
export type FollowUp = { id: string; who: string; why: string; /** The day to write. */ on: Day; done: Day | null };
export type Interview = Tiled & {
  who: string;
  /** "Round 2, with the design team" */
  round: string;
  date: Day; min: number; len: number;
  /** The link to the prep sheet, or "". */
  sheet: string;
  /** What to have ready. */
  list: { t: string; k: boolean }[];
  done: boolean;
};
/** Something that went well at work. */
export type Win = { id: string; text: string; date: Day };

export type Bill = Tiled & {
  name: string;
  amount: number;
  every: "month" | "year";
  /** The first day it was due. Later ones are counted from here, so the 31st stays the 31st after a short month. */
  anchor: Day;
  next: Day;
  /** It is taken from the account by itself. */
  auto: boolean;
  /** The place on the river it goes to. null: the place Bills. */
  flowId: string | null;
  paidOn: Day | null;
  /** The `next` its line over Today was answered for. */
  told: Day | null;
};
/** Something to save for. */
export type Target = Tiled & { name: string; has: number; needs: number; by: Day | null };

/** An event from Google Calendar. Hibi only reads it. */
export type Invite = { id: string; title: string; date: Day; /** null: all day */ min: number | null; len: number; place: string };
export const LINKS = ["google", "michi", "tracker", "claude"] as const;
export type LinkName = (typeof LINKS)[number];
/** Something that fills Hibi in. Its key or address never leaves the server: this is only how it is doing. */
export type Link = {
  on: boolean;
  /** When it last brought something, as an ISO time. */
  at: string | null;
  /** Why the last try didn't work, in words for a person. "" when all is well. */
  problem: string;
  /** The job tracker's numbers. */
  numbers: { sent: number; replied: number } | null;
};

/** What is known about savings. Amounts are whole rupees. */
export type Money = {
  savings: number | null;
  /** A normal month, set by hand. null: Hibi works it out. */
  normal: number | null;
  /** Large single payments that are left out of a normal month. */
  leftOut: string[];
  /** The last month ("2027-01") it was asked for whether what was left goes to the savings. */
  asked: string | null;
};
export const REMINDERS = ["morning", "evening", "before", "bills"] as const;
export type Reminder = (typeof REMINDERS)[number];
/** `at`: the minute of the day, or for "before" how many minutes earlier. */
export type Remind = Record<Reminder, { on: boolean; at: number }>;

export type Profile = {
  name: string;
  /** The first day that counts. */
  startedOn: Day;
  /** The word of each year. */
  words: Record<string, string>;
  lastDownload: Day | null;
  look: Look;
  /** The habits on the card on Today. null until someone chooses: then it is the first three. */
  shown: string[] | null;
  /** The habit that moves you along on the Walk page, and how far one time goes. null: the first habit with footsteps on it. */
  walk: WalkSet | null;
  money: Money;
  /** The most a place on the river should take in a month. */
  limits: Record<string, number>;
  remind: Remind;
  /** The day of the newest weekly copy. The server writes it, with the copy. */
  lastBackup?: Day;
};
/** `before`: what one time went earlier, each up to the day `to`, the oldest first. So a new distance leaves the walks before it as they were. */
export type WalkSet = { habitId: string | null; km: number; before?: { to: Day; km: number }[] };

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
  nights: Record<Day, Night>;
  rares: Rare[];
  /** The days each of them was done, the newest first. */
  did: Record<string, Day[]>;
  flows: Flow[];
  payments: Payment[];
  pins: Pin[];
  follows: FollowUp[];
  interviews: Interview[];
  wins: Win[];
  bills: Bill[];
  targets: Target[];
  /** Written by the server alone, as is what a link says about itself. */
  invites: Invite[];
  links: Partial<Record<LinkName, Link>>;
};

/** Something as it was saved before it had these. */
export type Older<T, New extends keyof T> = Omit<T, New> & Partial<Pick<T, New>>;

/** What happens to the planner. The browser and the server both apply the same list of these. */
export type Change =
  | { do: "todo"; row: Todo }
  | { do: "event"; row: PlannerEvent }
  | { do: "habit"; row: Habit }
  | { do: "goal"; row: Goal }
  | { do: "remove"; kind: "todo" | "event" | "habit" | "goal" | "rare" | "flow" | "payment" | "pin" | "follow" | "interview" | "win" | "bill" | "target"; id: string }
  | { do: "log"; habitId: string; date: Day; amount: number; done: boolean }
  | { do: "seen"; eventId: string; date: Day; on: boolean }
  | { do: "day"; date: Day; closed: boolean; mood: number | null; line: string }
  | { do: "profile"; name?: string; word?: { year: string; word: string }; lastDownload?: Day }
  | ({ do: "look" } & Partial<Look>)
  /** All habits in their new order. */
  | { do: "order"; habits: string[] }
  /** The habits the card on Today shows. */
  | { do: "shown"; habits: string[] }
  /** Without a time to bed and a time up it is gone. */
  | { do: "night"; date: Day; bed: number | null; up: number | null }
  /** `from`: the first day a new distance counts for. */
  | ({ do: "walk"; from?: Day } & WalkSet)
  | { do: "rare"; row: Rare }
  | { do: "did"; rareId: string; date: Day; on: boolean }
  | { do: "flow"; row: Flow }
  | { do: "payment"; row: Payment }
  | { do: "pin"; row: Pin }
  | { do: "follow"; row: FollowUp }
  | { do: "interview"; row: Interview }
  | { do: "win"; row: Win }
  | { do: "bill"; row: Bill }
  | { do: "target"; row: Target }
  | ({ do: "money" } & Partial<Money>)
  /** null: no limit for this place. */
  | { do: "limit"; flowId: string; amount: number | null }
  | ({ do: "remind" } & Partial<Remind>)
  /** Pauses a link, or starts it again. Connecting one goes through the server: it needs a key. */
  | { do: "link"; name: LinkName; on: boolean };
