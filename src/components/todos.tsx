"use client";

import { useState } from "react";

import { clock, longDay, nearDay, type Day } from "@/lib/day";
import { fromText, inList, isPrivate, LISTS, REPEAT_TEXT, toggleTodo, type ListName } from "@/lib/planner/rules";
import type { Todo } from "@/lib/planner/types";

import { newId, useApp } from "./app-context";
import { Priv, Tick } from "./bits";
import { Tile } from "./icon";
import { Quick } from "./quick";

const NAMES: Record<ListName, string> = { inbox: "Inbox", today: "Today", soon: "Upcoming", someday: "Someday" };
const EMPTY: Record<ListName, string> = { inbox: "Inbox is empty. Everything has a place.", today: "No to-dos for today.", soon: "Nothing coming up.", someday: "No someday ideas yet." };

function TodoRow({ t, inbox }: { t: Todo; inbox: boolean }) {
  const app = useApp(), { p, today } = app, goal = p.goals.find((g) => g.id === t.goalId), priv = isPrivate(p, t.goalId);
  const facts = [fromText(t, today), t.min != null && clock(t.min), t.repeat && REPEAT_TEXT[t.repeat], goal && <u className={goal.priv ? "priv" : ""}>{goal.name}</u>].filter(Boolean);
  return (
    <li className={`row ${t.doneOn ? "done" : ""} ${app.just === t.id ? "just" : ""}`} onClick={() => app.open({ kind: "todo", id: t.id })}>
      <Tick on={!!t.doneOn} label={t.title} onClick={() => app.tick(t.id, toggleTodo(p, t, today, newId))} />
      <div className="txt"><button type="button" className="nm2"><Priv on={priv}>{t.title}</Priv></button><span>{facts.map((f, i) => <i key={i}>{f}</i>)}</span></div>
      {inbox && <button type="button" className="mini" onClick={(e) => { e.stopPropagation(); app.change([{ do: "todo", row: { ...t, date: today } }]); app.toast(`Moved to today: ${t.title}`, [{ do: "todo", row: t }]); }}>Today</button>}
    </li>
  );
}

export function TodosPage({ hello }: { hello: React.ReactNode }) {
  const { p, today, open } = useApp(), [list, setList] = useState<ListName>("inbox"), xs = inList(p, list, today), repeating = p.todos.filter((t) => t.repeat && !t.doneOn);
  const byDay = new Map<Day, Todo[]>();
  if (list === "soon") for (const t of xs) byDay.set(t.date!, [...(byDay.get(t.date!) ?? []), t]);
  return (
    <>
      <div className="top"><div className="hello">{hello}</div></div>
      <section className="panel glass">
        <div className="p-body">
          <div className="lists" role="group" aria-label="Lists">
            {LISTS.map((k) => <button key={k} type="button" aria-pressed={k === list} onClick={() => setList(k)}><b>{inList(p, k, today).filter((t) => !t.doneOn).length}</b><span>{NAMES[k]}</span></button>)}
          </div>
          <div className="list">
            {list === "soon"
              ? [...byDay].map(([d, ts]) => <section key={d} className="part"><h3>{nearDay(d, today) === "Tomorrow" ? "Tomorrow" : longDay(d)}</h3><ul>{ts.map((t) => <TodoRow key={t.id} t={t} inbox={false} />)}</ul></section>)
              : xs.length > 0 && <ul>{xs.map((t) => <TodoRow key={t.id} t={t} inbox={list === "inbox"} />)}</ul>}
            {!xs.length && <p className="moved">{EMPTY[list]}</p>}
          </div>
        </div>
        <Quick />
      </section>
      <div className="wid">
        <section className="glass">
          <div className="hd"><h2>Repeating</h2></div>
          <ul className="plain">
            {repeating.map((t) => <li key={t.id} onClick={() => open({ kind: "todo", id: t.id })}><Tile x={t} size="sm" /><div className="txt"><Priv on={isPrivate(p, t.goalId)}>{t.title}</Priv><span>{t.repeat && REPEAT_TEXT[t.repeat]}</span></div><span className="when">{t.date && nearDay(t.date, today)}</span></li>)}
            {!repeating.length && <li className="none">Nothing repeats yet.</li>}
          </ul>
        </section>
      </div>
    </>
  );
}
export function todosWords(app: Pick<ReturnType<typeof useApp>, "p" | "today">): [string, string] {
  const inbox = inList(app.p, "inbox", app.today).length, now = inList(app.p, "today", app.today).filter((t) => !t.doneOn).length;
  return ["To-dos", `${now ? `${now} for today` : "Today is clear"}. ${inbox ? `${inbox} to sort in the inbox.` : "Inbox is empty."}`];
}
