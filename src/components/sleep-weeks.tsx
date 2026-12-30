"use client";

import { useState, type CSSProperties } from "react";

import { addDays, dayName, dayNo, mondayOf, shortClock, shortDate, type Day } from "@/lib/day";
import { alike, clockOf, hours, lately, litOf, sleptOn, sleptTo, timeText, usual } from "@/lib/planner/sleep";
import type { Planner } from "@/lib/planner/types";

import { useApp } from "./app-context";
import { Arrows, DayLetters } from "./bits";
import { Moon } from "./sleep-moon";
import { nightName } from "./sleep-night";

type Props = { pick: (night: Day) => void };
/** What a night is called on its button: "Monday to Tuesday, 29 December: 8 h, 12:45 am to 8:45 am". */
const says = (p: Planner, d: Day, today: Day) => { const s = sleptOn(p, d); return `${nightName(d, today)}: ${s ? `${hours(s.len)}, ${clockOf(s.bed)} to ${clockOf(s.up)}` : "not filled in"}`; };
/** "1 Dec" */
const dayAndMonth = (d: Day) => shortDate(d).replace(" ", "\u00a0");
/** To the half hour: 395 -> "6½" */
const halves = (len: number) => { const n = Math.round(len / 30); return `${n > 1 || !n ? n >> 1 : ""}${n % 2 ? "½" : ""}`; };

/** The last seven nights on one clock. A moon hangs where someone went to bed, and its light falls to where they got up. */
export function Week({ pick }: Props) {
  const { p, today } = useApp(), xs = sleptTo(p, today, 7), often = usual(p, today);
  if (!xs.length) return null;
  // An empty night is dark at the usual time, or where the last one began.
  const dark = often?.bed ?? xs[xs.length - 1].bed, from = Math.floor((Math.min(...xs.map((x) => x.bed), often?.early ?? Infinity) - 30) / 60) * 60, to = Math.ceil((Math.max(...xs.map((x) => x.up)) + 15) / 60) * 60;
  const at = (min: number) => (min - from) / (to - from), every = to - from > 900 ? 360 : 180, lines = Array.from({ length: 9 }, (_, i) => (Math.ceil(from / every) + i) * every).filter((m) => m > from + 20 && m < to - 10);
  return (
    <section>
      <h2>The last seven nights</h2>
      <p>{often ? often.late - often.early > 30 ? <>You usually go to bed around <b>{timeText(often.bed)}</b>. Most nights it is between {timeText(often.early)} and {timeText(often.late)}.</> : <>You go to bed around <b>{timeText(often.bed)}</b> almost every night.</> : "After three nights Hibi knows when you usually go to bed."}</p>
      <div className="beams" role="group" aria-label="The last seven nights">
        {lines.map((m) => <i key={m} className="hour" style={{ "--y": at(m) } as CSSProperties} aria-hidden>{shortClock((m + 1440) % 1440)}</i>)}
        {often && <i className="often" style={{ "--a": at(often.early), "--b": at(often.late) } as CSSProperties} aria-hidden />}
        <span className="unit" aria-hidden><i className="wide">Hours</i><i className="thin">h</i></span>
        {[6, 5, 4, 3, 2, 1, 0].map((ago) => {
          const d = addDays(today, -ago), s = sleptOn(p, d), name = says(p, d, today);
          return (
            <button key={d} type="button" aria-label={name} title={name} onClick={() => pick(d)}>
              <span className="fall" style={{ "--a": at(s?.bed ?? dark), "--b": at(s?.up ?? dark) } as CSSProperties} data-dark={!s}><Moon lit={s && litOf(s.len)} /></span>
              <b>{s && halves(s.len)}</b><span>{dayName(d).slice(0, 3)}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/** The line under the moons' heading: how long nights are, or how they get here. */
function Lengths() {
  const { p, today } = useApp(), often = usual(p, today), more = lately(p, today);
  if (!often) return <p>{sleptTo(p, today, 35).length ? "From now on Today asks you every morning. One tap is enough." : "Say how last night was and its moon lights up. After that, Today asks you every morning. When you close the day after 9 pm, Hibi takes that as the time you went to bed."}</p>;
  return <p>You usually sleep about <b>{hours(often.len)}</b>.{more != null && ` The last seven nights were ${alike(more) ? "about as long as" : `${hours(Math.abs(more))} ${more > 0 ? "longer" : "shorter"} than`} the ones before.`}</p>;
}

/** Five weeks of moons, Monday to Sunday, and the weeks before them. */
export function Weeks({ pick }: Props) {
  const { p, today } = useApp(), [back, setBack] = useState(0), first = addDays(mondayOf(today), -28 - back * 35), last = addDays(first, 34), oldest = Object.keys(p.nights).reduce((a, b) => (b < a ? b : a), today);
  const [stop, setStop] = useState(today), focus = stop >= first && stop <= last ? stop : last > today ? today : last;
  /** Arrow keys go from night to night, so the whole month is one stop for Tab. */
  const steer = (e: React.KeyboardEvent<HTMLElement>, d: Day) => {
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], to = by && addDays(d, by);
    if (!to) return;
    e.preventDefault();
    if (to < first || to > last || to > today) return;
    setStop(to);
    e.currentTarget.parentElement?.querySelector<HTMLElement>(`[data-day="${to}"]`)?.focus();
  };
  return (
    <section>
      <div className="mhead">
        <h2>{back ? `${dayAndMonth(first)} to ${dayAndMonth(last)}` : "Five weeks of moons"}</h2>
        {(back > 0 || oldest < first) && <div className="arr">
          <Arrows names={["Five weeks before", "Five weeks later"]} back={oldest < first && (() => setBack(back + 1))} on={back > 0 && (() => setBack(back - 1))} />
        </div>}
      </div>
      {!back && <Lengths />}
      <div className="moons" role="group" aria-label="Nights">
        <div aria-hidden><DayLetters /></div>
        {Array.from({ length: 35 }, (_, i) => addDays(first, i)).map((d) => {
          const s = sleptOn(p, d), day = dayNo(d) === 1 ? dayAndMonth(d) : dayNo(d);
          return d > today ? <span key={d} aria-hidden>{day}</span> : (
            <button key={d} type="button" data-day={d} aria-label={says(p, d, today)} title={says(p, d, today)} aria-current={d === today ? "date" : undefined} tabIndex={d === focus ? 0 : -1} onKeyDown={(e) => steer(e, d)} onFocus={() => setStop(d)} onClick={() => pick(d)}><Moon lit={s && litOf(s.len)} />{day}</button>
          );
        })}
      </div>
    </section>
  );
}
