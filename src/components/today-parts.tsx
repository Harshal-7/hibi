"use client";

import { addDays, dayName, many, monthName, shortDay, yearOf } from "@/lib/day";
import { birthdays, dayStreak, goalFacts, habitsOnToday, isPrivate, partOf, patternText, todayList, toggleItem, whose, type Item } from "@/lib/planner/rules";

import { newId, spoken, useApp, type View, type Words } from "./app-context";
import { Arrows, DayLetters, Dots, goalWhen, Left, lowerFirst, Nothing, Priv, Run, Tick, Way } from "./bits";
import { Icon, Tile } from "./icon";
import { LastTimeToday } from "./last-time";
import { PostcardToday } from "./postcards";
import { SleepToday } from "./sleep";

/** The pieces of Today. Each layout (today.tsx, today-top.tsx, today-route.tsx) puts them together its own way. */

/** The day on show: everything on it in order, and the one main thing. `empty` when closing it is all there is to do. */
export function useDay() {
  const { p, date, today } = useApp(), items = todayList(p, date, today), main = items.find((x) => x.main);
  return { items, main, rest: items.filter((x) => x !== main), done: items.filter((x) => x.done).length, empty: nothingOn(items) };
}
const nothingOn = (items: Item[]) => items.every((x) => x.kind === "close");
/** Ticks something, or says why it can't be ticked yet. */
export function useToggle() {
  const app = useApp();
  return (x: Item) => {
    if (x.kind === "close" && !x.done) return app.closeDay();
    if (app.date > app.today && x.kind !== "todo") return app.toast(`${dayName(app.date)} isn’t here yet.`);
    app.tick(x.id, toggleItem(app.p, x, app.date, app.today, newId));
  };
}
/** The name on a row. A tap opens it to change, and only the circle ticks. "Close the day" opens its own sheet, also to change its line later. */
export function Name({ x }: { x: Item }) {
  const { open, closeDay } = useApp();
  return <button type="button" className="nm2 whole" aria-haspopup="dialog" onClick={() => (x.kind === "close" ? closeDay() : open({ kind: x.kind === "birthday" ? "event" : x.kind, id: x.id }))}><Priv on={x.priv}>{x.title}</Priv></button>;
}
export const Facts = ({ x }: { x: Item }) => <span>{x.at && <time>{x.at}</time>}<i><Priv as="i" on={x.priv}>{x.meta}</Priv></i></span>;

export function Row({ x }: { x: Item }) {
  const app = useApp(), toggle = useToggle();
  return (
    <li className={`row ${x.done ? "done" : ""} ${app.just === x.id ? "just" : ""}`} data-id={x.id}>
      <Tile x={x} />
      <div className="txt"><Name x={x} /><Facts x={x} /></div>
      <Tick on={x.done} label={spoken(app, x.title, x.priv)} onClick={() => toggle(x)} />
    </li>
  );
}
export function MainThing({ x }: { x: Item }) {
  const app = useApp(), toggle = useToggle();
  return (
    <div className={`main-thing ${x.done ? "done" : ""} ${app.just === x.id ? "just" : ""}`} data-id={x.id}>
      <Tile x={x} size="lg" />
      <div className="txt"><small>Main thing</small><Name x={x} /><Facts x={x} /></div>
      <Tick on={x.done} label={spoken(app, x.title, x.priv)} onClick={() => toggle(x)} />
    </div>
  );
}
/** The question for a day without a main thing, and the form that answers it. */
export function useMainAsk() {
  const { date, today, open } = useApp();
  return { ask: `What matters most ${date === today ? "today" : `on ${dayName(date)}`}?`, answer: () => open({ kind: "todo", pre: { date, main: true } }) };
}
/** The first step on an empty day. One that is over has none. */
export function EmptyDay() {
  const { date, today } = useApp(), { ask, answer } = useMainAsk();
  return date >= today && <Nothing text={ask} step="Add a main thing" onClick={answer} />;
}
/** Morning, afternoon, evening. */
export function DayList({ items }: { items: Item[] }) {
  return (
    <div className="list">
      {["Morning", "Afternoon", "Evening"].map((name, i) => {
        const xs = items.filter((x) => partOf(x.min) === i);
        return xs.length > 0 && <section key={name} className="part"><h3>{name}</h3><ul>{xs.map((x) => <Row key={x.id} x={x} />)}</ul></section>;
      })}
    </div>
  );
}

export function DateNav() {
  const { p, date, today, setDate } = useApp();
  return (
    <div className="date">
      <Arrows names={["Day before", "Next day"]} back={date > p.profile.startedOn && (() => setDate(addDays(date, -1)))} on={() => setDate(addDays(date, 1))}><span aria-live="polite">{shortDay(date)}<i>{monthName(date).slice(3)}</i></span></Arrows>
      {date !== today && <button type="button" className="back" onClick={() => setDate(today)}>Today</button>}
    </div>
  );
}
/** The word of the year. In the last days of a year without one, next year's shows already. */
export function YearWord() {
  const { p, date, today } = useApp(), { words } = p.profile, year = words[yearOf(date)] ? yearOf(date) : yearOf(today) + 1;
  return words[year] && <p className="streak year"><Icon name="sparkles" /><span>{year}</span><b>{words[year]}</b></p>;
}
export function Streak() {
  const { p, today } = useApp(), streak = dayStreak(p, today);
  return <span className="streak" title="Days closed in a row"><Icon name="flame" fill="currentColor" /><b><span key={streak} className="up">{streak}</span><i>{streak === 1 ? " day" : " days"}</i></b></span>;
}
export function Ring({ done, total }: { done: number; total: number }) {
  return <span className="ring" role="img" aria-label={`${done} of ${total} done`}><svg viewBox="0 0 40 40" aria-hidden><circle cx="20" cy="20" r="16" /><circle className="f" cx="20" cy="20" r="16" pathLength="100" strokeDasharray={`${total ? (done / total) * 100 : 0} 100`} /></svg><b>{`${done}/${total}`}</b></span>;
}
/** The two cards beside the day. */
export const Cards = () => <div className="wid"><section className="glass"><HabitsWeek /></section><section className="glass"><GoalsShort /></section></div>;
/** What there is to know today, above the list. Only the first two show (today.css). Each goes away once it is answered, and makes room. */
export const Heads = () => <><SleepToday /><BirthdaysSoon /><PostcardToday /><LastTimeToday /></>;
/** A week before a birthday: time to plan a gift, until there is a to-do for it. */
function BirthdaysSoon() {
  const { p, date, open } = useApp(), soon = birthdays(p, date).filter((b) => b.in === 7).map((b) => ({ id: b.event.id, who: whose(b.event.title), title: `Gift for ${whose(b.event.title)}` }));
  return soon.filter((x) => !p.todos.some((t) => t.title.startsWith(x.title))).map(({ id, who, title }) => (
    <button key={id} type="button" className="heads pink" onClick={() => open({ kind: "todo", pre: { title, date } })}>
      <Icon name="cake" /><span>{who}’s birthday is in a week</span><b>Plan a gift</b>
    </button>
  ));
}

function HabitsWeek() {
  const { p, today, open, go } = useApp(), habits = habitsOnToday(p);
  return (
    <>
      <div className="hd"><h2>Habits</h2>{habits.length > 0 && <div className="h-days" aria-hidden><DayLetters today={today} /></div>}</div>
      <div className="habits">
        {habits.map((h) => (
          <div key={h.id} className="habit"><Tile x={h} size="sm" /><div className="txt"><Priv on={isPrivate(p, h.goalId)}>{h.name}</Priv><span>{patternText(h)}</span></div><Dots p={p} h={h} today={today} /><Run p={p} h={h} today={today} /></div>
        ))}
        {!habits.length && (p.habits.length ? <Nothing text="No habits on this card." step="Choose in Settings" onClick={() => go("Settings")} /> : <Nothing text="No habits yet. Start with something small." step="New habit" onClick={() => open({ kind: "habit" })} />)}
      </div>
    </>
  );
}
/** The first three goals. */
function GoalsShort() {
  const { p, today, open, go } = useApp(), n = p.goals.length;
  return (
    <>
      <div className="hd"><h2>Goals</h2>{n > 2 && <button type="button" className="all" aria-label={`All ${n} goals`} onClick={() => go("Goals")}>All {n}<Icon name="chevron-right" /></button>}</div>
      <div className="goals">
        {p.goals.slice(0, 3).map((g) => {
          const f = goalFacts(p, g, today);
          return (
            <div key={g.id} className="goal">
              <div className="txt"><Priv on={g.priv}>{g.name}</Priv><Priv as="span" on={g.priv}>{g.by ? [goalWhen(g, today), g.note].filter(Boolean).join(", ") : f.now ? `Now: ${lowerFirst(f.now.t)}` : f.total ? "All steps done" : "No steps yet"}</Priv></div>
              <Left f={f} />
              <Way at={f.progress} />
            </div>
          );
        })}
        {!n && <Nothing text="No goals yet. What do you want this year?" step="New goal" onClick={() => open({ kind: "goal" })} />}
      </div>
    </>
  );
}

/** The two lines under the date: a greeting today, what to do with another day. */
export function todayWords(app: View, hello: string, scene: { unit: string; goal: string; end: string }): Words {
  const { p, date, today } = app, items = todayList(p, date, today), done = items.filter((x) => x.done).length, left = items.length - done;
  if (date < today) return [`Fill in ${dayName(date)}`, nothingOn(items) ? "Nothing was planned." : left ? `${done} of ${items.length} done. Tick what you did.` : "Everything is ticked."];
  if (date > today) return [`Plan ${dayName(date)}`, items.length ? `${many(items.length, "thing")} planned.` : "Nothing planned yet."];
  return [<>{hello}{p.profile.name && <span className="nm">, {p.profile.name}</span>}</>, !left ? scene.end : nothingOn(items) ? "Nothing planned yet." : `${done} of ${items.length} done. ${many(left, scene.unit).replace(" ", "\u00a0")} ${scene.goal}.`];
}
