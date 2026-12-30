"use client";

import { useEffect, useRef, useState } from "react";

import { addDays, addMonths, firstOfMonth, nearText, shortDay, type Day } from "@/lib/day";
import { billFrom, COMMON, countedAt, everyText, lookOf, readBill } from "@/lib/planner/bills";
import { readAmount } from "@/lib/planner/money";
import { capital } from "@/lib/planner/parse";
import type { Bill } from "@/lib/planner/types";

import { newId, useApp } from "./app-context";
import { Modes, Stepper } from "./composer/parts";
import { Thing } from "./composer/thing";
import { Rupees } from "./money-field";
import { Amount } from "./money-forms";

/** The next 5th: a day most bills are near to. */
const the5th = (today: Day) => { const d = addDays(firstOfMonth(today), 4); return d >= today ? d : addMonths(d, 1); };

/** Adds a bill, or changes one: what, how much, which day, how often. A new one is ready after a name and an amount. */
export function BillForm({ id, name: given, onClose }: { id?: string; name?: string; onClose: () => void }) {
  const app = useApp(), { p, today } = app, old = p.bills.find((b) => b.id === id), start = COMMON.find((c) => c.name === given), field = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(old?.name ?? given ?? ""), [look, setLook] = useState<Pick<Bill, "tile" | "icon"> | null>(old ?? start ?? null), [text, setText] = useState(old ? String(old.amount) : ""), [error, setError] = useState("");
  const [day, setDay] = useState(old?.next ?? the5th(today)), [every, setEvery] = useState<Bill["every"]>(old?.every ?? start?.every ?? "month"), [auto, setAuto] = useState(old?.auto ?? false);
  const amount = readAmount(text), { tile, icon } = look ?? lookOf(name), place = countedAt(p, name, today);
  const row = billFrom(p, { name: capital(name.trim()), tile, icon, amount: amount ?? 0, next: day, every, auto }, today, old?.id ?? "", old), { next } = row, when = nearText(next, today);
  // Its name is there already, so the amount is what comes first.
  useEffect(() => { if (start) field.current?.focus({ preventScroll: true }); }, [start]);
  const save = () => {
    if (!row.name) return setError("Give it a name first.");
    if (!amount) { setError(text.trim() ? "That isn’t an amount." : "How much is it?"); return field.current?.focus(); }
    const saved = { ...row, id: old?.id ?? newId() };
    app.change([{ do: "bill", row: saved }]);
    app.toast(old ? "Saved" : `Added: ${saved.name}, ${when}`, [old ? { do: "bill", row: old } : { do: "remove", kind: "bill", id: saved.id }]);
    onClose();
  };
  const remove = old && (() => {
    app.change([{ do: "remove", kind: "bill", id: old.id }]);
    app.toast(`Deleted: ${old.name}`, [{ do: "bill", row: old }]);
    onClose();
  });
  return (
    <Thing word="bill" look={{ tile, icon }} setLook={(x) => setLook({ tile, icon, ...x })} name={name} setName={(n) => { setName(n); setError(""); }} ask="Which bill?" says={<span>{amount ? <><Amount n={amount} />, {when}</> : capital(when)}, {everyText({ every }).toLowerCase()}</span>} error={error} save={save} remove={remove} onClose={onClose}>
      <Rupees label="Amount in rupees" ref={field} className={old ? "priv" : undefined} value={text} onChange={(e) => { setText(e.target.value); setError(""); }} />
      <Modes label="How often" all={[["month", "Every month"], ["year", "Every year"]]} now={every} pick={setEvery} />
      <div className="with"><span aria-hidden>Next on</span><Stepper label="Next on" value={shortDay(next, today)} read={(t) => { const d = readBill(/^\s*\d+\s*$/.test(t) ? `on ${t.trim()}` : t, today).next; if (d) setDay(d); }} step={(up) => setDay(up ? addDays(next < today ? addDays(today, -1) : next, 1) : next > today ? addDays(next, -1) : next)} /></div>
      <Modes label="Who pays" all={[["me", "I pay it"], ["auto", "It pays itself"]]} now={auto ? "auto" : "me"} pick={(x) => setAuto(x === "auto")} />
      <p className="m-then">{place ? `${place.name} has a monthly amount on the river, so this isn’t counted twice.` : auto ? "On that day it goes on the river by itself." : "On that day it stands on Today. Tick it when it’s paid."}</p>
    </Thing>
  );
}
