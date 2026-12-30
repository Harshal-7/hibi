import { createHash } from "node:crypto";

import ICAL from "ical.js";

import { addDays, atMinute, dayOf, daysBetween, minuteOf, type Day } from "@/lib/day";
import type { Invite } from "@/lib/planner/types";

import { Trouble } from "./trouble";

/** How far back and ahead events are read, and the most of them that are kept: the ones closest to today. */
export const BACK = 60, AHEAD = 200, MOST = 1500;
/** The most repeats looked at in one file. A daily event of ten years is 3,650. */
const STEPS = 300_000;

const wallDay = (t: ICAL.Time): Day => `${String(t.year).padStart(4, "0")}-${String(t.month).padStart(2, "0")}-${String(t.day).padStart(2, "0")}`;
/** In ms. A time without a zone is meant where the person is: in India. */
const instant = (t: ICAL.Time) => (t.zone === ICAL.Timezone.localTimezone ? atMinute(wallDay(t), t.hour * 60 + t.minute) : t.toUnixTime() * 1000);
/** Names one repeat of a series: by its day, or by the instant it starts, whatever zone it is written in. */
const nameOf = (uid: string, t: ICAL.Time) => `${uid} ${t.isDate ? wallDay(t) : instant(t)}`;
const clean = (s: unknown) => String(s ?? "").replace(/\p{Cc}+/gu, " ").trim().slice(0, 200);

/** The person said no: Google writes the answer of each guest beside the address. */
const declined = (v: ICAL.Component, me: string) => !!me && v.getAllProperties("attendee").some((a) => String(a.getFirstValue()).toLowerCase() === `mailto:${me}` && String(a.getParameter("partstat")).toUpperCase() === "DECLINED");
const cancelled = (v: ICAL.Component) => String(v.getFirstPropertyValue("status")).toUpperCase() === "CANCELLED";

/**
 * The events of a calendar file around `today`, each repeat on its own, on the days of the app (4 am to 4 am in
 * India). `me`: the address of the calendar's owner, to leave out what they declined.
 */
export function readCalendar(text: string, today: Day, me = ""): Invite[] {
  let all: ICAL.Component[];
  try {
    const calendar = new ICAL.Component(ICAL.parse(text));
    if (calendar.name !== "vcalendar") throw new Error("Not a calendar");
    all = calendar.getAllSubcomponents("vevent");
  } catch { throw new Trouble("What Google sent isn’t a calendar."); }

  const from = addDays(today, -BACK), to = addDays(today, AHEAD), out = new Map<string, Invite>();
  const add = (v: ICAL.Component, key: string, date: Day, min: number | null, len: number) => {
    if (date < from || date > to) return;
    const id = `g-${createHash("sha256").update(`${key} ${date}`).digest("base64url").slice(0, 22)}`;
    out.set(id, { id, title: clean(v.getFirstPropertyValue("summary")) || "Busy", date, min, len, place: clean(v.getFirstPropertyValue("location")) });
  };
  /** Puts one event on its days. What lasts longer than a day is on each day it touches. */
  const put = (v: ICAL.Component, key: string, start: ICAL.Time, { days, minutes }: { days: number; minutes: number }) => {
    if (start.isDate) {
      const first = wallDay(start);
      for (let n = Math.max(0, daysBetween(first, from)); n < days && addDays(first, n) <= to; n++) add(v, key, addDays(first, n), null, 1440);
      return;
    }
    const at = instant(start), first = dayOf(at), end = at + minutes * 6e4;
    add(v, key, first, minuteOf(at), Math.max(5, Math.min(1440, minutes)));
    if (minutes > 1440) for (let d = first < from ? from : addDays(first, 1); d <= to && atMinute(d, 240) < end; d = addDays(d, 1)) add(v, key, d, null, 1440);
  };
  const lengthOf = (e: ICAL.Event) => { const { startDate: a, endDate: b } = e; return { days: a.isDate ? Math.max(1, daysBetween(wallDay(a), wallDay(b))) : 1, minutes: a.isDate ? 1440 : Math.max(0, Math.round((instant(b) - instant(a)) / 6e4)) }; };

  // A repeat that was moved or changed is an event of its own beside its series. Here is which repeats those stand for.
  const instead = new Set<string>(), series: ICAL.Component[] = [];
  /** Runs `read` for one event. One that makes no sense is left out, and the rest is read. */
  const each = (vs: ICAL.Component[], read: (v: ICAL.Component, uid: string) => void) => { for (const v of vs) try { read(v, String(v.getFirstPropertyValue("uid"))); } catch { /* the next one */ } };
  each(all, (v, uid) => {
    const was = v.getFirstPropertyValue("recurrence-id") as ICAL.Time | null;
    if (was) instead.add(nameOf(uid, was));
    if (!was && (v.hasProperty("rrule") || v.hasProperty("rdate"))) {
      for (const x of v.getAllProperties("exdate")) for (const t of x.getValues() as ICAL.Time[]) instead.add(nameOf(uid, t));
      series.push(v);
      return;
    }
    if (cancelled(v) || declined(v, me)) return;
    const e = new ICAL.Event(v, { exceptions: [] });
    put(v, was ? nameOf(uid, was) : uid, e.startDate, lengthOf(e));
  });
  let steps = 0;
  each(series, (v, uid) => {
    if (cancelled(v) || declined(v, me)) return;
    const e = new ICAL.Event(v, { exceptions: [] }), long = lengthOf(e), early = addDays(from, -2 - Math.ceil(long.minutes / 1440) - long.days), late = addDays(to, 2), it = e.iterator();
    for (let t = it.next(); t && steps++ < STEPS; t = it.next()) {
      // By the date alone at first: the exact time takes much longer to work out.
      const d = wallDay(t);
      if (d > late) break;
      if (d >= early && !instead.has(nameOf(uid, t)) && !instead.has(`${uid} ${d}`)) put(v, nameOf(uid, t), t, long);
    }
  });
  const far = (x: Invite) => Math.abs(daysBetween(today, x.date));
  return [...out.values()].sort((a, b) => far(a) - far(b)).slice(0, MOST);
}
