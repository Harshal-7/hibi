import type { ReactNode } from "react";

import { DAY_NAMES, weekday, weekOf, type Day } from "@/lib/day";
import { habitRun, habitState } from "@/lib/planner/rules";
import type { Habit, Planner } from "@/lib/planner/types";

import { Icon } from "./icon";

export const Priv = ({ on, children }: { on: boolean; children: ReactNode }) => <b className={on ? "priv" : undefined}>{children}</b>;

export function Tick({ on, label, onClick }: { on: boolean; label: string; onClick?: () => void }) {
  return (
    <button type="button" className="tick" role="checkbox" aria-checked={on} aria-label={label} onClick={onClick && ((e) => { e.stopPropagation(); onClick(); })}>
      <Icon name="check" weight={3.4} />
    </button>
  );
}

const DOT = { on: "on", now: "now", free: "free", miss: "", next: "" } as const;
/** This week of a habit, Monday to Sunday. */
export function Dots({ p, h, today }: { p: Planner; h: Habit; today: Day }) {
  return (
    <div className={`dots ${h.tile}`} aria-hidden>
      {weekOf(today).map((d) => {
        const s = habitState(p, h, d, today);
        return <i key={d} className={s === "off" ? (h.pattern === "times" ? "" : "x") : DOT[s]}>{s === "on" && <Icon name="check" weight={4} />}</i>;
      })}
    </div>
  );
}
export function Run({ p, h, today }: { p: Planner; h: Habit; today: Day }) {
  const n = habitRun(p, h, today);
  return <div className="run"><b>{n}</b><span>{`${h.pattern === "times" ? "week" : "day"}${n === 1 ? "" : "s"}`}</span></div>;
}
export const DayLetters = ({ today }: { today?: Day }) => DAY_NAMES.map((n, i) => <i key={n} className={today && weekday(today) === i ? "t" : ""}>{n[0]}</i>);

/** How far along: a road with a dot on it and a flag at the end. */
export const Way = ({ at }: { at: number }) => (
  <div className="way" aria-hidden><i style={{ width: `${at * 100}%` }} /><u style={{ left: `${at * 100}%` }} /><Icon name="flag" fill="currentColor" /></div>
);
export const lowerFirst = (s: string) => (/^[A-Z][a-z ]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
