"use client";

import { useDeferredValue, useMemo, useState } from "react";

import { firstOfMonth } from "@/lib/day";
import { monthOf, readAmount, rupees } from "@/lib/planner/money";
import type { Change, Flow } from "@/lib/planner/types";

import { newId, useApp, type View, type Words } from "./app-context";
import { Tile } from "./icon";
import { River, Sum } from "./money-river";

/** The first place money comes from, and a few it goes to. */
const PAY = { name: "Salary", tile: "teal", icon: "banknote" } as const;
const RENT = { name: "Rent", tile: "violet", icon: "house" } as const;
const FIRST = [RENT, { name: "Food", tile: "orange", icon: "shopping-basket" }, { name: "Travel", tile: "blue", icon: "bus" }, { name: "Fun", tile: "pink", icon: "clapperboard" }] as const;

/** Enter goes on to the next amount. From the last one it starts. */
const onward = (e: React.KeyboardEvent<HTMLInputElement>) => {
  const all = [...e.currentTarget.form!.querySelectorAll<HTMLInputElement>(".m-field input")], next = all[all.indexOf(e.currentTarget) + 1];
  if (e.key !== "Enter" || !next) return;
  e.preventDefault();
  next.focus();
};
const Money = ({ label, value, set }: { label: string; value: string; set: (text: string) => void }) => (
  <label className="m-field"><span aria-hidden>₹</span><input type="text" inputMode="decimal" autoComplete="off" maxLength={14} enterKeyHint="next" placeholder="0" aria-label={label} value={value} onChange={(e) => set(e.target.value)} onKeyDown={onward} /></label>
);

/** The first visit: what comes in, the rent, and which places to begin with. The river fills while you type. */
export function FirstVisit({ hello, tabs, words }: { hello: React.ReactNode; tabs: React.ReactNode; words: (view: View) => Words }) {
  const app = useApp(), { p, today, date } = app, [pay, setPay] = useState(""), [rent, setRent] = useState(""), [off, setOff] = useState<string[]>([]), from = today.slice(0, 7);
  const flows = useMemo(() => {
    const monthly = (text: string) => { const amount = readAmount(text); return amount ? [{ from, amount }] : []; };
    return [{ ...PAY, id: "pay", way: "in", monthly: monthly(pay), sort: 0 }, ...FIRST.filter((x) => !off.includes(x.name)).map((x, i) => ({ ...x, id: x.name, way: "out", monthly: x === RENT ? monthly(rent) : [], sort: i + 1 }))] as Flow[];
  }, [pay, rent, off, from]);
  const month = useMemo(() => monthOf({ flows, payments: [] }, firstOfMonth(today), today), [flows, today]), drawn = useDeferredValue(month), [title, sub] = words({ p: { ...p, flows }, today, date });
  const start = (e: React.FormEvent) => {
    e.preventDefault();
    const rows = flows.map((row) => ({ ...row, id: newId() }));
    app.change(rows.map((row): Change => ({ do: "flow", row })));
    app.toast("Saved. Tap a place to add what you spend.", rows.map(({ id }): Change => ({ do: "remove", kind: "flow", id })));
  };
  return (
    <>
      <div className="top"><div className="thin">{tabs}</div><div className="hello">{month.got ? <><h1>{title}</h1><p className="sub">{sub}</p></> : hello}</div></div>
      <section className="panel glass m-start">
        <div className="wide">{tabs}</div>
        <form className="p-body" onSubmit={start}>
          <h2>What comes in every month?</h2>
          <Money label="What comes in every month" value={pay} set={setPay} />
          <h2>Where does it go?</h2>
          <ul>
            {FIRST.map((x) => {
              const on = !off.includes(x.name);
              return (
                <li key={x.name} className={on ? "" : "off"}>
                  <Tile x={x} size="sm" /><div className="txt"><b>{x.name}</b><span>{x === RENT ? "Every month" : "You add what you spend"}</span></div>
                  {x === RENT && on && <Money label="Rent every month" value={rent} set={setRent} />}
                  <button type="button" role="switch" aria-checked={on} aria-label={x.name} onClick={() => setOff(on ? [...off, x.name] : off.filter((n) => n !== x.name))}><i className="sw" /></button>
                </li>
              );
            })}
          </ul>
          <button type="submit" className="go new">{month.got ? `Start with ${rupees(month.got)}` : "Start"}</button>
          <p>You can change all of this later.</p>
        </form>
      </section>
      {/* It may come a moment after the letters, so an old phone can keep up. */}
      <River month={drawn} today={today}>{drawn.got > 0 && <Sum m={drawn} now />}</River>
    </>
  );
}
