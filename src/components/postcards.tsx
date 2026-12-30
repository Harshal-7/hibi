"use client";

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";

import { dayMonth, longDay, many, monthText, tinyDay, type Day } from "@/lib/day";
import { smooth } from "@/lib/dom";
import { backOn, backText, byMonth, cards, firstUp, nextBack, returns, type Card } from "@/lib/planner/postcards";

import { useApp, type View, type Words } from "./app-context";
import { Arrows, Nothing } from "./bits";
import { Postcard, PostmarkArcs, Stamp } from "./postcards-card";

export function postcardsWords({ p, today }: View): Words {
  const all = cards(p), now = backOn(all, today).length, next = nextBack(all, today);
  return ["Postcards", !all.length ? "A line you write comes back a month later." : now ? (now > 1 ? `${now} came back today.` : "One came back today.") : next ? `The next one comes back on ${dayMonth(next)}.` : `${many(all.length, "postcard")}.`];
}

const KEY = "hibi-postcard";
/** The last day on which the card that came back was read, in this browser. */
const readOn = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const keepRead = (day: Day) => { try { localStorage.setItem(KEY, day); } catch { /* private window: its line on Today stays */ } };
const watchRead = (tell: () => void) => { addEventListener("storage", tell); return () => removeEventListener("storage", tell); };

/** What a page without any lines shows: a card that says how one comes about. */
const sample = (today: Day): Card => ({ day: today, mood: 2, line: "Write one line when you close a day. A month later it comes back to you, on a card like this." });

export function PostcardsPage({ hello }: { hello: React.ReactNode }) {
  const { p, today, closeDay } = useApp(), all = cards(p), [at, setAt] = useState<Day | null>(null), found = all.findIndex((c) => c.day === at), i = found < 0 ? firstUp(all, today) : found;
  // Far down the list the large card is out of sight, so picking one goes back up to it.
  const top = useRef<HTMLDivElement>(null), pick = (day: Day) => { setAt(day); top.current?.scrollIntoView({ block: "nearest", behavior: smooth() }); };
  return (
    <>
      <div className="top"><div className="hello">{hello}</div></div>
      <div className="wid" ref={top}>{all.length ? <Clothesline all={all} i={i} show={(k) => setAt(all[k].day)} /> : <Clothesline all={[sample(today)]} i={0} />}</div>
      <section className="panel glass">
        {all.length ? (
          <>
            <div className="p-head"><h2>{many(all.length, "postcard")}</h2></div>
            <div className="p-body">
              {byMonth(all).map(({ month, cards }) => (
                <section key={month} className="pc-month">
                  <h3>{monthText(month, today)}</h3>
                  <ul>{cards.map((c) => <li key={c.day}><Mini card={c} on={c === all[i]} pick={() => pick(c.day)} /></li>)}</ul>
                </section>
              ))}
            </div>
          </>
        ) : <div className="p-body"><Nothing text="No postcards yet." more="Close a day and write a line about it." step={p.days[today]?.closed ? undefined : "Close the day"} onClick={closeDay} /></div>}
      </section>
    </>
  );
}

/** One of all of them, in small. */
const Mini = ({ card, on, pick }: { card: Card; on: boolean; pick: () => void }) => (
  <button type="button" className="pc-mini" aria-current={on || undefined} onClick={pick}>
    <span>
      <svg viewBox="0 0 72 88" aria-hidden><Stamp mood={card.mood} /></svg>
      <time dateTime={card.day}>{tinyDay(card.day)}</time>
      <span className="priv">{card.line}</span>
    </span>
  </button>
);
const Peg = () => <svg className="pc-pin" viewBox="0 0 16 44" aria-hidden><path d="M3 1H8V43H5.5Q3.5 43 3.3 40L1.5 16Q1 6 3 1Z" fill="var(--pc-pin)" /><path d="M13 1H8V43H10.5Q12.5 43 12.7 40L14.5 16Q15 6 13 1Z" fill="var(--pc-pin-d)" /><path d="M1.5 17H14.5" stroke="#8f949f" strokeWidth="3" strokeLinecap="round" /></svg>;

/** One large card to read, with its neighbours at both sides. Swiped, stepped through with the arrows, turned with a tap. */
function Clothesline({ all, i, show }: { all: Card[]; i: number; show?: (k: number) => void }) {
  const { today } = useApp(), [picture, setPicture] = useState(false), [pull, setPull] = useState(0), drag = useRef({ x: 0, on: false, moved: false }), card = all[i], real = !!show;
  // One that came back today lands with its picture up and turns over by itself, until someone takes it in hand.
  const isBack = real && returns(card.day).includes(today), [news, setNews] = useState(isBack);
  useEffect(() => { if (isBack) keepRead(today); }, [isBack, today]);
  const track = useRef<HTMLDivElement>(null), go = (by: number) => { if (all[i + by]) { setNews(false); show?.(i + by); } };
  // While it still shows its picture on arrival, a tap turns it over at once.
  const turn = () => { const early = news && track.current?.getAnimations({ subtree: true }).length; setNews(false); if (!early) setPicture(!picture); };
  const down = (e: React.PointerEvent) => { drag.current = { x: e.clientX, on: real, moved: false }; };
  const move = (e: React.PointerEvent) => {
    const now = drag.current, by = e.clientX - now.x;
    if (!now.on) return;
    if (!now.moved && Math.abs(by) > 8) { now.moved = true; e.currentTarget.setPointerCapture(e.pointerId); }
    // Where there is no other card it only gives a little.
    if (now.moved) setPull(all[i - Math.sign(by)] ? by : by / 4);
  };
  const stop = () => { drag.current.on = false; setPull(0); }, up = () => { if (Math.abs(pull) > 56) go(-Math.sign(pull)); stop(); };
  const keys = useEffectEvent((e: KeyboardEvent) => { const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (by && !e.metaKey && !e.altKey && !document.querySelector(".veil")) go(by); });
  useEffect(() => { const on = (e: KeyboardEvent) => keys(e); addEventListener("keydown", on); return () => removeEventListener("keydown", on); }, []);
  return (
    <section className="pc-line" aria-label="One postcard">
      <svg className="pc-string" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><PostmarkArcs /><path d="M0 8Q50 92 100 4" /></svg>
      <div ref={track} className={`pc-track ${pull ? "pulled" : ""}`} style={{ "--pull": `${pull}px` } as React.CSSProperties} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={stop} onClick={() => { if (!drag.current.moved) turn(); }}>
        {[-2, -1, 0, 1, 2].map((k) => all[i + k] && (
          <div key={all[i + k].day} className={`pc-hang ${news && k === 0 ? "news" : ""}`} style={{ "--k": k } as React.CSSProperties} aria-hidden={k !== 0 || undefined}>
            <Postcard card={all[i + k]} picture={picture} near={Math.abs(k) < 2} seen={k === 0 && (picture || news)} />
            <Peg /><Peg />
          </div>
        ))}
      </div>
      <div className="pc-bar">
        <p aria-live="polite"><b>{real ? longDay(card.day, today) : "Your first postcard"}</b><span>{real ? backText(card.day, today) : `Written today, it comes back on ${dayMonth(returns(today)[0])}`}</span></p>
        <Arrows names={["Newer", "Older"]} back={i > 0 && (() => go(-1))} on={i < all.length - 1 && (() => go(1))}><button type="button" className="pc-turn" aria-pressed={picture} onClick={turn}>Turn over</button></Arrows>
      </div>
    </section>
  );
}

/** The small picture on More: the last two cards on their string. */
export function PostcardsTile() {
  const { p, today, light } = useApp(), all = cards(p), i = firstUp(all, today), [one, two] = [all[i], all[i + 1] ?? all[i - 1]];
  return (
    <svg className="tint pc-tile" data-scene={p.profile.look.scene} data-time={light} viewBox="0 0 200 112" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs><linearGradient id="pc-sky" x2="0" y2="1"><stop stopColor="var(--sky1)" /><stop offset=".6" stopColor="var(--sky2)" /><stop offset="1" stopColor="var(--sky3)" /></linearGradient></defs>
      <rect x="-200" y="-60" width="600" height="240" fill="url(#pc-sky)" />
      <path d="M-200 104C-80 84 40 100 130 92S300 100 400 88V190H-200Z" fill="var(--ground)" />
      <path d="M-200 2Q100 42 400 0" fill="none" stroke="#fff" strokeWidth="1.8" />
      {two && <g transform="translate(140 19) rotate(3) scale(1.16)"><path className="pc-sheet" d="M0 0H96V65H0Z" /><path d="M4 4H92V54H4Z" fill="var(--sky2)" /><circle cx="68" cy="21" r="8" fill="var(--sunc)" /><path d="M4 41C24 27 44 29 62 37S84 41 92 35V54H4Z" fill="var(--ground)" /><path d="M4 50C30 40 60 54 92 45" fill="none" stroke="#fff" strokeWidth="2.4" /></g>}
      <g transform="translate(14 22) rotate(-2.5) scale(1.16)">
        <path className="pc-sheet" d="M0 0H100V68H0Z" />
        {one ? <><path className="pc-lines" d="M9 15q4-4 8 0t8 0t8 0t8 0M9 26q4-4 8 0t8 0t8 0t5 0M9 37q4-4 8 0t8 0t4 0" /><path className="pc-print" d="M53 8V60M61 43H92M61 52H86" /><g transform="translate(73 6) scale(.27)"><Stamp mood={one.mood} /></g></> : <path className="pc-print" d="M53 8V60M61 43H92M61 52H86M73 6H92V30H73ZM9 16H44M9 27H44M9 38H30" strokeDasharray="3 3" />}
      </g>
      {[36, 108, 160, 226].slice(0, two ? 4 : 2).map((x, k) => <g key={x} transform={`translate(${x} ${[15, 14, 14, 18][k]}) scale(1.15)`}><path d="M-2.6 0H2.6L3 13Q0 15-3 13Z" fill="var(--pc-pin)" /><path d="M-3 5H3" stroke="#8f949f" strokeWidth="1.4" /></g>)}
    </svg>
  );
}
/** What there is to say about it in a few words, under its name on More. */
export const postcardsFact = ({ p, today }: View): string => {
  const all = cards(p), now = backOn(all, today).length, next = nextBack(all, today);
  return !all.length ? "No postcards yet" : now ? `${now} came back today` : next ? `Next: ${dayMonth(next)}` : many(all.length, "postcard");
};

/** On Today: a postcard that came back, until it was read. The server doesn't know that, so the line comes once the browser has said so. */
export function PostcardToday() {
  const { p, date, today, go } = useApp(), read = useSyncExternalStore(watchRead, readOn, () => undefined), back = date === today && read !== undefined && read !== today ? backOn(cards(p), today) : [], [first] = back;
  return first && (
    <button type="button" className="heads orange pc-today" onClick={() => go("Postcards")}>
      <svg viewBox="0 0 72 88" aria-hidden><Stamp mood={first.mood} /></svg>
      <span>{back.length > 1 ? `${back.length} postcards came back` : returns(first.day)[1] === today ? "A postcard from a year ago" : `A postcard from ${dayMonth(first.day)}`}</span><b>Read {back.length > 1 ? "them" : "it"}</b>
    </button>
  );
}
