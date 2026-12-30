"use client";

import { dayMonth, dayName, dayNo, longDay, many, weekOf } from "@/lib/day";
import { thingsOn } from "@/lib/planner/rules";

import { useApp } from "./app-context";
import { Few } from "./bits";
import { Icon } from "./icon";
import { Quick } from "./quick";
import { Cards, DateNav, DayList, Heads, MainThing, Streak, useDay, useMainAsk, YearWord } from "./today-parts";

/** The week of the day on show, each day with a dot for every event and to-do. Tapping one shows that day. */
function Week() {
  const { p, date, today, setDate } = useApp(), week = weekOf(date);
  return (
    <div className="week glass" role="group" aria-label={`Week of ${dayMonth(week[0])}`}>
      {week.map((d) => {
        const xs = thingsOn(p, d, today).filter((x) => x.kind !== "habit");
        return (
          <button key={d} type="button" className={d < today ? "past" : ""} aria-pressed={d === date} aria-current={d === today ? "date" : undefined} aria-label={`${longDay(d)}, ${many(xs.length, "thing")}`} disabled={d < p.profile.startedOn} onClick={() => setDate(d)}>
            <span>{dayName(d)[0]}</span><b>{dayNo(d)}</b><Few xs={xs} />
          </button>
        );
      })}
    </div>
  );
}

/** Keeps the main thing's place on a day without one, so the week next to it never moves. */
function NoMainThing() {
  const { date, today } = useApp(), { ask, answer } = useMainAsk();
  if (date < today) return <div className="main-thing none"><span className="tile lg" aria-hidden><Icon name="minus" /></span><div className="txt"><small>Main thing</small><b>None that day</b></div></div>;
  return (
    <button type="button" className="main-thing none" onClick={answer}>
      <span className="tile lg" aria-hidden><Icon name="plus" /></span>
      <span className="txt"><small>Main thing</small><b>{ask}</b></span>
    </button>
  );
}

/** Today with the picture on top. */
export function TodayTop({ hello }: { hello: React.ReactNode }) {
  const { main, rest } = useDay();
  return (
    <>
      <div className="top"><DateNav /><div className="hello">{hello}<YearWord /></div></div>
      <span className="pills"><Streak /></span>
      <section className="main-card glass">{main ? <MainThing x={main} /> : <NoMainThing />}</section>
      <Week />
      <section className="panel glass">
        <Quick />
        <div className="p-body"><Heads /><DayList items={rest} /></div>
      </section>
      <Cards />
    </>
  );
}
