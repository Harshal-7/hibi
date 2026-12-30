"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

import { daysBetween, many, yearOf } from "@/lib/day";
import { smooth } from "@/lib/dom";
import { goalFacts, isPrivate, tickStep } from "@/lib/planner/rules";
import type { Goal } from "@/lib/planner/types";

import { spoken, useApp, type View, type Words } from "./app-context";
import { goalWhen, Left, Nothing, Priv, Way } from "./bits";
import { LOOKS } from "./composer-draft";
import { Icon, Tile } from "./icon";

/** The year the word is for: before 2027 starts, it is already 2027's. */
export const wordYear = (today: string) => String(Math.max(2027, yearOf(today)));

function GoalCard({ g }: { g: Goal }) {
  const app = useApp(), { p, today, change, open } = app, f = goalFacts(p, g, today), list = useRef<HTMLUListElement>(null);
  const edit = () => open({ kind: "goal", id: g.id });
  const toggle = (i: number) => change([tickStep(g, i)]);
  const todos = [f.todosDone && `${many(f.todosDone, "to-do")} done`, f.todosOpen && (f.todosDone ? `${f.todosOpen} to go` : `${many(f.todosOpen, "to-do")} to go`)].filter(Boolean).join(", ");
  // A list that scrolls opens at the step to do now.
  useLayoutEffect(() => { const el = list.current, now = el?.querySelector<HTMLElement>(".now"); if (el && now) el.scrollTop = now.offsetTop - el.clientHeight / 2; }, []);
  return (
    <article className="glass gc">
      <header>
        <Tile x={g} size="sm" />
        <div className="txt"><Priv as="h2" on={g.priv}>{g.name}</Priv><Priv as="span" on={g.priv}>{[goalWhen(g, today), g.note].filter(Boolean).join(", ")}</Priv></div>
        <button type="button" className="ed" aria-label={`Change ${spoken(app, g.name, g.priv)}`} onClick={edit}><Icon name="pencil" /></button>
      </header>
      <div className="gw"><Left f={f} /><Way at={f.progress} /></div>
      {f.total ? (
        <ul className="steps" ref={list}>
          {g.steps.map((s, i) => (
            <li key={i} className={`${s.k ? "done" : ""} ${s === f.now ? "now" : ""}`}>
              <button type="button" role="checkbox" aria-checked={s.k} onClick={() => toggle(i)}><i><Icon name="check" weight={3.6} /></i><Priv as="span" on={g.priv}>{s.t}</Priv></button>
            </li>
          ))}
        </ul>
      ) : <Nothing text="No steps yet." step="Add steps" onClick={edit} />}
      <footer>
        {f.habits.length || todos ? <b>This week</b> : <p>Linked to-dos and habits show up here.</p>}
        {f.habits.map(({ habit, days }) => <Priv key={habit.id} as="span" on={isPrivate(p, habit.goalId)}><Tile x={habit} size="xs" />{habit.name}, {many(days, "day")}</Priv>)}
        {todos && <span><Tile x={LOOKS.todo} size="xs" />{todos}</span>}
      </footer>
    </article>
  );
}

/** A mouse wheel moves the row sideways, unless it is over steps that scroll. */
const slide = (e: React.WheelEvent<HTMLDivElement>) => {
  const list = (e.target as Element).closest(".steps");
  if (!e.deltaX && !(list && list.scrollHeight > list.clientHeight)) e.currentTarget.scrollLeft += e.deltaY;
};

export function GoalsPage({ hello }: { hello: React.ReactNode }) {
  const { p, today, open, openWord } = useApp(), year = wordYear(today), row = useRef<HTMLDivElement>(null), n = p.goals.length, before = useRef(n), add = () => open({ kind: "goal" });
  // A new goal lands at the end of the row: slide it into view.
  useEffect(() => { if (n > before.current) row.current?.lastElementChild?.scrollIntoView({ block: "nearest", inline: "end", behavior: smooth() }); before.current = n; }, [n]);
  return (
    <>
      <div className="top"><div className="hello">{hello}<div className="wrow"><button type="button" className="streak year" onClick={openWord}><Icon name="sparkles" /><span>{year}</span><b>{p.profile.words[year] || "Pick your word"}</b><Icon name="pencil" /></button></div></div></div>
      <div ref={row} className={`wid ${n > 3 ? "many" : ""}`} onWheel={slide}>
        {p.goals.map((g) => <GoalCard key={g.id} g={g} />)}
        {!n && <section className="glass"><h2>What do you want this year?</h2><p>Give it a date and a few steps, and link the habits that lead there.</p><button type="button" className="go new" onClick={add}><Icon name="plus" weight={2.6} />New goal</button></section>}
      </div>
      {n > 0 && <button type="button" className="streak addb gnew" onClick={add}><Icon name="plus" weight={2.6} /><b>New goal</b></button>}
    </>
  );
}
export function goalsWords(app: View): Words {
  const { goals } = app.p, next = goals.filter((g) => g.by && g.by >= app.today && !g.priv).sort((a, b) => a.by!.localeCompare(b.by!))[0], days = next && daysBetween(app.today, next.by!);
  return ["Goals", next ? (days ? `Next: ${next.name}, ${days === 1 ? "tomorrow" : `in ${days} days`}.` : `Today: ${next.name}.`) : goals.length ? `${many(goals.length, "goal")}.` : "Nothing here yet."];
}
