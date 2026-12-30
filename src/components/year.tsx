"use client";

import { useRef, useState } from "react";

import { addDays, dayName, longDay, many, shortDay, yearOf, type Day } from "@/lib/day";
import { smooth } from "@/lib/dom";
import { amountText, isPrivate, thingsOn } from "@/lib/planner/rules";
import { MOODS, type Habit } from "@/lib/planner/types";
import { daysIn, firstDay, flowerOf, habitFacts, habitSpots, lastFilled, moodSpot, yearFacts, years, yearSays, type HabitSpot, type Spot } from "@/lib/planner/year";

import { spoken, useApp, type View, type Words } from "./app-context";
import { Arrows, Nothing, Priv } from "./bits";
import { Tile } from "./icon";
import { Flower, head, type HeadName } from "./year-flowers";
import { Meadow } from "./year-meadow";

/** The kinds of flowers, for the row below the field. A habit for some days a week is never missed. */
const MOOD_KINDS = MOODS.map((name, k): [HeadName, string] => [flowerOf(k), name]), HABIT_KINDS: [HeadName, string][] = [["on", "Done"], ["free", "Free miss"], ["miss", "Missed"]];
/** One day of a habit in words. */
const STATE: Record<HabitSpot, string> = { on: "done", free: "the week’s free miss", miss: "missed", off: "a rest day", now: "still to do", next: "", none: "not started yet" };

export function yearWords({ p, today }: View): Words {
  const { filled, good } = yearFacts(p, yearOf(today), today);
  return ["The year in colours", good ? `${many(good, "good day")} so far.` : filled ? `${many(filled, "flower")} so far.` : years(p, today).length > 1 ? "A new year. Last year’s flowers are one arrow back." : "Every day you close grows a flower."];
}

export function YearPage({ hello }: { hello: React.ReactNode }) {
  const { p, today, hidden } = useApp(), all = years(p, today), [chosen, setYear] = useState<number | null>(null), year = chosen ?? yearOf(today), i = all.indexOf(year);
  const [view, setView] = useState<string | null>(null), habit = p.habits.find((h) => h.id === view), secret = (h: Habit) => isPrivate(p, h.goalId);
  const days = daysIn(year), states = habit && habitSpots(p, habit, days, today), spots: Spot[] = states ?? days.map((d) => moodSpot(p, d, today));
  const [picked, setPicked] = useState<Day | null>(null), at = picked && yearOf(picked) === year ? picked : lastFilled(p, year, today), [only, setOnly] = useState<Spot | null>(null);
  // The days that can be opened: from the first one in Hibi, or the first one filled in, to today.
  const from = firstDay(p, year), to = days.findLast((d) => d <= today) ?? days[0];
  const kinds = !habit ? MOOD_KINDS : habit.pattern === "days" ? HABIT_KINDS : HABIT_KINDS.slice(0, 1);
  const say = (d: Day) => { const k = days.indexOf(d), s = spots[k]; return [shortDay(d), states ? STATE[states[k]] : typeof s === "number" ? MOODS[s].toLowerCase() : s === "bud" ? "closed" : s === "open" ? "not filled in" : ""].filter(Boolean).join(", "); };
  // On a phone the day is below the field. It comes far enough into view to read how it was.
  const side = useRef<HTMLElement>(null), pick = (d: Day) => { setPicked(d); requestAnimationFrame(() => side.current?.querySelector(".y-mood,.nothing")?.scrollIntoView({ block: "nearest", behavior: smooth() })); };
  // The chosen one grows to show its name. In a full row it has to move for that.
  const show = (id: string | null) => ({ currentTarget: chip }: React.MouseEvent) => { setView(id); setOnly(null); requestAnimationFrame(() => chip.scrollIntoView({ block: "nearest", inline: "nearest" })); };
  // Before the first flower the row below only says which ones there are.
  const blank = !kinds.some(([k]) => spots.includes(k));
  return (
    <>
      <div className="top"><div className="hello">{hello}</div></div>
      <div className="wid">
        <section className={`y-card ${habit?.tile ?? ""}`} aria-label={`${year}`}>
          <header>
            <div className="y-year">
              {all.length > 1 ? <Arrows names={["Year before", "Next year"]} back={i > 0 && (() => setYear(all[i - 1]))} on={i < all.length - 1 && (() => setYear(all[i + 1]))}><h2 aria-live="polite">{year}</h2></Arrows> : <h2>{year}</h2>}
            </div>
            {p.habits.length > 0 && (
              <div className="y-switch" role="group" aria-label="What the flowers show">
                <button type="button" aria-pressed={!habit} onClick={show(null)}><Flower name={4} /><span>Moods</span></button>
                {p.habits.map((h) => <button key={h.id} type="button" aria-pressed={h === habit} aria-label={spoken({ hidden }, h.name, secret(h))} title={hidden && secret(h) ? undefined : h.name} onClick={show(h.id)}><Tile x={h} size="xs" />{h === habit && <Priv as="span" on={secret(h)}>{h.name}</Priv>}</button>)}
              </div>
            )}
          </header>
          <Meadow key={`${year}${view}`} days={days} spots={spots} today={today} at={at} from={from} to={to} pick={pick} say={say} only={only} />
          <div className={`y-kinds ${blank ? "blank" : ""}`} role="group" aria-label="Show only one kind">
            {kinds.map(([k, name]) => { const n = spots.filter((s) => s === k).length; return <button key={name} type="button" aria-pressed={only === k} disabled={!n} onClick={() => setOnly(only === k ? null : k)}><Flower name={k} />{blank ? null : <b>{n}</b>}<span>{name}</span></button>; })}
          </div>
        </section>
      </div>
      <section className="panel glass" ref={side}>
        <DayCard at={at} pick={(d) => { setYear(yearOf(d)); setPicked(d); }} from={firstDay(p, all[0])} to={today} habit={habit} state={states?.[days.indexOf(at)]} />
        <Says year={year} habit={habit} />
      </section>
    </>
  );
}

/** The day that is open: how it was, the line about it, what was done. */
function DayCard({ at, pick, from, to, habit, state }: { at: Day; pick: (d: Day) => void; from: Day; to: Day; habit?: Habit; state?: HabitSpot }) {
  const { p, today, go, setDate, closeDay } = useApp(), spot = moodSpot(p, at, today), done = thingsOn(p, at, today).filter((x) => x.done), line = p.days[at]?.line;
  const open = () => { go("Today"); setDate(at); };
  return (
    <div className="y-day">
      <div className="p-head">
        <h2>{longDay(at).replace(/ (?=\S+$)/, "\u00a0")}</h2>
        <div className="arr">
          <Arrows names={["Day before", "Next day"]} back={at > from && (() => pick(addDays(at, -1)))} on={at < to && (() => pick(addDays(at, 1)))} />
        </div>
      </div>
      <div className="p-body">
        {habit && state && <p className="y-habit"><Tile x={habit} size="xs" /><span><Priv on={isPrivate(p, habit.goalId)}>{habit.name}</Priv>: {[STATE[state], state === "on" && amountText(habit)].filter(Boolean).join(", ")}</span></p>}
        {typeof spot === "number" || spot === "bud" ? <div className="y-mood"><Flower name={spot} /><div><b>{spot === "bud" ? "Closed" : MOODS[spot]}</b>{line && <Priv as="p">{line}</Priv>}</div></div>
          : at === today ? <Nothing text="Today is still open." more="Close it, and its flower grows here." step="Close the day" onClick={closeDay} />
          : <Nothing text="Not filled in yet." more={`How was ${dayName(at)}? Fill it in, and its flower grows here.`} step="Fill in this day" onClick={open} />}
        {done.length > 0 && <><h3>Done</h3><ul className="y-done">{done.map((x) => <li key={x.id}><Tile x={x} size="xs" /><Priv on={x.priv}>{x.title}</Priv></li>)}</ul></>}
        {at < today && spot !== "open" && <button type="button" className="mini y-open" onClick={open}>Open this day</button>}
      </div>
    </div>
  );
}
/** A few true sentences about the year, or about one habit in it. */
function Says({ year, habit }: { year: number; habit?: Habit }) {
  const { p, today } = useApp(), says = yearSays(habit ? habitFacts(p, habit, year, today) : yearFacts(p, year, today), year, today, habit);
  return says.length > 0 && <div className="y-says"><h3>{year}{year === yearOf(today) && " so far"}</h3>{says.map((s) => <p key={s}>{s}</p>)}</div>;
}

/** The small picture on More: the last days on their hill. */
export function YearTile() {
  const { p, today, light } = useApp(), spots = Object.keys(p.days).filter((d) => p.days[d].closed && d <= today).sort().slice(-21).map((d) => moodSpot(p, d, today));
  return (
    <svg className="tint y-tile" data-scene={p.profile.look.scene} data-time={light} viewBox="0 0 200 112" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <defs><linearGradient id="y-sky" x2="0" y2="1"><stop stopColor="var(--sky2)" /><stop offset="1" stopColor="var(--sky3)" /></linearGradient></defs>
      <rect x="-200" y="-60" width="600" height="180" fill="url(#y-sky)" />
      <path d="M-200 40C-60 34 0 14 90 17S240 40 400 30V120H-200Z" fill="var(--y-soil)" />
      <path className="y-row" d="M-200 66C-60 62 20 50 100 51S260 60 400 56M-200 92C-60 88 20 78 100 79S260 88 400 84M-200 116C-60 112 20 106 100 107S260 114 400 111" strokeWidth="9" />
      {Array.from({ length: 21 }, (_, k) => {
        const row = Math.floor(k / 7), n = k % 7, x = 16 + n * 28 + (row % 2) * 10, y = [38, 66, 95][row] + Math.abs(n - 3) * 1.6, s = spots[k - 21 + spots.length];
        return (
          <g key={k} transform={`translate(${x} ${y})`}>
            <path className="y-stems" d={s === undefined ? "M0 12v-6" : "M0 14V0"} />
            {typeof s === "number" || s === "bud" ? <g transform={`rotate(${(k * 37) % 60}) scale(${[1.02, 1.12, 1.22][row]})`}>{head(s)}</g> : <path className="y-sprouts" d="M0 8q-5.5-1-5.5-5.5q5.5 0 5.5 5.5q0-5.5 5.5-5.5q0 4.5-5.5 5.5" />}
          </g>
        );
      })}
    </svg>
  );
}
/** What there is to say about it in a few words, under its name on More. */
export const yearFact = ({ p, today }: View): string => { const n = Object.keys(p.days).filter((d) => d <= today && p.days[d].closed).length; return n ? `${many(n, "day")} in colour` : "No days closed yet"; };
