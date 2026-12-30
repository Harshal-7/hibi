import { useEffect, useRef, useState } from "react";

import { addDays, addMonths, DAY_NAMES, dayMonth, dayName, dayNo, daysBetween, firstOfMonth, lastOfMonth, longDay, many, mondayOf, monthName, monthText, yearOf, type Day } from "@/lib/day";
import { smooth } from "@/lib/dom";
import { thingsOn } from "@/lib/planner/rules";
import type { Planner } from "@/lib/planner/types";

import { Few } from "../bits";
import { Icon } from "../icon";
import { named, Pill } from "./parts";
import type { TrayProps } from "./tools";

const short = (d: Day) => monthName(d).slice(0, 3);
const monthsFrom = (d: Day, n: number) => Array.from({ length: n }, (_, i) => addMonths(firstOfMonth(d), i));
const Year = ({ label, from, say, on, tap }: { label: string; from: Day; say: (month: Day) => string; on: (month: Day) => boolean; tap: (month: Day) => void }) => (
  <div className="c-year" role="group" aria-label={label}>{monthsFrom(from, 12).map((m) => <Pill key={m} on={on(m)} aria-label={say(m)} onClick={() => tap(m)}>{short(m)}</Pill>)}</div>
);

/** The next seven days, each with dots for what is on it. Everything later is in the row below: a month opens its days. */
export function DayTray({ d, set, today, p }: TrayProps & { today: Day; p: Planner }) {
  const date = d.kind === "event" || d.when === "date" ? d.date : null, week = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const [far, setFar] = useState<Day | null>(() => (!d.birthday && date && !week.includes(date) ? date : null));
  const pick = (x: Day) => set({ date: x, when: "date" });
  if (far) return <Weeks value={date} today={today} from={far} pick={pick} back={() => setFar(null)} />;
  if (d.birthday) return <Year label="Month" say={monthName} from={addMonths(today, 1 - Number(today.slice(5, 7)))} on={(m) => short(m) === short(d.date)} tap={(m) => setFar(m < firstOfMonth(today) ? addMonths(m, 12) : m)} />;
  return (
    <>
      <div className="c-days" role="group" aria-label="The next seven days">
        {week.map((x) => {
          const on = thingsOn(p, x, today).filter((i) => i.kind !== "habit");
          return (
            <button key={x} type="button" aria-pressed={x === date} aria-label={`${longDay(x)}, ${many(on.length, "thing")}`} onClick={() => pick(x)}>
              <span>{x === today ? "Today" : dayName(x).slice(0, 3)}</span><b>{dayNo(x)}</b><Few xs={on} />
            </button>
          );
        })}
      </div>
      <div className="c-row c-more" role="group" aria-label="Later" onWheel={(e) => { e.currentTarget.scrollLeft += e.deltaY; }}>
        {d.kind === "todo" && <><Pill on={d.when === "inbox"} onClick={() => set({ when: "inbox" })}>Inbox</Pill><Pill on={d.when === "someday"} onClick={() => set({ when: "someday" })}>Someday</Pill></>}
        {monthsFrom(addDays(today, 7), 12).map((m) => <Pill key={m} on={!!date && !week.includes(date) && firstOfMonth(date) === m} aria-label={monthText(m)} onClick={() => setFar(m < today ? today : m)}>{short(m)}</Pill>)}
      </div>
    </>
  );
}

/** By the end of a month, or by one exact day. */
export function ByTray({ d, set, today }: TrayProps & { today: Day }) {
  const [exact, setExact] = useState(false), isDay = !!d.by && d.by !== lastOfMonth(d.by);
  if (exact) return <Weeks value={d.by} today={today} from={d.by ?? today} pick={(by) => set({ by })} back={() => setExact(false)} />;
  return (
    <>
      <Year label="By the end of" say={(m) => monthText(m)} from={addDays(today, 7)} on={(m) => d.by === lastOfMonth(m)} tap={(m) => set({ by: lastOfMonth(m) })} />
      <div className="c-row c-fill" role="group" aria-label="Date"><Pill quiet on={!d.by} onClick={() => set({ by: null })}>No date</Pill><Pill on={isDay} onClick={() => setExact(true)}>{isDay ? dayMonth(d.by!) : "Exact day"}</Pill></div>
    </>
  );
}

const ROW = 44, YEARS = 10;
/** Weeks without an end, with the months down the side. Only the rows around the view are drawn. */
function Weeks({ value, today, from, pick, back }: { value: Day | null; today: Day; from: Day; pick: (d: Day) => void; back: () => void }) {
  const [first] = useState(() => mondayOf(addMonths(from < today ? from : today, -12))), rowOf = (x: Day) => Math.floor(daysBetween(first, x) / 7), rows = rowOf(addMonths(today, YEARS * 12));
  const [start] = useState(() => rowOf(from)), [top, setTop] = useState(start), box = useRef<HTMLDivElement>(null), side = useRef<HTMLDivElement>(null);
  const month = firstOfMonth(addDays(first, top * 7 + 10));
  useEffect(() => { box.current!.scrollTop = start * ROW; }, [start]);
  useEffect(() => { const on = side.current!.querySelector<HTMLElement>("[aria-pressed=true]"); if (on) side.current!.scrollTop = on.offsetTop - ROW; }, [month]);
  const go = (m: Day) => {
    const el = box.current!, to = rowOf(m) * ROW, far = to - el.scrollTop;
    if (Math.abs(far) > 6 * ROW) el.scrollTop = to - Math.sign(far) * 4 * ROW;
    el.scrollTo({ top: to, behavior: smooth() });
  };
  return (
    <div className="c-cal">
      <button type="button" className="c-near" {...named("Back")} onClick={back}><Icon name="chevron-left" /></button>
      <div className="c-months" ref={side} role="group" aria-label="Months">
        {monthsFrom(first, (YEARS + 1) * 12).map((m, i) => (
          <div key={m}>{(m.slice(5, 7) === "01" || !i) && <span aria-hidden>{yearOf(m)}</span>}<button type="button" aria-pressed={m === month} aria-label={monthText(m)} onClick={() => go(m)}>{short(m)}</button></div>
        ))}
      </div>
      <div className="c-letters" aria-hidden>{DAY_NAMES.map((n) => <span key={n}>{n[0]}</span>)}</div>
      <div className="c-weeks" ref={box} role="group" aria-label="Days" onScroll={(e) => setTop(Math.round(e.currentTarget.scrollTop / ROW))}>
        <div style={{ height: rows * ROW }}>
          {Array.from({ length: 15 }, (_, i) => top - 3 + i).filter((r) => r >= 0 && r < rows).map((r) => (
            <div key={r} style={{ top: r * ROW }}>
              {Array.from({ length: 7 }, (_, i) => addDays(first, r * 7 + i)).map((x) => (
                <button key={x} type="button" data-out={firstOfMonth(x) !== month} data-today={x === today} aria-pressed={x === value} aria-label={`${longDay(x)} ${yearOf(x)}`} onClick={() => pick(x)}>{dayNo(x)}</button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
