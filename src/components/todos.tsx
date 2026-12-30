"use client";

import { useState } from "react";

import { clock, longDay, nearDay, type Day } from "@/lib/day";
import { isSecond, leaveRow, noRepeat } from "@/lib/dom";
import { fromText, inList, isPrivate, LISTS, REPEAT_TEXT, toggleTodo, type ListName } from "@/lib/planner/rules";
import type { Todo } from "@/lib/planner/types";

import { newId, sayOf, spoken, useApp, type View, type Words } from "./app-context";
import { Nothing, Priv, Tick } from "./bits";
import { Icon, Tile } from "./icon";
import { Quick } from "./quick";

const NAMES: Record<ListName, string> = { inbox: "Inbox", today: "Today", soon: "Upcoming", someday: "Someday" };
/** An empty list says so, and what comes here. */
const EMPTY: Record<ListName, [string, string]> = {
  inbox: ["Nothing to sort.", "A to-do without a day comes here first."],
  today: ["No to-dos for today.", "One you don’t finish comes back here the next day."],
  soon: ["Nothing coming up.", "A to-do for a later day waits here."],
  someday: ["No ideas yet.", "Things you want to do one day can wait here."],
};
const undone = (t: Todo) => !t.doneOn;

function TodoRow({ t }: { t: Todo }) {
  const app = useApp(), { p, today } = app, goal = p.goals.find((g) => g.id === t.goalId), priv = isPrivate(p, t.goalId);
  const facts = [fromText(t, today), t.min != null && clock(t.min), t.repeat && REPEAT_TEXT[t.repeat]].filter(Boolean);
  const toToday = (button: HTMLElement) => { leaveRow(button); app.change([{ do: "todo", row: { ...t, date: today } }]); app.toast(sayOf(app, "Moved to today", t.title, priv), [{ do: "todo", row: t }]); };
  return (
    <li className={`row ${t.doneOn ? "done" : ""} ${app.just === t.id ? "just" : ""}`}>
      <Tick on={!!t.doneOn} label={spoken(app, t.title, priv)} onClick={() => app.tick(t.id, toggleTodo(p, t, today, newId))} />
      <div className="txt">
        <button type="button" className="nm2 whole" onClick={() => app.open({ kind: "todo", id: t.id })}><Priv on={priv}>{t.title}</Priv></button>
        <span>{facts.map((f, i) => <i key={i}>{f}</i>)}{goal && <i className="gl"><Icon name="flag" /><Priv as="u" on={goal.priv}>{goal.name}</Priv></i>}</span>
      </div>
      {!t.date && !t.doneOn && <button type="button" className="mini" title="Move to today" onKeyDown={noRepeat} onClick={(e) => { if (!isSecond(e)) toToday(e.currentTarget); }}>Today</button>}
    </li>
  );
}

export function TodosPage({ hello }: { hello: React.ReactNode }) {
  const app = useApp(), { p, today } = app, [list, setList] = useState<ListName>("inbox"), xs = inList(p, list, today);
  const repeating = p.todos.filter((t) => t.repeat && undone(t)).sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
  const byDay = new Map<Day, Todo[]>();
  if (list === "soon") for (const t of xs) byDay.set(t.date!, [...(byDay.get(t.date!) ?? []), t]);
  return (
    <>
      <div className="top"><div className="hello">{hello}</div></div>
      <section className="panel glass">
        <div className="p-body">
          <div className="lists" role="group" aria-label="Lists">
            {LISTS.map((k) => <button key={k} type="button" aria-pressed={k === list} onClick={() => setList(k)}><b>{inList(p, k, today).filter(undone).length}</b><span>{NAMES[k]}</span></button>)}
          </div>
          <div key={list} className="list">
            {list === "soon"
              ? [...byDay].map(([d, ts]) => <section key={d} className="part"><h3>{nearDay(d, today) === "Tomorrow" ? "Tomorrow" : longDay(d)}</h3><ul>{ts.map((t) => <TodoRow key={t.id} t={t} />)}</ul></section>)
              : xs.length > 0 && <ul>{xs.map((t) => <TodoRow key={t.id} t={t} />)}</ul>}
            {!xs.length && <Nothing text={EMPTY[list][0]} more={EMPTY[list][1]} />}
          </div>
        </div>
        <Quick />
      </section>
      <div className="wid">
        <section className="glass">
          <div className="hd"><h2>Repeating</h2></div>
          {!repeating.length && <Nothing text="Nothing repeats yet. A to-do can come back every day, week or month." />}
          <ul className="plain">
            {repeating.map((t) => <li key={t.id}><Tile x={t} size="sm" /><div className="txt"><button type="button" className="nm2 whole" onClick={() => app.open({ kind: "todo", id: t.id })}><Priv on={isPrivate(p, t.goalId)}>{t.title}</Priv></button><span>{t.repeat && REPEAT_TEXT[t.repeat]}</span></div><span className="when">{t.date && nearDay(t.date, today)}</span></li>)}
          </ul>
        </section>
      </div>
    </>
  );
}
export function todosWords(app: View): Words {
  const [inbox, now] = (["inbox", "today"] as const).map((k) => inList(app.p, k, app.today).filter(undone).length);
  return ["To-dos", `${now ? `${now} for today` : "Today is clear"}. ${inbox ? `${inbox} to sort in the inbox.` : "Inbox is empty."}`];
}
