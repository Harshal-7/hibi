/**
 * All date maths. Nothing else in the app adds or compares dates by hand.
 *
 * - A day is a plain "YYYY-MM-DD" string, the same form as a Postgres `date`, so days compare with < and >.
 * - It is the date in India (IST, UTC+5:30, no daylight saving), and it runs from 4 am to 4 am:
 *   ticking something at 1 am still counts for the evening before.
 * - Weeks start on Monday. Weekdays are numbered 0 (Monday) to 6 (Sunday).
 */
export type Day = string;

const DAY_MS = 864e5;
const IST_MS = 5.5 * 36e5;
const DAY_STARTS_AT = 4;

export const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const ms = (d: Day) => Date.parse(`${d}T00:00:00Z`);
const fromMs = (t: number): Day => new Date(t).toISOString().slice(0, 10);

/** True for a real calendar date written as YYYY-MM-DD. */
export function isDay(value: unknown): value is Day {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const t = ms(value);
  return !Number.isNaN(t) && fromMs(t) === value;
}
/** A day from its numbers, or null when there is no such day. */
export function dayFrom(year: number, month: number, day: number): Day | null {
  const d = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return isDay(d) ? d : null;
}

/** The day an instant belongs to. */
export const dayOf = (at: number): Day => fromMs(at + IST_MS - DAY_STARTS_AT * 36e5);
/** Minutes since midnight in India. */
export const minuteOf = (at: number): number => Math.floor((((at + IST_MS) % DAY_MS) + DAY_MS) % DAY_MS / 6e4);
/** After midnight the day before goes on, until 4 am. */
export const afterMidnight = (minute: number) => minute < DAY_STARTS_AT * 60;
/** Where a time lies in a day that ends at 4 am: 12:30 am comes after 11 pm. */
export const inDay = (min: number) => (min >= 0 && afterMidnight(min) ? min + 1440 : min);

/** The instant `min` minutes after a day's midnight in India. For a time in a day of the app, put it through `inDay` first. */
export const atMinute = (d: Day, min: number): number => ms(d) - IST_MS + min * 6e4;

export const addDays = (d: Day, n: number): Day => fromMs(ms(d) + n * DAY_MS);
/** Whole days from `a` to `b`: 1 for tomorrow, negative for the past. */
export const daysBetween = (a: Day, b: Day): number => Math.round((ms(b) - ms(a)) / DAY_MS);
export const weekday = (d: Day): number => (new Date(ms(d)).getUTCDay() + 6) % 7;
export const mondayOf = (d: Day): Day => addDays(d, -weekday(d));
/** The seven days of the week `d` is in. */
export const weekOf = (d: Day): Day[] => [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(mondayOf(d), i));

export const yearOf = (d: Day) => +d.slice(0, 4);
export const dayNo = (d: Day) => +d.slice(8);
export const firstOfMonth = (d: Day): Day => `${d.slice(0, 8)}01`;
export const daysInMonth = (d: Day) => new Date(Date.UTC(yearOf(d), +d.slice(5, 7), 0)).getUTCDate();
export const lastOfMonth = (d: Day): Day => `${d.slice(0, 8)}${daysInMonth(d)}`;
/** The same day of the month `n` months on. The 31st becomes the last day of a shorter month. */
export function addMonths(d: Day, n: number): Day {
  const first = fromMs(Date.UTC(yearOf(d), +d.slice(5, 7) - 1 + n, 1));
  return first.slice(0, 8) + String(Math.min(dayNo(d), daysInMonth(first))).padStart(2, "0");
}
/** The same date in another year. 29 February becomes the 28th in an ordinary year. */
export function inYear(d: Day, year: number): Day {
  const first = `${year}${d.slice(4, 8)}01`;
  return first.slice(0, 8) + String(Math.min(dayNo(d), daysInMonth(first))).padStart(2, "0");
}

export const monthName = (d: Day) => MONTH_NAMES[+d.slice(5, 7) - 1];
export const dayName = (d: Day) => DAY_NAMES[weekday(d)];
// ---------- Days in words ----------
/** Seen from `today`, a day more than half a year away also says its year. */
const ofYear = (d: Day, today?: Day) => (today && Math.abs(daysBetween(today, d)) > 180 ? ` ${yearOf(d)}` : "");
/** "20 January" */
export const dayMonth = (d: Day, today?: Day) => `${dayNo(d)} ${monthName(d)}${ofYear(d, today)}`;
/** "Wednesday, 20 January" */
export const longDay = (d: Day, today?: Day) => `${dayName(d)}, ${dayMonth(d, today)}`;
/** "20 Jan" */
export const shortDate = (d: Day, today?: Day) => `${dayNo(d)} ${monthName(d).slice(0, 3)}${ofYear(d, today)}`;
/** "Wed, 20 Jan" */
export const shortDay = (d: Day, today?: Day) => `${dayName(d).slice(0, 3)}, ${shortDate(d, today)}`;
/** "Wed 20", where the month is clear */
export const tinyDay = (d: Day) => `${dayName(d).slice(0, 3)} ${dayNo(d)}`;
/** "January 2027". Seen from a day of the same year only "January". */
export const monthText = (d: Day, today?: Day) => `${monthName(d)}${today && yearOf(d) === yearOf(today) ? "" : ` ${yearOf(d)}`}`;
/** "Today", "Tomorrow", "Yesterday" or "Wed, 20 Jan". */
export function nearDay(d: Day, today: Day): string {
  const n = daysBetween(today, d);
  return n === 0 ? "Today" : n === 1 ? "Tomorrow" : n === -1 ? "Yesterday" : shortDay(d, today);
}
/** The same in a sentence: "today", "yesterday", "Wed, 20 Jan". */
export const nearText = (d: Day, today: Day) => (Math.abs(daysBetween(today, d)) < 2 ? nearDay(d, today).toLowerCase() : shortDay(d, today));

/** 1110 -> "6:30 pm" */
export const clock = (min: number) => `${((Math.floor(min / 60) + 11) % 12) + 1}:${String(min % 60).padStart(2, "0")} ${min % 1440 < 720 ? "am" : "pm"}`;
/** 960 -> "4 pm" */
export const shortClock = (min: number) => clock(min).replace(":00", "");
export const many = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
/** "45 min", "1 hour", "90 min" or "2 hours" */
export const lengthText = (n: number) => (n >= 60 && n % 60 === 0 ? many(n / 60, "hour") : `${n} min`);
/** 75 -> "1 h 15 min", where there is little room. */
export const shortLength = (n: number) => (n < 60 ? `${n} min` : `${Math.floor(n / 60)} h${n % 60 ? ` ${n % 60} min` : ""}`);
/** When something last happened, from an ISO time: "today at 9:04 am", "yesterday at 9:40 pm", "on 3 Jan". */
export function sinceText(at: string, today: Day): string {
  const ms = Date.parse(at), day = dayOf(ms), n = daysBetween(day, today);
  return n < 1 ? `today at ${clock(minuteOf(ms))}` : n === 1 ? `yesterday at ${clock(minuteOf(ms))}` : `on ${shortDate(day, today)}`;
}
