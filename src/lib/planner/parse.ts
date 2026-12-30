import { DAY_NAMES, MONTH_NAMES } from "@/lib/day";

// Days and months in a line of text, as patterns.
export const SHORT_DAY = "mon|tues?|wed|thur?s?|fri|sat|sun", MONTH = `(?:${MONTH_NAMES.map((n) => `${n.slice(0, 3)}(?:${n.slice(3)})?`).join("|")}|sept)`;
const indexIn = (names: string[], said: string) => names.findIndex((n) => n.slice(0, 3).toLowerCase() === said.slice(0, 3).toLowerCase());
/** 0 for "Mon" or "monday" */
export const dayIndex = (said: string) => indexIn(DAY_NAMES, said);
/** 1 for "jan" or "January" */
export const monthNumber = (said: string) => indexIn(MONTH_NAMES, said) + 1;
/** A capital to start with, but "iPhone" stays. */
export const capital = (s: string) => s.replace(/^\p{Ll}(?!\p{L}*\p{Lu})/u, (x) => x.toUpperCase());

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
