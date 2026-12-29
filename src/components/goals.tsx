"use client";

import { useEffect, useRef } from "react";

import { dayMonth, many, yearOf } from "@/lib/day";
import { goalFacts, isPrivate } from "@/lib/planner/rules";
import type { Goal } from "@/lib/planner/types";

import { useApp } from "./app-context";
import { Way } from "./bits";
import { Icon, Tile } from "./icon";

/** The year the word is for: before 2027 starts, it is already 2027's. */
export const wordYear = (today: string) => String(Math.max(2027, yearOf(today)));

function GoalCard({ g }: { g: Goal }) {
  const { p, today, change, open } = useApp(), f = goalFacts(p, g, today), priv = g.priv ? "priv" : "";
  const toggle = (i: number) => change([{ do: "goal", row: { ...g, steps: g.steps.map((s, j) => (j === i ? { ...s, k: !s.k } : s)) } }]);
  const todos = [f.todosDone && `${many(f.todosDone, "to-do")} done`, f.todosOpen && (f.todosDone ? `${f.todosOpen} to go` : `${many(f.todosOpen, "to-do")} to go`)].filter(Boolean).join(", ");
  return (
    <article className="glass gc">
      <header>
        <div className="txt"><h2 className={priv}>{g.name}</h2><span>{g.by ? `${dayMonth(g.by)}${yearOf(g.by) === yearOf(today) ? "" : ` ${yearOf(g.by)}`}${g.note ? `, ${g.note}` : ""}` : "No date"}</span></div>
        <div className="big"><b>{f.days == null ? `${f.done}/${f.total}` : Math.abs(f.days)}</b><span>{f.days == null ? "steps" : `day${Math.abs(f.days) === 1 ? "" : "s"}${f.days < 0 ? " ago" : ""}`}</span></div>
        <button type="button" className="ed" aria-label={`Change ${g.name}`} onClick={() => open({ kind: "goal", id: g.id })}><Icon name="pencil" /></button>
      </header>
      <Way at={f.progress} />
      <ul className="steps">
        {g.steps.map((s, i) => (
          <li key={i} className={`${s.k ? "done" : ""} ${s === f.now ? "now" : ""}`}>
            <button type="button" role="checkbox" aria-checked={s.k} onClick={() => toggle(i)}><i><Icon name="check" weight={3.6} /></i><span className={priv}>{s.t}</span></button>
          </li>
        ))}
      </ul>
      <footer>
        <b>This week</b>
        {f.habits.map(({ habit, days }) => <span key={habit.id} className={isPrivate(p, habit.goalId) ? "priv" : ""}><Tile x={habit} size="xs" />{habit.name}, {many(days, "day")}</span>)}
        {todos && <span><Tile x={{ tile: "slate", icon: "list-checks" }} size="xs" />{todos}</span>}
        {!f.habits.length && !todos && <span>Nothing linked yet</span>}
      </footer>
    </article>
  );
}

export function GoalsPage({ hello }: { hello: React.ReactNode }) {
  const { p, today, open, openWord } = useApp(), year = wordYear(today), row = useRef<HTMLDivElement>(null), n = p.goals.length, before = useRef(n);
  // A new goal lands at the end of the row: slide it into view.
  useEffect(() => { if (n > before.current) row.current?.lastElementChild?.scrollIntoView({ block: "nearest", inline: "end", behavior: "smooth" }); before.current = n; }, [n]);
  return (
    <>
      <div className="top"><div className="hello">{hello}<div className="wrow"><button type="button" className="streak year" onClick={openWord}><Icon name="sparkles" /><span>{year}</span><b>{p.profile.words[year] || "Pick your word"}</b><Icon name="pencil" /></button></div></div></div>
      <div ref={row} className={`wid ${p.goals.length > 3 ? "many" : ""}`}>{p.goals.map((g) => <GoalCard key={g.id} g={g} />)}{!p.goals.length && <section className="glass"><p className="quiet">No goals yet. What do you want this year?</p></section>}</div>
      <button type="button" className="streak addb gnew" onClick={() => open({ kind: "goal" })}><Icon name="plus" weight={2.6} /><b>New goal</b></button>
    </>
  );
}
export function goalsWords(app: Pick<ReturnType<typeof useApp>, "p" | "today">): [React.ReactNode, string] {
  const next = app.p.goals.filter((g) => g.by && g.by >= app.today && !g.priv).sort((a, b) => a.by!.localeCompare(b.by!))[0];
  return ["Goals", next ? `${many(goalFacts(app.p, next, app.today).days!, "day")} to ${next.name}.` : app.p.goals.length ? `${many(app.p.goals.length, "goal")}.` : "Nothing here yet."];
}
