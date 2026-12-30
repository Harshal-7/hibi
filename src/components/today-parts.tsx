"use client";

import { addDays, dayName, daysBetween, many, monthName, shortClock, shortDay, yearOf } from "@/lib/day";
import { leaveLine } from "@/lib/dom";
import { payBill, soonBill } from "@/lib/planner/bills";
import { rupees } from "@/lib/planner/money";
import { birthdays, counted, dayStreak, goalFacts, habitsOnToday, isPrivate, partOf, patternText, todayList, toggleItem, whose, type Item } from "@/lib/planner/rules";
import { coming, isReady, readyOf } from "@/lib/planner/work";

import { newId, spoken, useApp, type View, type Words } from "./app-context";
import { Arrows, DayLetters, Dots, goalWhen, Left, lowerFirst, Nothing, Priv, Run, Tick, Way } from "./bits";
import { BillForm } from "./bill-form";
import { Icon, Tile } from "./icon";
import { InterviewSheet, InviteSheet } from "./interview";
import { LastTimeToday } from "./last-time";
import { MonthEnd } from "./money-pages";
import { PostcardToday } from "./postcards";
import { SleepToday } from "./sleep";

/** The pieces of Today. Each layout (today.tsx, today-top.tsx, today-route.tsx) puts them together its own way. */

/** The day on show: everything on it in order, and the one main thing. `empty` when closing it is all there is to do. */
export function useDay() {
  const { p, date, today } = useApp(), items = todayList(p, date, today), main = items.find((x) => x.main), ticks = counted(items);
  return { items, main, rest: items.filter((x) => x !== main), done: ticks.filter((x) => x.done).length, total: ticks.length, empty: nothingOn(items) };
}
const nothingOn = (items: Item[]) => items.every((x) => x.kind === "close");
/** Ticks something, or says why it can't be ticked yet. */
export function useToggle() {
  const app = useApp();
  return (x: Item) => {
    if (x.kind === "close" && !x.done) return app.closeDay();
    if (app.date > app.today && x.kind !== "todo") return app.toast(`${dayName(app.date)} isn’t here yet.`);
    const changes = toggleItem(app.p, x, app.date, app.today, newId), old = x.kind === "bill" && !x.done && app.p.bills.find((b) => b.id === x.id);
    app.tick(x.id, changes);
    if (old) app.toast(`Paid: ${x.title}. It’s on the river too.`, payBill(app.p, old, app.date).undo);
  };
}
/** The name on a row. A tap opens it to change, and only the circle ticks. "Close the day" opens its own sheet, also to change its line later. */
export function Name({ x }: { x: Item }) {
  const openItem = useOpen();
  return <button type="button" className="nm2 whole" aria-haspopup={x.kind === "follow" ? undefined : "dialog"} onClick={() => openItem(x)}><Priv on={x.priv && x.kind !== "follow"}>{x.title}</Priv></button>;
}
/** Opens whatever stands on a day, each in its own form. The people to write to are on Work. */
export function useOpen() {
  const { open, show, go, closeDay } = useApp();
  return (x: Item) => {
    if (x.kind === "close") return closeDay();
    if (x.kind === "follow") return go("Work");
    if (x.kind === "interview") return show((close) => <InterviewSheet id={x.id} onClose={close} />);
    if (x.kind === "invite") return show((close) => <InviteSheet id={x.id} onClose={close} />);
    if (x.kind === "bill") return show((close) => <BillForm id={x.id} onClose={close} />);
    open({ kind: x.kind === "birthday" ? "event" : x.kind, id: x.id });
  };
}
export const Facts = ({ x }: { x: Item }) => (
  <span>{x.at && <time>{x.at}</time>}{x.kind === "bill" ? <><i>{x.done ? "Paid" : "Bill"}</i><Priv as="i">{x.meta}</Priv></> : <i><Priv as="i" on={x.priv && x.kind !== "interview"}>{x.meta}</Priv>{x.kind === "invite" && ", from Google"}</i>}</span>
);
/** The end of a row: a circle to tick. An invite has none, and the people to write to are ticked on Work. An interview opens its checklist here too. */
export function End({ x }: { x: Item }) {
  const app = useApp(), toggle = useToggle(), openItem = useOpen();
  if (x.kind === "invite") return null;
  if (x.kind === "follow") return x.done ? <span className="tick" role="img" aria-label="Done" data-on><Icon name="check" weight={3.4} /></span> : <Icon name="chevron-right" />;
  const tick = <Tick on={x.done} label={x.kind === "bill" ? `${x.title}, paid` : spoken(app, x.title, x.priv)} onClick={() => toggle(x)} />, talk = x.kind === "interview" && !x.done ? app.p.interviews.find((y) => y.id === x.id) : undefined;
  if (!talk) return tick;
  return <span className="two-ends"><button type="button" className="mini" aria-label={`Prep for ${spoken(app, x.title, true)}${talk.list.length ? `, ${readyOf(talk)} of ${talk.list.length} ready` : ""}`} onClick={() => openItem(x)}>Prep{talk.list.length > 0 && ` ${readyOf(talk)}/${talk.list.length}`}</button>{tick}</span>;
}

export function Row({ x }: { x: Item }) {
  const app = useApp();
  return (
    <li className={`row ${x.done ? "done" : ""} ${app.just === x.id ? "just" : ""}`} data-id={x.id} data-kind={x.kind}>
      <Tile x={x} hollow={x.kind === "invite"} />
      <div className="txt"><Name x={x} /><Facts x={x} /></div>
      <End x={x} />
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
export const Heads = () => <><SleepToday /><Tomorrow /><BillSoon /><MonthEnd /><BirthdaysSoon /><PostcardToday /><LastTimeToday /></>;
/** The day before an interview, until everything on its checklist is ticked. */
function Tomorrow() {
  const app = useApp(), { p, date, today, show } = app, x = date === today ? coming(p, today).find((y) => y.date === addDays(today, 1) && !isReady(y)) : undefined;
  return x && <button type="button" className={`heads soon ${x.tile}`} onClick={() => show((close) => <InterviewSheet id={x.id} onClose={close} />)}><Icon name="briefcase" /><span><Priv as="i">{x.who}</Priv> is tomorrow at {shortClock(x.min)}</span><b>Prepare</b></button>;
}
/** From a week before a bill on, once. */
function BillSoon() {
  const { p, date, today, change } = useApp(), b = date === today ? soonBill(p, today) : undefined;
  if (!b) return null;
  const n = daysBetween(today, b.next);
  return <button type="button" className={`heads soon ${b.tile}`} onClick={(e) => { leaveLine(e); change([{ do: "bill", row: { ...b, told: b.next } }]); }}><Icon name="wallet" /><span>{b.name}, <Priv as="i">{rupees(b.amount)}</Priv>, is due {n === 1 ? "tomorrow" : n === 7 ? "in a week" : `in ${n} days`}</span><b>Got it</b></button>;
}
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
  const { p, date, today } = app, all = todayList(p, date, today), items = counted(all), done = items.filter((x) => x.done).length, left = items.length - done;
  if (date < today) return [`Fill in ${dayName(date)}`, nothingOn(all) ? "Nothing was planned." : left ? `${done} of ${items.length} done. Tick what you did.` : "Everything is ticked."];
  if (date > today) return [`Plan ${dayName(date)}`, items.length ? `${many(items.length, "thing")} planned.` : "Nothing planned yet."];
  return [<>{hello}{p.profile.name && <span className="nm">, {p.profile.name}</span>}</>, !left ? scene.end : nothingOn(all) ? "Nothing planned yet." : `${done} of ${items.length} done. ${many(left, scene.unit).replace(" ", "\u00a0")} ${scene.goal}.`];
}
