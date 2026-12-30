import { useState } from "react";

import { DAY_NAMES, dayNo, monthName } from "@/lib/day";
import { timesText } from "@/lib/planner/rules";
import type { Goal } from "@/lib/planner/types";

import { repeatOf, type Draft } from "../composer-draft";
import { Icon, Tile } from "../icon";
import type { TrayName } from "./tools";

/** The name of a button that only shows an icon. */
export const named = (name: string) => ({ "aria-label": name, title: name });

/** A value to pick. `quiet` ones say that nothing is set, or only help to set the others. */
export function Pill({ on, quiet, children, ...rest }: { on: boolean; quiet?: boolean } & React.ComponentProps<"button">) {
  return <button type="button" className={quiet ? "c-pill c-quiet" : "c-pill"} aria-pressed={on} {...rest}>{children}</button>;
}
/** A few values in one track. One of them is chosen. */
export const Modes = <T extends string>({ label, all, now, pick }: { label: string; all: [T, string][]; now: T; pick: (x: T) => void }) => (
  <div className="c-modes" role="group" aria-label={label}>{all.map(([x, name]) => <button key={x} type="button" aria-pressed={x === now} onClick={() => pick(x)}>{name}</button>)}</div>
);
/** Seven round buttons: weekdays to switch on and off, or how many `times` a week. */
export const Seven = ({ times, on, tap }: { times?: boolean; on: (i: number) => boolean; tap: (i: number) => void }) => (
  <div className="c-seven" role="group" aria-label={times ? "Times a week" : "Weekdays"}>{DAY_NAMES.map((n, i) => <button key={n} type="button" aria-pressed={on(i)} {...named(times ? timesText(i + 1) : n)} onClick={() => tap(i)}>{times ? i + 1 : n[0]}</button>)}</div>
);

/** − value +, where the value can also be typed. It is read while you type, so nothing jumps when you leave it. */
export function Stepper({ label, value, empty, read, step, numeric, disabled, priv }: { label: string; value: string; empty?: string; read: (text: string) => void; step: (up: boolean) => void; numeric?: boolean; disabled?: boolean; priv?: boolean }) {
  const [typed, setTyped] = useState<string | null>(null);
  const move = (up: boolean) => { setTyped(null); step(up); };
  return (
    <div className="c-step" role="group" aria-label={label}>
      <button type="button" {...named(`${label}, less`)} disabled={disabled} onClick={() => move(false)}><Icon name="minus" weight={2.6} /></button>
      <input type="text" className={priv ? "priv" : undefined} inputMode={numeric ? "numeric" : "text"} aria-label={label} autoComplete="off" placeholder={empty} disabled={disabled} value={typed ?? value} onFocus={(e) => e.target.select()} onBlur={() => setTyped(null)}
        onChange={(e) => { setTyped(e.target.value); read(e.target.value); }} onKeyDown={(e) => { if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); move(e.key === "ArrowUp"); } }} />
      <button type="button" {...named(`${label}, more`)} disabled={disabled} onClick={() => move(true)}><Icon name="plus" weight={2.6} /></button>
    </div>
  );
}

const Leaf = ({ children }: { children: React.ReactNode }) => <b className="c-leaf">{children}</b>;
/** A clock whose hands stand at the time. It has a colour once there is one. */
const Hands = ({ min }: { min: number | null }) => {
  const at = min ?? 240;
  return (
    <svg className="c-clock" data-on={min != null} viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 12V7.6" strokeWidth={2.3} style={{ rotate: `${at / 2}deg` }} />
      <path d="M12 12V5" strokeWidth={1.4} style={{ rotate: `${at * 6}deg` }} />
    </svg>
  );
};
const LETTER = { day: "D", week: "W", month: "M", year: "Y" };

/** What is drawn on a round button: its icon, or its value once it has one. */
export function Face({ tray, d, goal }: { tray: TrayName; d: Draft; goal?: Goal }) {
  switch (tray) {
    case "day": return d.kind === "event" || d.when === "date" ? <Leaf key={d.date}>{dayNo(d.date)}</Leaf> : <Icon name={d.when === "inbox" ? "inbox" : "hourglass"} />;
    case "by": return d.by ? <b key={d.by} className="c-word">{monthName(d.by).slice(0, 3)}</b> : <Icon name="calendar-days" />;
    case "time": return <Hands min={d.min} />;
    case "repeat": { const every = repeatOf(d, d.kind === "event" ? "event" : "todo"); return every ? <b key={every} className="c-word">{LETTER[every]}</b> : <Icon name="repeat" />; }
    case "often": return <b key={`${d.pattern}${d.on.length}${d.times}`} className="c-word">{d.pattern === "times" ? `${d.times}×` : d.on.length}</b>;
    case "count": return d.type === "yes" ? <Icon name="target" /> : <b key={d.target} className="c-word">{d.target}</b>;
    case "goal": return goal ? <Tile key={goal.id} x={goal} size="sm" /> : <Icon name="flag" />;
    case "steps": { const n = d.steps.filter((s) => s.t.trim()).length; return n ? <b key={n} className="c-word">{n}</b> : <Icon name="list-checks" />; }
    case "look": return null;
  }
}
