"use client";

import { dayName } from "@/lib/day";

import { useApp } from "./app-context";
import { Quick } from "./quick";
import { Cards, DateNav, DayList, EmptyDay, Heads, MainThing, Ring, Streak, useDay, YearWord } from "./today-parts";

/** Today with the picture all around. */
export function TodayPage({ hello }: { hello: React.ReactNode }) {
  const { date, today } = useApp(), { items, main, rest, done, empty } = useDay();
  return (
    <>
      <div className="top"><DateNav /><div className="hello">{hello}<YearWord /></div></div>
      <span className="pills"><Streak /></span>
      <section className="panel glass">
        <div className="p-head"><h2>{date === today ? "Today" : dayName(date)}</h2>{!empty && <Ring done={done} total={items.length} />}</div>
        <div className="p-body">
          {main && <MainThing x={main} />}
          <Heads />
          {empty && <EmptyDay />}
          <DayList items={rest} />
        </div>
        <Quick />
      </section>
      <Cards />
    </>
  );
}
