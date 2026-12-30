"use client";

import { useState } from "react";

import type { Day } from "@/lib/day";
import { alike, asks, clockOf, hours, litOf, sleptOn, usual, type Slept } from "@/lib/planner/sleep";

import { useApp, type View, type Words } from "./app-context";
import { named } from "./composer/parts";
import { Icon } from "./icon";
import { BigMoon, Moon } from "./sleep-moon";
import { NightSheet, useGuess } from "./sleep-night";
import { Week, Weeks } from "./sleep-weeks";

export function sleepWords({ p, today }: View): Words {
  const s = sleptOn(p, today), often = usual(p, today), bed = p.nights[today]?.bed;
  if (!s) return ["How was last night?", bed != null ? `You closed the day around ${clockOf(bed)}.` : often ? `You usually sleep about ${hours(often.len)}.` : "Eight hours is a full moon."];
  const more = often && Math.round((s.len - often.len) / 5) * 5, than = more == null ? "" : alike(more) ? "About as long as usual." : `${hours(Math.abs(more))} ${more > 0 ? "longer" : "shorter"} than usual.`;
  return [`${hours(s.len)} last night`, [litOf(s.len) === 1 && "A full moon.", than].filter(Boolean).join(" ") || "Eight hours is a full moon."];
}

/** Last night's moon and its light: the longer the night, the more of both. Dark while nobody said how it was. */
const Orb = ({ slept, onClick }: { slept: Slept | null; onClick?: () => void }) => {
  const lit = slept ? litOf(slept.len) : 0;
  return <span className="orb" data-dark={!slept} style={{ "--lit": lit } as React.CSSProperties} onClick={onClick}><BigMoon lit={lit} /></span>;
};

/** The big moon. Until last night is filled in, Hibi asks whether its guess is right. */
function LastNight({ change }: { change: () => void }) {
  const { p, today } = useApp(), slept = sleptOn(p, today), night = useGuess();
  return (
    <div className="tonight">
      <Orb slept={slept} onClick={change} />
      {slept ? <button type="button" className="streak" aria-label={`Change last night, ${clockOf(slept.bed)} to ${clockOf(slept.up)}`} onClick={change}>{clockOf(slept.bed)} to {clockOf(slept.up)}<Icon name="pencil" /></button> : (
        <div className="ask glass"><p>{clockOf(night.bed)} to {clockOf(night.up)}?</p><button type="button" className="mini" onClick={change}>Change</button><button type="button" className="go" onClick={night.yes}>Yes</button></div>
      )}
    </div>
  );
}

export function SleepPage({ hello }: { hello: React.ReactNode }) {
  const { today } = useApp(), [night, setNight] = useState<Day | null>(null);
  return (
    <>
      <div className="top"><div className="hello">{hello}</div></div>
      <div className="wid"><LastNight change={() => setNight(today)} /></div>
      <section className="panel glass"><div className="p-body"><Week pick={setNight} /><Weeks pick={setNight} /></div></section>
      {night && <NightSheet date={night} onClose={() => setNight(null)} />}
    </>
  );
}

/** The small picture on More: last night's moon over a house where someone sleeps. It fills its box. */
export function SleepTile() {
  const { p, today } = useApp(), s = sleptOn(p, today);
  return (
    <span className="nightfall">
      <svg viewBox="0 0 240 120" preserveAspectRatio="xMidYMin slice" aria-hidden><path className="t-stars" d="M14 20h.01M38 48h.01M52 12h.01M64 66h.01M24 74h.01M168 16h.01M196 44h.01M182 70h.01M222 22h.01M228 62h.01M150 52h.01M88 24h.01" /></svg>
      <Orb slept={s} />
      <svg viewBox="0 0 240 40" preserveAspectRatio="xMaxYMax slice" aria-hidden>
        <path className="t-far" d="M0 22Q44 6 96 18T200 14T240 20V40H0Z" /><path className="t-near" d="M0 34Q60 20 120 28T240 26V40H0Z" />
        <path className="t-near" d="M187 30V17L199 8L211 17V30ZM206 8h4v7h-4Z" /><path className="t-eaves" d="M184 19L199 7.5L214 19" /><rect className="t-lamp" x="195.5" y="18" width="7" height="7" rx="1" />
      </svg>
    </span>
  );
}
/** What there is to say about it in a few words, under its name on More. */
export function sleepFact({ p, today }: View): string {
  const s = sleptOn(p, today);
  return s ? `${hours(s.len)} last night` : Object.keys(p.nights).length ? "Last night?" : "No nights yet";
}

/** On Today: last night, while it still has to be confirmed. */
export function SleepToday() {
  const { p, date, today, minute } = useApp(), [open, setOpen] = useState(false), night = useGuess();
  if (!open && (date !== today || !asks(p, today, minute))) return null;
  return (
    <>
      <div className="heads night slept">
        <span className="peep"><Moon lit={litOf(night.up - night.bed)} /></span><span>{clockOf(night.bed)} to {clockOf(night.up)}, {hours(night.up - night.bed)}. Right?</span>
        <button type="button" {...named("Change")} onClick={() => setOpen(true)}><Icon name="pencil" /></button><button type="button" onClick={night.yes}><b>Yes</b></button>
      </div>
      {open && <NightSheet date={today} onClose={() => setOpen(false)} />}
    </>
  );
}
