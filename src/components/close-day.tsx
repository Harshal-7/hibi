"use client";

import { useId, useState } from "react";

import { addDays, dayName, many } from "@/lib/day";
import { closeDay, todayList } from "@/lib/planner/rules";

import { useApp } from "./app-context";
import { Priv } from "./bits";
import { Tile } from "./icon";
import { Veil } from "./sheet";
import { wordYear } from "./goals";

const FACES = [["Rough", "M8 17q4-4.500 8 0"], ["Low", "M8 16q4-2 8 0"], ["Okay", "M8 15.500h8"], ["Good", "M8 14.500q4 3 8 0"], ["Great", "M7.500 13.500q4.500 6 9 0z"]];

/** Two minutes at night: whatever is left moves on or goes, a mood, one line. */
export function CloseDay({ onClose }: { onClose: () => void }) {
  const app = useApp(), { p, date, today } = app, id = useId(), note = p.days[date];
  const [drop, setDrop] = useState<Set<string>>(new Set()), [mood, setMood] = useState(note?.mood ?? null), [line, setLine] = useState(note?.line ?? "");
  const rest = todayList(p, date, today).filter((x) => !x.done && x.kind !== "close"), to = addDays(date, 1) > today ? "Tomorrow" : "Today";
  const close = (e: React.FormEvent) => {
    e.preventDefault();
    const { changes, moved } = closeDay(p, date, today, drop, mood, line.trim());
    app.tick("close", changes);
    app.toast(moved ? `Day closed. ${many(moved, "to-do")} moved to ${to.toLowerCase()}.` : "Day closed.");
    onClose();
  };
  return (
    <Veil onClose={onClose}>
      <form className="sheet" role="dialog" aria-modal aria-labelledby={`${id}t`} tabIndex={-1} onSubmit={close}>
        <h2 id={`${id}t`}>{date === today ? "Close the day" : `Close ${dayName(date)}`}</h2>
        {rest.length ? <p>To-dos that are left move to {to.toLowerCase()}. Drop what you don’t need.</p> : <p>Everything is done. Nothing to move.</p>}
        <ul>
          {rest.map((x) => (
            <li key={x.id}><Tile x={x} size="sm" /><Priv on={x.priv}>{x.title}</Priv>
              {x.kind !== "todo" ? <i>Not {date === today ? "today" : "done"}</i> : <button type="button" aria-pressed={drop.has(x.id)} onClick={() => setDrop((s) => { const n = new Set(s); if (!n.delete(x.id)) n.add(x.id); return n; })}>{drop.has(x.id) ? "Dropped" : to}</button>}
            </li>
          ))}
        </ul>
        <fieldset>
          <legend>How was it?</legend>
          {FACES.map(([name, mouth], i) => (
            <button key={name} type="button" aria-pressed={mood === i} onClick={() => setMood(mood === i ? null : i)}>
              <svg viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="10.500" /><path d="M8.700 9v1.200M15.300 9v1.200" /><path className="m" d={mouth} /></svg>{name}
            </button>
          ))}
        </fieldset>
        <label htmlFor={`${id}l`}>One line about {date === today ? "today" : "it"}</label>
        <input id={`${id}l`} value={line} onChange={(e) => setLine(e.target.value)} maxLength={300} autoComplete="off" placeholder="What do you want to remember?" />
        <div className="s-act"><button type="button" className="ghost" onClick={onClose}>Not yet</button><button type="submit" className="go" data-first="">Close the day</button></div>
      </form>
    </Veil>
  );
}

export function WordSheet({ onClose }: { onClose: () => void }) {
  const { p, today, change } = useApp(), id = useId(), year = wordYear(today), [word, setWord] = useState(p.profile.words[year] ?? "");
  return (
    <Veil onClose={onClose}>
      <form className="sheet" role="dialog" aria-modal aria-labelledby={id} tabIndex={-1} onSubmit={(e) => { e.preventDefault(); change([{ do: "profile", word: { year, word: word.trim() } }]); onClose(); }}>
        <h2 id={id}>Your word for {year}</h2>
        <p>One word to come back to. It shows under your name on Today.</p>
        <input data-first="" aria-label="Your word" style={{ marginTop: 14 }} maxLength={18} value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" />
        <div className="s-act"><button type="button" className="ghost" onClick={onClose}>Cancel</button><button type="submit" className="go">Save</button></div>
      </form>
    </Veil>
  );
}
