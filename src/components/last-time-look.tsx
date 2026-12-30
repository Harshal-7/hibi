"use client";

import { useId, useState, type CSSProperties } from "react";

import { addDays, longDay, many, shortDate, type Day } from "@/lib/day";
import { agoText, didOn, gapsOf, rhythmText, type RareFacts } from "@/lib/planner/rares";

import { useApp } from "./app-context";
import { named } from "./composer/parts";
import { PastMonth } from "./composer/past-month";
import { Icon } from "./icon";
import { Potted } from "./last-time-plants";
import { Veil } from "./sheet";

const SHOWN = 5;
/** The days so far, each with how long it took until then. The line through them is its rhythm, so you see whether this time is long. */
function DaysSoFar({ f: { days, ago, every }, today }: { f: RareFacts; today: Day }) {
  const gaps = gapsOf(days), rows = days.slice(0, SHOWN), most = Math.max(ago ?? 0, every ?? 0, ...gaps.slice(0, SHOWN), 1), part = (n: number) => n / most;
  const row = (says: string, n: number | undefined, ok?: number) => <div key={says} className={ok == null ? "" : "now"} style={{ "--n": part(n ?? 0), "--ok": ok } as CSSProperties}><dt>{says}</dt><dd>{n ? <><i />{many(n, "day")}</> : days.length > 1 ? "The first time" : "Once so far"}</dd></div>;
  return (
    <dl className="sofar" style={{ "--every": every ? part(every) : 0 } as CSSProperties} data-usual={every ? many(every, "day") : undefined}>
      {!!ago && row("Now", ago, every ? every / ago : 1)}
      {rows.map((d, i) => row(shortDate(d, today), gaps[i]))}
      {days.length > SHOWN && <div><dt /><dd>{many(days.length - SHOWN, "more time")} before that</dd></div>}
    </dl>
  );
}

/** A closer look at one thing: when it was, whether that is long for it, and one tap for doing it again. */
export function Closer({ f, away, change, onClose }: { f: RareFacts; away: boolean; change: () => void; onClose: () => void }) {
  const app = useApp(), { today } = app, { rare, days, ago } = f, id = useId(), [picking, setPicking] = useState(!days.length), done = ago === 0;
  /** Says of some days whether it was done then, with a way back. */
  const put = (says: string, ...set: [Day, boolean][]) => {
    app.tick(rare.id, set.map(([d, on]) => didOn(rare, d, on)));
    app.toast(`${says}: ${rare.name}`, set.map(([d]) => didOn(rare, d, days.includes(d))));
    onClose();
  };
  return (
    <Veil onClose={onClose}>
      <section className={`sheet closer ${rare.tile}`} role="dialog" aria-modal aria-labelledby={id} tabIndex={-1} hidden={away}>
        <header>
          <Potted {...f} />
          <div><h2 id={id}>{rare.name}</h2><p aria-live="polite">{agoText(ago)}</p>{ago != null && ago > 1 && <span>{longDay(days[0], today)}</span>}</div>
          <button type="button" className="ed" {...named("Change")} onClick={change}><Icon name="pencil" /></button>
          <button type="button" className="ed" {...named("Close")} onClick={onClose}><Icon name="x" /></button>
        </header>
        <div className="s-body">
          <h3>{rhythmText(f) || (days.length ? "Once more, and Hibi knows how often." : "When was the last time?")}</h3>
          {picking ? <PastMonth days={days} today={today} tap={(d) => app.change([didOn(rare, d, !days.includes(d))])} /> : <DaysSoFar f={f} today={today} />}
        </div>
        <div className="s-act">
          {picking && days.length > 0 ? <button type="button" className="go" onClick={onClose}>Done</button> : <>
            {!done && <button type="button" className="go" onClick={() => put("Done today", [today, true])}>Did it today</button>}
            <button type="button" className="ghost" onClick={() => put("Done yesterday", [today, false], [addDays(today, -1), true])}>{done ? "It was yesterday" : "Yesterday"}</button>
            {!picking && <button type="button" className="ghost" onClick={() => setPicking(true)}>Another day</button>}
            {done && <button type="button" className="ghost" onClick={() => put("Not done today", [today, false])}>Not today</button>}
          </>}
        </div>
      </section>
    </Veil>
  );
}
