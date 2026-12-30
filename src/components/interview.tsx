"use client";

import { useId, useState } from "react";

import { clock, lengthText, nearDay } from "@/lib/day";
import { capital } from "@/lib/planner/parse";
import type { Interview } from "@/lib/planner/types";
import { until } from "@/lib/planner/work";

import { sayOf, useApp } from "./app-context";
import { Priv, Tick } from "./bits";
import { named } from "./composer/parts";
import { Icon, Tile } from "./icon";
import { Kite } from "./kites";
import { Veil } from "./sheet";
import { WorkAdd } from "./work-add";

/** What someone pasted, as a link that opens, or null. */
export function linkOf(text: string): string | null {
  const url = /^https?:\/\//i.test(text) ? text : `https://${text}`;
  return /^https?:\/\/[^\s/]+\.[^\s]+$/i.test(url) && url.length <= 500 ? url : null;
}

/** One line to type in, with its button once there is something. */
function OneLine({ label, example, go, focus, save }: { label: string; example: string; go: string; focus?: boolean; save: (text: string) => string | void }) {
  const [text, setText] = useState(""), [error, setError] = useState("");
  const submit = (e: React.FormEvent) => { e.preventDefault(); if (!text.trim()) return; const wrong = save(text.trim()); setError(wrong ?? ""); if (!wrong) setText(""); };
  return (
    <form className="iv-add" onSubmit={submit} noValidate>
      <input autoFocus={focus} aria-label={label} placeholder={example} autoComplete="off" maxLength={500} enterKeyHint="done" value={text} onChange={(e) => { setText(e.target.value); setError(""); }} />
      {text.trim() && <button type="submit" className="mini">{go}</button>}
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

/** One interview, opened. Its checklist is ticked right here. */
export function InterviewSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const app = useApp(), { p, today, minute, change, toast, show } = app, name = useId(), x = p.interviews.find((y) => y.id === id), [linking, setLinking] = useState(false);
  if (!x) return null;
  const put = (y: Partial<Interview>) => change([{ do: "interview", row: { ...x, ...y } }]), begun = x.date < today || (x.date === today && x.min <= minute);
  const back = [{ do: "interview", row: x } as const], link = (text: string) => { const sheet = linkOf(text); if (!sheet) return "That isn’t a link."; put({ sheet }); setLinking(false); };
  const remove = () => { change([{ do: "remove", kind: "interview", id }]); toast(sayOf(app, "Deleted", x.who, true), back); onClose(); };
  const done = () => { if (begun && !x.done) { put({ done: true }); toast(sayOf(app, "Done", x.who, true), back); } onClose(); };
  return (
    <Veil onClose={onClose}>
      <section className={`sheet iv ${x.tile}`} role="dialog" aria-modal aria-labelledby={name} tabIndex={-1}>
        <header>
          <svg viewBox="-34 -34 68 96" aria-hidden="true"><Kite tone={x.tile} turn={-8} tail={28} /></svg>
          <div><h2 id={name}><Priv as="span">{x.who}</Priv></h2>{x.round && <p><Priv as="span">{x.round}</Priv></p>}</div>
          <button type="button" className="ed" {...named("Close")} onClick={onClose}><Icon name="x" /></button>
        </header>
        <div className="s-body">
          <div className="iv-top">
            <p className="iv-when"><b>{nearDay(x.date, today)}, {clock(x.min)}</b><span>{lengthText(x.len)}{x.done ? ", done" : !begun && `, ${until(x, today, minute)}`}</span></p>
            <button type="button" className="ed" {...named("Change the name, day or time")} onClick={() => show((close) => <WorkAdd interview={id} onClose={close} />)}><Icon name="pencil" /></button>
          </div>
          {linking ? <OneLine focus label="Link to the prep sheet" example="Paste the link" go="Save" save={link} />
            : x.sheet ? <div className="iv-top"><a className="iv-link" href={x.sheet} target="_blank" rel="noreferrer"><Icon name="book-open" /><span>Prep sheet</span><Icon name="chevron-right" /></a><button type="button" className="ed" {...named("Use another link")} onClick={() => setLinking(true)}><Icon name="pencil" /></button></div>
            : <button type="button" className="iv-link" onClick={() => setLinking(true)}><Icon name="plus" /><span>Add the link to a prep sheet</span></button>}
          <h3>Before it starts</h3>
          <ul>{x.list.map((y, i) => (
            <li key={i} className={y.k ? "done" : ""}>
              <label><span className="txt"><b>{y.t}</b></span><Tick on={y.k} label={y.t} onClick={() => put({ list: x.list.map((z, j) => (j === i ? { ...z, k: !z.k } : z)) })} /></label>
              <button type="button" className="ed" aria-label={`Take off the list: ${y.t}`} onClick={() => put({ list: x.list.filter((_, j) => j !== i) })}><Icon name="x" /></button>
            </li>))}</ul>
          {x.list.length < 50 && <OneLine label="Add to the checklist" example={x.list.length ? "One more thing" : "What do you want to have ready?"} go="Add" save={(t) => put({ list: [...x.list, { t: capital(t.slice(0, 200)), k: false }] })} />}
        </div>
        <div className="s-act"><button type="button" className="ghost" onClick={remove}>Delete</button><button type="button" className="go" onClick={done}>{begun && !x.done ? "It’s done" : "Close"}</button></div>
      </section>
    </Veil>
  );
}

/** An event from Google. It can be read here and changed there. */
export function InviteSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const { p, today } = useApp(), name = useId(), g = p.invites.find((x) => x.id === id);
  if (!g) return null;
  return (
    <Veil onClose={onClose}>
      <section className="sheet iv blue" role="dialog" aria-modal aria-labelledby={name} tabIndex={-1}>
        <header><Tile x={{ tile: "blue", icon: "calendar-days" }} size="lg" hollow /><div><h2 id={name}>{g.title}</h2><p>From Google Calendar</p></div><button type="button" className="ed" {...named("Close")} onClick={onClose}><Icon name="x" /></button></header>
        <div className="s-body"><p className="iv-when"><b>{nearDay(g.date, today)}{g.min != null && `, ${clock(g.min)}`}</b><span>{[g.min == null ? "All day" : lengthText(g.len), g.place].filter(Boolean).join(", ")}</span></p><p>Hibi only reads it. To change it, open Google Calendar.</p></div>
        <div className="s-act"><button type="button" className="go" onClick={onClose}>Close</button></div>
      </section>
    </Veil>
  );
}
