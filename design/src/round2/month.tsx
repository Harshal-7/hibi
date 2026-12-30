import { useMemo, useRef, useState } from "react";

import { addMonths, firstOfMonth, lastOfMonth, monthName, monthText, nearDay, type Day } from "@/lib/day";
import { smooth } from "@/lib/dom";
import { byDay, firstMonth, fixedIn, monthOf, readSpend, rupees, type Month } from "@/lib/planner/money";
import type { Flow, Payment } from "@/lib/planner/types";

import { newId, useApp } from "@/components/app-context";
import { Arrows, lowerFirst, Nothing } from "@/components/bits";
import { Icon, Tile } from "@/components/icon";
import { Amount, goesTo, PlaceForm, Places, Spend, useSpend } from "@/components/money-forms";
import { River, Sum } from "@/components/money-river";
import { AddLine } from "@/components/quick";

type Sheet = { is: "spend"; flow?: Flow; old?: Payment } | { is: "place"; old?: Flow; way?: Flow["way"] };
/** The month on show, and the ones before it. */
function Months({ at, set, thin }: { at: Day; set: (month: Day) => void; thin?: boolean }) {
  const { p, today } = useApp(), now = firstOfMonth(today);
  return (
    <div className={`date ${thin ? "thin" : "wide"}`}>
      <Arrows names={["Month before", "Next month"]} back={at > firstMonth(p, today) && (() => set(addMonths(at, -1)))} on={at < now && (() => set(addMonths(at, 1)))}><span aria-live="polite">{monthText(at, today)}</span></Arrows>
      {at < now && <button type="button" className="back" onClick={() => set(now)}>{monthName(now)}</button>}
    </div>
  );
}

const focusFirst = (el: HTMLElement | null) => el?.querySelector("button")?.focus();
/** "Coffee 120", and it goes where coffee went the last time. Something new asks once. A phone has plus. */
function Line({ on }: { on: Day }) {
  const app = useApp(), { p, today } = app, save = useSpend(), input = useRef<HTMLInputElement>(null), [text, setText] = useState(""), [asking, setAsking] = useState(false);
  const { amount, note, date, flow } = readSpend(text, p, today, on);
  const put = (to: Flow) => {
    if (!amount) return;
    save({ id: newId(), flowId: to.id, date, amount, note }, to);
    setText("");
    setAsking(false);
    input.current?.focus();
  };
  const hint = !text.trim() || asking ? "" : !amount ? "How much?" : `${rupees(amount)} ${flow ? (flow.way === "in" ? lowerFirst(goesTo(flow, date, today)) : `for ${goesTo(flow, date, today)}`) : "for which place?"}`;
  const add = () => { if (!amount) input.current?.focus(); else if (flow) put(flow); else setAsking(true); };
  return (
    <AddLine field={input} label="Add an amount" example="Coffee 120" text={text} setText={(t) => { setText(t); setAsking(false); }} hint={hint} ready={!!amount} add={add} escape={() => { if (asking) { setAsking(false); input.current?.focus(); } }}>
      {asking && amount && !flow && <div className="m-ask" ref={focusFirst}><p>Where does {note ? `“${note}”` : rupees(amount)} go?</p><Places pick={put} /></div>}
    </AddLine>
  );
}

/** Everything that went out and came in that month, by day, and what repeats. */
function MonthList({ m, now, open }: { m: Month; now: boolean; open: (sheet: Sheet) => void }) {
  const { p, today } = useApp(), days = byDay(p, m.month), fixed = [...m.ins, ...m.outs].filter((s) => fixedIn(s.flow, m.month) > 0);
  const row = (key: string, flow: Flow, title: string, sub: string, amount: number, tap: () => void) => (
    <li key={key} className="row"><Tile x={flow} size="sm" /><div className="txt"><button type="button" className="nm2 whole" onClick={tap}><b>{title}</b></button>{sub && <span>{sub}</span>}</div><Amount n={amount} sign={flow.way === "in" ? "+" : ""} /></li>
  );
  return (
    <>
      {days.map(({ day, rows, spent }) => (
        <section key={day} className="part"><h3><span>{nearDay(day, today)}</span>{rows.length > 1 && spent > 0 && <Amount n={spent} />}</h3><ul>{rows.map(({ payment: x, flow }) => row(x.id, flow, x.note || flow.name, x.note && flow.name, x.amount, () => open({ is: "spend", old: x })))}</ul></section>
      ))}
      {!days.length && <Nothing text={`Nothing added ${now ? "yet " : ""}in ${monthName(m.month)}.`} more={now ? "Tap a place on the river to add what you spend." : undefined} />}
      {fixed.length > 0 && <section className="part"><h3>Every month</h3><ul>{fixed.map(({ flow }) => row(flow.id, flow, flow.name, "", fixedIn(flow, m.month), () => open({ is: "place", old: flow })))}</ul></section>}
    </>
  );
}

/** The month as it is today. Bills and Budget take the place of its list, and keep the river. */
export function MoneyMonth({ hello, tabs, children }: { hello: React.ReactNode; tabs: React.ReactNode; children?: React.ReactNode }) {
  const { p, today } = useApp(), [picked, setPicked] = useState<Day | null>(null), [sheet, setSheet] = useState<Sheet | null>(null), at = picked ?? firstOfMonth(today), now = at === firstOfMonth(today);
  const m = useMemo(() => monthOf(p, at, today), [p, at, today]), list = useRef<HTMLElement>(null), pay = p.flows.find((f) => f.way === "in"), on = now ? today : lastOfMonth(at), set = (month: Day) => setPicked(month === firstOfMonth(today) ? null : month), close = () => setSheet(null);
  return (
    <>
      <div className="top"><div className="thin">{tabs}</div>{!children && <Months thin at={at} set={set} />}<div className="hello">{now || children ? hello : <><h1>{monthName(at)}</h1><p className="sub"><Amount n={m.gone} /> of <Amount n={m.got} /> went out.</p></>}</div></div>
      <River month={m} today={now ? today : null} tap={(flow) => setSheet({ is: "spend", flow })}>
        <Sum m={m} now={now} list={() => list.current?.scrollIntoView({ behavior: smooth() })} add={now ? () => setSheet(pay ? { is: "spend", flow: pay } : { is: "place", way: "in" }) : undefined} />
      </River>
      <section ref={list} className="panel glass">
        <div className="wide">{tabs}</div>
        {children ?? <><div className="p-head"><Months at={at} set={set} /><h2 className="thin">{monthName(at)}</h2>{now && <span className="m-out"><Amount n={m.gone} /> out</span>}</div>
        <div className="p-body"><MonthList key={at} m={m} now={now} open={setSheet} /></div>
        <Line on={on} /></>}
      </section>
      {!children && <button type="button" className="streak addb gnew" onClick={() => setSheet({ is: "place" })}><Icon name="plus" weight={2.6} /><b>New place</b></button>}
      {sheet?.is === "spend" && <Spend key="spend" flow={sheet.flow} old={sheet.old} on={on} change={(old) => setSheet({ is: "place", old })} onClose={close} />}
      {sheet?.is === "place" && <PlaceForm key="place" old={sheet.old} first={sheet.way} onClose={close} />}
    </>
  );
}

