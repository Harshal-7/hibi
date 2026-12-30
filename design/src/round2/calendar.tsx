
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";

import { addDays, addMonths, afterMidnight, clock, DAY_NAMES, dayMonth, dayName, dayNo, daysInMonth, firstOfMonth, longDay, many, mondayOf, monthName, monthText, shortClock, shortDate, weekday, weekOf, type Day } from "@/lib/day";
import { watchSize } from "@/lib/dom";
import { rupees } from "@/lib/planner/money";
import { birthdays, whose, type ItemKind } from "@/lib/planner/rules";
import type { Tone } from "@/lib/planner/types";

import { useApp, type View, type Words } from "@/components/app-context";
import { Arrows, Few, Nothing, Priv } from "@/components/bits";
import { LOOKS } from "@/components/composer-draft";
import { Icon, Tile } from "@/components/icon";

import { TileOf } from "./parts";
import { calendarOn, useRound, type Extra } from "./round";
import type { Round2 } from "./data";

const VIEWS = ["Month", "Week", "Day"] as const;
type Span = (typeof VIEWS)[number];
type Shown = Exclude<ItemKind, "close"> | "invite" | "work" | "bill";
/** What can be shown, one switch each. What is only read from Google has a hollow mark, here and on the days. */
const KINDS: [Shown, string, Tone][] = [["event", "My events", LOOKS.event.tile], ["invite", "Google Calendar", "blue"], ["work", "Work", "red"], ["todo", "To-dos", LOOKS.todo.tile], ["bill", "Bills", "orange"], ["birthday", "Birthdays", "pink"], ["habit", "Habits", LOOKS.habit.tile]];
const kindOf = (x: Extra): Shown => (x.more === "interview" || x.more === "follow" ? "work" : (x.more ?? (x.kind as Shown)));
/** The colour of a thing on a day. */
const paint = (x: Extra) => `${x.tile} ${x.more === "invite" ? "gc" : ""}`;
/** Heights in px, the same as in calendar.css: an hour, a line of text in it, and a name in the month with its gap. */
const HOUR = 54, LINE = 18, NAME = 27;
/** The day on show, what is on any day, and showing another one. */
type Cal = { at: Day; things(d: Day): Extra[]; pick(d: Day): void };

function useEdit() {
  const { open } = useApp(), { show, goTo } = useRound();
  return (x: Extra) => (e: React.MouseEvent) => {
    e.stopPropagation();
    if (x.more === "follow") return goTo("Work");
    if (x.more) return show({ is: x.more, id: x.ref });
    open({ kind: x.kind === "birthday" || x.kind === "close" ? "event" : x.kind, id: x.id });
  };
}
const timeOf = (x: Extra) => (x.more === "bill" ? x.meta : x.allDay ? (x.kind === "habit" || x.kind === "todo" || x.more === "follow" ? "Any time" : "All day") : x.kind === "event" ? `${x.at} to ${clock(x.min + x.len)}` : x.at);
/** What the pointer shows, unless it is hidden. */
const tip = (x: Extra, hidden: boolean) => (x.priv && hidden ? undefined : `${x.title}, ${timeOf(x)}`);

function Chip({ x }: { x: Extra }) {
  const edit = useEdit(), { hidden } = useApp();
  return <button type="button" className={`chip ${paint(x)} ${x.done ? "dn" : ""}`} title={tip(x, hidden)} onClick={edit(x)}><span className={x.priv ? "priv" : ""}>{x.more === "bill" && "₹ "}{x.title}</span></button>;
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
              <Few xs={xs.map((x) => ({ id: x.id, tile: paint(x) as Tone }))} />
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

type Slot = { x: Extra; from: number; to: number; lane: number; lanes: number };
/** Things at the same time stand side by side. */
function lanesOf(xs: Extra[]): Slot[] {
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

/** One day or a whole week, hour by hour. */
function Hours({ cal, from, count }: { cal: Cal; from: Day; count: 1 | 7 }) {
  const { today, minute, hidden, open } = useApp(), edit = useEdit(), box = useRef<HTMLDivElement>(null);
  const days = Array.from({ length: count }, (_, i) => addDays(from, i)), things = days.map(cal.things);
  const untimed = things.map((xs) => xs.filter((x) => x.allDay)), timed = things.map((xs) => lanesOf(xs.filter((x) => !x.allDay)));
  // A day runs to 4 am, so after midnight the clock is in the next column.
  const live = afterMidnight(minute) ? addDays(today, 1) : today, now = days.includes(live) ? minute : 1440;
  const first = Math.min(...timed.flat().map((s) => s.from), now), start = Math.min(6, Math.floor(first / 60)), y = (min: number) => (min / 60 - start) * HOUR;

  // Opens at the clock, or at the first thing of another day, with room above for the name of a long event.
  const aim = useEffectEvent(() => { const el = box.current!, min = now < 1440 ? now : first; el.scrollTop = y(min < 1440 ? min : 480) - Math.max(100, el.clientHeight / 4); });
  useEffect(() => aim(), [from, count]);

  const slot = (e: React.MouseEvent) => start * 60 + Math.floor((e.clientY - e.currentTarget.getBoundingClientRect().top) / (HOUR / 2)) * 30;
  /** Marks the half hour under the pointer (.hc::after). */
  const point = (e: React.MouseEvent<HTMLDivElement>) => { const el = e.currentTarget, min = slot(e); el.style.setProperty("--y", `${y(min)}px`); el.dataset.at = shortClock(min); };
  return (
    <div className={`hw ${count === 1 ? "one" : ""}`} style={{ "--n": count } as React.CSSProperties}>
      <Heads cal={cal} />
      {untimed.some((xs) => xs.length) && <div className="ha"><span>Any time</span>{untimed.map((xs, i) => <div key={days[i]}>{xs.map((x) => <Chip key={x.id} x={x} />)}</div>)}</div>}
      <div className="hs" ref={box}>
        <div className="hg" style={{ height: (24 - start) * HOUR }}>
          <div className="hl2">{Array.from({ length: 24 - start }, (_, i) => <span key={i} style={{ top: i * HOUR }}>{shortClock((start + i) * 60)}</span>)}</div>
          {timed.map((slots, i) => (
            <div key={days[i]} className={`hc ${days[i] === today ? "t" : ""}`} onMouseMove={point} onClick={(e) => open({ kind: "event", pre: { date: days[i], min: slot(e) } })}>
              {slots.map(({ x, from, to, lane, lanes }) => {
                const height = ((to - from) / 60) * HOUR - 3, lines = Math.max(1, Math.floor((height - 6) / LINE)), slim = count === 7 && lanes > 1;
                const when = count === 1 ? timeOf(x) : lines > 1 && !slim && shortClock(x.min);
                return (
                  <button key={x.id} type="button" className={`ev ${paint(x)} ${lines === 1 ? "short" : ""} ${slim ? "slim" : ""} ${x.done ? "dn" : ""}`} title={tip(x, hidden)} onClick={edit(x)}
                    style={{ "--l": lines, top: y(from), height, left: `${(lane / lanes) * 100}%`, width: `calc(${100 / lanes}% - ${slim ? 2 : 4}px)` } as React.CSSProperties}>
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
        {xs.map((x) => <li key={x.id} className={x.done ? "done" : ""}><TileOf x={x} size="sm" /><div className="txt"><button type="button" className="nm2 whole" onClick={edit(x)}><Priv on={x.priv}>{x.title}</Priv></button><span>{timeOf(x)}{x.more === "invite" && ", from Google"}</span></div></li>)}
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

/** One button instead of a row of seven. The calendar changes behind it while you switch. */
function Filters({ show, flip }: { show: Set<Shown>; flip: (k: Shown) => void }) {
  const { s, goTo } = useRound(), [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener("pointerdown", away);
    return () => removeEventListener("pointerdown", away);
  }, [open]);
  return (
    <div className="show" ref={box} onKeyDown={(e) => { if (e.key === "Escape" && open) { e.stopPropagation(); setOpen(false); button.current?.focus(); } }}>
      <button ref={button} type="button" className="show-b" aria-expanded={open} aria-controls="show-list" onClick={() => setOpen(!open)}><span className="dotted" aria-hidden>{KINDS.filter(([k]) => show.has(k)).map(([k, , tone]) => <i key={k} className={`${tone} ${k === "invite" ? "gc" : ""}`} />)}</span>Show<Icon name="chevron-down" weight={2.6} /></button>
      {open && <div id="show-list" className="show-l" role="group" aria-label="What the calendar shows">
        {KINDS.map(([k, name, tone]) => k === "invite" && !s.links.google.on
          ? <button key={k} type="button" className={`${tone} gc`} onClick={() => goTo("Settings", "connected")}><i /><span>{name}</span><u>Connect</u></button>
          : <button key={k} type="button" role="switch" aria-checked={show.has(k)} className={`${tone} ${k === "invite" ? "gc" : ""}`} onClick={() => flip(k)}><i /><span>{name}</span><i className="sw" /></button>)}
      </div>}
    </div>
  );
}

export function CalendarPage({ hello }: { hello: React.ReactNode }) {
  const { p, today, open, at, setAt: pick } = useApp(), { s } = useRound(), [view, setView] = useState<Span>("Month"), [show, setShow] = useState<Set<Shown>>(new Set(["event", "invite", "work", "todo", "bill", "birthday"]));
  const cal: Cal = { at, pick, things: (d) => calendarOn(p, s, d, today).filter((x) => show.has(kindOf(x))).map((x) => (x.more === "bill" ? { ...x, meta: rupees(s.bills.find((b) => b.id === x.ref)!.amount) } : x)) };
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
          <div className="vs" role="group" aria-label="View">{VIEWS.map((v) => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>{v}</button>)}</div>
          <Filters show={show} flip={flip} />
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
export function calendarWords(app: View, s: Round2): Words {
  const n = calendarOn(app.p, s, app.today, app.today).filter((x) => x.kind === "event" && x.more !== "follow" && x.more !== "bill").length;
  return ["Calendar", `${n ? many(n, "event") : "No events"} today.`];
}
