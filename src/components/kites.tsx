"use client";

import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";

import { watchSize } from "@/lib/dom";
import { TONES, type Tone } from "@/lib/planner/types";
import { rng } from "@/scene/draw.mjs";

const f = (n: number) => +n.toFixed(1);
/** The tail: a wavy line with paper bows on it. */
function Tail({ long }: { long: number }) {
  const at = (t: number) => Math.sin(t * 5.2) * 7 * t, line = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return `${f(at(t))} ${f(30 + t * long)}`; }).join("L"), bows = Math.round(long / 19);
  return <g className="k-tail"><path d={`M${line}`} />{Array.from({ length: bows }, (_, i) => { const t = (i + 1) / bows; return <path key={i} className="bow" transform={`translate(${f(at(t))} ${f(30 + t * long)}) rotate(${i % 2 ? -16 : 14})`} d="M0 0L-8-4.500V4.500ZM0 0L8-4.500V4.500Z" />; })}</g>;
}
/** One paper kite around 0 0, about 60 high. `plain`: white paper, as nobody has written back. */
export const Kite = ({ x = 0, y = 0, size = 1, turn = 0, tone, plain, tail = 0, name }: { x?: number; y?: number; size?: number; turn?: number; tone?: Tone; plain?: boolean; tail?: number; name?: string }) => (
  <g className={`kite ${plain ? "plain" : (tone ?? "red")}`} transform={`translate(${f(x)} ${f(y)}) rotate(${f(turn)}) scale(${f(size)})`}>
    {name && <title>{name}</title>}
    {tail > 0 && <Tail long={tail} />}
    <path className="k-fin" d="M0 24L8.500 37H-8.500Z" /><path className="k-paper" d="M0-28L25 0L0 30L-25 0Z" /><path className="k-dark" d="M0-28L25 0L0 30Z" /><path className="k-light" d="M0-28L-25 0H0Z" />
    <path className="k-stick" d="M0-28V30M-25 0Q0-17 25 0" />
  </g>
);

/** More small ones than this, wide and on a phone, would only be a grey sky. The number itself stands on the card. */
const MOST = [130, 76] as const;
export type Big = { id: string; tone: Tone; /** 0 is far away, 1 is today. */ near: number };
type Spot = { x: number; y: number };
type Box = [left: number, top: number, right: number, bottom: number];
/** Where the small ones fly: spread evenly, as each new one takes the emptiest of a few places. */
function scatter(n: number, w: number, h: number, taken: Box[], size: number): Spot[] {
  const r = rng(17), out: Spot[] = [], free = (x: number, y: number) => !taken.some(([a, b, c, d]) => x > a - size && x < c + size && y > b - size && y < d + size);
  for (let i = 0; i < n; i++) {
    let best: Spot | null = null, far = -1;
    for (let k = 0; k < 40; k++) {
      const x = size + r() * (w - 2 * size), y = size + r() * (h - 2 * size);
      if (!free(x, y)) continue;
      const near = Math.min(...out.map((o) => Math.hypot(o.x - x, (o.y - y) * 1.25)), 999);
      if (near > far) { far = near; best = { x, y }; }
    }
    if (best) out.push(best);
  }
  return out;
}

/**
 * Every application is a kite. White until they write back, then it gets its colour. One that led to an interview has a
 * tail, and the nearer its day, the larger it is. Its label opens it.
 */
export function Sky({ sent, replied, big, label, children }: { sent: number; replied: number; big: Big[]; label: string; children?: (id: string) => React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null), id = useId(), [box, setBox] = useState<{ w: number; h: number; small: boolean } | null>(null);
  useLayoutEffect(() => watchSize(() => { const el = ref.current!, { clientWidth: w, clientHeight: h } = el; setBox((was) => (was?.w === w && was.h === h ? was : { w, h, small: el.closest(".app")!.clientWidth < 760 })); }, ref.current), []);
  const plan = useMemo(() => {
    if (!box?.w || box.h < 40) return null;
    const { w, h, small } = box, n = big.length, unit = small ? 0.62 : 0.92;
    const spots = big.map((k, i) => { const size = unit * (0.85 + 0.75 * k.near), x = small ? w * [0.17, 0.51, 0.83][i] : w * [0.14, 0.47, 0.8][i], y = small ? h * 0.36 + (1 - k.near) * 6 : h * [0.34, 0.22, 0.4][i]; 
      // In a low window the tail is shorter, so the name under it stays in the sky.
      return { ...k, x: Math.max(66, n < 2 ? w * 0.3 : x), y, size, tail: small ? 30 : Math.max(16, Math.min(70, (h - y - 66) / size - 32)) }; });
    const label = small ? [62, 60] : [84, 60], taken = spots.map(({ x, y, size, tail }): Box => [x - Math.max(label[0], 26 * size), y - 32 * size, x + Math.max(label[0], 26 * size), y + (32 + tail) * size + label[1]]), count = Math.min(Math.max(0, sent - n), small ? MOST[1] : MOST[0]), s = (small ? 0.27 : 0.4) * (count > 110 ? 0.66 : count > 60 ? 0.8 : 1);
    return { spots, s, rest: scatter(count, w, h * (small ? 0.78 : 0.6), taken, 30 * s), w, h };
  }, [box, big, sent]);
  return (
    <div className="kites" ref={ref} role="group" aria-label={label}>
      {plan && <>
        <svg viewBox={`0 0 ${plan.w} ${plan.h}`} aria-hidden="true">
          {plan.spots.map((k) => <path key={k.id} className="k-string" d={`M${f(k.x)} ${f(k.y)}Q${f(k.x + plan.w * 0.05)} ${f(k.y + (plan.h - k.y) * 0.7)} ${f(k.x - plan.w * 0.04)} ${plan.h + 40}`} />)}
          {plan.rest.map((k, i) => { const back = i < replied - big.length; return <g key={`${id}${i}`} className="drift" style={{ animationDelay: `${-(i * 1.7) % 9}s` }}><Kite {...k} size={plan.s * (back ? 1.45 : 0.85 + ((i * 7) % 5) * 0.07)} turn={-16 + ((i * 47) % 34)} plain={!back} tone={TONES[(i * 5) % 6]} /></g>; })}
          {plan.spots.map((k, i) => <g key={k.id} className="drift slow" style={{ animationDelay: `${-i * 2.6}s` }}><Kite {...k} tone={k.tone} turn={[-9, 8, -6][i]} /></g>)}
        </svg>
        {children && plan.spots.map((k) => <div key={k.id} className="k-label" style={{ left: k.x, top: k.y + (32 + k.tail) * k.size + 6 }}>{children(k.id)}</div>)}
      </>}
    </div>
  );
}
