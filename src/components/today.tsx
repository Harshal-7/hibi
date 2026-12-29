"use client";

import { addDays, dayMonth, dayName, daysBetween, longDay, many, yearOf } from "@/lib/day";
import { birthdays, dayStreak, goalFacts, isPrivate, partOf, patternText, todayList, toggleItem, whose, type Item } from "@/lib/planner/rules";

import { newId, useApp } from "./app-context";
import { DayLetters, Dots, lowerFirst, Priv, Run, Tick, Way } from "./bits";
import { Icon, Tile } from "./icon";
import { Quick } from "./quick";

function useToggle() {
  const app = useApp();
  return (x: Item) => {
    if (x.kind === "close" && !x.done) return app.closeDay();
    if (app.date > app.today && x.kind !== "todo") return app.toast(`${dayName(app.date)} isn’t here yet.`);
    app.tick(x.id, toggleItem(app.p, x, app.date, app.today, newId));
  };
}

function Row({ x }: { x: Item }) {
  const { just } = useApp(), toggle = useToggle();
  return (
    <li className={`row ${x.done ? "done" : ""} ${just === x.id ? "just" : ""}`} data-id={x.id} onClick={() => toggle(x)}>
      <Tile x={x} />
      <div className="txt"><Priv on={x.priv}>{x.title}</Priv><span>{x.at && <time>{x.at}</time>}<i className={x.priv ? "priv" : ""}>{x.meta}</i></span></div>
      <Tick on={x.done} label={x.title} />
    </li>
  );
}

function MainThing({ x }: { x: Item }) {
  const { just } = useApp(), toggle = useToggle();
  return (
    <div className={`main-thing ${x.done ? "done" : ""} ${just === x.id ? "just" : ""}`} data-id={x.id} onClick={() => toggle(x)}>
      <Tile x={x} size="lg" />
      <div className="txt"><small>Main thing</small><Priv on={x.priv}>{x.title}</Priv><span>{x.at && <time>{x.at}</time>}<i className={x.priv ? "priv" : ""}>{x.meta}</i></span></div>
      <Tick on={x.done} label={x.title} />
    </div>
  );
}

export function TodayPage({ hello }: { hello: React.ReactNode }) {
  const app = useApp(), { p, date, today } = app, n = daysBetween(today, date);
  const items = todayList(p, date, today), main = items.find((x) => x.main), rest = items.filter((x) => x !== main), done = items.filter((x) => x.done).length;
  const streak = dayStreak(p, today), word = p.profile.words[yearOf(date)] ?? p.profile.words[yearOf(today) + 1];
  const soon = birthdays(p, date).filter((b) => b.in === 7);
  return (
    <>
      <div className="top">
        <div className="date">
          <button type="button" aria-label="Day before" onClick={() => app.setDate(addDays(date, -1))}><Icon name="chevron-left" /></button>
          <span>{`${dayName(date).slice(0, 3)}, ${dayMonth(date)}`}</span>
          <button type="button" aria-label="Next day" onClick={() => app.setDate(addDays(date, 1))}><Icon name="chevron-right" /></button>
          {n !== 0 && <button type="button" className="back" onClick={() => app.setDate(today)}>Today</button>}
        </div>
        <div className="hello">{hello}{word && <p className="streak year"><Icon name="sparkles" /><span>{p.profile.words[yearOf(date)] ? yearOf(date) : yearOf(today) + 1}</span><b>{word}</b></p>}</div>
      </div>
      <span className="pills"><span className="streak" title="Days closed in a row"><Icon name="flame" fill="currentColor" /><b><span key={streak} className="up">{streak}</span>{streak === 1 ? " day" : " days"}</b></span></span>
      <section className="panel glass">
        <div className="p-head">
          <h2>{n === 0 ? "Today" : dayName(date)}</h2>
          <span className="ring"><svg viewBox="0 0 40 40" aria-hidden><circle cx="20" cy="20" r="16" /><circle className="f" cx="20" cy="20" r="16" pathLength="100" strokeDasharray={`${items.length ? (done / items.length) * 100 : 0} 100`} /></svg><b>{`${done}/${items.length}`}</b></span>
        </div>
        <div className="p-body">
          {main && <MainThing x={main} />}
          {soon.map((b) => (
            <button key={b.event.id} type="button" className="heads" onClick={() => app.open({ kind: "todo", pre: { title: `Gift for ${whose(b.event.title)}`, date } })}>
              <Icon name="cake" /><span>{b.event.title} is in a week</span><b>Plan a gift</b>
            </button>
          ))}
          <div className="list">
            {["Morning", "Afternoon", "Evening"].map((name, i) => {
              const xs = rest.filter((x) => partOf(x.min) === i);
              return xs.length > 0 && <section key={name} className="part"><h3>{name}</h3><ul>{xs.map((x) => <Row key={x.id} x={x} />)}</ul></section>;
            })}
            {!items.length && <p className="moved">Nothing planned for {longDay(date)} yet.</p>}
          </div>
        </div>
        <Quick />
      </section>
      <div className="wid">
        <section className="glass">
          <div className="hd"><h2>Habits</h2>{p.habits.length > 0 && <div className="h-days" aria-hidden><DayLetters today={today} /></div>}</div>
          <div className="habits">
            {p.habits.slice(0, 3).map((h) => (
              <div key={h.id} className="habit"><Tile x={h} size="sm" /><div className="txt"><Priv on={isPrivate(p, h.goalId)}>{h.name}</Priv><span>{patternText(h)}</span></div><Dots p={p} h={h} today={today} /><Run p={p} h={h} today={today} /></div>
            ))}
            {!p.habits.length && <p className="quiet">No habits yet.</p>}
          </div>
        </section>
        <section className="glass">
          <div className="hd"><h2>Goals</h2></div>
          <div className="goals">
            {p.goals.slice(0, 2).map((g) => {
              const f = goalFacts(p, g, today);
              return (
                <div key={g.id} className="goal">
                  <div className="txt"><Priv on={g.priv}>{g.name}</Priv><span className={g.priv ? "priv" : ""}>{g.by ? `${dayMonth(g.by)}${g.note ? `, ${g.note}` : ""}` : f.now ? `Now: ${lowerFirst(f.now.t)}` : f.total ? "All steps done" : "No steps yet"}</span></div>
                  <div className="big"><b>{f.days ?? `${f.done}/${f.total}`}</b><span>{f.days != null ? "days" : "steps"}</span></div>
                  <Way at={f.progress} />
                </div>
              );
            })}
            {!p.goals.length && <p className="quiet">No goals yet.</p>}
          </div>
        </section>
      </div>
    </>
  );
}

/** The two lines under the date: a greeting today, what to do with another day. */
export function todayWords(app: Pick<ReturnType<typeof useApp>, "p" | "date" | "today">, hello: string, scene: { unit: string; goal: string; end: string }): [React.ReactNode, string] {
  const { p, date, today } = app, items = todayList(p, date, today), done = items.filter((x) => x.done).length, left = items.length - done;
  if (date < today) return [`Fill in ${dayName(date)}`, `${done} of ${items.length} done. Tick what you did.`];
  if (date > today) return [`Plan ${dayName(date)}`, items.length ? `${many(items.length, "thing")} planned.` : "Nothing planned yet."];
  return [<>{hello}{p.profile.name && <span className="nm">, {p.profile.name}</span>}</>, left ? `${done} of ${items.length} done. ${many(left, scene.unit)} ${scene.goal}.` : scene.end];
}
