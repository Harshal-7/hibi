"use client";

import { useRef, useState } from "react";

import { addDays, addMonths, dayNo, daysInMonth, firstOfMonth, longDay, many, monthName, monthText, weekday, weekOf } from "@/lib/day";
import { amountOn, amountText, bumpHabit, did, due, habitRun, habitState, isPrivate, patternText, stepOf, toggleItem, thingsOn, weekCount } from "@/lib/planner/rules";
import type { Habit } from "@/lib/planner/types";

import { newId, spoken, useApp, type View, type Words } from "./app-context";
import { Arrows, Count, DayLetters, Dots, Nothing, Priv, Run, Tick } from "./bits";
import { Icon, Tile } from "./icon";

function HabitRow({ h, picked, pick }: { h: Habit; picked: boolean; pick: () => void }) {
  const app = useApp(), { p, today } = app, amount = amountOn(p, h, today), done = did(p, h, today), step = stepOf(h.target), name = spoken(app, h.name, isPrivate(p, h.goalId));
  const toggle = () => { const x = thingsOn(p, today, today).find((i) => i.id === h.id); if (x) app.tick(h.id, toggleItem(p, x, today, today, newId)); };
  return (
    <li className={`${h.tile} ${picked ? "sel" : ""} ${app.just === h.id ? "just" : ""}`}>
      <div className="h1">
        <Tile x={h} />
        <div className="txt"><button type="button" className="nm2 whole" aria-pressed={picked} onClick={pick}><Priv on={isPrivate(p, h.goalId)}>{h.name}</Priv></button><span>{patternText(h)}{amountText(h) && <i className="wide">, {amountText(h)}</i>}</span></div>
        {!due(p, h, today) ? <span className="when">{h.pattern === "times" ? "Done this week" : "Rest day"}</span> : h.type === "yes" ? <Tick on={done} label={name} onClick={toggle} /> : (
          <Count names={[`Less ${name}`, `More ${name}`]} less={amount > 0 && (() => app.change([bumpHabit(p, h, today, -step)]))} more={() => app.change([bumpHabit(p, h, today, step)])} n={amount} unit={`/${h.target}`} met={done} />
        )}
      </div>
      <div className="h2"><Dots p={p} h={h} today={today} /><Run p={p} h={h} today={today} /></div>
    </li>
  );
}

function HabitMonth({ h }: { h: Habit }) {
  const app = useApp(), { p, today, open } = app, [back, setBack] = useState(0), first = addMonths(firstOfMonth(today), -back), days = Array.from({ length: daysInMonth(first) }, (_, i) => addDays(first, i));
  const used = weekOf(today).some((d) => habitState(p, h, d, today) === "free");
  return (
    <section className="glass">
      <div className="mhead">
        <h2><Priv on={isPrivate(p, h.goalId)}>{h.name}</Priv></h2>
        <button type="button" className="ed" aria-label={`Change ${spoken(app, h.name, isPrivate(p, h.goalId))}`} onClick={() => open({ kind: "habit", id: h.id })}><Icon name="pencil" /></button>
        <div className="arr">
          <Arrows names={["Month before", "Next month"]} back={first > firstOfMonth(p.profile.startedOn) && (() => setBack(back + 1))} on={back > 0 && (() => setBack(back - 1))}><b aria-live="polite">{monthText(first, today)}</b></Arrows>
        </div>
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
          {h.pattern === "times" ? <div><dt>This week</dt><dd>{weekCount(p, h, today)} of {h.times}</dd></div> : <div><dt>Free miss<span className="wide"> this week</span></dt><dd>{used ? "Used" : "1 left"}</dd></div>}
        </dl>
      </div>
      {h.pattern === "days" && <p className={`note ${h.tile}`}><i />Striped is a free miss. One a week keeps the run going.</p>}
    </section>
  );
}

export function HabitsPage({ hello }: { hello: React.ReactNode }) {
  const { p, open } = useApp(), [id, setId] = useState<string | null>(null), habit = p.habits.find((h) => h.id === id) ?? p.habits[0], month = useRef<HTMLDivElement>(null);
  // On a phone the month is far below the list, so picking a habit goes there.
  const pick = (h: Habit) => { setId(h.id); requestAnimationFrame(() => month.current?.scrollIntoView({ block: "nearest" })); };
  return (
    <>
      <div className="top"><div className="hello">{hello}<button type="button" className="streak addb" onClick={() => open({ kind: "habit" })}><Icon name="plus" weight={2.6} /><b>New habit</b></button></div></div>
      <section className="panel glass">
        <div className="p-body">
          <ul className="hl">{p.habits.map((h) => <HabitRow key={h.id} h={h} picked={h === habit} pick={() => pick(h)} />)}</ul>
          {!habit && <Nothing text="No habits yet." more="Start with something small that you can do most days, like reading ten pages." />}
        </div>
      </section>
      <div className="wid" ref={month}>{habit && <HabitMonth key={habit.id} h={habit} />}</div>
    </>
  );
}
export function habitsWords(app: View): Words {
  const on = app.p.habits.filter((h) => due(app.p, h, app.today)), done = on.filter((h) => did(app.p, h, app.today)).length;
  return ["Habits", on.length ? `${done} of ${on.length} done today.` : app.p.habits.length ? "A rest day." : "Nothing to keep up yet."];
}
