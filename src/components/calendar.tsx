"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

import { addDays, addMonths, afterMidnight, clock, DAY_NAMES, dayMonth, dayName, dayNo, daysInMonth, firstOfMonth, longDay, many, mondayOf, monthName, monthText, shortClock, shortDate, weekday, weekOf, type Day } from "@/lib/day";
import { watchSize } from "@/lib/dom";
import { birthdays, thingsOn, whose, type Item, type ItemKind } from "@/lib/planner/rules";
import type { Tone } from "@/lib/planner/types";

import { useApp, type View, type Words } from "./app-context";
import { Arrows, Few, Nothing, Priv } from "./bits";
import { boxesOf, hoursOf, lanesOf } from "./calendar-hours";
import { LOOKS } from "./composer-draft";
import { Icon, Tile } from "./icon";

const VIEWS = ["Month", "Week", "Day"] as const;
type Span = (typeof VIEWS)[number];
const KEY = "hibi-view";
/** The view someone looked at last, in this browser. It is read once: another tab must not turn the page here. */
let last: Span | undefined;
const readView = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const lastView = (): Span => (last ??= VIEWS.find((v) => v === readView()) ?? "Month"), never = () => () => undefined;
const keepView = (view: Span) => { last = view; try { localStorage.setItem(KEY, view); } catch { /* private window: until the tab closes */ } };
type Shown = Exclude<ItemKind, "close">;
const KINDS: [Shown, string, Tone][] = [["event", "Events", LOOKS.event.tile], ["todo", "To-dos", LOOKS.todo.tile], ["habit", "Habits", LOOKS.habit.tile], ["birthday", "Birthdays", "pink"]];
/** A name in the month with its gap, in px, the same as in calendar.css. */
const NAME = 27;
/** The day on show, what is on any day, and showing another one. */
type Cal = { at: Day; things(d: Day): Item[]; pick(d: Day): void };

function useEdit() {
  const { open } = useApp();
  return (x: Item) => (e: React.MouseEvent) => { e.stopPropagation(); open({ kind: x.kind === "birthday" || x.kind === "close" ? "event" : x.kind, id: x.id }); };
}
const timeOf = (x: Item) => (x.allDay ? (x.kind === "habit" || x.kind === "todo" ? "Any time" : "All day") : x.kind === "event" ? `${x.at} to ${clock(x.min + x.len)}` : x.at);
/** What the pointer shows, unless it is hidden. */
const tip = (x: Item, hidden: boolean) => (x.priv && hidden ? undefined : `${x.title}, ${timeOf(x)}`);

function Chip({ x }: { x: Item }) {
  const edit = useEdit(), { hidden } = useApp();
  return <button type="button" className={`chip ${x.tile} ${x.done ? "dn" : ""}`} title={tip(x, hidden)} onClick={edit(x)}><Priv as="span" on={x.priv}>{x.title}</Priv></button>;
}

function Month({ cal }: { cal: Cal }) {
  const { today } = useApp(), first = firstOfMonth(cal.at), start = mondayOf(first), rows = Math.ceil((weekday(first) + daysInMonth(first)) / 7);
  // Cells show as many names as fit, then "+2".
  const grid = useRef<HTMLDivElement>(null), [fit, setFit] = useState(2);
  useLayoutEffect(() => {
    const measure = () => { const cell = grid.current?.querySelector(".chs"); if (cell) setFit(Math.max(0, Math.floor((cell.clientHeight + 3) / NAME))); };
    return watchSize(measure, grid.current);
  }, [rows]);
  return (
    <div className="mo" style={{ "--rows": rows } as React.CSSProperties}>
      <div className="mhd" aria-hidden>{DAY_NAMES.map((n) => <span key={n}>{n.slice(0, 3)}</span>)}</div>
      <div className="mb" ref={grid}>
        {Array.from({ length: rows * 7 }, (_, i) => {
          const d = addDays(start, i), all = cal.things(d), xs = all.filter((x) => x.kind !== "habit"), habits = all.filter((x) => x.kind === "habit");
          return (
            <div key={d} className={`md ${d === today ? "t" : ""} ${d === cal.at ? "sel" : ""} ${firstOfMonth(d) === first ? "" : "out"}`} onClick={() => cal.pick(d)}>
              <button type="button" className="dn2" aria-label={`${longDay(d)}, ${many(all.length, "thing")}`} aria-pressed={d === cal.at}>{dayNo(d)}</button>
              <u className="hd2" aria-hidden>{habits.map((h) => <i key={h.id} className={`${h.tile} ${h.done ? "f" : ""}`} />)}</u>
              <div className="chs">{xs.slice(0, fit).map((x) => <Chip key={x.id} x={x} />)}</div>
              <Few xs={xs} />
              <span className="mr" aria-hidden>{xs.length > fit && `+${xs.length - fit}`}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** The days of the week, on top of the hours and of the week on a phone. */
function Heads({ cal }: { cal: Cal }) {
  const { today } = useApp();
  return (
    <div className="hh">
      {weekOf(cal.at).map((d) => <button key={d} type="button" className={d === today ? "t" : ""} aria-label={longDay(d)} aria-pressed={d === cal.at} onClick={() => cal.pick(d)}><span>{dayName(d).slice(0, 3)}</span><b>{dayNo(d)}</b></button>)}
    </div>
  );
}

/** One day or a whole week, hour by hour. */
function Hours({ cal, from, count }: { cal: Cal; from: Day; count: 1 | 7 }) {
  const { today, minute, hidden, open } = useApp(), edit = useEdit(), box = useRef<HTMLDivElement>(null), week = count === 7;
  const days = Array.from({ length: count }, (_, i) => addDays(from, i)), things = days.map(cal.things);
  const untimed = things.map((xs) => xs.filter((x) => x.allDay)), timed = things.map((xs) => lanesOf(xs.filter((x) => !x.allDay)));
  // A day runs to 4 am, so after midnight the clock is in the next column.
  const live = afterMidnight(minute) ? addDays(today, 1) : today, now = days.includes(live) ? minute : 1440;
  const first = Math.min(...timed.flat().map((s) => s.from), now), start = Math.min(6, Math.floor(first / 60)), { tops, y, at } = hoursOf(timed, start);

  // Opens at the clock, or at the first thing of another day, with room above for the name of a long event.
  const aim = useEffectEvent(() => { const el = box.current!, min = now < 1440 ? now : first; el.scrollTop = y(min < 1440 ? min : 480) - Math.max(100, el.clientHeight / 4); });
  useEffect(() => aim(), [from, count]);

  const slot = (e: React.MouseEvent) => at(e.clientY - e.currentTarget.getBoundingClientRect().top);
  /** Marks the hour from the half hour under the pointer (.hc::after). */
  const point = (e: React.MouseEvent<HTMLDivElement>) => { const el = e.currentTarget, min = slot(e); el.style.setProperty("--y", `${y(min)}px`); el.style.setProperty("--h", `${y(Math.min(1440, min + 60)) - y(min) - 3}px`); el.dataset.at = shortClock(min); };
  return (
    <div className={`hw ${count === 1 ? "one" : ""}`} style={{ "--n": count } as React.CSSProperties}>
      <Heads cal={cal} />
      {untimed.some((xs) => xs.length) && <div className="ha"><span>Any time</span>{untimed.map((xs, i) => <div key={days[i]}>{xs.map((x) => <Chip key={x.id} x={x} />)}</div>)}</div>}
      <div className="hs" ref={box}>
        <div className="hg" style={{ height: y(1440) }}>
          <div className="hl2">{tops.slice(0, -1).map((top, i) => <span key={i} style={{ top }}>{shortClock((start + i) * 60)}</span>)}</div>
          {timed.map((slots, i) => (
            <div key={days[i]} className={`hc ${days[i] === today ? "t" : ""}`} onMouseMove={point} onClick={(e) => open({ kind: "event", pre: { date: days[i], min: slot(e) } })}>
              {boxesOf(slots, y, week).map(({ x, lane, lanes, top, height, lines }) => {
                const when = week ? lines > 1 && shortClock(x.min) : timeOf(x);
                // What lies on another one is a little further in, so the edge of both can be seen.
                const [left, width] = week ? [`${lane * 6}px`, `calc(100% - ${lane * 6 + 4}px)`] : [`${(lane / lanes) * 100}%`, `calc(${100 / lanes}% - 4px)`];
                return (
                  <button key={x.id} type="button" className={`ev ${x.tile} ${lines === 1 ? "short" : ""} ${week && lane ? "over" : ""} ${x.done ? "dn" : ""}`} title={tip(x, hidden)} onClick={edit(x)}
                    style={{ "--l": lines, top, height, left, width } as React.CSSProperties}>
                    <span><Priv on={x.priv}>{x.title}</Priv>{when && <time>{when}</time>}</span>
                  </button>
                );
              })}
              {days[i] === live && <i className="nw" style={{ top: y(minute) }} />}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Agenda({ cal, d }: { cal: Cal; d: Day }) {
  const { today } = useApp(), edit = useEdit(), xs = cal.things(d);
  return (
    <>
      <h3>{d === today ? `Today, ${dayMonth(d)}` : longDay(d)}</h3>
      <ul className="plain">
        {xs.map((x) => <li key={x.id} className={x.done ? "done" : ""}><Tile x={x} size="sm" /><div className="txt"><button type="button" className="nm2 whole" onClick={edit(x)}><Priv on={x.priv}>{x.title}</Priv></button><span>{timeOf(x)}</span></div></li>)}
      </ul>
      {!xs.length && <Nothing text="Nothing planned." />}
    </>
  );
}
/** The week on a phone: one day under the other, starting at the day on show. */
function WeekList({ cal }: { cal: Cal }) {
  const { today } = useApp(), list = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { const el = list.current!; el.scrollTop = (el.children[weekday(cal.at)] as HTMLElement).offsetTop; }, [cal.at]);
  return (
    <div className="wl">
      <Heads cal={cal} />
      <div className="wks" ref={list}>{weekOf(cal.at).map((d) => <section key={d} className={`wk ${d === today ? "t" : ""}`}><Agenda cal={cal} d={d} /></section>)}</div>
    </div>
  );
}

function Birthdays() {
  const { p, today, open } = useApp(), soon = birthdays(p, today);
  return (
    <section className="glass bd">
      <h3>Birthdays</h3>
      <ul className="plain">
        {soon.map((x) => <li key={x.event.id}><Tile x={x.event} size="sm" /><div className="txt"><button type="button" className="nm2 whole" onClick={() => open({ kind: "event", id: x.event.id })}><b>{whose(x.event.title)}</b></button><span>{dayMonth(x.next)}</span></div><span className="when">{x.in ? `in ${many(x.in, "day")}` : "Today"}</span></li>)}
      </ul>
      {!soon.length && <Nothing text="None yet." step="Add a birthday" onClick={() => open({ kind: "event", pre: { birthday: true } })} />}
    </section>
  );
}

/** "December 2026", "4 to 10 January", "28 Dec to 3 Jan" or "Wednesday, 30 December". Names are cut to three letters where there is little room. */
function Title({ view, at }: { view: Span; at: Day }) {
  const week = weekOf(at), a = week[0], b = week[6], cut = (name: string) => <>{name.slice(0, 3)}<i className="lng">{name.slice(3)}</i></>;
  if (view === "Month") return monthText(at);
  if (view === "Day") return <>{cut(dayName(at))}, {dayNo(at)} {cut(monthName(at))}</>;
  if (monthName(a) === monthName(b)) return <>{dayNo(a)} to {dayNo(b)} {cut(monthName(b))}</>;
  return `${shortDate(a)} to ${shortDate(b)}`;
}

export function CalendarPage({ hello }: { hello: React.ReactNode }) {
  const { p, today, open, at, setAt: pick } = useApp(), [picked, setPicked] = useState<Span | null>(null), kept = useSyncExternalStore<Span>(never, lastView, () => "Month"), view = picked ?? kept;
  const [show, setShow] = useState<Set<Shown>>(new Set(["event", "todo", "birthday"]));
  const cal: Cal = { at, pick, things: (d) => thingsOn(p, d, today).filter((x) => show.has(x.kind as Shown)) };
  const look = (v: Span) => { setPicked(v); keepView(v); };
  const move = (n: number) => {
    if (view !== "Month") return pick(addDays(at, n * (view === "Week" ? 7 : 1)));
    const to = addMonths(firstOfMonth(at), n);
    pick(to === firstOfMonth(today) ? today : to);
  };
  const flip = (k: Shown) => setShow((s) => { const next = new Set(s); if (!next.delete(k)) next.add(k); return next; });
  return (
    <>
      <div className="top"><div className="hello">{hello}</div></div>
      <div className="calbar">
        <div className="c1">
          <h2 className="c-t" aria-live="polite"><Title view={view} at={at} /></h2>
          <div className="arr">
            <Arrows names={[`${view} before`, `Next ${view.toLowerCase()}`]} back={() => move(-1)} on={() => move(1)}><button type="button" className="tdy" onClick={() => pick(today)}>Today</button></Arrows>
          </div>
        </div>
        <div className="c2">
          <div className="vs" role="group" aria-label="View">{VIEWS.map((v) => <button key={v} type="button" aria-pressed={view === v} onClick={() => look(v)}>{v}</button>)}</div>
          <div className="fl" role="group" aria-label="Show">{KINDS.map(([k, name, tone]) => <button key={k} type="button" className={tone} aria-pressed={show.has(k)} onClick={() => flip(k)}><i />{name}</button>)}</div>
        </div>
      </div>
      <section className="glass calm">
        {view === "Month" && <Month cal={cal} />}
        {view === "Week" && <><div className="wide"><Hours cal={cal} from={mondayOf(at)} count={7} /></div><div className="thin"><WeekList cal={cal} /></div></>}
        {view === "Day" && <Hours cal={cal} from={at} count={1} />}
      </section>
      <div className="cside">
        <section className={`glass ${view === "Month" ? "" : "no-thin"}`}>
          <Agenda cal={cal} d={at} />
          <button type="button" className="go new" onClick={() => open({ kind: "event", pre: { date: at } })}><Icon name="plus" weight={2.6} />New event</button>
        </section>
        <Birthdays />
      </div>
    </>
  );
}
export function calendarWords(app: View): Words {
  const n = thingsOn(app.p, app.today, app.today).filter((x) => x.kind === "event").length;
  return ["Calendar", `${n ? many(n, "event") : "No events"} today.`];
}
