"use client";

import { useRef, useState } from "react";

import { monthText } from "@/lib/day";
import { MOST, readAmount, rupees } from "@/lib/planner/money";
import { capital } from "@/lib/planner/parse";
import { eachMonth, monthEnd, usualAt } from "@/lib/planner/savings";
import type { Change, Target } from "@/lib/planner/types";

import { newId, useApp } from "./app-context";
import { Priv } from "./bits";
import { CardForm } from "./composer/card-form";
import { Modes, Pill, Stepper } from "./composer/parts";
import { Thing } from "./composer/thing";
import { Tile } from "./icon";
import { CardRupees, Rupees } from "./money-field";
import { Amount } from "./money-forms";

/** The text of an amount, and what is wrong with it. */
function useAmount(first?: number) {
  const [text, write] = useState(first ? String(first) : ""), [error, setError] = useState(""), field = useRef<HTMLInputElement>(null), amount = readAmount(text), set = (t: string) => { write(t); setError(""); };
  const ask = (question: string) => { setError(text.trim() ? "That isn’t an amount." : question); field.current?.focus(); };
  return { amount, error, setError, ask, set, field, of: { ref: field, value: text, onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(e.target.value) } };
}

/** The most a place should take in a month, with what usually goes there. */
export function LimitForm({ id, onClose }: { id: string; onClose: () => void }) {
  const app = useApp(), { p, today } = app, flow = p.flows.find((f) => f.id === id), was = p.profile.limits[id], { amount, error, ask, set, field, of } = useAmount(was), { near, step } = usualAt(p, id, today);
  if (!flow) return null;
  const put = (n: number | null) => {
    app.change([{ do: "limit", flowId: id, amount: n }]);
    app.toast(!n ? `No limit for ${flow.name}` : app.hidden ? `Saved: ${flow.name}` : `${flow.name}: up to ${rupees(n)} a month`, [{ do: "limit", flowId: id, amount: was ?? null }]);
    onClose();
  };
  return (
    <CardForm label={`A limit for ${flow.name}`} look={`spend ${flow.tile}`} field={field} go={was ? "Save" : "Set the limit"} save={() => (amount ? put(amount) : ask("How much a month?"))} remove={was ? () => put(null) : undefined} onClose={onClose} card={<>
      <span className="c-tile"><Tile x={flow} size="lg" /></span>
      <div className="c-words"><p className="c-error" role="alert">{error}</p><CardRupees label={`Limit for ${flow.name} in rupees`} data-first={was ? undefined : ""} className={was ? "priv" : undefined} {...of} /><p className="c-line">{flow.name}, every month</p></div>
    </>}>
      {near > 0 ? <>
        <p className="m-then">You usually spend about <Amount n={near} /> there.</p>
        <div className="c-row">{[near - 2 * step, near, near + 2 * step].filter((n) => n > 0).map((n) => <Pill key={n} on={amount === n} onClick={() => set(String(n))}><Priv as="span">{rupees(n)}</Priv></Pill>)}</div>
      </> : <p className="m-then">What you spend there counts from the first day of the month.</p>}
    </CardForm>
  );
}

/** Something to save for, new or old. */
export function TargetForm({ id, onClose }: { id?: string; onClose: () => void }) {
  const app = useApp(), { p, today } = app, old = p.targets.find((t) => t.id === id), { amount: needs, error, setError, ask, of } = useAmount(old?.needs);
  const [name, setName] = useState(old?.name ?? ""), [look, setLook] = useState<Pick<Target, "tile" | "icon">>(old ?? { tile: "teal", icon: "piggy-bank" }), [by, setBy] = useState(old?.by ?? null), each = needs ? eachMonth({ has: old?.has ?? 0, needs, by }, today) : 0;
  const save = () => {
    if (!name.trim()) return setError("What is it for?");
    if (!needs) return ask("How much does it cost?");
    const row: Target = { id: old?.id ?? newId(), name: capital(name.trim()), tile: look.tile, icon: look.icon, has: old?.has ?? 0, needs, by };
    app.change([{ do: "target", row }]);
    app.toast(old ? "Saved" : `Added: ${row.name}`, [old ? { do: "target", row: old } : { do: "remove", kind: "target", id: row.id }]);
    onClose();
  };
  const remove = old && (() => {
    app.change([{ do: "remove", kind: "target", id: old.id }]);
    app.toast(`Deleted: ${old.name}`, [{ do: "target", row: old }]);
    onClose();
  });
  return (
    <Thing word="target" look={look} setLook={(x) => setLook({ ...look, ...x })} name={name} setName={(n) => { setName(n); setError(""); }} ask="Save for what?" says={each > 0 ? <span><Amount n={each} /> a month gets you there</span> : needs ? <span><Amount n={needs} /> in all</span> : "How much does it cost?"} error={error} save={save} remove={remove} onClose={onClose}>
      <Rupees label="What it costs, in rupees" className={old ? "priv" : undefined} {...of} />
      <Modes label="Until when" all={[["no", "No date"], ["yes", "By a month"]]} now={by ? "yes" : "no"} pick={(x) => setBy(x === "yes" ? (by ?? monthEnd(today, 5)) : null)} />
      {by && <Stepper label="By the end of" value={monthText(by)} read={() => undefined} step={(up) => setBy((d) => { const next = monthEnd(d ?? today, up ? 1 : -1); return next < today ? monthEnd(today, 0) : next; })} />}
    </Thing>
  );
}

/** Puts money towards a target. It doesn't leave the river or the savings: it only says what it is for. */
export function PutForm({ id, onClose }: { id: string; onClose: () => void }) {
  const app = useApp(), t = app.p.targets.find((x) => x.id === id), { amount, error, ask, set, field, of } = useAmount();
  if (!t) return null;
  const left = Math.max(0, t.needs - t.has), picks = [...[1000, 5000].filter((n) => n < left), left], go = (n: number): Change => ({ do: "target", row: { ...t, has: Math.min(t.needs, MOST, t.has + n) } });
  const save = () => {
    if (!amount) return ask("How much?");
    app.change([go(amount)]);
    app.toast(app.hidden ? `Saved: ${t.name}` : `${rupees(Math.min(left, amount))} for ${t.name}`, [{ do: "target", row: t }]);
    onClose();
  };
  return (
    <CardForm label={`Put money in ${t.name}`} look={`spend ${t.tile}`} field={field} go={amount && !app.hidden ? `Put in ${rupees(amount)}` : "Put in"} save={save} onClose={onClose} card={<>
      <span className="c-tile"><Tile x={t} size="lg" /></span>
      <div className="c-words"><p className="c-error" role="alert">{error}</p><CardRupees label="Amount in rupees" data-first="" {...of} /><p className="c-line"><span>{t.name}, <Amount n={left} /> to go</span></p></div>
    </>}>
      <div className="c-row">{picks.map((n, i) => <Pill key={n} on={amount === n} onClick={() => set(String(n))}>{i === picks.length - 1 ? <>All <Priv as="span">{rupees(n)}</Priv></> : rupees(n)}</Pill>)}</div>
    </CardForm>
  );
}
