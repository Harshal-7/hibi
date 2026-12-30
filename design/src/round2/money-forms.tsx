import { useRef, useState } from "react";

import { addDays, addMonths, firstOfMonth, lastOfMonth, monthName, nearText, shortDay, type Day } from "@/lib/day";
import { monthOf, readAmount, rupees } from "@/lib/planner/money";

import { newId, useApp } from "@/components/app-context";
import { CardForm } from "@/components/composer/card-form";
import { Modes, Pill, Stepper } from "@/components/composer/parts";
import { Thing } from "@/components/composer/thing";
import { Tile } from "@/components/icon";
import { Amount } from "@/components/money-forms";

import type { Bill, Target } from "./data";
import { COMMON, lookOf, readBill } from "./money";
import { everyText, useRound } from "./round";

const Rupees = ({ label, text, set, field }: { label: string; text: string; set: (t: string) => void; field?: React.RefObject<HTMLInputElement | null> }) => (
  <label className="m-field"><span aria-hidden>₹</span><input ref={field} type="text" inputMode="decimal" autoComplete="off" maxLength={14} enterKeyHint="done" placeholder="0" aria-label={label} value={text} onChange={(e) => set(e.target.value)} /></label>
);
const next5 = (today: Day) => { const d = addDays(firstOfMonth(today), 4); return d >= today ? d : addMonths(d, 1); };

/** A bill: what, how much, which day, how often. New ones are ready after a name and an amount. */
export function BillForm({ id, name: given, onClose }: { id?: string; name?: string; onClose: () => void }) {
  const { today } = useApp(), { s, act } = useRound(), old = s.bills.find((b) => b.id === id), start = COMMON.find((c) => c.name === given), amountField = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(old?.name ?? given ?? ""), [look, setLook] = useState<Pick<Bill, "tile" | "icon"> | null>(old ?? start ?? null), [text, setText] = useState(old ? String(old.amount) : ""), [next, setNext] = useState(old?.next ?? next5(today)), [every, setEvery] = useState<Bill["every"]>(old?.every ?? start?.every ?? "month"), [auto, setAuto] = useState(old?.auto ?? false), [error, setError] = useState("");
  const amount = readAmount(text), shown = look ?? lookOf(name);
  const save = () => {
    if (!name.trim()) return setError("Give it a name first.");
    if (!amount) { setError("How much is it?"); return amountField.current?.focus(); }
    const row: Bill = { id: old?.id ?? newId(), name: name.trim(), tile: shown.tile, icon: shown.icon, amount, next, every, auto };
    act(old ? "Saved" : `Added: ${row.name}, ${nearText(next, today)}`, (was) => ({ bills: old ? was.bills.map((b) => (b.id === old.id ? row : b)) : [...was.bills, row] }));
    onClose();
  };
  return (
    <Thing word="bill" look={shown} setLook={(x) => setLook({ ...shown, ...x })} name={name} setName={(n) => { setName(n); setError(""); }} ask="Which bill?" says={<span>{amount ? <><Amount n={amount} />, </> : ""}{amount ? nearText(next, today) : nearText(next, today).replace(/^\w/, (c) => c.toUpperCase())}, {everyText({ every }).toLowerCase()}</span>} error={error} save={save} remove={old && (() => { act(`Deleted: ${old.name}`, (was) => ({ bills: was.bills.filter((b) => b.id !== old.id) })); onClose(); })} onClose={onClose}>
      <Rupees label="Amount in rupees" text={text} set={(t) => { setText(t); setError(""); }} field={amountField} />
      <Modes label="How often" all={[["month", "Every month"], ["year", "Every year"]]} now={every} pick={setEvery} />
      <div className="with"><span aria-hidden>Next on</span><Stepper label="Next on" value={shortDay(next, today)} read={(t) => { const d = readBill(/^\d+$/.test(t.trim()) ? `on ${t}` : t, today).next; if (d) setNext(d); }} step={(up) => setNext((d) => (up || d > today ? addDays(d, up ? 1 : -1) : d))} /></div>
      <Modes label="Who pays" all={[["me", "I pay it"], ["auto", "It pays itself"]]} now={auto ? "auto" : "me"} pick={(x) => setAuto(x === "auto")} />
      <p className="m-then">{auto ? "On that day it goes on the river by itself." : "On that day it stands on Today. Tick it when it’s paid."}</p>
    </Thing>
  );
}

/** A limit for a place, with what usually goes there. */
export function LimitForm({ id, onClose }: { id: string; onClose: () => void }) {
  const { p, today } = useApp(), { s, act } = useRound(), flow = p.flows.find((f) => f.id === id)!, was = s.limits[id], [text, setText] = useState(was ? String(was) : ""), [error, setError] = useState(""), field = useRef<HTMLInputElement>(null), amount = readAmount(text);
  const before = [-3, -2, -1].map((n) => monthOf(p, addMonths(firstOfMonth(today), n), today).outs.find((x) => x.flow.id === id)?.amount ?? 0).filter(Boolean).sort((a, b) => a - b), usual = before.length ? before[Math.floor(before.length / 2)] : 0, round = usual > 5000 ? 500 : 100, near = Math.round(usual / round) * round;
  const put = (n: number | null) => { act(n ? `${flow.name}: up to ${rupees(n)} a month` : `No limit for ${flow.name}`, (x) => { const limits = { ...x.limits }; if (n) limits[id] = n; else delete limits[id]; return { limits }; }); onClose(); };
  return (
    <CardForm label={`A limit for ${flow.name}`} look={`spend ${flow.tile}`} field={field} go={was ? "Save" : "Set the limit"} save={() => { if (amount) put(amount); else { setError("How much a month?"); field.current?.focus(); } }} remove={was ? () => put(null) : undefined} onClose={onClose} card={<>
      <span className="c-tile"><Tile x={flow} size="lg" /></span>
      <div className="c-words"><p className="c-error" role="alert">{error}</p><label className="m-amount"><span aria-hidden>₹</span><input ref={field} type="text" inputMode="decimal" data-first="" aria-label={`Limit for ${flow.name} in rupees`} autoComplete="off" maxLength={14} enterKeyHint="done" placeholder="0" value={text} onChange={(e) => { setText(e.target.value); setError(""); }} /></label><p className="c-line">{flow.name}, every month</p></div>
    </>}>
      {near > 0 ? <><p className="m-then">You usually spend about <Amount n={near} /> there.</p><div className="c-row">{[near - 2 * round, near, near + 2 * round].filter((n) => n > 0).map((n) => <Pill key={n} on={amount === n} onClick={() => { setText(String(n)); setError(""); }}>{rupees(n)}</Pill>)}</div></> : <p className="m-then">What you spend there counts from the first day of the month.</p>}
    </CardForm>
  );
}

/** Something to save for. */
export function TargetForm({ id, onClose }: { id?: string; onClose: () => void }) {
  const { today } = useApp(), { s, act } = useRound(), old = s.targets.find((t) => t.id === id), field = useRef<HTMLInputElement>(null), later = lastOfMonth(addMonths(firstOfMonth(today), 5));
  const [name, setName] = useState(old?.name ?? ""), [look, setLook] = useState<Pick<Target, "tile" | "icon">>(old ?? { tile: "teal", icon: "piggy-bank" }), [text, setText] = useState(old ? String(old.needs) : ""), [by, setBy] = useState<Day | null>(old?.by ?? null), [error, setError] = useState(""), needs = readAmount(text);
  const months = by ? Math.max(1, (+by.slice(0, 4) - +today.slice(0, 4)) * 12 + +by.slice(5, 7) - +today.slice(5, 7) + 1) : 0, each = needs && by ? Math.ceil((needs - (old?.has ?? 0)) / months / 100) * 100 : 0;
  const save = () => {
    if (!name.trim()) return setError("What is it for?");
    if (!needs) { setError("How much does it cost?"); return field.current?.focus(); }
    const row: Target = { id: old?.id ?? newId(), name: name.trim(), tile: look.tile, icon: look.icon, has: old?.has ?? 0, needs, by };
    act(old ? "Saved" : `Added: ${row.name}`, (was) => ({ targets: old ? was.targets.map((t) => (t.id === old.id ? row : t)) : [...was.targets, row] }));
    onClose();
  };
  return (
    <Thing word="target" look={look} setLook={(x) => setLook({ ...look, ...x })} name={name} setName={(n) => { setName(n); setError(""); }} ask="Save for what?" says={each > 0 ? <span><Amount n={each} /> a month gets you there</span> : needs ? <span><Amount n={needs} /> in all</span> : "How much does it cost?"} error={error} save={save} remove={old && (() => { act(`Deleted: ${old.name}`, (was) => ({ targets: was.targets.filter((t) => t.id !== old.id) })); onClose(); })} onClose={onClose}>
      <Rupees label="What it costs, in rupees" text={text} set={(t) => { setText(t); setError(""); }} field={field} />
      <Modes label="Until when" all={[["no", "No date"], ["yes", "By a month"]]} now={by ? "yes" : "no"} pick={(x) => setBy(x === "yes" ? (by ?? later) : null)} />
      {by && <Stepper label="By the end of" value={`${monthName(by)} ${by.slice(0, 4)}`} read={() => {}} step={(up) => setBy((d) => { const n = lastOfMonth(addMonths(firstOfMonth(d!), up ? 1 : -1)); return n < today ? d : n; })} />}
    </Thing>
  );
}

/** Puts money towards a target. */
export function PutForm({ id, onClose }: { id: string; onClose: () => void }) {
  const { s, act } = useRound(), t = s.targets.find((x) => x.id === id)!, [text, setText] = useState(""), [error, setError] = useState(""), field = useRef<HTMLInputElement>(null), amount = readAmount(text), left = t.needs - t.has, picks = [500, 1000, 5000].filter((n) => n < left);
  const save = () => { if (!amount) { setError("How much?"); return field.current?.focus(); } act(`${rupees(amount)} for ${t.name}`, (was) => ({ targets: was.targets.map((x) => (x.id === id ? { ...x, has: Math.min(x.needs, x.has + amount) } : x)) })); onClose(); };
  return (
    <CardForm label={`Put money in ${t.name}`} look={`spend ${t.tile}`} field={field} go={amount ? `Put in ${rupees(amount)}` : "Put in"} save={save} onClose={onClose} card={<>
      <span className="c-tile"><Tile x={t} size="lg" /></span>
      <div className="c-words"><p className="c-error" role="alert">{error}</p><label className="m-amount"><span aria-hidden>₹</span><input ref={field} type="text" inputMode="decimal" data-first="" aria-label="Amount in rupees" autoComplete="off" maxLength={14} enterKeyHint="done" placeholder="0" value={text} onChange={(e) => { setText(e.target.value); setError(""); }} /></label><p className="c-line">{t.name}, <Amount n={left} /> to go</p></div>
    </>}><div className="c-row">{[...picks, left].map((n, i) => <Pill key={n} on={amount === n} onClick={() => { setText(String(n)); setError(""); }}>{i === picks.length ? `All ${rupees(n)}` : rupees(n)}</Pill>)}</div></CardForm>
  );
}
