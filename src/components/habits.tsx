"use client";

import { useState } from "react";

import { addDays, addMonths, dayNo, daysInMonth, firstOfMonth, longDay, many, monthName, weekday, weekOf, yearOf } from "@/lib/day";
import { amountOn, amountText, bumpHabit, did, due, habitRun, habitState, isPrivate, patternText, stepOf, toggleItem, thingsOn, weekCount } from "@/lib/planner/rules";
import type { Habit } from "@/lib/planner/types";

import { newId, useApp } from "./app-context";
import { DayLetters, Dots, Run, Tick } from "./bits";
import { Icon, Tile } from "./icon";

function HabitRow({ h, picked, pick }: { h: Habit; picked: boolean; pick: () => void }) {
  const app = useApp(), { p, today } = app, amount = amountOn(p, h, today), done = did(p, h, today), step = stepOf(h.target);
  const toggle = () => { const x = thingsOn(p, today, today).find((i) => i.id === h.id); if (x) app.tick(h.id, toggleItem(p, x, today, today, newId)); };
  return (
    <li className={`${picked ? "sel" : ""} ${app.just === h.id ? "just" : ""}`} onClick={pick}>
      <div className="h1">
        <Tile x={h} />
        <div className="txt"><button type="button" className={`nm2 ${isPrivate(p, h.goalId) ? "priv" : ""}`} aria-pressed={picked}>{h.name}</button><span>{patternText(h)}{amountText(h) && <i className="lng">, {amountText(h)}</i>}</span></div>
        {!due(p, h, today) ? <span className="when">Rest day</span> : h.type === "yes" ? <Tick on={done} label={h.name} onClick={toggle} /> : (
          <div className="step" onClick={(e) => e.stopPropagation()}>
            <button type="button" aria-label={`Less ${h.name}`} disabled={!amount} onClick={() => app.change([bumpHabit(p, h, today, -step)])}><Icon name="minus" weight={2.8} /></button>
            <span className={done ? "met" : ""}><b>{amount}</b>/{h.target}</span>
            <button type="button" aria-label={`More ${h.name}`} onClick={() => app.change([bumpHabit(p, h, today, step)])}><Icon name="plus" weight={2.8} /></button>
          </div>
        )}
      </div>
      <div className="h2"><Dots p={p} h={h} today={today} /><Run p={p} h={h} today={today} /></div>
    </li>
  );
}

function HabitMonth({ h }: { h: Habit }) {
  const { p, today, open } = useApp(), [back, setBack] = useState(0), first = addMonths(firstOfMonth(today), -back), days = Array.from({ length: daysInMonth(first) }, (_, i) => addDays(first, i));
  const used = weekOf(today).some((d) => habitState(p, h, d, today) === "free");
  return (
    <section className="glass">
      <div className="hd">
        <h2>{h.name} in {monthName(first)}{yearOf(first) === yearOf(today) ? "" : ` ${yearOf(first)}`}</h2>
        <div className="arr">
          <button type="button" aria-label="Month before" disabled={first <= firstOfMonth(p.profile.startedOn)} onClick={() => setBack(back + 1)}><Icon name="chevron-left" /></button>
          <button type="button" aria-label="Next month" disabled={!back} onClick={() => setBack(back - 1)}><Icon name="chevron-right" /></button>
        </div>
        <button type="button" className="ed" aria-label={`Change ${h.name}`} onClick={() => open({ kind: "habit", id: h.id })}><Icon name="pencil" /></button>
      </div>
      <div className="hm">
        <div>
          <div className="mh" aria-hidden><DayLetters /></div>
          <div className={`mg ${h.tile}`}>
            {Array.from({ length: weekday(first) }, (_, i) => <i key={i} className="gapc" />)}
            {days.map((d) => { const s = habitState(p, h, d, today); return <i key={d} className={s} title={longDay(d)}>{s === "on" ? <Icon name="check" weight={4} /> : dayNo(d)}</i>; })}
          </div>
        </div>
        <dl>
          <div><dt>In a row</dt><dd>{many(habitRun(p, h, today), h.pattern === "times" ? "week" : "day")}</dd></div>
          <div><dt>{back ? monthName(first) : "This month"}</dt><dd>{many(days.filter((d) => did(p, h, d)).length, "day")}</dd></div>
          {h.pattern === "times" ? <div><dt>This week</dt><dd>{weekCount(p, h, today)} of {h.times}</dd></div> : <div><dt>Free miss this week</dt><dd>{used ? "Used" : "Still there"}</dd></div>}
        </dl>
      </div>
      {h.pattern === "days" && <p className={`note ${h.tile}`}><i />Striped is a free miss. One a week keeps the run going.</p>}
    </section>
  );
}

export function HabitsPage({ hello }: { hello: React.ReactNode }) {
  const { p, open } = useApp(), [id, setId] = useState<string | null>(null), habit = p.habits.find((h) => h.id === id) ?? p.habits[0];
  return (
    <>
      <div className="top"><div className="hello">{hello}<button type="button" className="streak addb" onClick={() => open({ kind: "habit" })}><Icon name="plus" weight={2.6} /><b>New habit</b></button></div></div>
      <section className="panel glass">
        <div className="p-body">
          <ul className="hl">{p.habits.map((h) => <HabitRow key={h.id} h={h} picked={h === habit} pick={() => setId(h.id)} />)}</ul>
          {!habit && <p className="quiet">No habits yet. Start with one small one.</p>}
        </div>
      </section>
      <div className="wid">{habit && <HabitMonth key={habit.id} h={habit} />}</div>
    </>
  );
}
export function habitsWords(app: Pick<ReturnType<typeof useApp>, "p" | "today">): [string, string] {
  const on = app.p.habits.filter((h) => due(app.p, h, app.today)), done = on.filter((h) => did(app.p, h, app.today)).length;
  return ["Habits", on.length ? `${done} of ${on.length} done today.` : app.p.habits.length ? "A rest day." : "Nothing to keep up yet."];
}
