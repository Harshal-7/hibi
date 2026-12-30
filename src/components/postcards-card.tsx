"use client";

import { useEffect, useRef, type CSSProperties } from "react";

import { dayMonth, dayNo, monthName, yearOf, type Day } from "@/lib/day";
import type { Light, Look } from "@/lib/look";
import { dayTrip, returns, type Card } from "@/lib/planner/postcards";
import { flowerOf } from "@/lib/planner/year";
import { MOODS } from "@/lib/planner/types";
import { SCENES, type Route } from "@/scene/scenes";
import { draw } from "@/scene/stage";

import { useApp } from "./app-context";
import { Priv } from "./bits";
import { head } from "./year-flowers";

/** The light on the picture goes by the mood: a rough day has the moon and lit windows. */
const LIGHTS: Light[] = ["night", "evening", "day", "morning", "day"];
/** How many stops the way has on a postcard, and how much of the drawing is in view. */
const STOPS = 8, WIDE = 640;

/** Each picture is drawn once. That takes a moment, so every card gets a copy, with the traveller where that day ended. */
const plates = new Map<Look["scene"], ReturnType<typeof draw> & { route: Route }>();
let copies = 0;
function pictureOf(scene: Look["scene"], stop: number): string {
  let plate = plates.get(scene);
  if (!plate) { const drawn = draw(document.createElement("div"), scene); plates.set(scene, (plate = { ...drawn, route: drawn.mount(STOPS) })); }
  const { id, svg, reach, route } = plate, { ART } = SCENES[scene], at = route.point(route.stops[stop]), high = WIDE / 1.5;
  const inside = (v: number, from: number, size: number, part: number) => Math.min(from + size - part, Math.max(from, v));
  reach(stop);
  route.place(route.stops[stop]);
  svg.setAttribute("viewBox", [inside(at.x - WIDE / 2, ART.x, ART.w, WIDE), inside(at.y - high * 0.64, ART.y, ART.h, high), WIDE, high].map((v) => v.toFixed(1)).join(" "));
  svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
  // Gradients take the light of the card they are in, so no two cards may share one.
  return svg.outerHTML.replaceAll(id, `card${++copies}-`);
}

/** The picture side: the place that day got to. What can't be seen yet is drawn a little later, so the page answers first. */
function Front({ card, seen }: { card: Card; seen: boolean }) {
  const { p, today } = useApp(), { scene } = p.profile.look, ref = useRef<HTMLDivElement>(null), { done, total } = dayTrip(p, card.day, today);
  // A day without any plans shows some place all the same, always the same one.
  const stop = total ? Math.round((done / total) * STOPS) : (dayNo(card.day) * 5) % (STOPS + 1), what = `${scene} ${stop}`;
  useEffect(() => {
    const el = ref.current!, show = () => { if (el.dataset.of !== what) { el.innerHTML = pictureOf(scene, stop); el.dataset.of = what; } };
    if (seen) return show();
    const t = setTimeout(show, 450);
    return () => clearTimeout(t);
  }, [scene, stop, what, seen]);
  return (
    <div className="pc-side pc-front">
      <div className="pc-view"><div className="pic still" data-scene={scene} data-time={card.mood == null ? "day" : LIGHTS[card.mood]} ref={ref} /></div>
      <p><b>{SCENES[scene].meta.name}</b><span>{`${dayMonth(card.day)} ${yearOf(card.day)}`}</span></p>
    </div>
  );
}

/** One side of a stamp with `n` small bites, going right, down, left or up. */
const side = (n: number, x: number, y: number) => `l${x * 1.8} ${y * 1.8}${Array(n).fill(`a2.2 2.2 0 0 0 ${x * 4.4} ${y * 4.4}`).join(`l${x * 3.6} ${y * 3.6}`)}l${x * 1.8} ${y * 1.8}`;
const EDGE = `M0 0${side(9, 1, 0)}${side(11, 0, 1)}${side(9, -1, 0)}${side(11, 0, -1)}Z`;
/** The flower of the day on a stamp. Drawn 72 by 88. */
export function Stamp({ mood }: { mood: number | null }) {
  return (
    <g>
      <path className="pc-edge" d={EDGE} /><path d="M6.5 6.5H65.5V81.5H6.5Z" fill={`var(--pc-s${mood ?? 2})`} /><path d="M6.5 63C22 55 48 53 65.5 59V81.5H6.5Z" fill="#fff" opacity=".16" />
      <path d="M36 73C35 60 36 52 36 38M36 67C28 66 24 61 22 55C30 55 35 59 36 67ZM36 61C43 59 47 54 48 48C41 49 36 53 36 61Z" fill="var(--pc-stem)" stroke="var(--pc-stem)" strokeWidth="2.2" strokeLinejoin="round" />
      <g transform="translate(36 33) scale(1.75)">{head(flowerOf(mood))}</g>
    </g>
  );
}
/** What the words in a postmark follow. Once for all cards. */
export const PostmarkArcs = () => <defs><path id="pc-arc" d="M13.5 45A31.5 31.5 0 0 1 76.5 45" /><path id="pc-low" d="M7.5 45A37.5 37.5 0 0 0 82.5 45" /></defs>;
const wave = (y: number) => `M88 ${y}q11-6 22 0t22 0t22 0t22 0`;
/** A round postmark with the date, and the waves that cross the stamp. */
const Postmark = ({ day, place }: { day: Day; place: string }) => (
  <g className="pc-mark" transform="translate(362 26) rotate(-9 45 45)">
    <circle cx="45" cy="45" r="43" strokeWidth="2.2" /><circle cx="45" cy="45" r="28.5" strokeWidth="1.4" />
    <path d={[24, 37, 50, 63].map(wave).join("")} strokeWidth="2" />
    <text className="pc-ring"><textPath href="#pc-arc" startOffset="50%">{place}</textPath></text><text className="pc-ring"><textPath href="#pc-low" startOffset="50%">Hibi 日々</textPath></text>
    <text x="45" y="43" className="pc-date">{dayNo(day)}</text><text x="45" y="58" className="pc-date pc-mon">{monthName(day).slice(0, 3)}</text>
  </g>
);

/** The writing side. A long line takes the whole card, as on real ones, and flows around the stamp. On a small card a shorter one has to as well. */
function Back({ card }: { card: Card }) {
  const { p } = useApp(), n = card.line.length, { name, look } = p.profile;
  return (
    <div className={`pc-side pc-back ${n > 125 ? "long" : n > 76 ? "longish" : ""}`} style={{ "--n": Math.sqrt(Math.max(n, 24)) } as CSSProperties}>
      <div aria-hidden="true">
        <svg viewBox="0 0 600 400">
          <path className="pc-print" d="M322 36V364M352 236H564M352 284H564M352 332H564" />
          <g transform="translate(488 25) rotate(1.5) scale(1.17)"><Stamp mood={card.mood} /></g>
          <Postmark day={card.day} place={SCENES[look.scene].meta.name} />
        </svg>
        <address><span>{name || "Me"},</span><span>a month later,</span><span>{dayMonth(returns(card.day)[0])}</span></address>
      </div>
      <Priv as="p">{card.line}</Priv>
    </div>
  );
}

/** One postcard. `picture` says which side is up, `near` that it can come into view, and `seen` that its picture is about to show. */
export function Postcard({ card, picture, near, seen }: { card: Card; picture: boolean; near: boolean; seen: boolean }) {
  return (
    <article data-side={picture ? "front" : "back"} aria-label={`${dayMonth(card.day)} ${yearOf(card.day)}${card.mood == null ? "" : `, ${MOODS[card.mood].toLowerCase()}`}`}>
      <Back card={card} />
      {near && <Front card={card} seen={seen} />}
    </article>
  );
}
