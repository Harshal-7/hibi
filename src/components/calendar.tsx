"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { addDays, addMonths, clock, dayMonth, dayName, dayNo, daysInMonth, DAY_NAMES, firstOfMonth, longDay, many, mondayOf, monthName, weekday, weekOf, yearOf, type Day } from "@/lib/day";
import { birthdays, thingsOn, whose, type Item, type ItemKind } from "@/lib/planner/rules";

import { useApp } from "./app-context";
import { Priv } from "./bits";
import { Icon, Tile } from "./icon";

type View = "month" | "week" | "day";
type Shown = Exclude<ItemKind, "close">;
const KINDS: [Shown, string, string][] = [["event", "Events", "violet"], ["todo", "To-dos", "slate"], ["habit", "Habits", "blue"], ["birthday", "Birthdays", "pink"]];
const HOUR = 54;
type Cal = { view: View; at: Day; things(d: Day): Item[]; pick(d: Day, view?: View): void };

function useEdit() {
  const { open } = useApp();
  return (x: Item) => (e: React.MouseEvent) => { e.stopPropagation(); open({ kind: x.kind === "birthday" || x.kind === "close" ? "event" : x.kind, id: x.id }); };
}
function Chip({ x }: { x: Item }) {
  const edit = useEdit();
  return <button type="button" className={`chip ${x.tile} ${x.done ? "dn" : ""}`} title={x.title} onClick={edit(x)}><span className={x.priv ? "priv" : ""}>{x.title}</span></button>;
}

function Month({ cal }: { cal: Cal }) {
  const { today } = useApp(), first = firstOfMonth(cal.at), start = mondayOf(first), rows = Math.ceil((weekday(first) + daysInMonth(first)) / 7);
  // Cells show as many names as fit, then "+2".
  const grid = useRef<HTMLDivElement>(null), [fit, setFit] = useState(2);
  useLayoutEffect(() => {
    const measure = () => { const cell = grid.current?.querySelector(".chs"); if (cell) setFit(Math.max(0, Math.floor((cell.clientHeight + 3) / 25))); };
    const watch = new ResizeObserver(measure);
    watch.observe(grid.current!);
    measure();
    return () => watch.disconnect();
  }, [rows]);
  return (
    <div className="mo" style={{ "--rows": rows } as React.CSSProperties}>
      <div className="mhd" aria-hidden>{DAY_NAMES.map((n) => <span key={n}>{n.slice(0, 3)}</span>)}</div>
      <div className="mb" ref={grid}>
        {Array.from({ length: rows * 7 }, (_, i) => {
          const d = addDays(start, i), all = cal.things(d), xs = all.filter((x) => x.kind !== "habit"), habits = all.filter((x) => x.kind === "habit");
          return (
            <div key={d} className={`md ${d === today ? "t" : ""} ${d === cal.at ? "sel" : ""} ${d.slice(0, 7) !== cal.at.slice(0, 7) ? "out" : ""}`} onClick={() => cal.pick(d)}>
              <button type="button" className="dn2" aria-label={`${longDay(d)}, ${many(all.length, "thing")}`} aria-pressed={d === cal.at}>{dayNo(d)}</button>
              <u className="hd2" aria-hidden>{habits.map((h) => <i key={h.id} className={`${h.tile} ${h.done ? "f" : ""}`} />)}</u>
              <div className="chs">{xs.slice(0, fit).map((x) => <Chip key={x.id} x={x} />)}</div>
              <u className="pt" aria-hidden>{xs.slice(0, 3).map((x) => <i key={x.id} className={x.tile} />)}</u>
              <em className="mr" aria-hidden>{xs.length > fit && `+${xs.length - fit}`}</em>
            </div>
          );
        })}
      </div>
    </div>
  );
}

type Slot = { x: Item; from: number; to: number; lane: number; lanes: number };
/** Things at the same time stand side by side. */
export function lanesOf(xs: Item[]): Slot[] {
  const out: Slot[] = [];
  let group: Slot[] = [], end = -1;
  const flush = () => {
    const free: number[] = [];
    for (const g of group) { const k = free.findIndex((t) => t <= g.from), lane = k < 0 ? free.length : k; free[lane] = g.to; g.lane = lane; }
    for (const g of group) g.lanes = free.length;
    out.push(...group);
    group = [];
    end = -1;
  };
  for (const x of xs) {
    const slot = { x, from: x.min, to: Math.min(1440, Math.max(x.min + x.len, x.min + 30)), lane: 0, lanes: 1 };
    if (group.length && slot.from >= end) flush();
    group.push(slot);
    end = Math.max(end, slot.to);
  }
  flush();
  return out;
}

function Hours({ cal, days }: { cal: Cal; days: Day[] }) {
  const { today } = useApp(), edit = useEdit(), one = days.length === 1, scroller = useRef<HTMLDivElement>(null);
  const timed = days.map((d) => lanesOf(cal.things(d).filter((x) => !x.allDay))), untimed = days.map((d) => cal.things(d).filter((x) => x.allDay));
  const earliest = Math.min(...timed.flat().map((s) => Math.floor(s.from / 60)), 24), top = Math.min(6, earliest), start = one && earliest < 24 ? Math.min(earliest, Math.max(6, Math.min(9, earliest - 1))) : top;
  const first = days[0];
  useEffect(() => { if (scroller.current) scroller.current.scrollTop = Math.max(0, (Math.min(earliest, 10) - start) * HOUR - 20); }, [first, one, earliest, start]);
  return (
    <div className={`hw ${one ? "one" : ""}`} style={{ "--n": days.length } as React.CSSProperties}>
      <div className="hh"><span />{days.map((d) => <button key={d} type="button" className={d === today ? "t" : ""} aria-label={longDay(d)} onClick={() => cal.pick(d, "day")}><span>{dayName(d).slice(0, 3)}</span><b>{dayNo(d)}</b></button>)}</div>
      {untimed.some((xs) => xs.length) && <div className="ha"><span>Any time</span>{untimed.map((xs, i) => <div key={days[i]}>{xs.map((x) => <Chip key={x.id} x={x} />)}</div>)}</div>}
      <div className="hs" ref={scroller}>
        <div className="hg" style={{ height: (24 - start) * HOUR }}>
          <div className="hl2">{Array.from({ length: 24 - start }, (_, i) => <span key={i} style={{ top: i * HOUR }}>{clock((start + i) * 60).replace(":00", "")}</span>)}</div>
          {timed.map((slots, i) => (
            <div key={days[i]} className={`hc ${days[i] === today ? "t" : ""}`}>
              {slots.map(({ x, from, to, lane, lanes }) => (
                <button key={x.id} type="button" className={`ev ${x.tile} ${to - from < 50 ? "short" : ""} ${x.done ? "dn" : ""}`} onClick={edit(x)}
                  style={{ top: ((from - start * 60) / 60) * HOUR, height: ((to - from) / 60) * HOUR - 3, left: `${(lane / lanes) * 100}%`, width: `calc(${100 / lanes}% - 4px)` }}>
                  <Priv on={x.priv}>{x.title}</Priv><span>{x.at}</span>
                </button>
              ))}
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
        {xs.map((x) => <li key={x.id} className={x.done ? "done" : ""} onClick={edit(x)}><Tile x={x} size="sm" /><div className="txt"><button type="button" className="nm2"><Priv on={x.priv}>{x.title}</Priv></button><span>{x.at || (x.kind === "habit" || x.kind === "todo" ? "Any time" : "All day")}</span></div></li>)}
        {!xs.length && <li className="none">Nothing planned.</li>}
      </ul>
    </>
  );
}

export function CalendarPage({ hello }: { hello: React.ReactNode }) {
  const { p, today, open } = useApp(), [view, setView] = useState<View>("month"), [at, setAt] = useState<Day>(today), [show, setShow] = useState<Set<Shown>>(new Set(["event", "todo", "birthday"]));
  const cal: Cal = { view, at, things: (d) => thingsOn(p, d, today).filter((x) => show.has(x.kind as Shown)), pick: (d, v) => { setAt(d); if (v) setView(v); } };
  const move = (n: number) => { if (view !== "month") return setAt(addDays(at, n * (view === "week" ? 7 : 1))); const to = firstOfMonth(addMonths(firstOfMonth(at), n)); setAt(to === firstOfMonth(today) ? today : to); };
  const week = weekOf(at), a = week[0], b = week[6], soon = birthdays(p, today);
  const long = (s: string) => <>{s.slice(0, 3)}<i className="lng">{s.slice(3)}</i></>;
  return (
    <>
      <div className="top"><div className="hello">{hello}</div></div>
      <div className="calbar">
        <div className="c1">
          <h2 className="c-t">{view === "month" ? `${monthName(at)} ${yearOf(at)}` : view === "week" ? (monthName(a) === monthName(b) ? `${dayNo(a)} to ${dayMonth(b)}` : `${dayNo(a)} ${monthName(a).slice(0, 3)} to ${dayNo(b)} ${monthName(b).slice(0, 3)}`) : <>{long(dayName(at))}, {dayNo(at)} {long(monthName(at))}</>}</h2>
          <div className="arr"><button type="button" aria-label="Before" onClick={() => move(-1)}><Icon name="chevron-left" /></button><button type="button" className="tdy" onClick={() => setAt(today)}>Today</button><button type="button" aria-label="After" onClick={() => move(1)}><Icon name="chevron-right" /></button></div>
        </div>
        <div className="c2">
          <div className="vs" role="group" aria-label="View">{(["month", "week", "day"] as const).map((v) => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>{v[0].toUpperCase() + v.slice(1)}</button>)}</div>
          <div className="fl" role="group" aria-label="Show">{KINDS.map(([k, n, tone]) => <button key={k} type="button" className={tone} aria-pressed={show.has(k)} onClick={() => setShow((s) => { const next = new Set(s); if (!next.delete(k)) next.add(k); return next; })}><i />{n}</button>)}</div>
        </div>
      </div>
      <section className="glass calm">
        {view === "month" ? <Month cal={cal} /> : view === "day" ? <Hours cal={cal} days={[at]} /> : <><div className="wide"><Hours cal={cal} days={week} /></div><div className="thin">{week.map((d) => <section key={d} className={`wk ${d === today ? "t" : ""}`}><Agenda cal={cal} d={d} /></section>)}</div></>}
      </section>
      <div className="cside">
        <section className={`glass ${view === "month" ? "" : "no-thin"}`}><Agenda cal={cal} d={at} /><button type="button" className="new" onClick={() => open({ kind: "event", pre: { date: at } })}><Icon name="plus" weight={2.6} />New event</button></section>
        <section className="glass bd">
          <h3>Birthdays</h3>
          <ul className="plain">
            {soon.map((x) => <li key={x.event.id} onClick={() => open({ kind: "event", id: x.event.id })}><Tile x={x.event} size="sm" /><div className="txt"><b>{whose(x.event.title)}</b><span>{dayMonth(x.next)}</span></div><span className="when">{x.in ? `in ${many(x.in, "day")}` : "Today"}</span></li>)}
            {!soon.length && <li className="none"><button type="button" className="mini" onClick={() => open({ kind: "event", pre: { birthday: true } })}>Add a birthday</button></li>}
          </ul>
        </section>
      </div>
    </>
  );
}
export function calendarWords(app: Pick<ReturnType<typeof useApp>, "p" | "today">): [string, string] {
  const n = thingsOn(app.p, app.today, app.today).filter((x) => x.kind === "event").length;
  return ["Calendar", `${n ? many(n, "event") : "No events"} today.`];
}
