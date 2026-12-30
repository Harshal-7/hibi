import { useState } from "react";

import { clock, shortClock, shortLength } from "@/lib/day";
import { isSecond, noRepeat } from "@/lib/dom";
import { readLength, readTime } from "@/lib/planner/parse";
import { MARKS, MORE_MARKS, TONES, type Mark, type Planner, type Tone } from "@/lib/planner/types";

import { Priv } from "../bits";
import { markOf, nudgeTarget, repeatOf, REPEATS, toneOf, weekdaysOf } from "../composer-draft";
import { Icon, MarkIcon, Tile } from "../icon";
import { Modes, named, Pill, Seven, Stepper } from "./parts";
import { usualTimes, type TrayProps } from "./tools";

const TONE_NAMES: Record<Tone, string> = { teal: "Teal", blue: "Blue", violet: "Purple", pink: "Pink", red: "Red", orange: "Orange", slate: "Grey", night: "Navy" };
const REPEAT_NAMES = { "": "Once", day: "Every day", week: "Every week", month: "Every month", year: "Every year" };
const flip = (set: number[], n: number) => (set.includes(n) ? set.filter((x) => x !== n) : [...set, n]);

export const Tones = ({ tile, set }: { tile: Tone; set: (tile: Tone) => void }) => (
  <div className="c-tones" role="group" aria-label="Colour">{TONES.map((t) => <button key={t} type="button" className={t} aria-pressed={tile === t} {...named(TONE_NAMES[t])} onClick={() => set(t)}>{tile === t && <Icon name="check" weight={3.6} />}</button>)}</div>
);
/** The chosen icon is in view when they come up. */
const inSight = (row: HTMLElement | null) => row?.querySelector("[aria-pressed=true]")?.scrollIntoView({ block: "nearest", inline: "center" });
/** A colour and an icon to pick. `marks` are the icons there are. */
export function Looks({ tile, icon, set, marks = [...MARKS, ...MORE_MARKS] }: { tile: Tone; icon: Mark; set: (x: { tile?: Tone; icon?: Mark }) => void; marks?: readonly Mark[] }) {
  return (
    <>
      <Tones tile={tile} set={(tile) => set({ tile })} />
      <div ref={inSight} className="c-marks" role="group" aria-label="Icon">{marks.map((m) => <button key={m} type="button" aria-pressed={icon === m} {...named(m === "あ" ? "Hiragana a" : m.replace(/-/g, " "))} onClick={() => set({ icon: m })}><MarkIcon mark={m} /></button>)}</div>
    </>
  );
}
export const LookTray = ({ d, set }: TrayProps) => <Looks tile={toneOf(d)} icon={markOf(d)} set={set} marks={MARKS} />;

const DAWN = 300, DUSK = 1140, STEP = 30;
/** Drag the sun through the day, by half hours. It turns into the moon in the evening. */
function Sky({ min, set }: { min: number | null; set: (min: number) => void }) {
  const at = min ?? 720;
  return (
    <div className="c-sky" data-off={min == null} style={{ "--at": Math.min(1, Math.max(0, (at - DAWN) / (1440 - STEP - DAWN))) } as React.CSSProperties}>
      <input type="range" min={DAWN} max={1440 - STEP} step={STEP} value={at} aria-label="Time" aria-valuetext={min == null ? "No time" : clock(min)} onChange={(e) => set(+e.target.value)} onClick={(e) => { if (min == null) set(+e.currentTarget.value); }} />
      <i data-moon={at >= DUSK}><Icon name={at < DUSK ? "sun" : "moon-star"} fill="currentColor" /></i>
    </div>
  );
}
export function TimeTray({ d, set, p }: TrayProps & { p: Planner }) {
  const [usual] = useState(() => usualTimes(p)), none = d.kind === "event" ? "All day" : "Any time";
  return (
    <>
      <div className="c-row c-fill" role="group" aria-label="Usual times">
        <Pill quiet on={d.min == null} onClick={() => set({ min: null })}>{none}</Pill>
        {usual.map((min) => <Pill key={min} on={d.min === min} onClick={() => set({ min })}>{shortClock(min)}</Pill>)}
      </div>
      <Sky min={d.min} set={(min) => set({ min })} />
      <div className="c-row">
        <Stepper label={d.kind === "event" ? "Starts" : "Time"} value={d.min == null ? "" : clock(d.min)} empty="Exact time" read={(t) => { const min = readTime(t); if (min != null) set({ min }); }} step={(up) => set({ min: ((d.min ?? 720) + (up ? 15 : -15) + 1440) % 1440 })} />
        {d.kind === "event" && <Stepper label="How long" value={shortLength(d.len)} disabled={d.min == null} read={(t) => { const len = readLength(t); if (len != null) set({ len }); }} step={(up) => set({ len: Math.min(720, Math.max(15, d.len + (up ? 15 : -15))) })} />}
      </div>
    </>
  );
}

export function RepeatTray({ d, set }: TrayProps) {
  if (d.kind !== "event") return <div className="c-four" role="group" aria-label="Repeat">{REPEATS.todo.map((r) => <Pill key={r} on={repeatOf(d, "todo") === r} onClick={() => set({ repeat: r })}>{REPEAT_NAMES[r]}</Pill>)}</div>;
  const now = repeatOf(d, "event"), days = weekdaysOf(d);
  return (
    <>
      <Modes label="Repeat" all={REPEATS.event.map((r) => [r, REPEAT_NAMES[r]])} now={now} pick={(repeat) => repeat !== now && set({ repeat, weekdays: [] })} />
      {/* The first day tapped makes it weekly, the last one switched off ends that. */}
      <Seven on={(i) => now === "week" && days.includes(i)} tap={(i) => { const weekdays = now === "week" ? flip(days, i) : [i]; set(weekdays.length ? { repeat: "week", weekdays } : { repeat: "", weekdays: [] }); }} />
    </>
  );
}

/** The goal something belongs to. */
export function Goals({ p, now, pick }: { p: Planner; now: string | null; pick: (goalId: string | null) => void }) {
  const [find, setFind] = useState(""), [had] = useState(!!now), many = p.goals.length > 5, goals = p.goals.filter((g) => g.name.toLowerCase().includes(find.trim().toLowerCase()));
  return (
    <>
      {many && <input type="text" className="c-in" aria-label="Find a goal" placeholder={`Find one of ${p.goals.length} goals`} autoComplete="off" value={find} onChange={(e) => setFind(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (goals.length) pick(goals[0].id); } }} />}
      <div className="c-goals" role="group" aria-label="Goal">
        {!find && had && <button type="button" onClick={() => pick(null)}><i><Icon name="x" /></i><b>No goal</b></button>}
        {goals.map((g) => <button key={g.id} type="button" aria-pressed={now === g.id} onClick={() => pick(now === g.id ? null : g.id)}><Tile x={g} size="sm" /><Priv on={g.priv}>{g.name}</Priv>{now === g.id && <Icon name="check" weight={3} />}</button>)}
        {!goals.length && <p>No goal called “{find.trim()}”.</p>}
      </div>
    </>
  );
}
export const GoalTray = ({ d, set, p }: TrayProps & { p: Planner }) => <Goals p={p} now={d.goalId} pick={(goalId) => set({ goalId })} />;

const EVERY: [string, number[]][] = [["Every day", [0, 1, 2, 3, 4, 5, 6]], ["Weekdays", [0, 1, 2, 3, 4]], ["Weekends", [5, 6]]];
export function OftenTray({ d, set }: TrayProps) {
  const days = d.pattern === "days";
  return (
    <>
      <Modes label="How often" all={[["days", "On these days"], ["times", "Times a week"]]} now={d.pattern} pick={(pattern) => set({ pattern })} />
      {days ? <Seven on={(i) => d.on.includes(i)} tap={(i) => set({ on: flip(d.on, i) })} /> : <Seven times on={(i) => d.times === i + 1} tap={(i) => set({ times: i + 1 })} />}
      {days && <div className="c-row c-fill" role="group" aria-label="Groups of days">{EVERY.map(([name, on]) => <Pill quiet key={name} on={[...d.on].sort().join() === on.join()} onClick={() => set({ on })}>{name}</Pill>)}</div>}
    </>
  );
}

const UNITS = ["glasses", "pages", "km", "times"];
export function CountTray({ d, set }: TrayProps) {
  return (
    <>
      <Modes label="What counts" all={[["yes", "Done or not"], ["count", "A number"], ["mins", "Minutes"]]} now={d.type} pick={(type) => set({ type, ...(type === "mins" && d.target === 10 ? { target: 30 } : {}) })} />
      {d.type !== "yes" && (
        <div className="c-row">
          <Stepper numeric label={d.type === "mins" ? "Minutes" : "How many"} value={String(d.target)} read={(t) => { const n = Math.round(Number(t)); if (n >= 1 && n <= 1e6) set({ target: n }); }} step={(up) => set({ target: d.type === "mins" ? Math.max(5, d.target + (up ? 5 : -5)) : nudgeTarget(d.target, up) })} />
          {d.type === "count" && <input type="text" className="c-in" aria-label="Of what" placeholder="of what?" autoComplete="off" maxLength={16} value={d.unit} onChange={(e) => set({ unit: e.target.value })} />}
        </div>
      )}
      {d.type === "count" && <div className="c-row c-fill" role="group" aria-label="Common units">{UNITS.map((unit) => <Pill key={unit} on={d.unit === unit} onClick={() => set({ unit })}>{unit}</Pill>)}</div>}
    </>
  );
}

/** `write`: a tap opened it, so start in the first step if there is none yet. */
export function StepsTray({ d, set, write }: TrayProps & { write: boolean }) {
  const [focus, setFocus] = useState(write && !d.steps.some((s) => s.t.trim()) ? 0 : -1);
  const add = (after: number) => { set({ steps: [...d.steps.slice(0, after + 1), { t: "", k: false }, ...d.steps.slice(after + 1)] }); setFocus(after + 1); };
  const drop = (i: number) => { const steps = d.steps.filter((_, j) => j !== i); set({ steps: steps.length ? steps : [{ t: "", k: false }] }); setFocus(Math.max(0, i - 1)); };
  return (
    <ol className="c-steps">
      {d.steps.map((s, i) => (
        <li key={i}>
          <span data-on={s.k}>{s.k ? <Icon name="check" weight={3.6} /> : i + 1}</span>
          <input type="text" className={`c-in ${d.priv ? "priv" : ""}`} aria-label={`Step ${i + 1}`} placeholder={i ? "Next step" : "First step"} autoComplete="off" maxLength={120} enterKeyHint="next" value={s.t} ref={(el) => { if (el && i === focus) { el.focus(); setFocus(-1); } }} onChange={(e) => set({ steps: d.steps.map((x, j) => (j === i ? { ...x, t: e.target.value } : x)) })}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); add(i); } if (e.key === "Backspace" && !s.t && d.steps.length > 1) { e.preventDefault(); drop(i); } }} />
          <button type="button" {...named(`Delete step ${i + 1}`)} onKeyDown={noRepeat} onClick={(e) => { if (!isSecond(e)) drop(i); }}><Icon name="x" /></button>
        </li>
      ))}
      <li><button type="button" className="c-pill" onClick={() => add(d.steps.length - 1)}><Icon name="plus" weight={2.6} />Add a step</button></li>
    </ol>
  );
}
