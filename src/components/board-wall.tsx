"use client";

import { useEffect, useRef, useState } from "react";

import type { Light } from "@/lib/look";
import { boxOf, drawingOf, lettersFor, shapeOf, type Box } from "@/lib/planner/board";
import type { Pin } from "@/lib/planner/types";

import { Art } from "./board-drawings";
import { useFresh } from "./board-photos";
import { Icon } from "./icon";

// ---------- The light of the hour. The drawing is about square, so a wide wall shows its upper half and a tall one all of it, smaller. ----------
/** A window of two by three panes, as the sun throws it on the wall: the lower the sun, the further it leans. */
function panes(x: number, y: number, w: number, h: number, leanX: number, leanY: number): string {
  const at = (u: number, t: number) => `${(x + u * w + t * leanX).toFixed()} ${(y + t * h + u * leanY).toFixed()}`;
  return [0.03, 0.54].flatMap((u) => [0.02, 0.355, 0.69].map((t) => `M${at(u, t)}L${at(u + 0.43, t)}L${at(u + 0.43, t + 0.29)}L${at(u, t + 0.29)}Z`)).join("");
}
const WINDOW: Record<Light, string> = { morning: panes(300, -130, 460, 930, 420, 90), day: panes(390, 70, 560, 700, 150, 60), evening: panes(640, -110, 470, 930, -430, 110), night: "" };

/** A palm leaf from one point to another: a bent rib with thin leaves on both sides. */
function frond(x0: number, y0: number, x1: number, y1: number, bow: number): string {
  const cx = (x0 + x1) / 2 + (y1 - y0) * bow * 0.6, cy = (y0 + y1) / 2 - Math.abs(x1 - x0) * bow, long = Math.hypot(x1 - x0, y1 - y0), n = 17, to = (a: number, b: number) => `${a.toFixed()} ${b.toFixed()}`;
  const mix = (a: number, b: number, c: number, t: number) => (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c;
  let d = `M${to(x0, y0 - 3)}Q${to(cx, cy - 2)} ${to(x1, y1)}Q${to(cx, cy + 3)} ${to(x0, y0 + 3)}Z`;
  for (let i = 0; i < 2 * n; i++) {
    const t = 0.12 + (0.88 * (i >> 1)) / (n - 1), x = mix(x0, cx, x1, t), y = mix(y0, cy, y1, t), way = Math.atan2((1 - t) * (cy - y0) + t * (y1 - cy), (1 - t) * (cx - x0) + t * (x1 - cx)) + (i % 2 ? 1 : -1) * (1.05 - 0.5 * t);
    const len = 12 + long * 0.36 * Math.sin(Math.PI * (0.92 - 1.19 * Math.abs(t - 0.42))), fat = 3.2 + len * 0.045, cos = Math.cos(way), sin = Math.sin(way), end = to(x + cos * len, y + sin * len + len * 0.16);
    d += `M${to(x, y)}Q${to(x + cos * len * 0.45 - sin * fat, y + sin * len * 0.45 + cos * fat)} ${end}Q${to(x + cos * len * 0.45 + sin * fat, y + sin * len * 0.45 - cos * fat)} ${to(x, y)}Z`;
  }
  return d;
}
const PALM = frond(560, 14, 60, 250, 0.32) + frond(600, 150, 190, 470, 0.4);

const SWAG = 290, LAMPS = Array.from({ length: 40 }, (_, i) => { const t = ((i % 5) + 0.5) / 5; return { x: SWAG * (Math.floor(i / 5) + t), y: 8 + 164 * t * (1 - t) }; });
/** Little lamps on a wire. They are lit at night. */
const Lamps = ({ lit }: { lit: boolean }) => (
  <svg className="b-lamps" viewBox="0 0 2320 90" aria-hidden>
    {lit && <><radialGradient id="b-glow"><stop stopColor="#ffd98e" stopOpacity=".62" /><stop offset=".13" stopColor="#ffb066" stopOpacity=".3" /><stop offset=".42" stopColor="#d9729a" stopOpacity=".13" /><stop offset="1" stopColor="#a35fd0" stopOpacity="0" /></radialGradient>{LAMPS.map(({ x, y }) => <circle key={x} cx={x} cy={y + 13} r="150" fill="url(#b-glow)" />)}</>}
    <path d={`M0 8${`q${SWAG / 2} 82 ${SWAG} 0`.repeat(8)}`} fill="none" stroke="var(--wire)" strokeWidth="2" />
    {LAMPS.map(({ x, y }) => <g key={x} transform={`translate(${x} ${y})`}><path d="M-3 0h6v6h-6Z" fill="var(--wire)" /><path d="M-3 5.5C-8 11-6.5 20 0 21.5C6.5 20 8 11 3 5.5Z" fill="var(--lamp)" /><path d="M-3.6 9.5Q-5 14-2.5 17" stroke="#fff" strokeWidth="1.5" fill="none" strokeLinecap="round" opacity=".8" /></g>)}
  </svg>
);

const Cast = ({ name, d }: { name: string; d: string }) => <svg className={name} viewBox="0 0 1400 1360" preserveAspectRatio="xMidYMin slice" aria-hidden><path fillRule="evenodd" d={d} /></svg>;
const Palm = ({ on = "" }: { on?: string }) => <svg className={`b-palm ${on}`} viewBox="0 0 600 520" aria-hidden><path d={PALM} /></svg>;
/**
 * The wall in the light of the hour. What hangs on it goes between the light and the shade: in the sun a picture has its
 * true colours, beside it it is a little darker. The palm falls on the wall, and only lightly on the pictures, so words stay easy to read.
 */
export function Wall({ light, children }: { light: Light; children?: React.ReactNode }) {
  const sun = WINDOW[light];
  return (
    <>
      <span className="b-light">{sun && <><Cast name="b-sun" d={sun} /><Palm /></>}</span>
      <span className="b-wire"><Lamps lit={!sun} /></span>
      {children}
      <span className="b-light">{sun ? <><Cast name="b-shade" d={`M-99-99H1499V1459H-99Z${sun}`} /><Palm on="on-prints" /></> : <i className="b-dusk" />}</span>
    </>
  );
}

// ---------- What hangs on it ----------
/** A photo: the one in this browser while it is on its way, or the one the server keeps. One that another device is still sending is asked for again. */
function Photo({ id, small }: { id: string; small?: boolean }) {
  const fresh = useFresh(id), [tries, setTries] = useState(0), [gone, setGone] = useState(false), ref = useRef<HTMLImageElement>(null);
  // It can fail before React is there to hear it.
  useEffect(() => { const el = ref.current; if (el?.complete && !el.naturalWidth) el.dispatchEvent(new Event("error")); }, []);
  useEffect(() => {
    if (!gone) return;
    const t = setTimeout(() => { setGone(false); setTries(tries + 1); }, Math.min(60_000, 5000 * 2 ** tries));
    return () => clearTimeout(t);
  }, [gone, tries]);
  if (gone && !fresh) return <span className="b-none"><Icon name="image" />Not here yet</span>;
  return (
    <>
      {/* It is light already, and private: it goes through no image service. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={ref} src={fresh?.url ?? `/api/photos/${id}?${small ? "small&" : ""}${tries || ""}`.replace(/[?&]$/, "")} alt="" loading="lazy" decoding="async" draggable={false} onError={() => setGone(true)} />
      {fresh?.state === "waiting" && <i className="b-wait" title="Not saved yet. Trying again."><Icon name="hourglass" weight={2.4} /></i>}
    </>
  );
}

type Sheet = Pick<Pin, "id" | "kind" | "picture" | "text" | "tile">;
/** A print held by tape, or a note held by a pin, with a star when every step to it is `done`. `words` stands in for its words: a field to write them in, which hides itself. */
export function Paper({ pin, priv, done, words, small }: { pin: Sheet; priv: boolean; done?: boolean; words?: React.ReactNode; /** Shown small: a small copy of a photo will do. */ small?: boolean }) {
  const hide = priv ? "priv" : "", star = done && <i className="b-star"><Icon name="star" fill="currentColor" /></i>;
  if (pin.kind === "note") return <span className={`b-paper b-note ${pin.tile}`}><span className={words ? "" : hide} style={{ "--letters": `${lettersFor(pin.text).size}cqw` } as React.CSSProperties}>{words ?? pin.text}</span><i className="b-push" />{star}</span>;
  return (
    <span className={`b-paper ${pin.tile}`}>
      <span className="b-pic" style={{ aspectRatio: 1 / shapeOf(pin) }}><span className={hide}>{pin.kind === "drawing" ? <Art name={drawingOf(pin.picture)} /> : <Photo id={pin.picture ?? ""} small={small} />}</span></span>
      {(words || pin.text) && <span className={words ? "b-under" : `b-under ${hide}`}>{words ?? pin.text}</span>}
      <i className="b-tape" style={{ rotate: `${(pin.id.charCodeAt(pin.id.length - 1) % 9) - 4}deg` }} />
      {star}
    </span>
  );
}
/** Where a pin hangs, for board.css. */
export const placed = ({ x, y, size, turn }: Pick<Pin, "x" | "y" | "size" | "turn">, z: number) => ({ "--x": x, "--y": y, "--s": size, "--t": `${turn}deg`, zIndex: z }) as React.CSSProperties;

/** The part of the board that has something on it, from its top. */
export function filled(pins: Pin[], most: number): Box {
  const boxes = pins.map(boxOf), x = Math.min(...boxes.map((b) => b.x)) - 24, y = Math.min(...boxes.map((b) => b.y)) - 34;
  return { x, y, w: Math.max(...boxes.map((b) => b.x + b.w)) + 24 - x, h: Math.min(most, Math.max(...boxes.map((b) => b.y + b.h)) + 24 - y) };
}
