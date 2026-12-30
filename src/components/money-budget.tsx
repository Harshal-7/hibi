"use client";

import { dayNo, daysBetween, daysInMonth, many, monthName, monthText } from "@/lib/day";
import { placeOf } from "@/lib/planner/bills";
import { rupees } from "@/lib/planner/money";
import { limitsOf } from "@/lib/planner/savings";

import { useApp, type View, type Words } from "./app-context";
import { Nothing, Priv, Way } from "./bits";
import { Icon, Tile } from "./icon";
import { LimitForm, PutForm, TargetForm } from "./money-budget-forms";
import { Amount } from "./money-forms";

export function budgetWords({ p, today }: View): Words {
  const all = limitsOf(p, today), over = all.filter((x) => x.left < 0).sort((a, b) => a.left - b.left)[0], days = many(daysInMonth(today) - dayNo(today) + 1, "day");
  if (!all.length) return ["Budget", "Give a place a limit, and see what is left."];
  if (over) return [<>{over.flow.name} is <Priv as="span">{rupees(over.left)}</Priv> over</>, `${days} left in ${monthName(today)}.`];
  return [<><Priv as="span">{rupees(all.reduce((n, x) => n + x.left, 0))}</Priv> left</>, `in your limits, for ${days}.`];
}

/** What each place may take in a month, and what there is to save for. */
export function Budget() {
  const { p, today, show, go } = useApp(), limits = limitsOf(p, today), bills = placeOf(p, { flowId: null }), through = dayNo(today) / daysInMonth(today);
  // What is the same every month needs no limit, and bills are what they are.
  const free = p.flows.filter((f) => f.way === "out" && !p.profile.limits[f.id] && !f.monthly.length && f !== bills), limit = (id: string) => show((close) => <LimitForm id={id} onClose={close} />);
  return (
    <div className="p-body">
      <section className="part">
        <h3>This month</h3>
        {limits.length > 0 && <>
          <ul>{limits.map(({ flow, of, gone, left }) => (
            <li key={flow.id} className={`row still limit ${flow.tile} ${left < 0 ? "past" : ""}`}>
              <Tile x={flow} size="sm" />
              <div className="txt"><button type="button" className="nm2 whole" aria-haspopup="dialog" onClick={() => limit(flow.id)}><b>{flow.name}</b></button><span><Priv as="i">{rupees(gone)} of {rupees(of)}</Priv></span></div>
              <span className="left"><Amount n={left} /><span>{left < 0 ? "over" : "left"}</span></span>
              <span className="meter" style={{ "--at": Math.min(1, gone / of), "--day": through } as React.CSSProperties} aria-hidden><i /><u /></span>
            </li>))}
          </ul>
          <p className="after key"><u />The line is today. Left of it, you are fine.</p>
        </>}
        {free.length > 0 && <div className="nothing chips">{!limits.length && <p>Pick a place to give it a limit.</p>}{free.map((f) => <button key={f.id} type="button" className="mini" aria-label={`Set a limit for ${f.name}`} onClick={() => limit(f.id)}><Tile x={f} size="xs" />{f.name}</button>)}</div>}
        {!limits.length && !free.length && <Nothing text="First add a place where money goes, such as Food." step="To the month" onClick={() => go("Money", "month")} />}
      </section>
      <section className="part">
        <h3>Saving for</h3>
        {p.targets.length > 0 && <ul>{p.targets.map((t) => {
          const left = Math.max(0, t.needs - t.has);
          return (
            <li key={t.id} className="row still target">
              <Tile x={t} size="sm" />
              <div className="txt"><button type="button" className="nm2 whole" aria-haspopup="dialog" onClick={() => show((close) => <TargetForm id={t.id} onClose={close} />)}><b>{t.name}</b></button><span>{left ? <i><Priv as="i">{rupees(left)}</Priv> to go{t.by && `, by ${daysBetween(today, t.by) < 330 ? monthName(t.by) : monthText(t.by)}`}</i> : <i>You have it all.</i>}</span></div>
              {left > 0 && <button type="button" className="mini" aria-haspopup="dialog" aria-label={`Put money in ${t.name}`} onClick={() => show((close) => <PutForm id={t.id} onClose={close} />)}>Put in</button>}
              <Way at={Math.min(1, t.has / t.needs)} />
            </li>
          );
        })}</ul>}
        <button type="button" className="mini other" aria-haspopup="dialog" onClick={() => show((close) => <TargetForm onClose={close} />)}><Icon name="plus" weight={2.6} />Save for something</button>
      </section>
    </div>
  );
}
