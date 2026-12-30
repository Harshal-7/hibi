"use client";

import { useLayoutEffect, useRef, useState } from "react";

import { addMonths, MONTH_NAMES, weekOf, type Day } from "@/lib/day";
import { watchSize } from "@/lib/dom";
import type { Spot } from "@/lib/planner/year";
import { f, rng } from "@/scene/draw.mjs";

import { head, type HeadName } from "./year-flowers";

/** The field in px, and how far the page goes on at both sides of it. */
type Size = { w: number; h: number; left: number; right: number };
/** One day: where its flower is, where it stands, how large it is and how it is turned. */
type Plant = { x: number; y: number; foot: number; size: number; turn: number };
/** A row for each month and a place for each of its 31 days, beside the names of the months. */
function bed({ w, h }: Pick<Size, "w" | "h">) {
  const names = w < 500 ? 38 : 58, top = Math.min(16, w / 60);
  return { names, top, dx: (w - names - 6) / 31, dy: (h - top) / 12 };
}

/** The hill all rows follow. It rises to the left and dips on the right, more in a wide field. */
const slope = (x: number, w: number) => Math.sin((x / w) * 2.7 + 0.5) * -Math.min(13, w / 62);

/** Where each day stands: one row for each month. In a narrow field the flowers of a row stand in two lines, so each keeps its size. */
function plant(days: Day[], size: Size): Plant[] {
  const r = rng(11), { names, top, dx, dy } = bed(size), narrow = dx < 20, wide = narrow ? Math.min(dx * 1.72, dy * 0.6) : Math.min(dx * 0.98, dy * 0.78);
  return days.map((d) => {
    const m = +d.slice(5, 7) - 1, n = +d.slice(8) - 1, x = names + (n + 0.5) * dx + (r() - 0.5) * dx * 0.16, foot = top + (m + 0.97) * dy + slope(x, size.w);
    const up = narrow ? (n % 2 ? wide * 0.52 : wide * 1.18) : wide * 0.5 + (dy - wide) * (0.3 + r() * 0.42);
    return { x, foot, y: foot - up, size: (wide / 20.5) * (0.94 + r() * 0.12), turn: Math.round(r() * 60) };
  });
}

const FLOWERS = [0, 1, 2, 3, 4, "bud", "on", "free", "miss"] as const satisfies HeadName[];
const isFlower = (s: Spot): s is HeadName => (FLOWERS as readonly Spot[]).includes(s);
/** An open flower may face anywhere, a bud only leans a little. */
const put = ({ x, y, turn, size }: Plant, s: Spot) => `translate(${f(x)} ${f(y)}) rotate(${s === "bud" || s === "free" ? Math.round(turn / 3) - 10 : turn}) scale(${f(size)})`;

type MeadowProps = {
  days: Day[]; spots: Spot[]; today: Day;
  /** The day that is open, and the ones that can be. */
  at: Day; from: Day; to: Day; pick: (d: Day) => void;
  /** What a day is, in words: "Tuesday, 29 December, great". */
  say: (d: Day) => string;
  /** Only this one keeps its colour. */
  only: Spot | null;
};

/** A year as a field of flowers. Tapped, dragged over, or walked through with the arrow keys. */
export function Meadow({ only, ...props }: MeadowProps) {
  const box = useRef<HTMLDivElement>(null), [size, setSize] = useState<Size | null>(null), plants = size && plant(props.days, size);
  useLayoutEffect(() => {
    const el = box.current!, page = el.closest(".scroll")!;
    const measure = () => { const b = el.getBoundingClientRect(), q = page.getBoundingClientRect(); setSize({ w: Math.round(b.width), h: Math.round(b.height), left: Math.ceil(b.left - q.left), right: Math.ceil(q.right - b.right) }); };
    return watchSize(measure, el);
  }, []);
  return (
    <div className="y-field" ref={box} data-only={only ?? undefined}>
      {size && plants && <><Field days={props.days} spots={props.spots} today={props.today} only={only} plants={plants} size={size} /><Aim {...props} plants={plants} w={size.w} /></>}
    </div>
  );
}

/** What lies over the field: it finds the flower under a finger or a pointer, says which day that is, and marks the one that is open. From there the arrow keys go on. */
function Aim({ days, spots, at, from, to, pick, say, plants, w }: Omit<MeadowProps, "only" | "today"> & { plants: Plant[]; w: number }) {
  const slider = useRef<HTMLInputElement>(null), pressed = useRef(false), [near, setNear] = useState<Day | null>(null), [touch, setTouch] = useState(false);
  const i = days.indexOf(near ?? at), q = plants[i], s = spots[i], flower = isFlower(s);
  const find = (e: React.PointerEvent): Day | null => {
    const b = e.currentTarget.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    let best = -1, least = 26 ** 2;
    plants.forEach((p, k) => { const far = (p.x - x) ** 2 + (p.y - y) ** 2; if (far < least && days[k] >= from && days[k] <= to) { least = far; best = k; } });
    return best < 0 ? null : days[best];
  };
  const down = (e: React.PointerEvent) => { pressed.current = true; setTouch(e.pointerType === "touch"); setNear(find(e)); }, leave = () => { pressed.current = false; setNear(null); };
  const up = (e: React.PointerEvent) => {
    const d = pressed.current ? find(e) : null;
    leave();
    if (!d) return;
    pick(d);
    slider.current?.focus({ preventScroll: true, focusVisible: false });
  };
  const step = (e: React.KeyboardEvent) => {
    const by = { ArrowUp: -1, PageUp: -1, ArrowDown: 1, PageDown: 1 }[e.key];
    if (!by) return;
    e.preventDefault();
    const d = addMonths(at, by);
    if (d >= from && d <= to) pick(d);
  };
  return (
    <div className="y-aim" onPointerDown={down} onPointerMove={(e) => setNear(find(e))} onPointerUp={up} onPointerLeave={leave} onPointerCancel={leave}>
      <input ref={slider} type="range" className="sr" aria-label="Day" min={days.indexOf(from)} max={days.indexOf(to)} value={days.indexOf(at)} aria-valuetext={say(at)} onKeyDown={step} onChange={(e) => pick(days[+e.target.value])} />
      {q && (
        <svg className="y-at" aria-hidden>
          <g transform={`translate(${f(q.x)} ${f(flower ? q.y : q.foot - 5)})`}>
            <circle r={f(q.size * 13.5)} className={flower ? "" : "bare"} />
            {flower && <g key={`${days[i]}${s}`} className={near ? undefined : "y-pop"}><use href={`#y-${s}`} transform={put({ ...q, x: 0, y: 0, size: q.size * 1.24 }, s)} /></g>}
          </g>
        </svg>
      )}
      {near && q && <div className={`y-tip ${touch ? "high" : ""}`} style={{ left: Math.min(w - 84, Math.max(84, q.x)), top: q.y - q.size * 15 }} aria-hidden>{say(near)}</div>}
    </div>
  );
}

/** The land and everything that grows on it. It goes on to the edges of the page, and down as far as it is let. */
function Field({ days, spots, today, only, plants, size }: Pick<MeadowProps, "days" | "spots" | "today" | "only"> & { plants: Plant[]; size: Size }) {
  const { w, h, left, right } = size, { names, top, dx, dy } = bed(size), r = rng(4), xs = Array.from({ length: Math.ceil((w + left + right) / 30) + 1 }, (_, i) => Math.min(w + right, i * 30 - left));
  const row = (m: number, at = xs) => `M${at.map((x) => `${f(x)} ${f(top + (m + 0.95) * dy + slope(x, w))}`).join("L")}`;
  /** Under the days of this week the soil is lighter. A week can lie in two rows. */
  const week = MONTH_NAMES.map((_, m) => weekOf(today).filter((d) => +d.slice(5, 7) === m + 1).flatMap((d) => plants[days.indexOf(d)]?.x ?? [])).map((at, m) => (at.length ? row(m, [at[0] - 5, ...at, at[at.length - 1] + 5]) : "")).join("");
  /** The edge of the hill, a little rounder than the rows. It leaves room for the year and its switch. */
  const edge = (x: number) => -64 + slope(x, w) * 1.6 + (x < 0 ? (-x / Math.max(1, left)) ** 1.5 * Math.min(70, left / 6) : 0);
  const sprout = ({ x, foot }: Plant) => `M${f(x)} ${f(foot)}v-5M${f(x)} ${f(foot - 4)}q-5.5-1-5.5-5.5q5.5 0 5.5 5.5q0-5.5 5.5-5.5q0 4.5-5.5 5.5`;
  // In a field that is nearly empty a sign says where today is.
  const here = spots.filter(isFlower).length < 4 ? plants[days.indexOf(today)] : undefined;
  let stems = "", sprouts = "", seeds = "", rests = "", grass = "", now = "";
  days.forEach((_, i) => {
    const { x, y, foot } = plants[i], s = spots[i];
    if (isFlower(s) && s !== "miss") stems += `M${f(x)} ${f(foot)}Q${f(x + (i % 3) - 1)} ${f((y + foot) / 2)} ${f(x)} ${f(y)}`;
    else if (s === "open") sprouts += sprout(plants[i]);
    else if (s === "now") now = sprout(plants[i]);
    else if (s === "next") seeds += `M${f(x)} ${f(foot - 3)}h.01`;
    else if (s === "off") rests += `M${f(x)} ${f(foot - 3)}h.01`;
  });
  for (let x = -left + 9; x < w + right; x += 12 + r() * 46) for (let k = 0; k < 3; k++) grass += `M${f(x + k * 4)} ${f(edge(x) + 5)}q${f(k - 1)}-6 ${f((k - 1) * 3 + r() * 2 - 1)}-${f(10 + r() * 7)}`;
  return (
    <svg className="y-land" aria-hidden>
      <defs>{FLOWERS.map((k) => <g key={k} id={`y-${k}`}>{head(k)}</g>)}</defs>
      <path className="y-hill" d={`M${xs.map((x) => `${x} ${f(edge(x))}`).join("L")}V${h + 200}H${-left}Z`} />
      <path className="y-grass" d={grass} />
      {MONTH_NAMES.map((name, m) => <path key={name} className="y-row" d={row(m)} strokeWidth={f(dy * 0.36)} />)}
      {MONTH_NAMES.map((name, m) => <text key={name} x={names - 12} y={f(top + (m + 0.74) * dy + slope(names, w))} textAnchor="end">{name.slice(0, 3)}</text>)}
      <path className="y-row y-week" d={week} strokeWidth={f(dy * 0.36)} />
      <path className="y-seeds" d={seeds} strokeWidth={dx < 16 ? 3.6 : 5} /><path className="y-seeds y-rests" d={rests} strokeWidth="3" /><path className="y-sprouts" d={sprouts} /><path className="y-sprouts y-now" d={now} />
      {here && <g className="y-sign" transform={`translate(${f(here.x + (here.x > w - 90 ? -50 : 50))} ${f(here.foot)})`}><path d="M-2 4V-13H2V4Z" /><rect x="-29" y="-34" width="58" height="23" rx="5" /><text y="-17.5" textAnchor="middle">Today</text></g>}
      <g className="y-grow">
        <path className="y-stems" d={stems} />
        {FLOWERS.map((k) => <g key={k} className={k === only ? "only" : undefined}>{plants.map((q, i) => spots[i] === k && <use key={days[i]} href={`#y-${k}`} transform={put(q, k)} />)}</g>)}
      </g>
    </svg>
  );
}
