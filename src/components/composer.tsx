"use client";

import { useState } from "react";

import { addDays, addMonths, clock, DAY_NAMES, dayMonth, dayNo, daysBetween, daysInMonth, firstOfMonth, lengthText, longDay, many, mondayOf, monthName, nearDay, weekday, yearOf, type Day } from "@/lib/day";
import { parseLine, readLength, readTime } from "@/lib/planner/parse";
import { MARKS, TONES, type Tone } from "@/lib/planner/types";

import { newId, useApp } from "./app-context";
import { changesOf, draftOf, findRow, LOOKS, markOf, nudgeTarget, REPEATS, restoreOf, storyOf, toneOf, type Draft, type FormKind, type Prefill } from "./composer-draft";
import { Icon, MarkIcon, Tile, type IconName } from "./icon";
import { Veil } from "./sheet";

const TONE_NAMES: Record<Tone, string> = { teal: "Teal", blue: "Blue", violet: "Purple", pink: "Pink", red: "Red", orange: "Orange", slate: "Grey", night: "Navy" };
const KIND_ICONS: Record<FormKind, IconName> = { todo: "list-checks", event: "calendar-days", habit: "repeat", goal: "flag" };
const REPEAT_NAMES = { "": "No", day: "Every day", week: "Every week", month: "Every month", year: "Every year" };
const flip = (set: number[], n: number) => (set.includes(n) ? set.filter((x) => x !== n) : [...set, n]);

function Opt({ on, children, ...rest }: { on: boolean } & React.ComponentProps<"button">) {
  return <button type="button" className="opt2" aria-pressed={on} {...rest}>{children}</button>;
}
function Line({ icon, label, children }: { icon: IconName; label: string; children: React.ReactNode }) {
  return <div className="ln" role="group" aria-label={label}><span className="lb"><Icon name={icon} />{label}</span><div className="ct">{children}</div></div>;
}
function Switch({ icon, label, sub, on, set }: { icon: IconName; label: string; sub: string; on: boolean; set: (on: boolean) => void }) {
  return <button type="button" className="ln swl" role="switch" aria-checked={on} onClick={() => set(!on)}><span className="lb"><Icon name={icon} /><span>{label}<small>{sub}</small></span></span><i className="sw" /></button>;
}
const Seven = ({ on, set }: { on: number[]; set: (on: number[]) => void }) => (
  <div className="svn">{DAY_NAMES.map((n, i) => <button key={n} type="button" aria-pressed={on.includes(i)} aria-label={n} onClick={() => set(flip(on, i))}>{n[0]}</button>)}</div>
);

/** − value +, where the value can also be typed. It is read while you type, so nothing jumps when you leave it. */
function Stepper({ label, value, read, step, wide }: { label: string; value: string; read: (text: string) => void; step: (up: boolean) => void; wide?: boolean }) {
  const [typed, setTyped] = useState<string | null>(null);
  const move = (up: boolean) => { setTyped(null); step(up); };
  return (
    <div className="stp">
      <button type="button" aria-label={`${label}, less`} onClick={() => move(false)}><Icon name="minus" weight={2.8} /></button>
      <input type="text" className={wide ? "tm" : ""} inputMode={wide ? "text" : "numeric"} aria-label={label} value={typed ?? value} onFocus={(e) => e.target.select()} onBlur={() => setTyped(null)}
        onChange={(e) => { setTyped(e.target.value); read(e.target.value); }} onKeyDown={(e) => { if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); move(e.key === "ArrowUp"); } }} />
      <button type="button" aria-label={`${label}, more`} onClick={() => move(true)}><Icon name="plus" weight={2.8} /></button>
    </div>
  );
}

function MiniMonth({ value, today, pick }: { value: Day | null; today: Day; pick: (d: Day) => void }) {
  const [first, setFirst] = useState(firstOfMonth(value ?? today)), start = mondayOf(first), rows = Math.ceil((weekday(first) + daysInMonth(first)) / 7);
  return (
    <div className="mc">
      <div className="mc-h">
        <button type="button" aria-label="Month before" onClick={() => setFirst(addMonths(first, -1))}><Icon name="chevron-left" /></button>
        <b>{monthName(first)} {yearOf(first)}</b>
        <button type="button" aria-label="Next month" onClick={() => setFirst(addMonths(first, 1))}><Icon name="chevron-right" /></button>
      </div>
      <div className="mc-g">
        {DAY_NAMES.map((n) => <span key={n} aria-hidden>{n[0]}</span>)}
        {Array.from({ length: rows * 7 }, (_, i) => addDays(start, i)).map((d) => (d.slice(0, 7) !== first.slice(0, 7) ? <i key={d} /> : <button key={d} type="button" className={d === today ? "t" : ""} aria-pressed={d === value} aria-label={longDay(d)} onClick={() => pick(d)}>{dayNo(d)}</button>))}
      </div>
    </div>
  );
}

/** The one form where things are added and changed. */
export function Composer({ kind, id, pre, onClose }: { kind: FormKind; id?: string; pre?: Prefill; onClose: () => void }) {
  const app = useApp(), { p, today } = app;
  const [old] = useState(() => (id ? findRow(p, kind, id) : null)), [d, setDraft] = useState<Draft>(() => draftOf(kind, today, old, pre));
  const [looking, setLooking] = useState(false), [calendar, setCalendar] = useState(false), [error, setError] = useState(""), [focusStep, setFocusStep] = useState(-1);
  const [quietly] = useState(() => !!old && matchMedia("(pointer: coarse)").matches); // changing something on a phone shouldn't throw the keyboard up
  const set = (x: Partial<Draft>) => { setDraft((was) => ({ ...was, ...x })); setError(""); };
  const setDate = (date: Day) => { set({ date, when: "date", ...(d.repeat === "week" ? {} : { weekdays: [weekday(date)] }) }); setCalendar(false); };
  const setStep = (i: number, t: string) => set({ steps: d.steps.map((s, j) => (j === i ? { ...s, t } : s)) });
  const addStep = (after: number) => { set({ steps: [...d.steps.slice(0, after + 1), { t: "", k: false }, ...d.steps.slice(after + 1)] }); setFocusStep(after + 1); };
  const dropStep = (i: number) => { const steps = d.steps.filter((_, j) => j !== i); set({ steps: steps.length ? steps : [{ t: "", k: false }] }); setFocusStep(Math.max(0, i - 1)); };

  // "gym friday 6:30pm" typed as a name: offer to set the day and time from it.
  const typed = !old && (d.kind === "todo" || d.kind === "event") ? parseLine(d.title, today) : null;
  const offer = typed?.title && (typed.date || typed.min != null) ? [nearDay(typed.date ?? d.date, today), typed.min != null && clock(typed.min)].filter(Boolean).join(", ") : null;

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const changes = changesOf(d, p, today, old, newId());
    if ("error" in changes) return setError(changes.error);
    app.change(changes);
    app.toast(old ? "Saved" : `Added: ${d.title.trim()}`);
    onClose();
  };
  const remove = () => {
    if (!old) return;
    const undo = restoreOf(p, old);
    app.change([{ do: "remove", kind: old.kind, id: old.row.id }]);
    app.toast(`Deleted: ${"title" in old.row ? old.row.title : old.row.name}`, undo);
    onClose();
  };

  const isDate = d.when === "date" || d.kind === "event", tomorrow = addDays(today, 1), other = isDate && d.date !== today && d.date !== tomorrow;
  const dayRow = (
    <>
      <div className="ops">
        <Opt on={isDate && d.date === today && !calendar} onClick={() => setDate(today)}>Today</Opt>
        <Opt on={isDate && d.date === tomorrow && !calendar} onClick={() => setDate(tomorrow)}>Tomorrow</Opt>
        <Opt on={calendar || other} aria-expanded={calendar} onClick={() => { setCalendar(!calendar); set({ when: "date" }); }}>{other ? nearDay(d.date, today) : "Pick a day"}</Opt>
        {d.kind === "todo" && (["inbox", "someday"] as const).map((k) => <Opt key={k} on={d.when === k} onClick={() => { set({ when: k }); setCalendar(false); }}>{k === "inbox" ? "Inbox" : "Someday"}</Opt>)}
      </div>
      {calendar && <MiniMonth value={d.date} today={today} pick={setDate} />}
    </>
  );
  const timeRow = (none: string) => (
    <div className="ops">
      <Opt on={d.min == null} onClick={() => set({ min: null })}>{none}</Opt>
      {d.min == null ? <Opt on={false} onClick={() => set({ min: 540 })}>Set a time</Opt>
        : <Stepper wide label="Time" value={clock(d.min)} read={(t) => { const min = readTime(t); if (min != null) set({ min }); }} step={(up) => set({ min: ((d.min ?? 0) + (up ? 15 : -15) + 1440) % 1440 })} />}
    </div>
  );
  const repeatRow = (which: "todo" | "event") => (
    <Line icon="repeat" label="Repeat">
      <div className="ops">{REPEATS[which].map((r) => <Opt key={r} on={(REPEATS[which].includes(d.repeat) ? d.repeat : "") === r} onClick={() => set({ repeat: r })}>{REPEAT_NAMES[r]}</Opt>)}</div>
      {which === "event" && d.repeat === "week" && <Seven on={d.weekdays} set={(weekdays) => set({ weekdays })} />}
    </Line>
  );
  const goalRow = p.goals.length > 0 && (
    <Line icon="flag" label="Goal"><div className="ops"><Opt on={!d.goalId} onClick={() => set({ goalId: null })}>None</Opt>{p.goals.map((g) => <Opt key={g.id} on={d.goalId === g.id} onClick={() => set({ goalId: g.id })}><span className={g.priv ? "priv" : ""}>{g.name}</span></Opt>)}</div></Line>
  );

  return (
    <Veil onClose={onClose}>
      <form className={`sheet cmp ${toneOf(d)}`} role="dialog" aria-modal aria-label={`${old ? "Change" : "Add"} ${LOOKS[d.kind].name.toLowerCase()}`} tabIndex={-1} noValidate onSubmit={save}>
        <header className="ch">
          {old ? <h2>Change {LOOKS[d.kind].name.toLowerCase()}</h2>
            : <div className="kd" role="group" aria-label="What to add">{(Object.keys(LOOKS) as FormKind[]).map((k) => <button key={k} type="button" aria-pressed={d.kind === k} onClick={() => { set({ kind: k }); setCalendar(false); }}><Icon name={KIND_ICONS[k]} /><span>{LOOKS[k].name}</span></button>)}</div>}
          <button type="button" className="cx" aria-label="Close" onClick={onClose}><Icon name="x" /></button>
        </header>
        <div className="cb">
          <div className="hero">
            <button type="button" className="tb" aria-label="Icon and colour" aria-expanded={looking} onClick={() => setLooking(!looking)}><Tile x={{ tile: toneOf(d), icon: markOf(d) }} size="lg" /><span className="pn"><Icon name="pencil" /></span></button>
            <div className="ht">
              <textarea rows={1} className="tt" data-first={quietly ? undefined : ""} aria-label="Name" autoComplete="off" maxLength={120} placeholder={d.kind === "event" && d.birthday ? "Whose birthday?" : LOOKS[d.kind].ask} value={d.title} enterKeyHint="done"
                onChange={(e) => set({ title: e.target.value.replace(/\n/g, " ") })} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} />
              <p className="story">{storyOf(d, today)}</p>
            </div>
          </div>
          {offer && <button type="button" className="sug" onClick={() => { set({ title: typed!.title, min: typed!.min ?? d.min, when: "date", ...(typed!.date ? { date: typed!.date, weekdays: [weekday(typed!.date)] } : {}) }); setCalendar(false); }}><Icon name="sparkles" /><span>Set to <b>{offer}</b>?</span><u>Yes</u></button>}
          {looking && (
            <div className="lk2">
              <div className="tns">{TONES.map((t) => <button key={t} type="button" className={t} aria-pressed={toneOf(d) === t} aria-label={TONE_NAMES[t]} onClick={() => set({ tile: t })}>{toneOf(d) === t && <Icon name="check" weight={3.6} />}</button>)}</div>
              <div className="mks">{MARKS.map((m) => <button key={m} type="button" aria-pressed={markOf(d) === m} aria-label={m === "あ" ? "Hiragana a" : m.replace(/-/g, " ")} onClick={() => set({ icon: m })}><MarkIcon mark={m} /></button>)}</div>
            </div>
          )}
          <div className="lns">
            {d.kind === "todo" && <>
              <Line icon="calendar-days" label="When">{dayRow}</Line>
              {d.when === "date" && <><Line icon="clock" label="Time">{timeRow("Any time")}</Line>{repeatRow("todo")}</>}
              {goalRow}
              {d.when === "date" && <Switch icon="sparkles" label="Main thing" sub="Sits at the top of that day" on={d.main} set={(main) => set({ main })} />}
            </>}
            {d.kind === "event" && <>
              <Line icon="calendar-days" label="Day">{dayRow}</Line>
              {!d.birthday && <>
                <Line icon="clock" label="Starts">{timeRow("All day")}</Line>
                {d.min != null && <Line icon="hourglass" label="How long"><div className="ops"><Stepper wide label="How long" value={lengthText(d.len)} read={(t) => { const len = readLength(t); if (len != null) set({ len }); }} step={(up) => set({ len: Math.min(720, Math.max(15, d.len + (up ? 15 : -15))) })} /><span className="hint">Ends {clock((d.min + d.len) % 1440)}</span></div></Line>}
                {repeatRow("event")}
                {goalRow}
              </>}
              <Switch icon="cake" label="Birthday" sub="Every year, with a heads-up a week before" on={d.birthday} set={(birthday) => set({ birthday })} />
            </>}
            {d.kind === "habit" && <>
              <Line icon="calendar-days" label="How often">
                <div className="ops"><Opt on={d.pattern === "days"} onClick={() => set({ pattern: "days" })}>On these days</Opt><Opt on={d.pattern === "times"} onClick={() => set({ pattern: "times" })}>Times a week</Opt></div>
                {d.pattern === "days" ? <Seven on={d.on} set={(on) => set({ on })} /> : <div className="svn">{[1, 2, 3, 4, 5, 6, 7].map((n) => <button key={n} type="button" aria-pressed={d.times === n} aria-label={`${n} times a week`} onClick={() => set({ times: n })}>{n}</button>)}</div>}
              </Line>
              <Line icon="target" label="Count">
                <div className="ops">{([["yes", "Done or not"], ["count", "A number"], ["mins", "Minutes"]] as const).map(([k, n]) => <Opt key={k} on={d.type === k} onClick={() => set({ type: k, ...(k === "mins" && d.target === 10 ? { target: 30 } : {}) })}>{n}</Opt>)}</div>
                {d.type !== "yes" && (
                  <div className="ops">
                    <Stepper label="Target" value={String(d.target)} read={(t) => { const n = Math.round(Number(t)); if (n >= 1 && n <= 1e6) set({ target: n }); }} step={(up) => set({ target: nudgeTarget(d.target, up) })} />
                    {d.type === "mins" ? <span className="hint">minutes</span> : <input type="text" className="unit" aria-label="Of what" placeholder="pages, glasses, km" maxLength={16} value={d.unit} onChange={(e) => set({ unit: e.target.value })} />}
                  </div>
                )}
              </Line>
              <Line icon="clock" label="Time">{timeRow("Any time")}</Line>
              {goalRow}
            </>}
            {d.kind === "goal" && <>
              <Line icon="calendar-days" label="By">
                <div className="ops">
                  <Opt on={!d.by && !calendar} onClick={() => { set({ by: null }); setCalendar(false); }}>No date</Opt>
                  <Opt on={calendar || !!d.by} aria-expanded={calendar} onClick={() => setCalendar(!calendar)}>{d.by ? `${dayMonth(d.by)} ${yearOf(d.by)}` : "Pick a day"}</Opt>
                  {d.by && <span className="hint">{d.by > today ? `${many(daysBetween(today, d.by), "day")} from today` : d.by === today ? "That’s today" : "Already past"}</span>}
                </div>
                {calendar && <MiniMonth value={d.by} today={today} pick={(by) => { set({ by }); setCalendar(false); }} />}
              </Line>
              <Line icon="list-checks" label="Steps">
                <ol className="stl">
                  {d.steps.map((s, i) => (
                    <li key={i}>
                      <span className={s.k ? "on" : ""}>{s.k ? <Icon name="check" weight={3.6} /> : i + 1}</span>
                      <input type="text" aria-label={`Step ${i + 1}`} placeholder={i ? "Next step" : "First step"} maxLength={120} value={s.t} ref={(el) => { if (el && i === focusStep) { el.focus(); setFocusStep(-1); } }} onChange={(e) => setStep(i, e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); addStep(i); } if (e.key === "Backspace" && !s.t && d.steps.length > 1) { e.preventDefault(); dropStep(i); } }} />
                      <button type="button" aria-label={`Remove step ${i + 1}`} onClick={() => dropStep(i)}><Icon name="x" /></button>
                    </li>
                  ))}
                </ol>
                <button type="button" className="opt2 addst" onClick={() => addStep(d.steps.length - 1)}><Icon name="plus" weight={2.6} />Add a step</button>
              </Line>
              <Switch icon="eye-off" label="Private" sub="Blurs, with all that’s linked, when you hide private things" on={d.priv} set={(priv) => set({ priv })} />
            </>}
          </div>
        </div>
        <footer className="cf">
          <p className="err" role="alert">{error}</p>
          {old && <button type="button" className="del2" onClick={remove}><Icon name="trash-2" />Delete</button>}
          <button type="submit" className="go2">{old ? "Save" : `Add ${LOOKS[d.kind].name.toLowerCase()}`}</button>
        </footer>
      </form>
    </Veil>
  );
}
