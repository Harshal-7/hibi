"use client";

import { useRef, useState } from "react";

import { addDays, addMonths, dayMonth, firstOfMonth, many, monthName, nearDay, nearText, tinyDay, type Day } from "@/lib/day";
import { reordered } from "@/lib/planner/changes";
import { byNowBefore, fixedFrom, fixedIn, monthOf, placeFor, readAmount, restoreFlow, rupees } from "@/lib/planner/money";
import { capital } from "@/lib/planner/parse";
import { TONES, type Change, type Flow, type Payment } from "@/lib/planner/types";

import { newId, useApp } from "./app-context";
import { lowerFirst, Place, Priv } from "./bits";
import { CardForm } from "./composer/card-form";
import { Modes, named, Pill, Stepper } from "./composer/parts";
import { PastMonth } from "./composer/past-month";
import { Thing } from "./composer/thing";
import { Icon, Tile } from "./icon";

/** "Food, today" or "From Salary, yesterday": where an amount goes, and when. */
export const goesTo = (flow: Flow, date: Day, today: Day) => `${flow.way === "in" ? "From " : ""}${flow.name}, ${nearText(date, today)}`;
/** Saves an amount and says so. Without the number while private things are hidden. */
export function useSpend() {
  const app = useApp();
  return (row: Payment, flow: Flow, was?: Payment) => {
    app.change([{ do: "payment", row }]);
    const other = firstOfMonth(row.date) === firstOfMonth(app.today) ? "" : `, on ${dayMonth(row.date)}`;
    app.toast(`${app.hidden ? `Saved: ${flow.name}` : `${flow.name}: ${rupees(row.amount)}${row.note ? `, ${lowerFirst(row.note)}` : ""}`}${other}`, [was ? { do: "payment", row: was } : { do: "remove", kind: "payment", id: row.id }]);
  };
}

/** All places to pick one from: first where money goes, then where it comes from. */
export function Places({ on, pick }: { on?: string; pick: (flow: Flow) => void }) {
  const { p } = useApp();
  return (
    <div className="m-places" role="group" aria-label="Place">
      {(["out", "in"] as const).flatMap((way) => p.flows.filter((f) => f.way === way)).map((f) => <button key={f.id} type="button" className={f.tile} aria-pressed={f.id === on} onClick={() => pick(f)}><Tile x={f} size="sm" /><span>{f.name}</span></button>)}
    </div>
  );
}

/** One amount: how much, where, what it was and when. New, or one from the list. */
export function Spend({ flow, old, on, change, onClose }: { flow?: Flow; old?: Payment; /** Its day, when that isn't today. */ on?: Day; /** Opens the place itself. */ change?: (flow: Flow) => void; onClose: () => void }) {
  const app = useApp(), { p, today } = app, save = useSpend(), field = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(old ? String(old.amount) : ""), [note, setNote] = useState(old?.note ?? ""), [picked, setPicked] = useState(flow?.id ?? old?.flowId), [date, setDate] = useState(old?.date ?? on ?? today), [far, setFar] = useState(false), [error, setError] = useState("");
  const place = p.flows.find((f) => f.id === picked) ?? placeFor(note, p), amount = readAmount(text), days = Array.from({ length: 7 }, (_, i) => addDays(today, -i)), month = firstOfMonth(today);
  const submit = () => {
    if (!amount) { setError(text.trim() ? "That isn’t an amount." : "How much is it?"); return field.current?.focus(); }
    if (!place) return setError("Pick a place for it.");
    save({ id: old?.id ?? newId(), flowId: place.id, date, amount, note: capital(note.trim()) }, place, old);
    onClose();
  };
  const remove = () => {
    if (!old || !place) return;
    app.change([{ do: "remove", kind: "payment", id: old.id }]);
    app.toast(app.hidden ? `Deleted: ${place.name}` : `Deleted: ${place.name}, ${rupees(old.amount)}`, [{ do: "payment", row: old }]);
    onClose();
  };
  // What the place has so far is about this month, so it says nothing to a day of another one.
  const now = flow && !old && firstOfMonth(date) === month, sofar = now && monthOf(p, month, today)[flow.way === "in" ? "ins" : "outs"].find((s) => s.flow.id === flow.id)?.amount, before = now && byNowBefore(p, flow, today);
  return (
    <CardForm label={old ? "Change an amount" : "Add an amount"} look={`spend ${place?.tile ?? "slate"}`} field={field} tray={String(far)} go={old ? "Save" : amount ? `Add ${rupees(amount)}` : "Add"} save={submit} remove={old && remove} onClose={onClose}
      corner={flow && change && <button type="button" className="c-x m-edit" {...named(`Change ${flow.name}`)} onClick={() => change(flow)}><Icon name="pencil" /></button>}
      card={<>
        <span className="c-tile"><Tile key={place?.id} x={place ?? { tile: "slate", icon: "wallet" }} size="lg" /></span>
        <div className="c-words">
          <p className="c-error" role="alert">{error}</p>
          <label className="m-amount"><span aria-hidden>₹</span><input ref={field} type="text" className={old ? "priv" : undefined} inputMode="decimal" data-first={old ? undefined : ""} aria-label="Amount in rupees" autoComplete="off" maxLength={16} enterKeyHint="done" placeholder="0" value={text} onChange={(e) => { setText(e.target.value); setError(""); }} /></label>
          <p className="c-line">{place ? goesTo(place, date, today) : "Where does it go?"}</p>
        </div>
      </>}>
      {far ? <PastMonth days={[date]} today={today} tap={(d) => { setDate(d); setFar(false); }} /> : <>
        <Places on={place?.id} pick={(f) => { setPicked(f.id); setError(""); }} />
        <input type="text" className="c-in" aria-label="What it was" placeholder="What was it?" autoComplete="off" maxLength={200} enterKeyHint="done" value={note} onChange={(e) => { setNote(e.target.value); setError(""); }} />
        <div className="c-row c-more" role="group" aria-label="Day" onWheel={(e) => { e.currentTarget.scrollLeft += e.deltaY; }}>
          {days.map((d, i) => <Pill key={d} on={d === date} onClick={() => setDate(d)}>{i < 2 ? nearDay(d, today) : tinyDay(d)}</Pill>)}
          <Pill on={!days.includes(date)} onClick={() => setFar(true)}>{days.includes(date) ? "Another day" : nearDay(date, today)}</Pill>
        </div>
        {!!(sofar || before) && <p className="m-then">{sofar ? <><Amount n={sofar} /> in {monthName(today)} so far. </> : `Nothing in ${monthName(today)} yet. `}{before ? <>By this day in {monthName(addDays(month, -1))}: <Amount n={before} />.</> : ""}</p>}
      </>}
    </CardForm>
  );
}
/** All amounts are private: they blur while private things are hidden. */
export const Amount = ({ n, sign = "" }: { n: number; sign?: string }) => <Priv>{sign}{rupees(n)}</Priv>;

/** A step that fits an amount: 100 for hundreds, 1,000 for tens of thousands. */
const stepFor = (n: number) => 10 ** Math.max(1, Math.floor(Math.log10(Math.max(n, 100))) - (n < 10_000 ? 0 : 1));
/** Adds a place, or changes one: what it is called, which way money goes, and what repeats every month. */
export function PlaceForm({ old, first = "out", onClose }: { old?: Flow; /** Which way a new one goes. */ first?: Flow["way"]; onClose: () => void }) {
  const app = useApp(), { p, today } = app, month = firstOfMonth(today), was = old ? fixedIn(old, month) : 0, free = TONES.find((t) => !p.flows.some((f) => f.tile === t)) ?? "teal";
  const [name, setName] = useState(old?.name ?? ""), [look, setLook] = useState<Pick<Flow, "tile" | "icon">>(old ?? { tile: free, icon: "wallet" }), [way, setWay] = useState<Flow["way"]>(old?.way ?? first), [fixed, setFixed] = useState(was > 0), [amount, setAmount] = useState(was || 1000), [error, setError] = useState("");
  // On the river, what is the same every month comes before what varies. The order is among its like.
  const like = old ? p.flows.filter((f) => f.way === old.way && fixedIn(f, month) > 0 === was > 0) : [], stood = like.findIndex((f) => f.id === old?.id), [at, setAt] = useState(stood), stays = old && way === old.way && fixed === was > 0;
  const each = fixed ? amount : 0, earlier = old && each !== was && fixedIn(old, addMonths(month, -1)) > 0;
  const save = () => {
    const title = name.trim();
    if (!title) return setError("Give it a name first.");
    const row: Flow = { id: old?.id ?? newId(), tile: look.tile, icon: look.icon, name: title, way, monthly: fixedFrom(old ?? { monthly: [] }, month, each), sort: old?.sort ?? Math.max(-1, ...p.flows.map((f) => f.sort)) + 1 };
    const moved = stays && at !== stood ? reordered(like.map((f) => (f.id === row.id ? row : f)), row.id, at) : [];
    app.change([{ do: "flow", row }, ...moved.map((x): Change => ({ do: "flow", row: x }))]);
    app.toast(old ? "Saved" : `Added: ${title}`);
    onClose();
  };
  const remove = old && (() => {
    app.change([{ do: "remove", kind: "flow", id: old.id }]);
    const back = restoreFlow(p, old);
    app.toast(`Deleted: ${old.name}${back.length > 1 ? `, with ${many(back.length - 1, "amount")}` : ""}`, back);
    onClose();
  });
  return (
    <Thing word="place" look={look} setLook={(x) => setLook({ ...look, ...x })} name={name} setName={(n) => { setName(n); setError(""); }} ask={way === "out" ? "Where does money go?" : "Where does it come from?"} says={fixed ? <span><Amount n={amount} /> every month</span> : way === "out" ? "You add what you spend" : "You add what comes in"} error={error} save={save} remove={remove} onClose={onClose}>
      <Modes label="Which way" all={[["out", "Money goes there"], ["in", "Money comes in"]]} now={way} pick={setWay} />
      <Modes label="How often" all={[["no", "It varies"], ["yes", "Same every month"]]} now={fixed ? "yes" : "no"} pick={(x) => setFixed(x === "yes")} />
      {fixed && <Stepper priv label="Every month" value={rupees(amount)} read={(t) => { const n = readAmount(t); if (n) setAmount(n); }} step={(up) => setAmount(Math.max(10, up ? (Math.floor(amount / stepFor(amount)) + 1) * stepFor(amount) : (Math.ceil(amount / stepFor(amount - 1)) - 1) * stepFor(amount - 1)))} />}
      {stays && like.length > 1 && <Place at={at} of={like.length} set={setAt} />}
      {old && earlier && <p className="m-then">From {monthName(today)} on. The months before keep <Amount n={fixedIn(old, addMonths(month, -1))} />.</p>}
    </Thing>
  );
}
