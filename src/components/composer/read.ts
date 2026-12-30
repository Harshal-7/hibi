import { addDays, addMonths, DAY_NAMES, dayFrom, daysInMonth, firstOfMonth, lastOfMonth, mondayOf, weekday, yearOf, type Day } from "@/lib/day";
import { capital, dayIndex, MONTH, monthNumber, readLength, readTime, SHORT_DAY } from "@/lib/planner/parse";

import type { Draft } from "../composer-draft";

/** What words can say, once each. */
export type Slot = "day" | "time" | "long" | "every" | "amount" | "birthday";
const SLOTS: Partial<Record<keyof Draft, Slot>> = { date: "day", when: "day", by: "day", min: "time", len: "long", repeat: "every", pattern: "every", on: "every", times: "every", type: "amount", target: "amount", unit: "amount", birthday: "birthday" };
export const slotsOf = (x: Partial<Draft>) => (Object.keys(x) as (keyof Draft)[]).flatMap((k) => SLOTS[k] ?? []);

/** Words in a name that say more than the name, and what they set. */
export type Said = { from: number; to: number; set: Partial<Draft> };
export const setBy = (words: Said[]): Partial<Draft> => Object.assign({}, ...words.map((w) => w.set));
type Context = {
  d: Draft; today: Day;
  /** Set by hand. Words don't change that. */
  hand?: Slot[];
  /** Words someone wants to keep as they are. */
  plain?: string[];
  /** The last word may not be finished yet. */
  typing?: boolean;
};

const FULL = `(?:${DAY_NAMES.join("|")})s?`, DAY = `(?:${FULL}|${SHORT_DAY})`;
const DATE = `(?:${DAY},?\\s+)?(?:(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MONTH})|(${MONTH})\\s+(\\d{1,2})(?:st|nd|rd|th)?)(?:,?\\s+(20\\d\\d))?`;
const DAYS = `${DAY}(?:(?:\\s*[,&/+]\\s*|\\s+and\\s+|\\s+)${DAY})*`, PART = "morning|afternoon|evening|night", USUAL: Record<string, number> = { morning: 480, afternoon: 900, evening: 1140, night: 1260 };
const CLOCK = "\\d{1,2}(?:[:.][0-5]\\d)?(?:\\s*[ap]\\.?m\\.?)?", TIME = "\\d{1,2}(?:[:.][0-5]\\d)?\\s*[ap]\\.?m\\.?|\\d{1,2}:[0-5]\\d", LENGTH = "half\\s+an\\s+hour|an\\s+hour|\\d+(?:\\.\\d+)?\\s*h(?:ou)?(?:rs?)?(?:\\s*\\d+\\s*(?:m|mins?|minutes?)?)?|\\d+\\s*min(?:ute)?s?";
const UNIT = "glass(?:es)?|cups?|bottles?|lit(?:re|er)s?|pages?|chapters?|words?|cards?|lines?|problems?|steps|km|miles?|laps?|reps?|sets?|push-?ups|sit-?ups|squats?|times";
/** These decide between morning and evening when a time doesn't say. */
const EARLY = /\b(?:morning|breakfast|wake|sunrise)\b/i, LATE = /\b(?:afternoon|evening|night|tonight|dinner|party|movie|film|concert|drinks|sunset)\b/i;
const USED = "\u0001", START = "(?<![\\w.@/’'-]|\\d:)", END = "(?![\\w’'-]|[:.]\\w)", THEN = `(?=\\s*(?:$|[,.;(${USED}]|(?:on|at|in|for|from|with|and|about|by|to|until|before|after|every|each|today|tonight|tomorrow|this|next|${DAY})\\b))`;
/** After these a day or a time belongs to the word before it: "tickets for Saturday", "move the 4pm call", "in the sun". */
const FREE = "(?<!\\b(?:the|an?|my|our|for|about|of|to|as|or|and|than|around|last|next|this|on|by|at|from|until|till|since|before|after|book|cancel|change|check|confirm|move|plan|prepare|review)\\s+)";
/** Two of them are a choice or a stretch, which can't be kept: "8am and 8pm", "today or tomorrow", "5 to 9 March". */
const alone = (other: string) => `(?!\\s*(?:-|–|/|&|to|until|till|or|and)\\s*(?:${other}))`;
const ONE_DAY = alone(`${DAY}\\b|today|tonight|tomorrow|\\d{1,2}(?:st|nd|rd|th|\\s+${MONTH})`), ONE_TIME = alone(`${TIME}|\\d{1,2}$`);
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const tidy = (s: string) => s.replace(/\s+/g, " ").replace(/\s+([,.;:!?])/g, "$1").replace(/^[\s,.;:–-]+|[\s,;:–-]+$/g, "");
/** A birthday stays in the name: "Meera's birthday". */
export const withoutWords = (text: string, words: Said[]) => tidy(words.reduceRight((t, w) => (w.set.birthday ? t : `${t.slice(0, w.from)} ${t.slice(w.to)}`), text));

/** Sets something in a draft. Words that said it leave the name, and what else they said stays. `slots` is all that is settled by it. */
export function put(d: Draft, words: Said[], x: Partial<Draft>): { d: Draft; slots: Slot[] } {
  const gone = words.filter((w) => slotsOf(w.set).some((s) => slotsOf(x).includes(s))), set = { ...setBy(gone), ...x };
  return { d: { ...d, ...set, title: gone.length ? withoutWords(d.title, gone) : d.title }, slots: slotsOf(set) };
}

/** Finds the day, the time and the rest in a name, and sets them. When it isn't sure, it leaves the words alone. */
export function read(text: string, { d, today, hand = [], plain = [], typing }: Context): { name: string; words: Said[]; d: Draft } {
  const { kind } = d, dayless = kind === "todo" && d.when !== "date" && hand.includes("day"), words: Said[] = [], said = (slot: Slot) => hand.includes(slot) || words.some((w) => slotsOf(w.set).includes(slot));
  let rest = text;
  const cover = (from: number, to: number) => { rest = rest.slice(0, from) + USED.repeat(to - from) + rest.slice(to); };
  /** Takes the first place where `source` says something new. An empty answer means: leave these words alone. */
  const take = (source: string, mean: (m: string[]) => Partial<Draft> | null | false) => {
    for (const m of rest.matchAll(new RegExp(`${START}(?:${source})${END}`, "gi"))) {
      const set = mean(m), from = m.index, to = from + m[0].length;
      // A short last word may still become another one: "fri" a friend, "at 4" may go on to "at 4:45".
      if (!set || slotsOf(set).some(said) || (typing && to === text.length && /(?:^|\s)(?!(?:am|pm)$)(?:[a-z]{1,4}|\d+)$/i.test(text))) continue;
      if (Object.keys(set).length) words.push({ from, to, set });
      return cover(from, to);
    }
  };
  // A name in capitals that starts with a day is a name: "Friday Night Lights".
  for (const m of text.matchAll(new RegExp(`\\b(?:(?:Good|Black) Friday|(?:${DAY_NAMES.join("|")})(?: [A-Z][a-z]+)+)\\b`, "g"))) cover(m.index, m.index + m[0].length);
  for (const x of plain) if (text.includes(x)) cover(text.indexOf(x), text.indexOf(x) + x.length);

  /** How many days until a weekday, 0 when it is today. */
  const until = (k: number) => (k - weekday(today) + 7) % 7;
  // What each kind can hold. Words for anything else stay in the name.
  const day = (date: Day | null | undefined): Partial<Draft> | null => (!date || kind === "habit" ? null : kind === "goal" ? { by: date } : { date });
  const time = (min: number | null | undefined): Partial<Draft> | null => (min == null || kind === "goal" || dayless ? null : { min });
  const on = (days: number[]): Partial<Draft> | null => {
    if (kind === "habit") return { pattern: "days", on: days };
    if (kind === "event") return { repeat: "week", weekdays: days };
    if (kind === "goal" || dayless || (days.length > 1 && days.length < 7)) return {};
    return days.length > 1 ? { repeat: "day" } : { repeat: "week", date: addDays(today, until(days[0])) };
  };
  const daily = (part?: string) => ({ ...on(EVERY_DAY), ...(part && !said("time") && time(USUAL[part.toLowerCase()])) });
  const listed = (s: string) => [...new Set(s.match(new RegExp(DAY, "gi"))!.map(dayIndex))].sort();

  take(`${FREE}(?:the\\s+)?day\\s+after\\s+tomorrow`, () => day(addDays(today, 2)));
  // Hibi can't repeat like that, so all of it stays in the name.
  take("(?:every|each)\\s+(?:other|second|third|few|\\d+\\w*)\\s+\\w+", () => ({}));

  // ---------- Times ----------
  const hint = EARLY.test(text) === LATE.test(text) ? null : EARLY.test(text) ? 0 : 720;
  /** Without am or pm the other words decide. Without those, "at 4" is the afternoon and "at 9" the morning. */
  const clockOf = (s: string) => {
    const min = readTime(s);
    return min == null || min >= 720 || /m|^0/i.test(s) ? min : min + (hint ?? (min < 420 ? 720 : 0));
  };
  // "5 to 6pm", "11-1pm": the side without am or pm goes by the other one. Only an event has an end.
  take(`${FREE}(?:(from|at)\\s+)?(${CLOCK})\\s*(?:-|–|to|until|till)\\s*(${CLOCK})`, ([, lead, a, b]) => {
    if (kind !== "event") return {};
    if (!/m|:/i.test(a + b) && !lead) return null;
    const end = clockOf(b), first = clockOf(a), start = first == null || /m/i.test(a) || !/m/i.test(b) ? first : [(first % 720) + 720, first % 720].find((x) => x < end!), len = ((end ?? 0) - (start ?? 0) + 1440) % (/m/i.test(b) ? 1440 : 720);
    return start != null && end != null && len >= 5 && len <= 720 && { min: start, len };
  });
  take(`${FREE}(?:(?:at|around|by|from)\\s+|@\\s*)?(${TIME})${ONE_TIME}(?:\\s+(?:in\\s+the\\s+(?:${PART})|at\\s+night))?`, ([, s]) => time(clockOf(s)));
  // "Look at 3 flats" is not a time.
  take(`(?:at\\s+|@\\s*)(\\d{1,2}(?:\\.[0-5]\\d)?)${ONE_TIME}(?:\\s+in\\s+the\\s+(?:${PART})|\\s+at\\s+night|${THEN})`, ([, s]) => time(clockOf(s)));
  take(`${FREE}(?:(?:at|by|from)\\s+)?noon`, () => time(720));
  const timed = d.min != null || words.some((w) => w.set.min != null);

  // ---------- Repeats ----------
  if (kind === "habit") take("(once|twice|[1-7]\\s*(?:x|times))\\s*(?:a|per|every)\\s*week", ([, n]) => ({ pattern: "times", times: /once/i.test(n) ? 1 : /twice/i.test(n) ? 2 : parseInt(n) }));
  // "Holiday Monday to Friday" is five days in a row, which an event can't be.
  take(`(every\\s+|each\\s+|from\\s+)?(${DAY})\\s*(?:-|–|to|through)\\s*(${DAY})`, ([, lead, a, b]) => (/every|each/i.test(lead) || timed || kind === "habit" ? on(EVERY_DAY.filter((i) => (i - dayIndex(a) + 7) % 7 <= (dayIndex(b) - dayIndex(a) + 7) % 7)) : {}));
  take(`(?:every|each)\\s+(?:${PART})`, ([all]) => daily(all.split(/\s+/)[1]));
  take("(?:every|each)\\s+day", () => daily());
  take(`(?:(?:every|each|on)\\s+(week(?:day|end))s?|(week(?:day|end))s${THEN})`, ([, a, b]) => on(/end/i.test(a ?? b) ? [5, 6] : [0, 1, 2, 3, 4]));
  take(`(?:every|each)\\s+(${DAYS})`, ([, list]) => on(listed(list)));
  // "Festival Saturday and Sunday" may be once. A habit never is.
  take(`${FREE}(?:on\\s+)?(${DAYS})`, ([, list]) => (kind === "habit" || /days\b/i.test(list) ? on(listed(list)) : listed(list).length > 1 && {}));
  take(`(?:(every|each)\\s+(week|month|year)|(dai|week|month|year)ly${THEN})`, ([, , a, b]) => {
    const each = (a ?? b).toLowerCase();
    if (each === "dai") return daily();
    if (kind === "habit") return each === "week" && { pattern: "times", times: 1 };
    return kind !== "goal" && !dayless && (each === "week" || each === (kind === "todo" ? "month" : "year")) && { repeat: each as Draft["repeat"] };
  });

  // ---------- Days ----------
  /** A day of a month, or its last one, in the year that was said or else the next time it comes. */
  const inMonth = (name: string, year?: string, n?: string) => {
    const month = monthNumber(name), now = yearOf(today);
    return (year ? [+year] : [now, now + 1]).map((y) => (n ? dayFrom(y, month, +n) : lastOfMonth(dayFrom(y, month, 1)!))).find((x) => x && x >= today);
  };
  const dayAt = (date: Day | null | undefined, part?: string) => { const x = day(date); return x && { ...x, ...(part && !said("time") && time(USUAL[part.toLowerCase()])) }; };
  /** The day `find` gets from what `source` caught. A goal only takes one after "by". */
  const onDay = (source: string, find: (m: string[]) => Day | null | undefined) => take(`${FREE}${kind === "goal" ? "by\\s+" : "(?:(?:on|by|this|from)\\s+)?"}(?:${source})${ONE_DAY}(?:\\s+(?:in\\s+the\\s+)?(${PART})(?!\\s+\\w))?`, (m) => dayAt(find(m), m.at(-1)));
  if (kind !== "goal") take(`${FREE}(?:by\\s+)?(?:tonight|this\\s+(morning|afternoon|evening))${ONE_DAY}`, ([, part = "evening"]) => dayAt(today, part));
  onDay("(today|tomorrow|tmrw)", ([, s]) => (/today/i.test(s) ? today : addDays(today, 1)));
  onDay(DATE, ([, a, m, n, b, year]) => inMonth(m ?? n, year, a ?? b));
  if (kind === "goal") {
    take(`by\\s+(?:the\\s+)?(?:end\\s+of\\s+)?(${MONTH})(?:,?\\s+(20\\d\\d))?`, ([, m, year]) => day(inMonth(m, year)));
    take("by\\s+(?:the\\s+)?(?:end\\s+of\\s+)?(?:the\\s+|this\\s+)?(year|20\\d\\d)", ([, y]) => day(dayFrom(/year/i.test(y) ? yearOf(today) : +y, 12, 31)));
  }
  onDay(`next\\s+(week|${DAY})`, ([, x]) => addDays(mondayOf(today), 7 + Math.max(0, dayIndex(x))));
  // Right before another word it says which one: "prepare the Monday meeting". Short names have to be last or next to a time: "sun cream".
  onDay(`(?:(?<=^\\s*|\\b(?:on|by|this|from)\\s+)(${FULL})|(${FULL})(?=\\s+(?:${PART})\\b)|(${FULL})${THEN}|(?<=\\b(?:on|by|this|from)\\s+)(${DAY})|(${DAY})(?=\\s*(?:$|${USED})))`, (m) => addDays(today, until(dayIndex(m.slice(1, -1).find((x) => x)!)) || 7));
  onDay("in\\s+(\\d+|an?|two|three)\\s+(day|week|month)s?", ([, n, unit]) => { const k = +n || { two: 2, three: 3 }[n.toLowerCase()] || 1; return /m/i.test(unit) ? addMonths(today, k) : addDays(today, k * (/w/i.test(unit) ? 7 : 1)); });
  onDay(`(?:the\\s+|(?<=\\b(?:on|by|from)\\s+))(\\d{1,2})(?:st|nd|rd|th)${THEN}`, ([, n]) => Array.from({ length: 13 }, (_, i) => addMonths(firstOfMonth(today), i)).filter((m) => +n >= 1 && +n <= daysInMonth(m)).map((m) => addDays(m, +n - 1)).find((x) => x >= today));

  // ---------- How much, how long, whose birthday ----------
  if (kind === "habit") take(`([\\d,]+)\\s*(${UNIT})(?:\\s+of)?(?:\\s+(?:a|per|each)\\s+day)?`, ([, n, unit]) => { const target = +n.replace(/,/g, ""); return target >= 1 && target <= 1e6 && { type: "count", target, unit: unit.toLowerCase() }; });
  if (kind === "habit" || (kind === "event" && timed)) take(`(?:for\\s+)?(${LENGTH})(?:\\s+of)?(?:\\s+(?:a|per|each)\\s+day)?`, ([, s]) => { const n = readLength(s.replace(/half an hour/i, "30").replace(/an hour/i, "1h")); return n != null && (kind === "habit" ? { type: "mins", target: n } : { len: n }); });
  // The word stays in the name, so it isn't covered.
  if (kind === "event" && !timed && !said("birthday")) { const m = new RegExp(`^\\s*(?:\\S+\\s+){1,3}birthday(?=\\s*(?:$|[,.${USED}]))`, "i").exec(rest); if (m) words.push({ from: m[0].length - 8, to: m[0].length, set: { birthday: true } }); }

  words.sort((a, b) => a.from - b.from);
  return {
    name: capital(withoutWords(text, words)), words,
    d: { ...d, ...(words.length > 0 && !hand.includes("day") && { when: "date" }), ...setBy(words) },
  };
}
