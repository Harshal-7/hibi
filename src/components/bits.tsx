import { use, type CSSProperties, type ReactNode } from "react";

import { DAY_NAMES, dayMonth, daysBetween, weekday, weekOf, yearOf, type Day } from "@/lib/day";
import { habitRun, habitState, type goalFacts, type Item } from "@/lib/planner/rules";
import type { Goal, Habit, Planner } from "@/lib/planner/types";

import { AppContext } from "./app-context";
import { Icon } from "./icon";

/** What blurs while private things are hidden. A screen reader then says "Private" in its place. */
export function Priv({ on = true, as: As = "b", className = "", children }: { on?: boolean; as?: "b" | "span" | "i" | "u" | "h2" | "p"; className?: string; children: ReactNode }) {
  const secret = on && !!use(AppContext)?.hidden;
  return <><As className={`${className}${on ? " priv" : ""}`.trim() || undefined} aria-hidden={secret || undefined}>{children}</As>{secret && <i className="sr">Private</i>}</>;
}

export function Tick({ on, label, onClick }: { on: boolean; label: string; onClick?: () => void }) {
  return (
    <button type="button" className="tick" role="checkbox" aria-checked={on} aria-label={label} onClick={onClick && ((e) => { e.stopPropagation(); onClick(); })}>
      <Icon name="check" weight={3.4} />
    </button>
  );
}

/** One step back and one on, with what is on show between them. An arrow that leads nowhere is off, but keeps the focus. */
export const Arrows = ({ names: [before, after], back, on, children }: { names: [string, string]; back: false | (() => void); on: false | (() => void); children?: ReactNode }) => (
  <>
    <button type="button" aria-label={before} aria-disabled={!back} onClick={back || undefined}><Icon name="chevron-left" /></button>
    {children}
    <button type="button" aria-label={after} aria-disabled={!on} onClick={on || undefined}><Icon name="chevron-right" /></button>
  </>
);
/** A number with less and more. */
export const Count = ({ names: [fewer, further], less, more, n, unit, met }: { names: [string, string]; less: false | (() => void); more: false | (() => void); n: number; unit: string; met?: boolean }) => (
  <div className="step">
    <button type="button" aria-label={fewer} aria-disabled={!less} onClick={less || undefined}><Icon name="minus" weight={2.8} /></button>
    <span className={met ? "met" : ""} aria-live="polite"><b>{n}</b><i>{unit}</i></span>
    <button type="button" aria-label={further} aria-disabled={!more} onClick={more || undefined}><Icon name="plus" weight={2.8} /></button>
  </div>
);

/** Its place among the others, with a step before and one after. */
export const Place = ({ at, of, set }: { at: number; of: number; set: (at: number) => void }) => (
  <div className="c-place"><h3 id="place">Its place</h3><div className="step" role="group" aria-labelledby="place"><Arrows names={["One place earlier", "One place later"]} back={at > 0 && (() => set(at - 1))} on={at < of - 1 && (() => set(at + 1))}><span aria-live="polite"><b>{at + 1}</b><i>{` of ${of}`}</i></span></Arrows></div></div>
);

/** This week of a habit, Monday to Sunday. The month on the Habits page looks the same. */
export function Dots({ p, h, today }: { p: Planner; h: Habit; today: Day }) {
  return (
    <div className={`dots ${h.tile}`} aria-hidden>
      {weekOf(today).map((d) => {
        const s = habitState(p, h, d, today);
        return <i key={d} className={s === "off" && h.pattern === "times" ? "" : s}>{s === "on" && <Icon name="check" weight={4} />}</i>;
      })}
    </div>
  );
}
export function Run({ p, h, today }: { p: Planner; h: Habit; today: Day }) {
  const n = habitRun(p, h, today);
  return <div className="run"><b>{n}</b><span>{`${h.pattern === "times" ? "week" : "day"}${n === 1 ? "" : "s"}`}</span></div>;
}
export const DayLetters = ({ today }: { today?: Day }) => DAY_NAMES.map((n, i) => <i key={n} className={today && weekday(today) === i ? "t" : ""}>{n[0]}</i>);

/** The days to a goal’s date, or how many of its steps are done. */
export function Left({ f: { days, done, total } }: { f: ReturnType<typeof goalFacts> }) {
  if (total > 0 && done === total) return <div className="big"><b>Done</b></div>;
  if (days == null) return total > 0 && <div className="big"><b>{`${done}/${total}`}</b><span>{total === 1 ? "step" : "steps"}</span></div>;
  const n = Math.abs(days);
  return <div className="big">{n ? <><b>{n}</b><span>{`${n === 1 ? "day" : "days"}${days < 0 ? " ago" : ""}`}</span></> : <b>Today</b>}</div>;
}
/** How far along: a road with a dot on it and a flag at the end. */
export const Way = ({ at }: { at: number }) => (
  <div className="way" style={{ "--at": at } as CSSProperties} aria-hidden><i /><u /><Icon name="flag" fill="currentColor" /></div>
);
export const lowerFirst = (s: string) => (/^[A-Z][a-z ]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
/** What an empty place says, and the first step out of it. `more` is a second, quieter line. */
export const Nothing = ({ text, more, step, onClick }: { text: string; more?: string; step?: string; onClick?: () => void }) => (
  <div className="nothing"><p>{more ? <><b>{text}</b>{more}</> : text}</p>{step && <button type="button" className="mini" onClick={onClick}>{step}</button>}</div>
);
/** What is on a day, as up to three dots. */
export const Few = ({ xs }: { xs: Pick<Item, "id" | "tile">[] }) => <u className="few" aria-hidden>{xs.slice(0, 3).map((x) => <i key={x.id} className={x.tile} />)}</u>;
/** When a goal is due. The year shows when that is more than a year away. */
export const goalWhen = ({ by }: Goal, today: Day) => (by ? `${dayMonth(by)}${Math.abs(daysBetween(today, by)) > 365 ? ` ${yearOf(by)}` : ""}` : "No date");
