"use client";

import { useState, useSyncExternalStore } from "react";

import { addDays, dayMonth, dayName, dayOf, minuteOf, type Day } from "@/lib/day";
import { leaveLine } from "@/lib/dom";
import { readTime } from "@/lib/planner/parse";
import { clockOf, guess, hours, litOf, nightBack, quarter, sleptOn, withBed, withUp } from "@/lib/planner/sleep";

import { useApp } from "./app-context";
import { CardForm } from "./composer/card-form";
import { Stepper } from "./composer/parts";
import { Icon, Tile } from "./icon";
import { BigMoon } from "./sleep-moon";

const KEY = "hibi-opened";
/** When someone had Today or Sleep open in the morning, in this browser: a day and its minutes, "2026-12-30 290 415". */
const readLooks = () => { try { return localStorage.getItem(KEY) ?? ""; } catch { return ""; } };
const looksOn = (day: Day, said = readLooks()): number[] => { const [d, ...minutes] = said.split(" "); return d === day ? minutes.map(Number) : []; };
function watchLooks(tell: () => void) {
  const look = () => {
    const now = Date.now(), day = dayOf(now), minute = minuteOf(now), before = looksOn(day), last = before.at(-1);
    if (document.visibilityState !== "visible" || minute >= 720 || (last != null && minute - last < 10)) return;
    try { localStorage.setItem(KEY, [day, ...before, minute].join(" ")); } catch { /* private window: the usual time has to do */ }
    tell();
  };
  look();
  document.addEventListener("visibilitychange", look);
  addEventListener("focus", look);
  return () => { document.removeEventListener("visibilitychange", look); removeEventListener("focus", look); };
}

/** "Last night", or "Monday to Tuesday, 29 December". */
export const nightName = (d: Day, today: Day) => (d === today ? "Last night" : `${dayName(addDays(d, -1))} to ${dayName(d)}, ${dayMonth(d).replace(" ", "\u00a0")}`);
/** Saves a night. The message says how long it was and can take it back. */
function useSaveNight() {
  const { p, change, toast } = useApp();
  return (date: Day, { bed, up }: { bed: number; up: number }) => { change([{ do: "night", date, bed, up }]); toast(`Saved: ${hours(up - bed)}`, [nightBack(p, date)]); };
}

/** Last night as Hibi would fill it in, and what Yes does. */
export function useGuess() {
  const { p, today, minute } = useApp(), save = useSaveNight(), looks = looksOn(today, useSyncExternalStore(watchLooks, readLooks, () => ""));
  // The server doesn't know them. For the first look of the day it draws the same.
  const night = guess(p, today, today, looks.length ? looks : [minute], minute);
  const yes = (e: React.MouseEvent) => {
    leaveLine(e);
    save(today, night);
  };
  return { ...night, yes };
}

/** The ring is one day and night: 3 am at the top, so evening is on the left and morning on the right. */
const RING = 100, turn = (min: number) => ((min - 180) / 720) * Math.PI;
const spot = (min: number) => ({ x: +(Math.sin(turn(min)) * RING).toFixed(1), y: +(-Math.cos(turn(min)) * RING).toFixed(1) });
/** The same time of day, on the day that is closest to `to`. */
const near = (min: number, to: number) => min + Math.round((to - min) / 1440) * 1440;

type Times = { bed: number; up: number };
/** Both ends of a night on a ring. The nearer one follows the finger. */
function Ring({ night, set }: { night: Times; set: (n: Times) => void }) {
  const [held, setHeld] = useState<keyof Times | null>(null), a = spot(night.bed), b = spot(night.up);
  const minuteAt = (e: React.PointerEvent) => { const box = e.currentTarget.getBoundingClientRect(); return 180 + (Math.atan2(e.clientX - box.left - box.width / 2, box.top + box.height / 2 - e.clientY) / Math.PI) * 720; };
  const move = (end: keyof Times, at: number) => { const min = Math.round(near(at, night[end]) / 15) * 15; if (min !== night[end]) set(end === "bed" ? withBed(night, min) : withUp(night, min)); };
  const grab = (e: React.PointerEvent) => {
    if (e.button) return;
    const at = minuteAt(e), end = Math.abs(near(at, night.bed) - night.bed) < Math.abs(near(at, night.up) - night.up) ? "bed" : "up";
    e.currentTarget.setPointerCapture(e.pointerId);
    setHeld(end);
    move(end, at);
  };
  return (
    <div className="ring24" data-held={held} aria-hidden onPointerDown={grab} onPointerMove={(e) => held && move(held, minuteAt(e))} onPointerUp={() => setHeld(null)} onPointerCancel={() => setHeld(null)}>
      <i className="r-sky" /><i className="r-hole" />
      <svg viewBox="-125 -125 250 250">
        <path className="r-night" d={`M${a.x} ${a.y}A${RING} ${RING} 0 ${night.up - night.bed > 720 ? 1 : 0} 1 ${b.x} ${b.y}`} />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const { x, y } = spot(i * 180); return <circle key={i} cx={x} cy={y} r="2" />; })}
      </svg>
      <span className="r-moon"><BigMoon lit={litOf(night.up - night.bed)} /></span>
      {(["bed", "up"] as const).map((end) => <span key={end} className={`r-end ${end}`} style={{ "--x": spot(night[end]).x, "--y": spot(night[end]).y } as React.CSSProperties}><Icon name={end === "bed" ? "bed" : "sun"} weight={2.4} /></span>)}
    </div>
  );
}

/** A time to bed. From 6 pm on it is the evening before, and "11:30" alone is that evening too. */
const readNight = (text: string) => { const min = readTime(text); return min == null ? null : min >= 1080 ? min - 1440 : min >= 360 && min < 780 && !/[ap]/i.test(text) ? min - 720 : min; };

/** One night, to fill in or to change. The moon in it grows as the night gets longer. */
export function NightSheet({ date, onClose }: { date: Day; onClose: () => void }) {
  const { p, today, minute, change, toast } = useApp(), save = useSaveNight(), old = sleptOn(p, date);
  const [night, setNight] = useState<Times>(() => old ?? guess(p, date, today, looksOn(today), minute)), name = nightName(date, today);
  const remove = () => { change([{ do: "night", date, bed: null, up: null }]); toast(`Deleted: ${date === today ? "last night" : name}`, [nightBack(p, date)]); onClose(); };
  return (
    <CardForm label={date === today ? name : `The night from ${name}`} look="n-sheet night" go="Save" save={() => { save(date, night); onClose(); }} remove={old ? remove : undefined} onClose={onClose} card={<>
      <Tile x={{ tile: "night", icon: "moon-star" }} size="lg" />
      <div className="c-words"><p className="n-len" aria-live="polite">{hours(night.up - night.bed)}</p><p className="c-line">{name}</p></div>
    </>}>
      <Ring night={night} set={setNight} />
      <div className="n-times">
        <div><span aria-hidden>To bed</span><Stepper label="To bed" value={clockOf(night.bed)} read={(t) => { const min = readNight(t); if (min != null) setNight(withBed(night, min)); }} step={(on) => setNight(withBed(night, quarter(night.bed, on)))} /></div>
        <div><span aria-hidden>Up</span><Stepper label="Up" value={clockOf(night.up)} read={(t) => { const min = readTime(t); if (min != null) setNight(withUp(night, min)); }} step={(on) => setNight(withUp(night, quarter(night.up, on)))} /></div>
      </div>
    </CardForm>
  );
}
