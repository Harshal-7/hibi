"use client";

import { useId, useState } from "react";

import { addDays, dayName, many } from "@/lib/day";
import { closeDay, todayList } from "@/lib/planner/rules";
import { bedOf, nightBack } from "@/lib/planner/sleep";
import { MOODS, type Change } from "@/lib/planner/types";

import { spoken, useApp } from "./app-context";
import { Priv } from "./bits";
import { wordYear } from "./goals";
import { Tile } from "./icon";
import { Veil } from "./sheet";
import { Flower } from "./year-flowers";

/** The mouth of each mood. */
const MOUTHS = ["M8 17q4-4.5 8 0", "M8 16q4-2 8 0", "M8 15.5h8", "M8 14.5q4 3 8 0", "M7.500 13.5q4.500 6 9 0z"];

/** Two minutes at night: a mood, one line, and whatever is left moves on or goes. */
export function CloseDay({ onClose }: { onClose: () => void }) {
  // The day it was opened for, also when it stays open past 4 am.
  const app = useApp(), { p, today } = app, [date] = useState(app.date), id = useId(), note = p.days[date], now = date === today;
  const [drop, setDrop] = useState<Set<string>>(new Set()), [mood, setMood] = useState(note?.mood ?? null), [line, setLine] = useState(note?.line ?? "");
  const left = todayList(p, date, today).filter((x) => !x.done && x.kind !== "close"), todos = left.filter((x) => x.kind === "todo"), others = left.filter((x) => x.kind !== "todo");
  const to = addDays(date, 1) > today ? "tomorrow" : "today";
  const close = (e: React.FormEvent) => {
    e.preventDefault();
    const { changes, moved } = closeDay(p, date, today, drop, mood, line.trim()), night = bedOf(p, date, today, app.minute);
    // The day open again, and every to-do that moved or went as it was.
    const undo: Change[] = [...p.todos.filter((t) => todos.some((x) => x.id === t.id)).map((row) => ({ do: "todo" as const, row })), { do: "day", date, closed: false, mood: note?.mood ?? null, line: note?.line ?? "" }, ...night.map(() => nightBack(p, addDays(date, 1)))];
    app.tick("close", [...changes, ...night]);
    app.toast(["Day closed.", moved && `${many(moved, "to-do")} moved to ${to}.`, night.length > 0 && "Sleep well."].filter(Boolean).join(" "), undo);
    onClose();
  };
  return (
    <Veil onClose={onClose}>
      <form className="sheet" role="dialog" aria-modal aria-labelledby={`${id}t`} tabIndex={-1} onSubmit={close}>
        <div className="s-body">
          <header><h2 id={`${id}t`}>{now ? "Close the day" : `Close ${dayName(date)}`}</h2>{!left.length && <p>Nothing is left to move.</p>}</header>
          <fieldset>
            <legend>How was it?</legend>
            {([0, 1, 2, 3, 4] as const).map((i) => (
              <button key={i} type="button" aria-pressed={mood === i} onClick={() => setMood(mood === i ? null : i)}>
                <svg viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="10.5" /><path d="M8.700 9v1.200M15.300 9v1.200" /><path className="m" d={MOUTHS[i]} /></svg>{MOODS[i]}{mood === i && <Flower name={i} />}
              </button>
            ))}
          </fieldset>
          <label htmlFor={`${id}l`}>One line about {now ? "today" : "it"}</label>
          <input id={`${id}l`} className={note?.line ? "priv" : undefined} value={line} onChange={(e) => setLine(e.target.value)} maxLength={300} autoComplete="off" placeholder="What do you want to remember?" />
          {todos.length > 0 && <>
            <h3 id={`${id}m`}>Moves to {to}</h3>
            <ul aria-labelledby={`${id}m`}>
              {todos.map((x) => {
                const gone = drop.has(x.id);
                return (
                  <li key={x.id} className={gone ? "gone" : ""}><Tile x={x} size="sm" /><Priv on={x.priv}>{x.title}</Priv>
                    <button type="button" aria-label={`${gone ? "Keep" : "Delete"} ${spoken(app, x.title, x.priv)}`} onClick={() => setDrop((s) => { const n = new Set(s); if (!n.delete(x.id)) n.add(x.id); return n; })}>{gone ? "Keep" : "Delete"}</button>
                  </li>
                );
              })}
            </ul>
          </>}
          {others.length > 0 && <>
            <h3 id={`${id}n`}>Not done</h3>
            <ul className="rest" aria-labelledby={`${id}n`}>{others.map((x) => <li key={x.id}><Tile x={x} size="xs" /><Priv on={x.priv}>{x.title}</Priv></li>)}</ul>
          </>}
        </div>
        <div className="s-act"><button type="button" className="ghost" onClick={onClose}>Not yet</button><button type="submit" className="go">Close the day</button></div>
      </form>
    </Veil>
  );
}

export function WordSheet({ onClose }: { onClose: () => void }) {
  const { p, today, change } = useApp(), id = useId(), year = wordYear(today), [word, setWord] = useState(p.profile.words[year] ?? "");
  return (
    <Veil onClose={onClose}>
      <form className="sheet" role="dialog" aria-modal aria-labelledby={id} tabIndex={-1} onSubmit={(e) => { e.preventDefault(); change([{ do: "profile", word: { year, word: word.trim() } }]); onClose(); }}>
        <div className="s-body">
          <header><h2 id={id}>Your word for {year}</h2><p>One word to come back to. It shows on Today.</p></header>
          <input data-first="" aria-label="Your word" maxLength={18} value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" />
        </div>
        <div className="s-act"><button type="button" className="ghost" onClick={onClose}>Cancel</button><button type="submit" className="go">Save</button></div>
      </form>
    </Veil>
  );
}
