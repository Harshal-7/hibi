import { useId, useMemo, useRef, useState } from "react";

import { addDays, clock, daysBetween, lengthText, monthText, nearDay, nearText, shortClock, shortDay, type Day } from "@/lib/day";
import { capital } from "@/lib/planner/parse";
import type { Tone } from "@/lib/planner/types";

import { newId, useApp, type Words } from "@/components/app-context";
import { Tick } from "@/components/bits";
import { CardForm } from "@/components/composer/card-form";
import { Modes, named, Pill } from "@/components/composer/parts";
import { read } from "@/components/composer/read";
import { draftOf } from "@/components/composer-draft";
import { Icon, Tile } from "@/components/icon";
import { AddLine } from "@/components/quick";
import { Veil } from "@/components/sheet";

import type { FollowUp, Interview, Round2, Win } from "./data";
import { Kite, Sky, type Big } from "./kites";
import { coming, dueFollow, followToday, until, useRound } from "./round";

export function workWords(s: Round2, today: Day, minute: number): Words {
  const next = coming(s, today)[0], n = dueFollow(s, today).length;
  if (!s.numbers && !next && !s.wins.length) return ["Work", "Applications, interviews, and what went well."];
  if (next && daysBetween(today, next.date) < 2) return [next.who, `${next.date === today ? "Today" : "Tomorrow"} at ${shortClock(next.min)}${next.date === today && next.min > minute ? `, ${until(next, today, minute)}` : ""}.${n ? ` ${n} follow-up${n === 1 ? "" : "s"} before that?` : ""}`];
  return [n ? `${n} follow-up${n === 1 ? "" : "s"} today` : "All sent for today", next ? `Next interview: ${next.who}, ${nearText(next.date, today)}.` : "No interview is planned."];
}
export function workFact(s: Round2, today: Day, minute: number): string {
  const next = coming(s, today)[0], n = dueFollow(s, today).length;
  return next && next.date === today ? `Interview ${until(next, today, minute)}` : n ? `${n} follow-up${n === 1 ? "" : "s"} today` : next ? `Interview ${until(next, today, minute)}` : "Applications and wins";
}
const bigOf = (s: Round2, today: Day): Big[] => coming(s, today).slice(0, 3).map((x) => ({ id: x.id, tone: x.tile, near: Math.max(0, 1 - daysBetween(today, x.date) / 7) }));

/** The sky in small, for More. */
export function WorkTile() {
  const { today } = useApp(), { s } = useRound(), big = useMemo(() => bigOf(s, today).slice(0, 2), [s, today]);
  return <span className="k-tile" aria-hidden><svg viewBox="0 0 160 112" preserveAspectRatio="xMidYMid slice"><path className="k-hill" d="M0 92C30 78 58 84 92 90S140 88 160 80V112H0Z" /><path className="k-hill two" d="M0 104C44 92 96 100 160 96V112H0Z" />
    {[[20, 22], [47, 14], [76, 25], [104, 13], [134, 30], [146, 56], [18, 56], [112, 48], [92, 66], [62, 50]].map(([x, y], i) => <Kite key={i} x={x} y={y} size={i % 4 === 3 ? 0.36 : 0.25} turn={-14 + ((i * 47) % 30)} plain={i % 4 !== 3} tone={i % 8 === 3 ? "violet" : "teal"} />)}
    {big.length > 0 && <Kite x={42} y={42} size={0.78} turn={-9} tone={big[0].tone} tail={38} />}{big[1] && <Kite x={122} y={62} size={0.5} turn={8} tone={big[1].tone} tail={26} />}
  </svg></span>;
}

export function WorkPage({ hello }: { hello: React.ReactNode }) {
  const { today, minute } = useApp(), { s, show, small } = useRound(), next = coming(s, today), big = useMemo(() => bigOf(s, today), [s, today]);
  return (
    <>
      <div className="top"><div className="hello">{hello}</div></div>
      <Sky sent={s.numbers?.sent ?? (big.length || 7)} replied={s.numbers?.replied ?? big.length} big={big} small={small}>
        {(id) => { const x = next.find((y) => y.id === id); return x && <button type="button" className="m-label" aria-label={`${x.who}, ${nearText(x.date, today)}. Open`} onClick={() => show({ is: "interview", id })}><span><b>{x.who}</b><span>{x.date === today ? until(x, today, minute) : daysBetween(today, x.date) === 1 ? "tomorrow" : shortDay(x.date, today)}</span></span></button>; }}
      </Sky>
      <section className={`panel glass ${s.numbers ? "" : "short"}`}>
        <div className="p-body">
          {s.numbers ? <Numbers n={s.numbers} interviews={s.interviews.length} /> : <Connect />}
          {s.numbers && <FollowUps />}
          <section className="part">
            <h3>Interviews</h3>
            {next.length ? <ul>{next.map((x) => <Coming key={x.id} x={x} />)}</ul> : <div className="nothing"><p>None yet. A date is enough, the rest can wait.</p><button type="button" className="mini" onClick={() => show({ is: "add" })}>Add one</button></div>}
          </section>
        </div>
      </section>
      <div className={`wid ${s.wins.length ? "" : "short"}`}><Wins /></div>
    </>
  );
}

/** The three numbers. Each stands next to its kite, so they also explain the sky. */
const Numbers = ({ n, interviews }: { n: NonNullable<Round2["numbers"]>; interviews: number }) => (
  <section className="nums" aria-label="Applications">
    <dl>
      <div><dt><svg viewBox="-28 -32 56 76" aria-hidden="true"><Kite plain /></svg>sent</dt><dd>{n.sent}</dd></div>
      <div><dt><svg viewBox="-28 -32 56 76" aria-hidden="true"><Kite tone="teal" /></svg>replied</dt><dd>{n.replied}</dd></div>
      <div><dt><svg viewBox="-28 -32 56 76" aria-hidden="true"><Kite tone="red" tail={20} /></svg>interviews</dt><dd>{interviews}</dd></div>
    </dl>
    <p>Job tracker, updated today at {n.at}</p>
  </section>
);
const Connect = () => {
  const { goTo } = useRound();
  return <section className="start"><b>Your job tracker fills this page</b><p>Every application becomes a kite. It gets its colour when they write back. Your follow-ups and interviews come along by themselves.</p><button type="button" className="go new" onClick={() => goTo("Settings", "connected")}>Connect the tracker</button></section>;
};

/** Up to three people worth a message today. */
function FollowUps() {
  const { today } = useApp(), { s, act } = useRound(), rows = followToday(s, today), open = dueFollow(s, today).length, later = s.follow.filter((f) => !f.done && !rows.includes(f)).sort((a, b) => a.on.localeCompare(b.on));
  const put = (f: FollowUp, x: Partial<FollowUp>, says: string) => act(says, (was) => ({ follow: was.follow.map((y) => (y.id === f.id ? { ...y, ...x } : y)) })), back = addDays(today, 3);
  return (
    <section className="part">
      <h3>Worth a message today</h3>
      <ul>{rows.map((f) => (
        <li key={f.id} className={`row still ${f.done ? "done" : ""}`}>
          <div className="txt"><b>{f.who}</b><span>{f.why}</span></div>
          <span className="two-ends">{!f.done && <button type="button" className="mini" aria-label={`Later: ${f.who}`} onClick={() => put(f, { on: back }, `${f.who} comes back on ${shortDay(back).split(",")[0].replace("Sat", "Saturday")}`)}>Later</button>}<Tick on={f.done} label={`Wrote to ${f.who}`} onClick={() => put(f, { done: !f.done }, f.done ? "Back on the list" : `Sent: ${f.who}`)} /></span>
        </li>))}
      </ul>
      {!open && <p className="after">{rows.length ? "That’s all for today." : "Nobody to write to today."}{later[0] && ` Next: ${later[0].who}, ${nearText(later[0].on, today)}.`}</p>}
    </section>
  );
}
/** One interview: who, when, and how long until then. */
function Coming({ x }: { x: Interview }) {
  const { today, minute } = useApp(), { show } = useRound(), days = daysBetween(today, x.date), left = Math.max(0, x.min - minute), ready = x.list.filter((y) => y.k).length;
  return (
    <li className="row still">
      <div className="txt"><button type="button" className="nm2 whole" onClick={() => show({ is: "interview", id: x.id })}><b>{x.who}</b></button><span>{nearDay(x.date, today)}, {clock(x.min)}</span><span>{x.list.length ? (ready === x.list.length ? "All ready" : `${ready} of ${x.list.length} ready`) : "No checklist yet"}</span></div>
      <div className="big">{days ? <><b>{days}</b><span>{days === 1 ? "day" : "days"}</span></> : left ? <>{left > 59 && <><b>{Math.floor(left / 60)}</b><span>h</span></>}<b>{left % 60}</b><span>min</span></> : <b>Now</b>}</div>
    </li>
  );
}

/** One interview, opened. The checklist is ticked right here. */
export function InterviewSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const { today, minute, toast } = useApp(), { s, set, act } = useRound(), name = useId(), x = s.interviews.find((y) => y.id === id), [text, setText] = useState(""), [link, setLink] = useState<string | null>(null);
  if (!x) return null;
  const put = (y: Partial<Interview>) => set((was) => ({ interviews: was.interviews.map((z) => (z.id === id ? { ...z, ...y } : z)) })), begun = x.date < today || (x.date === today && x.min <= minute);
  return (
    <Veil onClose={onClose}>
      <section className={`sheet iv ${x.tile}`} role="dialog" aria-modal aria-labelledby={name} tabIndex={-1}>
        <header>
          <svg viewBox="-34 -34 68 96" aria-hidden="true"><Kite tone={x.tile} turn={-8} tail={28} /></svg>
          <div><h2 id={name}>{x.who}</h2><p>{x.round}</p></div>
          <button type="button" className="ed" {...named("Close")} onClick={onClose}><Icon name="x" /></button>
        </header>
        <div className="s-body">
          <p className="iv-when"><b>{nearDay(x.date, today)}, {clock(x.min)}</b><span>{lengthText(x.len)}{!begun && `, ${until(x, today, minute)}`}</span></p>
          {x.sheet ? <a className="iv-link" href="#prep-sheet" onClick={(e) => { e.preventDefault(); toast(`This opens “${x.sheet}” in a new tab.`); }}><Icon name="book-open" /><span>Prep sheet</span><Icon name="chevron-right" /></a>
            : link == null ? <button type="button" className="iv-link" onClick={() => setLink("")}><Icon name="plus" /><span>Add the link to a prep sheet</span></button>
            : <form className="iv-add" onSubmit={(e) => { e.preventDefault(); if (link.trim()) put({ sheet: link.trim() }); setLink(null); }}><input autoFocus aria-label="Link to the prep sheet" placeholder="Paste the link" value={link} onChange={(e) => setLink(e.target.value)} /><button type="submit" className="mini">Save</button></form>}
          <h3>Before it starts</h3>
          <ul>{x.list.map((y, i) => <li key={i} className={y.k ? "done" : ""}><label><span className="txt"><b>{y.t}</b></span><Tick on={y.k} label={y.t} onClick={() => put({ list: x.list.map((z, j) => (j === i ? { ...z, k: !z.k } : z)) })} /></label></li>)}</ul>
          <form className="iv-add" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; put({ list: [...x.list, { t: capital(text.trim()), k: false }] }); setText(""); }}><input aria-label="Add to the checklist" placeholder={x.list.length ? "One more thing" : "What do you want to have ready?"} value={text} onChange={(e) => setText(e.target.value)} />{text.trim() && <button type="submit" className="mini">Add</button>}</form>
        </div>
        <div className="s-act"><button type="button" className="ghost" onClick={() => { act(`Deleted: ${x.who}`, (was) => ({ interviews: was.interviews.filter((y) => y.id !== id) })); onClose(); }}>Delete</button><button type="button" className="go" onClick={() => { if (begun) act(`Done: ${x.who}`, (was) => ({ interviews: was.interviews.map((y) => (y.id === id ? { ...y, done: true } : y)) })); onClose(); }}>{begun ? "It’s done" : "Close"}</button></div>
      </section>
    </Veil>
  );
}

/** An invite from Google. It can be read here and changed there. */
export function InviteSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const { today } = useApp(), { s } = useRound(), name = useId(), g = s.invites.find((x) => x.id === id);
  if (!g) return null;
  return (
    <Veil onClose={onClose}>
      <section className="sheet iv blue" role="dialog" aria-modal aria-labelledby={name} tabIndex={-1}>
        <header><Tile x={{ tile: "blue hollow" as Tone, icon: "calendar-days" }} size="lg" /><div><h2 id={name}>{g.title}</h2><p>From Google Calendar</p></div><button type="button" className="ed" {...named("Close")} onClick={onClose}><Icon name="x" /></button></header>
        <div className="s-body"><p className="iv-when"><b>{nearDay(g.date, today)}{g.min != null && `, ${clock(g.min)}`}</b><span>{[g.min == null ? "All day" : lengthText(g.len), g.where].filter(Boolean).join(", ")}</span></p><p>Hibi only reads it. To change it, open Google Calendar.</p></div>
        <div className="s-act"><button type="button" className="go" onClick={onClose}>Close</button></div>
      </section>
    </Veil>
  );
}

// ---------- Wins ----------
/** What went well, tied to the tail of a kite. One line and a day. */
function Wins() {
  const app = useApp(), { today, toast } = app, { s, act, show } = useRound(), [text, setText] = useState(""), field = useRef<HTMLInputElement>(null), wins = [...s.wins].sort((a, b) => b.date.localeCompare(a.date)), months = [...new Set(wins.map((w) => w.date.slice(0, 7)))];
  const add = () => { const row: Win = { id: newId(), text: capital(text.trim()), date: today }; act("Saved for today", (was) => ({ wins: [row, ...was.wins] })); setText(""); field.current?.focus(); };
  const copy = async () => { const all = wins.map((w) => `${shortDay(w.date)}: ${w.text}`).join("\n"); try { await navigator.clipboard.writeText(all); toast("Copied. Paste it into your review."); } catch { toast("Your browser didn’t allow copying."); } };
  return (
    <section className="glass wins">
      <div className="hd"><h2>Wins</h2>{wins.length > 0 && <button type="button" className="mini" onClick={copy}>Copy all</button>}</div>
      <button type="button" className="win-new thin" onClick={() => show({ is: "win" })}><Icon name="plus" weight={2.6} />What went well?</button>
      <AddLine field={field} label="Add a win" example="What went well?" text={text} setText={setText} hint={text.trim() && "Saved for today. Press Enter"} ready={!!text.trim()} add={add} />
      {wins.length ? <div className="tail">{months.map((m) => <section key={m}><h3>{monthText(`${m}-01`, today)}</h3><ul>{wins.filter((w) => w.date.startsWith(m)).map((w, i) => <li key={w.id} className={(["red", "teal", "orange", "violet", "blue"] as const)[(i + m.charCodeAt(6)) % 5]}><svg viewBox="-11 -8 22 16" aria-hidden="true"><path d="M0 0L-10-6.500V6.500ZM0 0L10-6.500V6.500Z" /></svg><button type="button" className="nm2 whole" onClick={() => show({ is: "win", id: w.id })}>{w.text}</button><time>{nearDay(w.date, today)}</time></li>)}</ul></section>)}</div>
        : <p className="after">Small things count too. They are here when a review comes, or a bad day.</p>}
    </section>
  );
}

/** Plus on this page: a win, or an interview written as one line. Also changes a win. */
export function WorkAdd({ id, onClose }: { id?: string; onClose: () => void }) {
  const { today } = useApp(), { s, act } = useRound(), old = s.wins.find((w) => w.id === id), field = useRef<HTMLTextAreaElement>(null);
  const [kind, setKind] = useState<"win" | "interview">("win"), [text, setText] = useState(old?.text ?? ""), [date, setDate] = useState(old?.date ?? today), [error, setError] = useState(""), days = Array.from({ length: 7 }, (_, i) => addDays(today, -i));
  const said = useMemo(() => read(text, { d: draftOf("event", today, null, { len: 45 }), today }), [text, today]), win = kind === "win", dated = !!said.words.length && said.d.min != null;
  const save = () => {
    if (!text.trim()) { setError(win ? "One line is enough." : "Who is it with?"); return field.current?.focus(); }
    if (win) { const row: Win = { id: old?.id ?? newId(), text: capital(text.trim()), date }; act(old ? "Saved" : date === today ? "Saved for today" : `Saved for ${nearText(date, today)}`, (was) => ({ wins: [row, ...was.wins.filter((w) => w.id !== row.id)] })); return onClose(); }
    if (said.d.min == null) { setError("Add a day and a time, like “Friday 4pm”."); return field.current?.focus(); }
    const row: Interview = { id: newId(), who: capital(said.name), round: "Interview", date: said.d.date, min: said.d.min, len: said.d.len, sheet: "", list: [], tile: (["orange", "teal", "pink"] as const)[s.interviews.length % 3], done: false };
    act(`Added: ${row.who}, ${nearText(row.date, today)}`, (was) => ({ interviews: [...was.interviews, row] }));
    onClose();
  };
  return (
    <CardForm label={old ? "Change a win" : win ? "Add a win" : "Add an interview"} look={win ? "orange" : "red"} field={field} tray={kind} go={old ? "Save" : win ? "Add a win" : "Add an interview"} save={save} remove={old && (() => { act("Deleted", (was) => ({ wins: was.wins.filter((w) => w.id !== old.id) })); onClose(); })} onClose={onClose} card={<>
      <span className="c-tile"><Tile key={kind} x={win ? { tile: "orange", icon: "star" } : { tile: "red", icon: "briefcase" }} size="lg" /></span>
      <div className="c-words">
        <p className="c-error" role="alert">{error}</p>
        <div className="c-name" style={{ "--fit": text.length > 34 ? 0.8 : 1 } as React.CSSProperties}><p aria-hidden>{text || (win ? "What went well?" : "Kumo Studio Friday 4pm")}{" "}</p>
          <textarea ref={field} rows={1} data-first="" aria-label={win ? "What went well" : "Company, day and time"} autoComplete="off" spellCheck={false} maxLength={160} enterKeyHint="done" value={text} placeholder={win ? "What went well?" : "Kumo Studio Friday 4pm"} onChange={(e) => { setText(e.target.value.replace(/\n/g, " ")); setError(""); }} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); save(); } }} /></div>
        <p className="c-line">{win ? nearDay(date, today) : dated ? `${capital(said.name) || "Who?"}, ${nearText(said.d.date, today)} at ${clock(said.d.min!)}` : "Company, day and time in one line"}</p>
      </div>
    </>}>
      {!old && <Modes label="What it is" all={[["win", "A win"], ["interview", "An interview"]]} now={kind} pick={(k) => { setKind(k); setError(""); field.current?.focus(); }} />}
      {win && <div className="c-row c-more" role="group" aria-label="Day" onWheel={(e) => { e.currentTarget.scrollLeft += e.deltaY; }}>{(days.includes(date) ? days : [date, ...days]).map((d) => <Pill key={d} on={d === date} onClick={() => setDate(d)}>{nearDay(d, today)}</Pill>)}</div>}
    </CardForm>
  );
}
