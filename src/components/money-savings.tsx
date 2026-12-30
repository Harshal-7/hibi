"use client";

import { useDeferredValue, useState } from "react";

import { monthName } from "@/lib/day";
import { readAmount } from "@/lib/planner/money";
import { capital } from "@/lib/planner/parse";
import { endText, lastsFor, monthsText, namesOf, normalOf } from "@/lib/planner/savings";
import type { Money } from "@/lib/planner/types";

import { useApp, type View, type Words } from "./app-context";
import { Rupees } from "./money-field";
import { Amount } from "./money-forms";
import { Lanterns } from "./money-lanterns";

/** How long the savings last is what this part is opened for. */
export function savingsWords({ p, today }: View): Words {
  const n = lastsFor(p, today);
  return n == null ? ["Savings", "How long would they last?"] : [monthsText(n), `Your savings last until ${endText(n, today)}.`];
}
/** The road takes the place of the river. */
export function Road() {
  const { p, today, light } = useApp(), n = lastsFor(p, today), drawn = useDeferredValue(n);
  return <Lanterns months={drawn} today={today} light={light} scene={p.profile.look.scene}>{n != null && <div className="m-label"><b>{capital(endText(n, today).replace(/^the /, ""))}</b></div>}</Lanterns>;
}

/** It is saved while you type, so the road follows. Something that isn't an amount changes nothing. */
function Field({ label, value, set, example, focus }: { label: string; value: number | null; set: (n: number | null) => void; example: string; focus?: boolean }) {
  const [text, setText] = useState<string | null>(null);
  const type = (said: string) => { const n = readAmount(said); setText(said); if (n || !said.trim()) set(n); };
  return <Rupees label={label} className={(text ?? value) ? "priv" : undefined} placeholder={example} autoFocus={focus} value={text ?? value?.toLocaleString("en-IN") ?? ""} onBlur={() => setText(null)} onChange={(e) => type(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />;
}
export function Savings() {
  const { p, today, change } = useApp(), mine = p.profile.money, { months, each } = normalOf(p, today), set = (x: Partial<Money>) => change([{ do: "money", ...x }]);
  // Who works out the normal month, once someone chose here. Emptying the field doesn't take it away from under the cursor.
  const [chose, setChose] = useState<"me" | "hibi" | null>(null), first = !months.length, byHand = first || mine.normal != null || chose === "me";
  const choose = (who: "me" | "hibi") => { setChose(who); set({ normal: who === "me" ? each || null : null }); };
  // Only the newest are kept. Nobody looks at a normal month of years ago.
  const leave = (id: string, out: boolean) => set({ leftOut: [...mine.leftOut.filter((x) => x !== id), ...(out ? [id] : [])].slice(-100) });
  return (
    <div className="p-body save">
      <h2>What have you saved?</h2>
      <Field label="What you have saved, in rupees" value={mine.savings} set={(savings) => set({ savings })} example="2,00,000" />
      <h2>{first ? "What does a normal month cost?" : "A normal month"}</h2>
      {byHand ? <>
        <Field label="What a normal month costs, in rupees" value={mine.normal} set={(normal) => set({ normal })} example={each ? each.toLocaleString("en-IN") : "35,000"} focus={chose === "me"} />
        {first ? <p>A guess is fine. After one full month Hibi works it out from the river.</p> : <button type="button" className="mini" onClick={() => choose("hibi")}>Let Hibi work it out</button>}
      </> : <>
        <div className="each"><Amount n={each ?? 0} /><button type="button" className="mini" aria-label="Change what a normal month costs" autoFocus={chose === "hibi"} onClick={() => choose("me")}>Change</button></div>
        <p>What went out in {namesOf(months)}{months.length > 1 && `, divided by ${months.length}`}.</p>
        <ul>{months.map((m) => (
          <li key={m.month}>
            <span><span>{monthName(m.month)}</span><Amount n={m.counted} /></span>
            {m.large.map((x) => {
              const on = !mine.leftOut.includes(x.id);
              return <button key={x.id} type="button" role="switch" aria-checked={on} onClick={() => leave(x.id, on)}><span className="txt"><b>{x.note || p.flows.find((f) => f.id === x.flowId)?.name}, <Amount n={x.amount} /></b><span>{on ? "Only once? Then leave it out" : "Left out"}</span></span><i className="sw" /></button>;
            })}
          </li>))}
        </ul>
      </>}
      {mine.savings != null && p.flows.length > 0 && <p className="quiet">When {monthName(today)} ends, Hibi asks if what is left goes to your savings.</p>}
    </div>
  );
}
