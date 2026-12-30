"use client";

import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";

import { dayNo, daysInMonth } from "@/lib/day";
import { watchSize } from "@/lib/dom";
import { fullness, monthOf, rupees, type Month } from "@/lib/planner/money";
import { course, scaleOf, type Water } from "@/lib/planner/money-course";
import { pondOf } from "@/lib/planner/money-plan";

import { useApp } from "./app-context";
import { Priv } from "./bits";
import { skin, small } from "./money-land";

/** There is room for this many places. The smaller ones share one arm. */
const MOST = 5;
function draw(w: number, h: number, m: Month, full: number, today: string): string {
  const big = [...m.outs].sort((a, b) => b.amount - a.amount), shown = big.length > MOST ? m.outs.filter((s) => big.indexOf(s) < MOST) : m.outs, rest = big.slice(shown.length).reduce((n, s) => n + s.amount, 0);
  const water = (xs: Month["outs"]): Water[] => xs.map((s) => ({ id: s.flow.id, amount: s.amount })), outs = [...water(shown), ...(rest ? [{ id: "rest", amount: rest }] : [])], ins = water(m.ins), thick = h * 0.42 * full, per = scaleOf(ins, outs, thick);
  // The number on it stands on deep water, however long it is.
  const sea = Math.round(w - Math.min(w * 0.5, Math.max(w * 0.34, 54 + rupees(m.left).length * 12))), from = 34, long = sea - from - 60;
  const c = course(ins, outs, { from, to: sea, mid: h / 2, thick, leaves: outs.map((_, i) => from + 14 + (long * (i + 0.4)) / outs.length), drops: outs.map((o) => Math.max(20, o.amount * per * 1.1)), reach: h / 2 - 17, sway: 5, wave: 190, springs: [0, 26, -26, 40].map((off) => [h / 2 + off, -14]) });
  const places = shown.map(({ flow }, i) => { const [y, x] = c.lanes[i].bed.at(-1)!; return { x: x + pondOf(c.lanes[i].w).rx + 9, y: y + 8, size: 0.42, icon: flow.icon, tile: flow.tile }; });
  return small(w, h, sea, c, places, { on: dayNo(today), of: daysInMonth(today) });
}

/** The month as a river in small, and what is left on its sea. */
export function RiverTile() {
  const { p, today, light } = useApp(), id = useId(), box = useRef<HTMLDivElement>(null), [size, setSize] = useState<[number, number] | null>(null), m = useMemo(() => monthOf(p, today, today), [p, today]), full = fullness(p, m, today);
  useLayoutEffect(() => {
    const el = box.current!;
    return watchSize(() => setSize((was) => (was?.[0] === el.clientWidth && was[1] === el.clientHeight ? was : [el.clientWidth, el.clientHeight])), el);
  }, []);
  const art = useMemo(() => (size?.[0] && size[1] ? draw(...size, m, full, today).replaceAll("U-", `${id}-`) : ""), [size, m, full, today, id]);
  return (
    <div ref={box} className="m-tile" aria-hidden style={skin(light)}>
      <svg aria-hidden="true" dangerouslySetInnerHTML={{ __html: art }} />
      {m.got > 0 && <span><Priv>{rupees(m.left)}</Priv>{m.left < 0 ? "over" : "left"}</span>}
    </div>
  );
}
