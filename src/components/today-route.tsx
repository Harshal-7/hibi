"use client";

import { useEffect } from "react";

import { dayName, daysBetween, inDay, lengthText, many } from "@/lib/day";
import { smooth } from "@/lib/dom";
import type { Look } from "@/lib/look";
import { stopAt, stopsOf, type Item } from "@/lib/planner/rules";
import { SCENES } from "@/scene/scenes";

import { spoken, useApp } from "./app-context";
import { Priv, Tick } from "./bits";
import { Icon, type IconName } from "./icon";
import { Quick } from "./quick";
import { Cards, DateNav, EmptyDay, Facts, Heads, Name, Streak, useDay, useToggle, YearWord } from "./today-parts";

/** Who travels in each picture. */
const TRAVELLER: Record<Look["scene"], IconName> = { road: "car", fort: "footprints", train: "train-front" };

/** The small line over the name on the signboard. */
function sayWhen(x: Item, minute: number): string {
  const from = inDay(x.min), wait = x.allDay ? 0 : from - minute, over = !x.allDay && x.kind !== "close" && minute >= from + x.len;
  const when = wait >= 60 ? "Next" : wait > 0 ? `Next, in ${lengthText(wait)}` : over ? "Still open" : "Now";
  return x.main ? `${when} · your main thing` : when;
}

/** The three facts at the lower edge of the picture. A phone keeps the first one, as a pill at the top. */
function LowerEdge() {
  const { p, today } = useApp();
  const next = p.goals.flatMap((g) => (g.by && g.by >= today ? [{ g, days: daysBetween(today, g.by) }] : [])).sort((a, b) => a.days - b.days)[0];
  return (
    <div className="pills facts glass">
      <div><Streak /><span>in a row</span></div>
      {next && <div><b>{next.days ? many(next.days, "day") : "Today"}</b><span>{next.days ? "to " : ""}<Priv as="i" on={next.g.priv}>{next.g.name}</Priv></span></div>}
      <div><YearWord /></div>
    </div>
  );
}

/** The foot of the signboard: what came before, and what comes next. */
function Foot({ before, after }: { before?: Item; after?: Item }) {
  const name = (x: Item) => <i className={x.priv ? "priv" : ""}>{x.title}</i>;
  return (
    <footer aria-hidden>
      <span>{before && <><Icon name="chevron-left" />{name(before)}</>}</span>
      <span>{after && <>{name(after)}<Icon name="chevron-right" /></>}</span>
    </footer>
  );
}
/** One stop. With `now` it is the signboard: the same thing, larger. */
function Stop({ x, at, passed, now, before, after }: { x: Item; at: string; passed: boolean; now?: string; before?: Item; after?: Item }) {
  const app = useApp(), { p, just } = app, toggle = useToggle();
  return (
    <li className={`stop ${passed ? "passed" : ""} ${x.done ? "done" : ""} ${now ? "cur" : ""}`}>
      <span className="at">{at}</span>
      <i className="node" aria-hidden>{now && <Icon name={TRAVELLER[p.profile.look.scene]} />}</i>
      <div className={now ? "sign" : ""}>
        <div className={`${now ? "main-thing" : "row"} ${x.main ? "main" : ""} ${x.done ? "done" : ""} ${just === x.id ? "just" : ""}`} data-id={x.id}>
          <div className="txt">
            {(now || x.main) && <small>{now ?? "Main thing"}</small>}
            <Name x={x} />
            <Facts x={x} />
          </div>
          <Tick on={x.done} label={spoken(app, x.title, x.priv)} onClick={() => toggle(x)} />
        </div>
        {(before || after) && <Foot before={before} after={after} />}
      </div>
    </li>
  );
}

/** Today as a route: a line through the day, with a stop for each thing. */
export function TodayRoute({ hello }: { hello: React.ReactNode }) {
  const { p, date, today, minute } = useApp(), { items, done, empty } = useDay(), stops = stopsOf(items), { scene } = p.profile.look;
  const clock = inDay(minute);
  const now = date === today ? stopAt(stops, clock) : undefined, at = now ? stops.indexOf(now) : date > today ? 0 : stops.length;
  // Late in the day the stop for now is far down, so the page opens there.
  useEffect(() => { const sign = document.querySelector(".stop.cur:not(.end)"); if (sign && sign.getBoundingClientRect().bottom > innerHeight - 110) sign.scrollIntoView({ block: "center", behavior: smooth() }); }, []);
  return (
    <>
      <div className="top"><div className="hello">{hello}<YearWord /></div></div>
      <LowerEdge />
      <section className="panel glass">
        <h2 className="sr">{date === today ? "Today" : dayName(date)}</h2>
        <div className="p-head"><DateNav />{!empty && <p className="count">{date > today ? `${items.length} planned` : `${done} of ${items.length} done`}</p>}</div>
        <div className="p-body">
          <Heads />
          {empty && <EmptyDay />}
          <ol className="route">
            {stops.map((x, i) => <Stop key={x.id} x={x} at={x.at || (stops[i - 1]?.at === "" ? "" : "Any time")} passed={i < at} {...(x === now && { now: sayWhen(x, clock), before: stops[i - 1], after: stops.slice(i + 1).find((y) => !y.done) })} />)}
            {done === items.length && done > 0 && date <= today && (
              <li className="stop cur end">
                <i className="node" aria-hidden><Icon name={TRAVELLER[scene]} /></i>
                <div className="sign"><div className="txt"><small>Day done</small><b>{SCENES[scene].meta.end.split(". ")[0]}</b>{p.days[date]?.line && <Priv as="span">{p.days[date].line}</Priv>}</div></div>
              </li>
            )}
          </ol>
        </div>
        <Quick />
      </section>
      <Cards />
    </>
  );
}
