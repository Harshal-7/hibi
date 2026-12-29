import { addDays, clock, DAY_NAMES, isDay, MONTH_NAMES, weekday, yearOf, type Day } from "@/lib/day";

export type Typed = { title: string; date: Day | null; min: number | null };

const WEEKDAY = "(?:mon|tues|wednes|thurs|fri|satur|sun)day", SHORT = "mon|tues?|wed|thur?s?|fri|sat|sun";
const MONTH = "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";

/** "call bank tomorrow 4pm" -> what, which day and what time. */
export function parseLine(text: string, today: Day): Typed {
  let t = ` ${text.trim().replace(/\s+/g, " ")} `, date: Day | null = null, min: number | null = null;
  const take = (re: RegExp, found: (m: RegExpMatchArray) => boolean | void) => {
    const m = t.match(re);
    if (m && found(m) !== false) t = t.replace(re, " ");
  };
  take(/\s(today|tonight|tomorrow|tmrw)(?=\s)/i, ([, d]) => { date = /^to?m/i.test(d) ? addDays(today, 1) : today; if (/tonight/i.test(d)) min = 1200; });
  const dated = (d: string, m: string) => {
    const month = MONTH_NAMES.findIndex((n) => n.slice(0, 3).toLowerCase() === m.slice(0, 3).toLowerCase()) + 1;
    const on = (y: number) => `${y}-${String(month).padStart(2, "0")}-${d.padStart(2, "0")}`;
    const day = [on(yearOf(today)), on(yearOf(today) + 1)].find((x) => isDay(x) && x >= today);
    if (!day) return false;
    date = day;
  };
  if (!date) take(new RegExp(`\\s(?:on\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+(${MONTH})(?=\\s)`, "i"), ([, d, m]) => dated(d, m));
  // Full names anywhere; short ones ("fri") only after "on", before a time, or last, so "sun cream" stays a thing to buy.
  if (!date) take(new RegExp(`\\s(?:on\\s+)?(${WEEKDAY})(?=\\s)|\\son\\s+(${SHORT})(?=\\s)|\\s(${SHORT})(?=\\s+(?:at\\s+)?\\d|\\s*$)`, "i"), ([, a, b, c]) => {
    const k = DAY_NAMES.findIndex((n) => n.toLowerCase().startsWith((a ?? b ?? c).slice(0, 3).toLowerCase()));
    date = addDays(today, (k - weekday(today) + 7) % 7 || 7);
  });
  take(/\s(?:at\s+)?(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)(?=\s)/i, ([, h, m, ap]) => { if (+h < 1 || +h > 12 || +(m ?? 0) > 59) return false; min = ((+h % 12) + (/pm/i.test(ap) ? 12 : 0)) * 60 + +(m ?? 0); });
  if (min == null || !/\d/.test(text)) take(/\s(?:at\s+)?(\d{1,2}):(\d{2})(?=\s)/i, ([, h, m]) => { if (+h > 23 || +m > 59) return false; min = +h * 60 + +m; });
  // "at 4" is the afternoon, "at 9" the morning.
  take(/\sat\s+(\d{1,2})(?=\s)/i, ([, h]) => { if (+h > 23) return false; min = (+h < 7 ? +h + 12 : +h) * 60; });
  const title = t.trim().replace(/\s+/g, " ");
  return { title: title && title[0].toUpperCase() + title.slice(1), date, min };
}

/** "730", "7.30 pm", "19:30" or "7" -> minutes since midnight, or null. */
export function readTime(text: string): number | null {
  const m = /^\s*(\d{1,2})(?:[:. ]?(\d{2}))?\s*(a|p)?\.?m?\.?\s*$/i.exec(text);
  if (!m) return null;
  let h = +m[1];
  const min = +(m[2] ?? 0);
  if (h > 23 || min > 59) return null;
  if (m[3]) { if (h < 1 || h > 12) return null; h = (h % 12) + (/p/i.test(m[3]) ? 12 : 0); }
  return h * 60 + min;
}
/** "1h 15", "1.5 hours", "45 min" or "45" -> minutes, or null. */
export function readLength(text: string): number | null {
  const m = /^\s*(?:(\d+(?:\.\d+)?)\s*h[a-z]*)?\s*(?:(\d+)\s*(?:m[a-z]*)?)?\s*$/i.exec(text);
  const n = m ? Math.round(+(m[1] ?? 0) * 60 + +(m[2] ?? 0)) : 0;
  return n >= 5 && n <= 720 ? n : null;
}
export const timeText = (min: number | null) => (min == null ? "" : clock(min));
