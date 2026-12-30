"use client";

import { useMemo, useRef, useState } from "react";

import { addDays, clock, dayMonth, nearDay, nearText } from "@/lib/day";
import { capital } from "@/lib/planner/parse";
import type { Interview, Win } from "@/lib/planner/types";

import { newId, sayOf, useApp } from "./app-context";
import { CardForm } from "./composer/card-form";
import { Modes, Pill } from "./composer/parts";
import { read } from "./composer/read";
import { draftOf } from "./composer-draft";
import { Tile } from "./icon";

const COLOURS = ["orange", "teal", "pink", "violet", "blue"] as const;

/** Plus on Work: a win, or an interview written as one line. Also changes a win, or who and when of an interview. */
export function WorkAdd({ win: winId, interview, first, onClose }: { win?: string; interview?: string; first?: "interview"; onClose: () => void }) {
  const app = useApp(), { p, today, change, toast } = app, old = p.wins.find((w) => w.id === winId), talk = p.interviews.find((x) => x.id === interview), field = useRef<HTMLTextAreaElement>(null);
  const [kind, setKind] = useState<"win" | "interview">(talk ? "interview" : (first ?? "win")), [text, setText] = useState(old?.text ?? (talk ? `${talk.who} ${dayMonth(talk.date)} ${clock(talk.min)}` : "")), [date, setDate] = useState(old?.date ?? today), [error, setError] = useState(""), days = Array.from({ length: 7 }, (_, i) => addDays(today, -i));
  const said = useMemo(() => read(text, { d: draftOf("event", talk?.date ?? today, null, { len: talk?.len ?? 45 }), today }), [text, today, talk]), win = kind === "win", example = win ? "What went well?" : "Kumo Studio Friday 4pm";
  const save = () => {
    const wrong = (words: string) => { setError(words); field.current?.focus(); };
    if (!text.trim()) return wrong(win ? "One line is enough." : "Who is it with?");
    if (win) {
      const row: Win = { id: old?.id ?? newId(), text: capital(text.trim()), date };
      change([{ do: "win", row }]);
      toast(old ? "Saved" : `Saved for ${nearText(date, today)}`, old ? [{ do: "win", row: old }] : [{ do: "remove", kind: "win", id: row.id }]);
      return onClose();
    }
    if (said.d.min == null) return wrong("Add a day and a time, like “Friday 4pm”.");
    if (!said.name.trim()) return wrong("Who is it with?");
    const when = { who: capital(said.name), date: said.d.date, min: said.d.min, len: said.d.len };
    // One that is moved to another day is open again.
    const row: Interview = talk ? { ...talk, ...when, done: talk.done && when.date === talk.date } : { id: newId(), ...when, round: "", sheet: "", list: [], tile: COLOURS[p.interviews.length % COLOURS.length], icon: "briefcase", done: false };
    change([{ do: "interview", row }]);
    toast(talk ? "Saved" : `${sayOf(app, "Added", row.who, true)}, ${nearText(row.date, today)}`, talk ? [{ do: "interview", row: talk }] : [{ do: "remove", kind: "interview", id: row.id }]);
    onClose();
  };
  const remove = old && (() => { change([{ do: "remove", kind: "win", id: old.id }]); toast("Deleted", [{ do: "win", row: old }]); onClose(); }), name = old ? "Change a win" : talk ? "Change the interview" : win ? "Add a win" : "Add an interview";
  return (
    <CardForm label={name} look={win ? "orange" : (talk?.tile ?? "red")} field={field} tray={kind} go={old || talk ? "Save" : name} save={save} remove={remove} onClose={onClose} card={<>
      <span className="c-tile"><Tile key={kind} x={win ? { tile: "orange", icon: "star" } : { tile: talk?.tile ?? "red", icon: "briefcase" }} size="lg" /></span>
      <div className="c-words">
        <p className="c-error" role="alert">{error}</p>
        <div className="c-name" style={{ "--fit": text.length > 34 ? 0.8 : 1 } as React.CSSProperties}><p aria-hidden>{text || example}{" "}</p>
          <textarea ref={field} rows={1} data-first="" aria-label={win ? "What went well" : "Company, day and time"} autoComplete="off" spellCheck={false} maxLength={win ? 200 : 160} enterKeyHint="done" value={text} placeholder={example} onChange={(e) => { setText(e.target.value.replace(/\n/g, " ")); setError(""); }} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); save(); } }} /></div>
        <p className="c-line">{win ? nearDay(date, today) : said.d.min != null && said.words.length ? `${capital(said.name) || "Who?"}, ${nearText(said.d.date, today)} at ${clock(said.d.min)}` : "Company, day and time in one line"}</p>
      </div>
    </>}>
      {!old && !talk && <Modes label="What it is" all={[["win", "A win"], ["interview", "An interview"]]} now={kind} pick={(k) => { setKind(k); setError(""); field.current?.focus(); }} />}
      {win && <div className="c-row c-more" role="group" aria-label="Day" onWheel={(e) => { e.currentTarget.scrollLeft += e.deltaY; }}>{(days.includes(date) ? days : [date, ...days]).map((d) => <Pill key={d} on={d === date} onClick={() => setDate(d)}>{nearDay(d, today)}</Pill>)}</div>}
    </CardForm>
  );
}
