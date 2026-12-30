"use client";

import { useState } from "react";

import { daysBetween, many, type Day } from "@/lib/day";
import { isSecond, leaveLine, smooth } from "@/lib/dom";
import { reordered } from "@/lib/planner/changes";
import { capital } from "@/lib/planner/parse";
import { agoText, COMMON, didOn, dueRares, everyText, exactText, lookFor, nextRare, rareBack, rareFacts, rareToday, readEvery, roughly, thirst, type RareFacts } from "@/lib/planner/rares";
import type { Change, Planner } from "@/lib/planner/types";

import { newId, useApp, type View, type Words } from "./app-context";
import { lowerFirst, Place } from "./bits";
import { Modes, Pill, Stepper } from "./composer/parts";
import { PastMonth } from "./composer/past-month";
import { Thing } from "./composer/thing";
import { Icon, MarkIcon } from "./icon";
import { Closer } from "./last-time-look";
import { Potted } from "./last-time-plants";

const inDays = (n: number) => (n === 1 ? "tomorrow" : `in ${many(n, "day")}`);
/** It names what it is time for, or what comes next. */
export function lastTimeWords({ p, today }: View): Words {
  const due = dueRares(p, today).map((f) => f.rare.name), next = nextRare(p, today), rest = due.length - 2;
  return ["When did I last…", due.length ? `It’s about time: ${due.slice(0, 2).map(lowerFirst).join(rest > 0 ? ", " : " and ")}${rest > 0 ? ` and ${rest} more` : ""}.` : next ? `Nothing needs you now. Next: ${lowerFirst(next.rare.name)}, ${inDays(next.in)}.` : p.rares.length ? "Do a thing twice, and Hibi knows how often." : "Pick something you do once in a while. Its plant gets thirsty when it’s time again."];
}

const RHYTHMS = [7, 14, 30, 90, 180, 365], WHO: ["learn" | "set", string][] = [["learn", "Hibi learns it"], ["set", "I set it"]];
/** The first places are kept for the common things, so each of them grows into the plant it showed. */
const placeAfter = (p: Planner) => Math.max(COMMON.length - 1, ...p.rares.map((r) => r.sort)) + 1;
/** Adds a thing, or changes one. A name is enough: its look comes from a word in it, and its rhythm from the days it was done. */
function RareForm({ old, place, onClose, onDone = onClose }: { old?: RareFacts; place?: number; onClose: () => void; onDone?: () => void }) {
  const app = useApp(), { p, today } = app, [name, setName] = useState(old?.rare.name ?? (place == null ? "" : COMMON[place])), [picked, setPicked] = useState<Partial<ReturnType<typeof lookFor>>>(old ? { tile: old.rare.tile, icon: old.rare.icon } : {});
  const [every, setEvery] = useState(old?.rare.every ?? null), [last, setLast] = useState<Day | null>(null), [far, setFar] = useState(false), [error, setError] = useState("");
  const all = p.rares, was = all.findIndex((r) => r.id === old?.rare.id), [at, setAt] = useState(was);
  const look = { ...lookFor(name), ...picked }, days = roughly(today), known = days.some(([, d]) => d === last);
  const save = () => {
    const title = name.trim(), id = old?.rare.id ?? newId();
    if (!title) return setError("Give it a name first.");
    const row = { id, ...look, name: title, every, sort: old?.rare.sort ?? place ?? placeAfter(p), plant: old?.rare.plant ?? null }, changes: Change[] = [{ do: "rare", row }, ...(last ? [didOn(row, last)] : [])];
    // Each keeps its own plant wherever it stands.
    if (at !== was) changes.push(...reordered(all.map((r) => (r.id === id ? row : r)).map((r) => ({ ...r, plant: r.plant ?? r.sort })), id, at).map((x): Change => ({ do: "rare", row: x })));
    app.toast(old ? "Saved" : `Added: ${title}`);
    onDone();
    if (old) return app.change(changes);
    app.tick(id, changes);
    // It may stand further down the shelf.
    setTimeout(() => { const plant = document.querySelector<HTMLElement>(`[data-id="${id}"] .r-see`); plant?.scrollIntoView({ block: "nearest", behavior: smooth() }); plant?.focus({ preventScroll: true, focusVisible: false }); });
  };
  const remove = old && (() => {
    app.change([{ do: "remove", kind: "rare", id: old.rare.id }]);
    app.toast(`Deleted: ${old.rare.name}`, rareBack(old));
    onDone();
  });
  return (
    <Thing word="thing" look={look} setLook={(x) => setPicked({ ...picked, ...x })} name={name} setName={(n) => { setName(n); setError(""); }} ask="What do you do once in a while?" error={error} save={save} remove={remove} onClose={onClose}
      says={`${last ? `${agoText(daysBetween(last, today))}. ` : ""}${every ? capital(everyText(every)) : "Hibi learns how often"}.`}>
      {far ? <PastMonth days={last ? [last] : []} today={today} tap={(d) => { setLast(d); setFar(false); }} /> : <>
        {!old && <><h3>When was the last time?</h3><div className="r-pills" role="group" aria-label="The last time">
          <Pill quiet on={!last} onClick={() => setLast(null)}>I don’t know</Pill>
          {days.map(([says, d]) => <Pill key={d} on={last === d} onClick={() => setLast(d)}>{says}</Pill>)}
          <Pill on={!!last && !known} onClick={() => setFar(true)}>Another day</Pill>
        </div></>}
        <h3>How often?</h3>
        <Modes label="How often" all={WHO} now={every ? "set" : "learn"} pick={(x) => setEvery(x === "set" ? (every ?? 30) : null)} />
        {every && <>
          <div className="r-pills" role="group" aria-label="Often used">{RHYTHMS.map((n) => <Pill key={n} on={every === n} onClick={() => setEvery(n)}>{exactText(n)}</Pill>)}</div>
          <Stepper label="Days between" value={many(every, "day")} read={(t) => { const n = readEvery(t); if (n) setEvery(n); }} step={(up) => setEvery(Math.min(3650, Math.max(1, every + (up ? 1 : -1))))} />
        </>}
        {old && all.length > 1 && <Place at={at} of={all.length} set={setAt} />}
      </>}
    </Thing>
  );
}
/** The form for a new one. Plus in the bars opens it too. */
export const LastTimeAdd = ({ onClose }: { onClose: () => void }) => <RareForm onClose={onClose} />;

/** One thing on the shelf. A tap on the plant is a closer look. The bubble says it is thirsty, and one tap on it says: did it today. */
function Spot({ f, look }: { f: RareFacts; look: () => void }) {
  const app = useApp(), { rare, ago, due } = f, done = ago === 0;
  const water = (e: React.MouseEvent) => {
    if (isSecond(e)) return;
    app.tick(rare.id, [didOn(rare, app.today, !done)]);
    app.toast(`${done ? "Not done today" : "Done today"}: ${rare.name}`, [didOn(rare, app.today, done)]);
  };
  return (
    <li data-id={rare.id} className={`${due ? "due" : ""} ${app.just === rare.id && !done ? "grown" : ""}`} style={{ "--dry": thirst(f.age) } as React.CSSProperties}>
      <button type="button" className="r-see" aria-haspopup="dialog" onClick={look}><Potted {...f} /><b>{rare.name}</b><span>{agoText(ago)}{due && <i className="sr">, about time</i>}</span></button>
      {app.just === rare.id && done && <span className="rain" aria-hidden><i /><i /><i /><i /><i /></span>}
      <button type="button" className="r-did" role="checkbox" aria-checked={done} aria-label={`${rare.name}, done today`} title={done ? "Done today" : "Did it today"} onClick={water}>
        <svg viewBox="-20 -19 40 42" aria-hidden><path d="M16.500 0a16.500 16.5 0 1 0-10.4 15.3L14 20.5L11.800 11.5A16.500 16.5 0 0 0 16.5 0Z" />{done ? <path className="yes" d="M-6.5 .5L-2 5L7-5" /> : <path className="drop" d="M0-9.5C4.500-4 7.2-.6 7.2 3A7.200 7.2 0 0 1-7.2 3C-7.2-.6-4.5-4 0-9.5Z" />}</svg>
      </button>
    </li>
  );
}
/** What a common thing would look like on the shelf, or an empty pot for anything else. */
function Free({ name, place, onClick }: { name: string; place?: number; onClick: () => void }) {
  return (
    <li>
      <button type="button" className="r-see" aria-haspopup="dialog" onClick={onClick}>
        {place != null ? <Potted ghost rare={{ ...lookFor(name), sort: place }} days={[]} every={null} age={null} /> : <span className="potted bare" aria-hidden><svg viewBox="-64 -92 128 146"><path d="M-23 5H23L18.500 43Q17.500 48.5 12 48.5H-12Q-17.5 48.5-18.5 43ZM-23.5-4H23.500A4.500 4.5 0 0 1 23.5 5H-23.5A4.500 4.5 0 0 1-23.5-4Z" /></svg><Icon name="plus" weight={2.8} /></span>}
        <b>{name}</b>
      </button>
    </li>
  );
}

type Open = { is: "add"; place?: number } | { is: "look" | "change"; id: string };
export function LastTimePage({ hello }: { hello: React.ReactNode }) {
  const { p, today } = useApp(), [open, setOpen] = useState<Open | null>(null), close = () => setOpen(null), [first, setFirst] = useState(!p.rares.length);
  const things = p.rares.map((r) => rareFacts(p, r, today)), f = open && open.is !== "add" ? things.find((x) => x.rare.id === open.id) : undefined;
  // What to start with stays for the rest of the visit, so a few can be picked one after another. Each one turns real in its place.
  if (!first && !things.length) setFirst(true);
  const free = first ? COMMON.flatMap((name, place) => (things.some(({ rare }) => rare.sort === place || rare.name.toLowerCase() === name.toLowerCase()) ? [] : [{ name, place }])) : [], n = things.length + free.length + 1;
  const places = [
    ...things.map((x) => [x.rare.sort, <Spot key={x.rare.id} f={x} look={() => setOpen({ is: "look", id: x.rare.id })} />] as const),
    ...free.map(({ name, place }) => [place, <Free key={name} name={name} place={place} onClick={() => setOpen({ is: "add", place })} />] as const),
  ].sort((a, b) => a[0] - b[0]);
  return (
    <>
      <div className="top"><div className="hello">{hello}</div></div>
      <section className="panel glass low" style={{ "--n": n, "--n2": Math.ceil(n / 2), "--n3": Math.ceil(n / 3) } as React.CSSProperties}>
        <div className="p-body">
          <ul className="shelf">
            {places.map(([, spot]) => spot)}
            <Free name={free.length ? "Something else" : "Add a thing"} onClick={() => setOpen({ is: "add" })} />
          </ul>
        </div>
      </section>
      {f && <Closer f={f} away={open?.is === "change"} change={() => setOpen({ is: "change", id: f.rare.id })} onClose={close} />}
      {f && open?.is === "change" && <RareForm old={f} onClose={() => setOpen({ is: "look", id: f.rare.id })} onDone={close} />}
      {open?.is === "add" && <RareForm place={open.place} onClose={close} />}
    </>
  );
}

/** The small picture on More: the thirstiest stand first. */
export function LastTimeTile() {
  const { p, today } = useApp(), all = p.rares.map((r) => rareFacts(p, r, today)).sort((a, b) => (b.age ?? 0) - (a.age ?? 0));
  const waiting = COMMON.slice(0, 5).map((name, sort) => ({ rare: { id: name, ...lookFor(name), sort }, days: [], every: null, age: null, ghost: true }));
  return <span className="sill">{(all.length ? all.slice(0, 6) : waiting).map((f) => <Potted key={f.rare.id} {...f} />)}</span>;
}
/** What there is to say about it in a few words, under its name on More. */
export function lastTimeFact({ p, today }: View): string {
  const due = dueRares(p, today).length, next = nextRare(p, today);
  return due ? `${due} ${due === 1 ? "is" : "are"} thirsty` : next ? `Next: ${inDays(next.in)}` : p.rares.length ? many(p.rares.length, "thing") : "Nothing here yet";
}

/** On Today, once: something whose time went by yesterday. */
export function LastTimeToday() {
  const app = useApp(), { p, date, today } = app, f = date === today ? rareToday(p, today) : null;
  if (!f) return null;
  const { rare, ago } = f;
  const did = (e: React.MouseEvent) => {
    leaveLine(e);
    app.change([didOn(rare, today)]);
    app.toast(`Done today: ${rare.name}`, [didOn(rare, today, false)]);
  };
  return (
    <button type="button" className={`heads rare ${rare.tile}`} onClick={did}>
      <MarkIcon mark={rare.icon} /><span>{rare.name}, {lowerFirst(agoText(ago))}</span><b>Did it</b>
    </button>
  );
}
