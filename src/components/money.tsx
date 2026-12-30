"use client";

import { useMemo, useRef, useState } from "react";

import { addMonths, dayNo, daysInMonth, firstOfMonth, lastOfMonth, monthName, monthText, nearDay, type Day } from "@/lib/day";
import { smooth } from "@/lib/dom";
import { byDay, firstMonth, fixedIn, monthOf, readSpend, rupees, type Month } from "@/lib/planner/money";
import type { Flow, Payment } from "@/lib/planner/types";

import { newId, useApp, type View, type Words } from "./app-context";
import { Arrows, lowerFirst, Nothing, Priv } from "./bits";
import { Icon, Tile } from "./icon";
import { Amount, goesTo, PlaceForm, Places, Spend, useSpend } from "./money-forms";
import { River, Sum } from "./money-river";
import { AddLine } from "./quick";

const Big = ({ n }: { n: number }) => <Priv as="span">{rupees(n)}</Priv>;
/** What each day still has. That is what this page is opened for. */
export function moneyWords({ p, today }: View): Words {
  const m = monthOf(p, today, today), month = monthName(today);
  if (!p.flows.length) return ["Money", "Say what comes in, and see what you have for each day."];
  if (!m.got) return m.gone ? [<><Big n={m.gone} /> spent</>, `Nothing has come in yet in ${month}.`] : [dayNo(today) < 8 ? "A new month" : "Nothing yet", `Nothing has come in or gone out in ${month}.`];
  if (m.left < 0) return [<><Big n={m.left} /> over</>, `More went out than came in this ${month}.`];
  if (!m.left) return ["Nothing left", `All that came in this ${month} has gone out.`];
  if (m.days === 1) return ["The last day", `of ${month}. A new month starts tomorrow.`];
  if (!m.aDay) return [<><Big n={m.left} /> left</>, `for the ${m.days} days left in ${month}.`];
  return [<><Big n={m.aDay} /> a day</>, m.days === daysInMonth(today) ? `for the ${m.days} days of ${month}.` : `for the ${m.days} days left in ${month}.`];
}

type Sheet = { is: "spend"; flow?: Flow; old?: Payment } | { is: "place"; old?: Flow; way?: Flow["way"] };
/** Plus on this page. The first thing to add is a place. */
export function MoneyAdd({ onClose }: { onClose: () => void }) {
  const { p } = useApp();
  return p.flows.length ? <Spend onClose={onClose} /> : <PlaceForm onClose={onClose} />;
}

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

/** The river and the list of its month. The other parts of the page take the place of the list, and Savings also that of the river. */
export function MoneyMonth({ hello, tabs, picture, children }: { hello: React.ReactNode; tabs: React.ReactNode; picture?: React.ReactNode; children?: React.ReactNode }) {
  const { p, today } = useApp(), [picked, setPicked] = useState<Day | null>(null), [sheet, setSheet] = useState<Sheet | null>(null), at = (!children && picked) || firstOfMonth(today), now = at === firstOfMonth(today);
  const m = useMemo(() => monthOf(p, at, today), [p, at, today]), list = useRef<HTMLElement>(null), pay = p.flows.find((f) => f.way === "in"), on = now ? today : lastOfMonth(at), set = (month: Day) => setPicked(month === firstOfMonth(today) ? null : month), close = () => setSheet(null);
  return (
    <>
      <div className="top"><div className="thin">{tabs}</div>{!children && <Months thin at={at} set={set} />}<div className="hello">{now ? hello : <><h1>{monthName(at)}</h1><p className="sub"><Amount n={m.gone} /> of <Amount n={m.got} /> went out.</p></>}</div></div>
      {picture ?? <River month={m} today={now ? today : null} tap={(flow) => setSheet({ is: "spend", flow })}>
        <Sum m={m} now={now} list={() => list.current?.scrollIntoView({ behavior: smooth() })} add={now ? () => setSheet(pay ? { is: "spend", flow: pay } : { is: "place", way: "in" }) : undefined} />
      </River>}
      <section ref={list} className="panel glass">
        <div className="wide">{tabs}</div>
        {children ?? <>
          <div className="p-head"><Months at={at} set={set} /><h2 className="thin">{monthName(at)}</h2>{now && <span className="m-out"><Amount n={m.gone} /> out</span>}</div>
          <div className="p-body"><MonthList key={at} m={m} now={now} open={setSheet} /></div>
          <Line on={on} />
        </>}
      </section>
      {!children && <button type="button" className="streak addb gnew" onClick={() => setSheet({ is: "place" })}><Icon name="plus" weight={2.6} /><b>New place</b></button>}
      {sheet?.is === "spend" && <Spend key="spend" flow={sheet.flow} old={sheet.old} on={on} change={(old) => setSheet({ is: "place", old })} onClose={close} />}
      {sheet?.is === "place" && <PlaceForm key="place" old={sheet.old} first={sheet.way} onClose={close} />}
    </>
  );
}

export { RiverTile as MoneyTile } from "./money-tile";
/** What there is to say about it in a few words, under its name on More. */
export function moneyFact({ p, today }: View): React.ReactNode {
  const m = monthOf(p, today, today);
  if (!p.flows.length) return "What comes in, and where it goes";
  if (!m.got) return m.gone ? <><Amount n={m.gone} /> spent</> : `Nothing yet in ${monthName(today)}`;
  return m.left < 0 ? "More out than in" : !m.left ? "Nothing left" : m.aDay && m.days > 1 ? <><Amount n={m.aDay} /> a day</> : <><Amount n={m.left} /> left</>;
}
