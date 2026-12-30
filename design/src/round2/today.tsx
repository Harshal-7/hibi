import { addDays, dayName, daysBetween, many, shortClock, type Day } from "@/lib/day";
import { leaveLine } from "@/lib/dom";
import { rupees } from "@/lib/planner/money";
import { birthdays, partOf, whose } from "@/lib/planner/rules";

import { useApp, type View, type Words } from "@/components/app-context";
import { Tick } from "@/components/bits";
import { Icon } from "@/components/icon";
import { LastTimeToday } from "@/components/last-time";
import { PostcardToday } from "@/components/postcards";
import { Quick } from "@/components/quick";
import { SleepToday } from "@/components/sleep";
import { Cards, DateNav, EmptyDay, Facts, MainThing, Ring, Row, Streak, YearWord } from "@/components/today-parts";

import type { Round2 } from "./data";
import { TileOf } from "./parts";
import { coming, counts, dayOf2, usePay, useRound, type Extra } from "./round";

/** Today, with interviews, follow-ups, bills and Google invites on its one list. */
export function TodayPage({ hello }: { hello: React.ReactNode }) {
  const { p, date, today } = useApp(), { s } = useRound(), items = dayOf2(p, s, date, today), main = items.find((x) => x.main), rest = items.filter((x) => x !== main), ticks = counts(items), empty = items.every((x) => x.kind === "close");
  return (
    <>
      <div className="top"><DateNav /><div className="hello">{hello}<YearWord /></div></div>
      <span className="pills"><Streak /></span>
      <section className="panel glass">
        <div className="p-head"><h2>{date === today ? "Today" : dayName(date)}</h2>{!empty && <Ring done={ticks.filter((x) => x.done).length} total={ticks.length} />}</div>
        <div className="p-body">
          {main && <MainThing x={main} />}
          {/* Only the first two show. Each goes away once it is answered, and makes room for the next. */}
          <SleepToday /><Tomorrow /><BillSoon /><BirthdaySoon /><PostcardToday /><LastTimeToday />
          {empty && <EmptyDay />}
          <div className="list">
            {["Morning", "Afternoon", "Evening"].map((name, i) => {
              const xs = rest.filter((x) => partOf(x.min) === i);
              return xs.length > 0 && <section key={name} className="part"><h3>{name}</h3><ul>{xs.map((x) => (x.more ? <More key={x.id} x={x} /> : <Row key={x.id} x={x} />))}</ul></section>;
            })}
          </div>
        </div>
        <Quick />
      </section>
      <Cards />
    </>
  );
}

/** A row that round 2 puts on the list. */
function More({ x }: { x: Extra }) {
  const { today, date, toast } = useApp(), { s, act, goTo, show } = useRound(), pay = usePay(), early = date > today;
  if (x.more === "invite") return (
    <li className="row invite"><TileOf x={x} /><div className="txt"><button type="button" className="nm2 whole" onClick={() => show({ is: "invite", id: x.ref })}><b>{x.title}</b></button><Facts x={{ ...x, meta: `${x.meta}, from Google` }} /></div></li>
  );
  if (x.more === "follow") return (
    <li className={`row ${x.done ? "done" : ""}`}><TileOf x={x} /><div className="txt"><button type="button" className="nm2 whole" onClick={() => goTo("Work")}><b>{x.title}</b></button><Facts x={x} /></div>{x.done ? <span className="tick" role="img" aria-label="Done" aria-checked><Icon name="check" weight={3.4} /></span> : <Icon name="chevron-right" />}</li>
  );
  if (x.more === "bill") {
    const b = s.bills.find((y) => y.id === x.ref)!, tap = () => (early ? toast(`${dayName(date)} isn’t here yet.`) : x.done ? toast("Paid. Change it under Money, Bills.") : pay(b, `Paid: ${b.name}, ${rupees(b.amount)}. It’s on the river too.`));
    return <li className={`row ${x.done ? "done" : ""}`} onClick={tap}><TileOf x={x} /><div className="txt"><b>{x.title}</b><span><i>{x.done ? "Paid" : "Bill"}</i><i className="priv">{rupees(b.amount)}</i></span></div><Tick on={x.done} label={`${x.title}, paid`} onClick={tap} /></li>;
  }
  const i = s.interviews.find((y) => y.id === x.ref)!, ready = i.list.filter((y) => y.k).length;
  const tap = () => (early ? toast(`${dayName(date)} isn’t here yet.`) : act(i.done ? "Back on the list" : `Done: ${i.who}`, (was) => ({ interviews: was.interviews.map((y) => (y.id === i.id ? { ...y, done: !y.done } : y)) })));
  return (
    <li className={`row ${x.done ? "done" : ""}`} onClick={tap}>
      <TileOf x={x} />
      <div className="txt"><b>{x.title}</b><Facts x={x} /></div>
      <span className="two-ends">{!x.done && <button type="button" className="mini" aria-label={`Prep for ${i.who}${i.list.length ? `, ${ready} of ${i.list.length} ready` : ""}`} onClick={(e) => { e.stopPropagation(); show({ is: "interview", id: i.id }); }}>Prep{i.list.length > 0 && ` ${ready}/${i.list.length}`}</button>}<Tick on={x.done} label={x.title} onClick={tap} /></span>
    </li>
  );
}

/** The day before an interview, until its checklist is ticked. */
function Tomorrow() {
  const { date, today } = useApp(), { s, show } = useRound(), x = date === today ? coming(s, today).find((y) => y.date === addDays(today, 1) && !(y.list.length && y.list.every((z) => z.k))) : undefined;
  return x && <button type="button" className={`heads soon ${x.tile}`} onClick={() => show({ is: "interview", id: x.id })}><Icon name="briefcase" /><span>{x.who} is tomorrow at {shortClock(x.min)}</span><b>Prepare</b></button>;
}
/** From a week before a bill on, once. What is taken every month by itself needs no word. */
export const soonBill = (s: Round2, today: Day) => s.bills.filter((b) => { const n = daysBetween(today, b.next); return n > 0 && n < 8 && !s.told.includes(`${b.id}${b.next}`) && !(b.auto && b.every === "month"); }).sort((a, b) => a.next.localeCompare(b.next))[0];
function BillSoon() {
  const { date, today } = useApp(), { s, set } = useRound(), b = date === today ? soonBill(s, today) : undefined;
  if (!b) return null;
  const n = daysBetween(today, b.next);
  return <button type="button" className={`heads soon ${b.tile}`} onClick={(e) => { leaveLine(e); set((was) => ({ told: [...was.told, `${b.id}${b.next}`] })); }}><Icon name="wallet" /><span>{b.name}, <i className="priv">{rupees(b.amount)}</i>, {n === 1 ? "is due tomorrow" : n === 7 ? "is due in a week" : `is due in ${n} days`}</span><b>Got it</b></button>;
}
/** As in the app: a week before a birthday. */
function BirthdaySoon() {
  const { p, date, open } = useApp(), x = birthdays(p, date).find((b) => b.in === 7 && !p.todos.some((t) => t.title.startsWith(`Gift for ${whose(b.event.title)}`)));
  return x && <button type="button" className="heads pink" onClick={() => open({ kind: "todo", pre: { title: `Gift for ${whose(x.event.title)}`, date } })}><Icon name="cake" /><span>{whose(x.event.title)}’s birthday is in a week</span><b>Plan a gift</b></button>;
}

/** As in the app, counting the new things too. */
export function todayWords({ p, date, today }: View, s: Round2, hello: string, scene: { unit: string; goal: string; end: string }): Words {
  const items = counts(dayOf2(p, s, date, today)), done = items.filter((x) => x.done).length, left = items.length - done, nothing = items.every((x) => x.kind === "close");
  if (date < today) return [`Fill in ${dayName(date)}`, nothing ? "Nothing was planned." : left ? `${done} of ${items.length} done. Tick what you did.` : "Everything is ticked."];
  if (date > today) return [`Plan ${dayName(date)}`, items.length ? `${many(items.length, "thing")} planned.` : "Nothing planned yet."];
  return [<>{hello}{p.profile.name && <span className="nm">, {p.profile.name}</span>}</>, !left ? scene.end : nothing ? "Nothing planned yet." : `${done} of ${items.length} done. ${many(left, scene.unit).replace(" ", " ")} ${scene.goal}.`];
}
