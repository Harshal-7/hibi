"use client";

import { useMemo, useRef, useState } from "react";

import { clock, dayName, daysBetween, many, monthText, nearDay, nearText, shortClock, shortDay, sinceText } from "@/lib/day";
import { capital } from "@/lib/planner/parse";
import type { FollowUp, Interview, Planner, Win } from "@/lib/planner/types";
import { coming, followsToday, isReady, later, laterFollows, openFollows, past, readyOf, until } from "@/lib/planner/work";

import { newId, sayOf, spoken, useApp, type View, type Words } from "./app-context";
import { Nothing, Priv, Tick } from "./bits";
import { Icon } from "./icon";
import { InterviewSheet } from "./interview";
import { Kite, Sky, type Big } from "./kites";
import { Start } from "./parts";
import { AddLine } from "./quick";
import { WorkAdd } from "./work-add";

export { WorkAdd };

const numbersOf = ({ links: { tracker } }: Planner) => (tracker?.on ? tracker.numbers : null);
export function workWords({ p, today, minute = 0 }: View): Words {
  const next = coming(p, today)[0], n = openFollows(p, today).length;
  if (!numbersOf(p) && !next && !p.follows.length && !p.wins.length) return ["Work", "Applications, interviews, and what went well."];
  if (next && daysBetween(today, next.date) < 2) {
    if (next.date === today && next.min <= minute) return [<Priv key="who" as="span">{next.who}</Priv>, `Started at ${shortClock(next.min)}. How did it go?`];
    return [<Priv key="who" as="span">{next.who}</Priv>, `${next.date === today ? "Today" : "Tomorrow"} at ${shortClock(next.min)}${next.date === today ? `, ${until(next, today, minute)}` : ""}.${n ? ` ${many(n, "follow-up")} before that?` : ""}`];
  }
  return [n ? `${many(n, "follow-up")} today` : p.follows.length ? "All sent for today" : "Work", next ? `Next interview: ${nearText(next.date, today)} at ${shortClock(next.min)}.` : "No interview is planned."];
}
export function workFact({ p, today, minute = 0 }: View): string {
  const next = coming(p, today)[0], n = openFollows(p, today).length;
  return next?.date === today || (next && !n) ? `Interview ${until(next, today, minute)}` : n ? `${many(n, "follow-up")} today` : "Applications and wins";
}
/** The next three interviews. The nearer its day, the larger the kite. */
const bigOf = (p: Planner, today: string): Big[] => coming(p, today).slice(0, 3).map((x) => ({ id: x.id, tone: x.tile, near: Math.max(0, 1 - daysBetween(today, x.date) / 7) }));

/** Where the small kites fly on the tile, and how they lean. */
const FEW_KITES = [[20, 22], [47, 14], [76, 25], [104, 13], [134, 30], [146, 56], [18, 56], [112, 48], [92, 66], [62, 50]];
export function WorkTile() {
  const { p, today } = useApp(), [one, two] = bigOf(p, today);
  return <span className="k-tile" aria-hidden><svg viewBox="0 0 160 112" preserveAspectRatio="xMidYMid slice"><path className="k-hill" d="M0 92C30 78 58 84 92 90S140 88 160 80V112H0Z" /><path className="k-hill two" d="M0 104C44 92 96 100 160 96V112H0Z" />
    {FEW_KITES.map(([x, y], i) => <Kite key={i} x={x} y={y} size={i % 4 === 3 ? 0.36 : 0.25} turn={-14 + ((i * 47) % 30)} plain={i % 4 !== 3} tone={i % 8 === 3 ? "violet" : "teal"} />)}
    <Kite x={42} y={42} size={0.78} turn={-9} tone={one?.tone ?? "red"} tail={38} />{two && <Kite x={122} y={62} size={0.5} turn={8} tone={two.tone} tail={26} />}
  </svg></span>;
}

/** The same list until the planner changes, so the sky isn’t laid out anew every minute. */
const useBig = () => { const { p, today } = useApp(); return useMemo(() => bigOf(p, today), [p, today]); };
const useInterview = () => { const { show } = useApp(); return (id: string) => show((close) => <InterviewSheet id={id} onClose={close} />); };

export function WorkPage({ hello }: { hello: React.ReactNode }) {
  const app = useApp(), { p, today, minute, show, go } = app, openTalk = useInterview(), next = coming(p, today), over = past(p, today), big = useBig(), numbers = numbersOf(p);
  return (
    <>
      <div className="top"><div className="hello">{hello}</div></div>
      <Sky sent={numbers?.sent ?? (big.length || 7)} replied={numbers?.replied ?? big.length} big={big} label={numbers ? `${many(numbers.sent, "application")} as kites. ${numbers.replied} have their colour, as they wrote back.` : "Kites"}>
        {(id) => { const x = next.find((y) => y.id === id); return x && <button type="button" className="m-label" aria-label={`${spoken(app, x.who, true)}, ${nearText(x.date, today)}. Open`} onClick={() => openTalk(id)}><span><Priv>{x.who}</Priv><span>{x.date === today ? until(x, today, minute) : daysBetween(today, x.date) === 1 ? "tomorrow" : shortDay(x.date, today)}</span></span></button>; }}
      </Sky>
      <section className={`panel glass ${numbers || p.follows.length || next.length > 1 ? "" : "short"}`}>
        <div className="p-body">
          {numbers ? <Numbers n={numbers} at={p.links.tracker!.at} interviews={p.interviews.length} /> : <Start title="Your job tracker fills this page" text="Every application becomes a kite. It gets its colour when they write back. Your follow-ups and interviews come along by themselves." step="Connect the tracker" onClick={() => go("Settings", "connected")} />}
          {(numbers || p.follows.length > 0) && <FollowUps />}
          <section className="part">
            <h3>Interviews</h3>
            {next.length ? <ul>{next.map((x) => <Coming key={x.id} x={x} />)}</ul> : <Nothing text="None yet. A day and a time are enough, the rest can wait." step="Add one" onClick={() => show((close) => <WorkAdd first="interview" onClose={close} />)} />}
            {over.length > 0 && <details><summary>{many(over.length, "earlier one")}</summary><ul>{over.map((x) => <li key={x.id} className="row still"><div className="txt"><button type="button" className="nm2 whole" onClick={() => openTalk(x.id)}><Priv>{x.who}</Priv></button><span>{nearDay(x.date, today)}</span></div></li>)}</ul></details>}
          </section>
        </div>
      </section>
      <div className={`wid ${p.wins.length ? "" : "short"}`}><Wins /></div>
    </>
  );
}

/** The three numbers. Each stands next to its kite, so they also explain the sky. */
const Numbers = ({ n, at, interviews }: { n: { sent: number; replied: number }; at: string | null; interviews: number }) => {
  const { today } = useApp(), all = [["sent", n.sent, <Kite key="k" plain />], ["replied", n.replied, <Kite key="k" tone="teal" />], [interviews === 1 ? "interview" : "interviews", interviews, <Kite key="k" tone="red" tail={20} />]] as const;
  return (
    <section className="nums" aria-label="Applications">
      <dl>{all.map(([word, count, kite]) => <div key={word}><dt><svg viewBox="-28 -32 56 76" aria-hidden="true">{kite}</svg>{word}</dt><dd>{count}</dd></div>)}</dl>
      {at && <p>Job tracker, updated {sinceText(at, today)}</p>}
    </section>
  );
};

/** Up to three people worth a message today. */
function FollowUps() {
  const app = useApp(), { p, today, change, toast } = app, rows = followsToday(p, today), open = openFollows(p, today).length, next = laterFollows(p, today)[0];
  const put = (old: FollowUp, row: FollowUp, says: string) => { change([{ do: "follow", row }]); toast(says, [{ do: "follow", row: old }]); };
  return (
    <section className="part">
      <h3>Worth a message today</h3>
      <ul>{rows.map((f) => (
        <li key={f.id} className={`row still ${f.done ? "done" : ""}`}>
          <div className="txt"><Priv>{f.who}</Priv><Priv as="span">{f.why}</Priv></div>
          <span className="two-ends">{!f.done && <button type="button" className="mini" aria-label={`Later: ${spoken(app, f.who, true)}`} onClick={() => { const row = later(f, today); put(f, row, `${app.hidden ? "It" : f.who} comes back on ${dayName(row.on)}`); }}>Later</button>}<Tick on={!!f.done} label={`Wrote to ${spoken(app, f.who, true)}`} onClick={() => put(f, { ...f, done: f.done ? null : today }, f.done ? "Back on the list" : sayOf(app, "Sent", f.who, true))} /></span>
        </li>))}
      </ul>
      {!open && <p className="after">{rows.length ? "That’s all for today." : "Nobody to write to today."}{next && <> Next: <Priv as="i">{next.who}</Priv>, {next.on > today ? nearText(next.on, today) : "tomorrow"}.</>}</p>}
    </section>
  );
}
/** One interview: who, when, and how long until then. */
function Coming({ x }: { x: Interview }) {
  const { today, minute } = useApp(), openTalk = useInterview(), days = daysBetween(today, x.date), left = Math.max(0, x.min - minute);
  return (
    <li className="row still">
      <div className="txt"><button type="button" className="nm2 whole" onClick={() => openTalk(x.id)}><Priv>{x.who}</Priv></button><span>{nearDay(x.date, today)}, {clock(x.min)}</span><span>{!x.list.length ? "No checklist yet" : isReady(x) ? "All ready" : `${readyOf(x)} of ${x.list.length} ready`}</span></div>
      <div className="big">{days ? <><b>{days}</b><span>{days === 1 ? "day" : "days"}</span></> : left ? <>{left > 59 && <><b>{Math.floor(left / 60)}</b><span>h</span></>}{(left < 60 || left % 60 > 0) && <><b>{left % 60}</b><span>min</span></>}</> : <b>Now</b>}</div>
    </li>
  );
}

const BOWS = ["red", "teal", "orange", "violet", "blue"] as const;
/** What went well, tied to the tail of a kite. One line and a day. */
function Wins() {
  const { p, today, toast, change, show } = useApp(), [text, setText] = useState(""), field = useRef<HTMLInputElement>(null);
  // The newest first, and of one day the last one written.
  const wins = p.wins.toReversed().sort((a, b) => b.date.localeCompare(a.date)), months = [...new Set(wins.map((w) => w.date.slice(0, 7)))], form = (win?: string) => show((close) => <WorkAdd win={win} onClose={close} />);
  const add = () => { const row: Win = { id: newId(), text: capital(text.trim()), date: today }; change([{ do: "win", row }]); toast("Saved for today", [{ do: "remove", kind: "win", id: row.id }]); setText(""); field.current?.focus(); };
  const copy = async () => { try { await navigator.clipboard.writeText(wins.map((w) => `${shortDay(w.date)}: ${w.text}`).join("\n")); toast("Copied. Paste it into your review."); } catch { toast("Your browser didn’t allow copying."); } };
  return (
    <section className="glass wins">
      <div className="hd"><h2>Wins</h2>{wins.length > 0 && <button type="button" className="mini" onClick={copy}>Copy all</button>}</div>
      <button type="button" className="win-new thin" onClick={() => form()}><Icon name="plus" weight={2.6} />What went well?</button>
      <AddLine field={field} label="Add a win" example="What went well?" text={text} setText={setText} hint={text.trim() && "Saved for today. Press Enter"} ready={!!text.trim()} add={add} />
      {wins.length ? <div className="tail">{months.map((m) => <section key={m}><h3>{monthText(`${m}-01`, today)}</h3><ul>{wins.filter((w) => w.date.startsWith(m)).map((w, i) => <li key={w.id} className={BOWS[(i + m.charCodeAt(6)) % 5]}><svg viewBox="-11 -8 22 16" aria-hidden="true"><path d="M0 0L-10-6.500V6.500ZM0 0L10-6.500V6.500Z" /></svg><button type="button" className="nm2 whole" onClick={() => form(w.id)}>{w.text}</button><time>{nearDay(w.date, today)}</time></li>)}</ul></section>)}</div>
        : <p className="after">Small things count too. They are here when a review comes, or a bad day.</p>}
    </section>
  );
}
