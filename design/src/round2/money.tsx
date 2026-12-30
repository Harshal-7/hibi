import { useDeferredValue, useRef, useState } from "react";

import { addMonths, dayFrom, dayNo, daysBetween, daysInMonth, firstOfMonth, lastOfMonth, monthName, nearDay, nearText, shortDate, yearOf, type Day } from "@/lib/day";
import { monthOf, readAmount, rupees } from "@/lib/planner/money";
import { capital } from "@/lib/planner/parse";
import type { Planner } from "@/lib/planner/types";

import { newId, useApp, type View, type Words } from "@/components/app-context";
import { Tick, Way } from "@/components/bits";
import { Icon, Tile } from "@/components/icon";
import { moneyWords } from "@/components/money";
import { Amount } from "@/components/money-forms";
import { AddLine } from "@/components/quick";

import type { Bill, Round2 } from "./data";
import { Lanterns, YEAR } from "./lanterns";
import { MoneyMonth } from "./month";
import { Start, Tabs } from "./parts";
import { endText, everyText, lastOf, monthsText, normalOf, usePay, useRound, type MoneyTab } from "./round";

const TABS = [["month", "Month"], ["savings", "Savings"], ["bills", "Bills"], ["budget", "Budget"]] as const satisfies [MoneyTab, string][];
const Private = ({ n }: { n: number }) => <span className="priv">{rupees(n)}</span>;

/** What goes to bills from today to the last day of the month. */
const dueIn = (s: Round2, today: Day) => s.bills.filter((b) => b.next >= today && b.next <= lastOfMonth(today));
/** What a place still has of its limit this month. */
const limitsOf = (p: Planner, s: Round2, today: Day) => {
  const m = monthOf(p, firstOfMonth(today), today);
  return p.flows.filter((f) => s.limits[f.id]).map((flow) => { const of = s.limits[flow.id], gone = m.outs.find((x) => x.flow.id === flow.id)?.amount ?? 0; return { flow, of, gone, left: of - gone }; });
};
/** How many months the savings last. */
const lastFor = (p: Planner, s: Round2, today: Day) => { const each = s.normal ?? normalOf(p, s, today).each; return s.savings && each ? s.savings / each : null; };
const lastWords = (n: number, today: Day): Words => [n >= 24 ? "More than 2 years" : monthsText(n), `Your savings last until ${endText(n, today)}.`];

export function moneyPageWords(view: View, s: Round2, tab: MoneyTab): Words {
  const { p, today } = view, days = daysInMonth(today) - dayNo(today) + 1, month = monthName(today);
  if (tab === "savings") { const n = lastFor(p, s, today); return n == null ? ["Savings", "How long would they last?"] : lastWords(n, today); }
  if (tab === "bills") {
    if (!s.bills.length) return ["Bills", "Hibi tells you a week before one is due."];
    const xs = dueIn(s, today), sum = xs.reduce((n, b) => n + b.amount, 0);
    return sum ? [<><Private n={sum} /> to pay</>, `for bills in the ${days} days left in ${month}.`] : ["All paid", `No more bills in ${month}.`];
  }
  if (tab === "budget") {
    const xs = limitsOf(p, s, today), over = xs.filter((x) => x.left < 0), left = xs.reduce((n, x) => n + Math.max(0, x.left), 0);
    if (!xs.length) return ["Budget", "Give a place a limit, and see what is left."];
    return over.length ? [<>{over[0].flow.name} is <Private n={-over[0].left} /> over</>, `${days} days left in ${month}.`] : [<><Private n={left} /> left</>, `in your limits, for ${days} days.`];
  }
  return moneyWords(view);
}

export function MoneyPages({ hello }: { hello: React.ReactNode }) {
  const { tab, goTo, small } = useRound(), tabs = <Tabs label="Money" all={TABS} now={tab} pick={(x) => goTo("Money", x)} />;
  if (tab === "savings") return <Savings tabs={tabs} hello={hello} />;
  const body = tab === "bills" ? <Bills /> : tab === "budget" ? <Budget /> : undefined;
  // A phone has no room for the river next to these, so they begin right away.
  if (body && small) return <><div className="top">{tabs}<div className="hello">{hello}</div></div><section className="panel glass">{body}</section></>;
  return <MoneyMonth hello={hello} tabs={tabs}>{body}</MoneyMonth>;
}

// ---------- Savings ----------
/** An amount in large letters. It is saved while you type. */
function Field({ label, value, set, example = "0" }: { label: string; value: number | null; set: (n: number | null) => void; example?: string }) {
  const [text, setText] = useState<string | null>(null);
  return <label className="m-field"><span aria-hidden>₹</span><input type="text" className="priv" inputMode="decimal" autoComplete="off" maxLength={14} enterKeyHint="done" placeholder={example} aria-label={label} value={text ?? (value ? value.toLocaleString("en-IN") : "")} onBlur={() => setText(null)} onChange={(e) => { setText(e.target.value); set(readAmount(e.target.value)); }} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} /></label>;
}
function Savings({ hello, tabs }: { hello: React.ReactNode; tabs: React.ReactNode }) {
  const { p, today, light } = useApp(), { s, set } = useRound(), normal = normalOf(p, s, today), each = s.normal ?? normal.each, n = lastFor(p, s, today), drawn = useDeferredValue(n), first = !normal.months.length;
  const names = normal.months.map((m) => monthName(m.month));
  return (
    <>
      <div className="top"><div className="thin">{tabs}</div><div className="hello">{hello}</div></div>
      <Lanterns months={drawn} today={today} light={light} scene={p.profile.look.scene} words={`${n}`}>
        {n != null && <div className="m-label"><b>{capital(endText(n, today).replace(/^the /, ""))}</b></div>}
      </Lanterns>
      <section className="panel glass">
        <div className="wide">{tabs}</div>
        <div className="p-body save">
          <h2>What have you saved?</h2>
          <Field label="What you have saved, in rupees" value={s.savings} set={(savings) => set(() => ({ savings }))} example="2,00,000" />
          <h2>{first ? "What does a normal month cost?" : "A normal month"}</h2>
          {s.normal != null || first ? <>
            <Field label="What a normal month costs, in rupees" value={s.normal} set={(x) => set(() => ({ normal: x }))} example="35,000" />
            {first ? <p>A guess is fine. After one full month Hibi works it out from the river.</p> : <button type="button" className="mini" onClick={() => set(() => ({ normal: null }))}>Let Hibi work it out</button>}
          </> : <>
            <div className="each"><Amount n={each!} /><button type="button" className="mini" onClick={() => set(() => ({ normal: each }))}>Change</button></div>
            <p>What went out in {names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}, divided by ${names.length}` : names[0]}.</p>
            <ul>{normal.months.map((m) => (
              <li key={m.month}>
                <span><span>{monthName(m.month)}</span><Amount n={m.counted} /></span>
                {m.large.map((x) => { const on = !s.leftOut.includes(x.id); return <button key={x.id} type="button" role="switch" aria-checked={on} onClick={() => set((was) => ({ leftOut: on ? [...was.leftOut, x.id] : was.leftOut.filter((y) => y !== x.id) }))}><span className="txt"><b>{x.note}, <i className="priv">{rupees(x.amount)}</i></b><span>{on ? "Only once? Then leave it out" : "Left out"}</span></span><i className="sw" /></button>; })}
              </li>))}
            </ul>
          </>}
          {!first && s.savings != null && <p className="quiet">When {monthName(today)} ends, Hibi asks if what is left goes to your savings.</p>}
        </div>
      </section>
    </>
  );
}

// ---------- Bills ----------
/** The ones most people have, to begin with one tap. */
export const COMMON: Pick<Bill, "name" | "tile" | "icon" | "every">[] = [
  { name: "Phone", tile: "blue", icon: "phone", every: "month" }, { name: "Internet", tile: "slate", icon: "wifi", every: "month" }, { name: "Electricity", tile: "orange", icon: "zap", every: "month" },
  { name: "Music", tile: "pink", icon: "music", every: "month" }, { name: "Insurance", tile: "red", icon: "heart", every: "year" }, { name: "Website", tile: "violet", icon: "globe", every: "year" },
];
const MONTHS = "jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec";
/** The next day with that number, today included. */
const nextDay = (day: number, today: Day): Day | null => [0, 1, 2].map((k) => { const m = addMonths(firstOfMonth(today), k); return dayFrom(yearOf(m), +m.slice(5, 7), day); }).find((d) => d && d >= today) ?? null;
/** "Internet 900 on the 5th", "Insurance 9800 12 April every year" */
export function readBill(text: string, today: Day): { name: string; amount: number | null; next: Day | null; every: Bill["every"] } {
  let rest = ` ${text} `, next: Day | null = null, amount: number | null = null, every: Bill["every"] = "month";
  const take = (re: RegExp, got: (m: RegExpMatchArray) => void) => { const m = rest.match(re); if (m) { got(m); rest = rest.replace(m[0], " "); } };
  take(/\s(?:every year|yearly|a year)(?=\s)/i, () => { every = "year"; });
  take(/\s(?:every month|monthly|a month)(?=\s)/i, () => {});
  take(new RegExp(`\\s(?:on )?(?:the )?(\\d{1,2})(?:st|nd|rd|th)?\\s+(${MONTHS})[a-z]*(?=\\s)`, "i"), ([, day, m]) => { const month = MONTHS.split("|").indexOf(m.toLowerCase()) + 1; next = [0, 1].map((k) => dayFrom(yearOf(today) + k, month, +day)).find((d) => d && d >= today) ?? null; });
  take(/\s(?:on )?(?:the )?(\d{1,2})(?:st|nd|rd|th)(?=\s)/i, ([, day]) => { next ??= nextDay(+day, today); });
  take(/\s(?:on the|on)\s+(\d{1,2})(?=\s)/i, ([, day]) => { next ??= nextDay(+day, today); });
  take(/\s(?:₹|rs\.?)?\s*(\d[\d,]*k?)(?=\s)/i, ([, n]) => { amount = readAmount(n); });
  return { name: capital(rest.replace(/\s+/g, " ").trim()), amount, next, every };
}
/** The colour and the icon of a bill with a name like that. */
export const lookOf = (name: string): Pick<Bill, "tile" | "icon"> => { const { tile, icon } = COMMON.find((c) => name.toLowerCase().includes(c.name.toLowerCase().split(" ")[0])) ?? { tile: "teal" as const, icon: "repeat" as const }; return { tile, icon }; };

function Bills() {
  const { today } = useApp(), { s, act, show } = useRound(), pay = usePay(), field = useRef<HTMLInputElement>(null), [text, setText] = useState("");
  const all = [...s.bills].sort((a, b) => a.next.localeCompare(b.next)), soon = all.filter((b) => daysBetween(today, b.next) < 8), later = all.filter((b) => !soon.includes(b)), said = readBill(text, today);
  const add = () => {
    if (!said.name || !said.amount || !said.next) return field.current?.focus();
    const row: Bill = { id: newId(), name: said.name, amount: said.amount, next: said.next, every: said.every, auto: false, ...lookOf(said.name) };
    act(`Added: ${row.name}, ${nearText(row.next, today)}`, (was) => ({ bills: [...was.bills, row] }));
    setText("");
    field.current?.focus();
  };
  const hint = text.trim() && (!said.amount ? "How much is it?" : !said.next ? `${rupees(said.amount)}. On which day?` : `${rupees(said.amount)} on ${shortDate(said.next, today)}, ${everyText(said).toLowerCase()}`);
  const row = (b: Bill) => {
    const n = daysBetween(today, b.next), paid = s.paid[b.id], justPaid = paid && lastOf(b) <= paid && daysBetween(paid, today) < 3;
    return (
      <li key={b.id} className="row still">
        <Tile x={b} size="sm" />
        <div className="txt"><button type="button" className="nm2 whole" onClick={() => show({ is: "bill", id: b.id })}><b>{b.name}</b></button><span>{justPaid ? <i>Paid. Next: {shortDate(b.next, today)}</i> : <><i className={n < 8 ? "near" : ""}>{n < 0 ? "Late" : nearDay(b.next, today)}</i>{b.every === "year" && <i>yearly</i>}{b.auto && <i>pays itself</i>}</>}</span></div>
        <span className="two-ends"><Amount n={b.amount} />{!b.auto && n < 8 && <Tick on={false} label={`${b.name}, paid`} onClick={() => pay(b, `Paid: ${b.name}, ${rupees(b.amount)}. It’s on the river too.`)} />}</span>
      </li>
    );
  };
  const each = (every: Bill["every"]) => s.bills.filter((b) => b.every === every).reduce((n, b) => n + b.amount, 0);
  if (!all.length) return (
    <div className="p-body">
      <Start title="What comes back every month?" text="Tap one and give it a day. A week before, it stands on Today. When it’s paid, it goes on the river." />
      <div className="common">{COMMON.map((c) => <button key={c.name} type="button" onClick={() => show({ is: "bill", name: c.name })}><Tile x={c} /><span>{c.name}</span></button>)}</div>
      <button type="button" className="mini other" onClick={() => show({ is: "bill" })}>Something else</button>
    </div>
  );
  return (
    <>
      <div className="p-body">
        {soon.length > 0 && <section className="part"><h3>In the next 7 days</h3><ul>{soon.map(row)}</ul></section>}
        {later.length > 0 && <section className="part"><h3>Later</h3><ul>{later.map(row)}</ul></section>}
        <p className="quiet">Together <Amount n={each("month")} /> a month{each("year") > 0 && <>, and <Amount n={each("year")} /> once a year</>}.</p>
      </div>
      <AddLine field={field} label="Add a bill" example="Internet 900 on the 5th" text={text} setText={setText} hint={hint} ready={!!(said.name && said.amount && said.next)} add={add} />
    </>
  );
}

// ---------- Budget ----------
function Budget() {
  const { p, today } = useApp(), { s, show } = useRound(), limits = limitsOf(p, s, today), free = p.flows.filter((f) => f.way === "out" && !s.limits[f.id] && !f.monthly.length && f.id !== "bills"), through = dayNo(today) / daysInMonth(today);
  return (
    <div className="p-body">
      <section className="part">
        <h3>This month</h3>
        {limits.length > 0 && <ul>{limits.map(({ flow, of, gone, left }) => (
          <li key={flow.id} className={`row still limit ${flow.tile} ${left < 0 ? "over" : ""}`}>
            <Tile x={flow} size="sm" />
            <div className="txt"><button type="button" className="nm2 whole" onClick={() => show({ is: "limit", id: flow.id })}><b>{flow.name}</b></button><span><i className="priv">{rupees(gone)} of {rupees(of)}</i></span></div>
            <span className="left"><Amount n={left} /><span>{left < 0 ? "over" : "left"}</span></span>
            <span className="meter" style={{ "--at": Math.min(1, gone / of), "--day": through } as React.CSSProperties} aria-hidden><i /><u /></span>
          </li>))}</ul>}
        {limits.length > 0 && <p className="after key"><u />The line is today. Left of it, you are fine.</p>}
        {free.length > 0 && <div className="nothing chips">{!limits.length && <p>Pick a place to give it a limit.</p>}{free.map((f) => <button key={f.id} type="button" className="mini" onClick={() => show({ is: "limit", id: f.id })}><Tile x={f} size="xs" />{f.name}</button>)}</div>}
      </section>
      <section className="part">
        <h3>Saving for</h3>
        {s.targets.length ? <ul>{s.targets.map((t) => { const left = Math.max(0, t.needs - t.has); return (
          <li key={t.id} className="row still target">
            <Tile x={t} size="sm" />
            <div className="txt"><button type="button" className="nm2 whole" onClick={() => show({ is: "target", id: t.id })}><b>{t.name}</b></button><span>{left ? <i><i className="priv">{rupees(left)}</i> to go{t.by && `, by ${monthName(t.by)}`}</i> : <i>You have it all.</i>}</span></div>
            {left > 0 && <button type="button" className="mini" aria-label={`Put money in ${t.name}`} onClick={() => show({ is: "put", id: t.id })}>Put in</button>}
            <Way at={Math.min(1, t.has / t.needs)} />
          </li>); })}</ul> : null}
        <button type="button" className="mini other" onClick={() => show({ is: "target" })}><Icon name="plus" weight={2.6} />Save for something</button>
      </section>
    </div>
  );
}
