"use client";

import { useRef, useState } from "react";

import { dayNo, daysBetween, daysInMonth, lastOfMonth, many, monthName, nearDay, nearText, shortDate } from "@/lib/day";
import { isSecond, leaveRow } from "@/lib/dom";
import { billFrom, COMMON, everyText, lookOf, payBill, readBill, timesUntil } from "@/lib/planner/bills";
import { rupees } from "@/lib/planner/money";
import type { Bill } from "@/lib/planner/types";

import { newId, useApp, type View, type Words } from "./app-context";
import { BillForm } from "./bill-form";
import { Priv, Tick } from "./bits";
import { Tile } from "./icon";
import { Amount } from "./money-forms";
import { Start } from "./parts";
import { AddLine } from "./quick";

/** From a week before on, a bill can be ticked. */
const WEEK = 7;
const sum = (xs: Bill[], times: (b: Bill) => number = () => 1) => xs.reduce((n, b) => n + b.amount * times(b), 0);

export function billsWords({ p, today }: View): Words {
  if (!p.bills.length) return ["Bills", "Hibi tells you a week before one is due."];
  const last = lastOfMonth(today), due = sum(p.bills, (b) => timesUntil(b, last)), month = monthName(today);
  return due ? [<><Priv as="span">{rupees(due)}</Priv> to pay</>, `for bills in the ${many(daysInMonth(today) - dayNo(today) + 1, "day")} left in ${month}.`] : ["All paid", `No more bills in ${month}.`];
}

function Row({ b }: { b: Bill }) {
  const app = useApp(), { p, today } = app, n = daysBetween(today, b.next), soon = n <= WEEK, justPaid = !soon && b.paidOn != null && daysBetween(b.paidOn, today) < 3;
  const pay = () => {
    const { now, undo } = payBill(p, b, today);
    leaveRow(document.activeElement as HTMLElement);
    app.change(now);
    app.toast(`Paid: ${b.name}${app.hidden ? "" : `, ${rupees(b.amount)}`}. It’s on the river too.`, undo);
  };
  return (
    <li className="row still">
      <Tile x={b} size="sm" />
      <div className="txt">
        <button type="button" className="nm2 whole" aria-haspopup="dialog" onClick={() => app.show((close) => <BillForm id={b.id} onClose={close} />)}><b>{b.name}</b></button>
        <span>{justPaid ? <i>Paid. Next: {shortDate(b.next, today)}</i> : <><i className={soon ? "near" : ""}>{n < 0 ? `Late, ${shortDate(b.next, today)}` : nearDay(b.next, today)}</i>{b.every === "year" && <i>yearly</i>}{b.auto && <i>pays itself</i>}</>}</span>
      </div>
      {/* The next bill moves up into its place. It must not get the second half of a double click. */}
      <span className="two-ends" onClickCapture={(e) => { if (isSecond(e)) e.stopPropagation(); }}><Amount n={b.amount} />{!b.auto && soon && <Tick on={false} label={`${b.name}, paid`} onClick={pay} />}</span>
    </li>
  );
}

/** "Internet 900 on the 5th", and it is there. */
function Line() {
  const app = useApp(), { p, today } = app, field = useRef<HTMLInputElement>(null), [text, setText] = useState(""), { name, amount, next, every } = readBill(text, today);
  const add = () => {
    if (!name || !amount || !next) return field.current?.focus();
    const row = billFrom(p, { name, amount, next, every, auto: false, ...lookOf(name) }, today, newId());
    app.change([{ do: "bill", row }]);
    app.toast(`Added: ${row.name}, ${nearText(row.next, today)}`, [{ do: "remove", kind: "bill", id: row.id }]);
    setText("");
    field.current?.focus();
  };
  const hint = !text.trim() ? "" : !amount ? "How much is it?" : !next ? `${rupees(amount)}. On which day?` : `${rupees(amount)} on ${shortDate(next, today)}, ${everyText({ every }).toLowerCase()}${name ? "" : ". What is it?"}`;
  return <AddLine field={field} label="Add a bill" example="Internet 900 on the 5th" text={text} setText={setText} hint={hint} ready={!!(name && amount && next)} add={add} />;
}

export function Bills() {
  const { p, today, show } = useApp(), all = [...p.bills].sort((a, b) => a.next.localeCompare(b.next)), soon = all.filter((b) => daysBetween(today, b.next) <= WEEK), later = all.slice(soon.length);
  const monthly = sum(all.filter((b) => b.every === "month")), yearly = sum(all.filter((b) => b.every === "year")), start = (name?: string) => show((close) => <BillForm name={name} onClose={close} />);
  if (!all.length) return (
    <div className="p-body">
      <Start title="What comes back every month?" text="Tap one and give it a day. A week before, it stands on Today. When it’s paid, it goes on the river." />
      <div className="common">{COMMON.map((c) => <button key={c.name} type="button" aria-haspopup="dialog" onClick={() => start(c.name)}><Tile x={c} /><span>{c.name}</span></button>)}</div>
      <button type="button" className="mini other" aria-haspopup="dialog" onClick={() => start()}>Something else</button>
    </div>
  );
  return (
    <>
      <div className="p-body">
        {([["In the next 7 days", soon], ["Later", later]] as const).map(([name, xs]) => xs.length > 0 && <section key={name} className="part"><h3>{name}</h3><ul>{xs.map((b) => <Row key={b.id} b={b} />)}</ul></section>)}
        <p className="quiet">Together {monthly > 0 && <><Amount n={monthly} /> a month</>}{monthly > 0 && yearly > 0 && ", and "}{yearly > 0 && <><Amount n={yearly} /> {monthly > 0 && "once "}a year</>}.</p>
      </div>
      <Line />
    </>
  );
}
