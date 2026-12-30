"use client";

import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";

import { addMonths, firstOfMonth, monthName, type Day } from "@/lib/day";
import { watchSize } from "@/lib/dom";
import type { Light, Look } from "@/lib/look";
import { bush, f, lerp, line, P, path, pine, rng, roundTree, v } from "@/scene/draw.mjs";

import { building, sheep } from "./money-houses";
import { backdrop, skin } from "./money-land";

type Point = [number, number];
/** One lantern a month, for a year. */
const YEAR = 12, BENDS = 1.42;

/** The road goes from the house in front to the hills far away. `t` is how far along it, by months. */
function roadOf({ left, right, sky, h }: { left: number; right: number; sky: number; h: number }) {
  const wide = right - left, mid = left + wide / 2, low = h - (wide < 560 ? 26 : 44), top = sky + 30, reach = Math.min(wide * 0.36, 330);
  const raw = Array.from({ length: 401 }, (_, i) => { const u = i / 400, s = lerp(1, 0.42, u ** 0.8); return { x: mid + Math.sin(u * Math.PI * 2 * BENDS + 0.5) * reach * lerp(1, 0.5, u), y: low - (low - top) * (1 - (1 - u) ** 1.35), s }; });
  // The months are evenly spaced as you walk, so a far one looks closer to the next.
  const far = [0];
  for (let i = 1; i < raw.length; i++) far.push(far[i - 1] + Math.hypot(raw[i].x - raw[i - 1].x, (raw[i].y - raw[i - 1].y) * 1.5) / raw[i].s);
  const at = (t: number) => { const to = Math.max(0, Math.min(1, t)) * far.at(-1)!, i = Math.max(1, far.findIndex((x) => x >= to)), k = (to - far[i - 1]) / (far[i] - far[i - 1] || 1), a = raw[i - 1], b = raw[i], long = Math.hypot(b.x - a.x, b.y - a.y) || 1; return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), s: lerp(a.s, b.s, k), nx: -(b.y - a.y) / long, ny: (b.x - a.x) / long }; };
  const edge = (from: number, to: number, w: number): Point[] => { const n = Math.max(2, Math.ceil((to - from) * 160)), pts = Array.from({ length: n + 1 }, (_, i) => at(lerp(from, to, i / n))); return [...pts.map((p): Point => [p.x + p.nx * w * p.s, p.y + p.ny * w * p.s * 0.8]), ...pts.map((p): Point => [p.x - p.nx * w * p.s, p.y - p.ny * w * p.s * 0.8]).reverse()]; };
  return { at, edge };
}
/** A lantern on its post, about 70 high. `lit` from 0 to 1 is how full its light is. */
const lantern = (x: number, y: number, s: number, lit: number, id: string) => `<g transform="translate(${f(x)} ${f(y)}) scale(${s.toFixed(3)})"><ellipse cx="3" cy="1" rx="15" ry="4.500" fill="${v("land2-d")}" opacity=".35"/>${lit > 0 ? `<circle cy="-54" r="${f(30 + 26 * lit)}" fill="url(#${id})" opacity="${f(0.45 + 0.55 * lit)}"/>` : ""}${path("M-3 0L-2-38H2L3 0Z", v("trunk"))}${path("M-12-38H12L10-34H-10Z", v("trunk"))}<path d="M-11-68H11L9-39H-9Z" fill="${lit > 0 ? "#fff6dc" : "#c3ccd2"}"/>${lit > 0 ? `<path d="M${f(-9 - 2 * lit)} ${f(-39 - 29 * lit)}H${f(9 + 2 * lit)}L9-39H-9Z" fill="#ffb51f"/><ellipse cy="${f(-44 - 8 * lit)}" rx="4" ry="${f(3 + 5 * lit)}" fill="#fff3bf"/>` : ""}<path d="M-11-68H11L9-39H-9ZM0-68V-39" fill="none" stroke="${v("trunk")}" stroke-width="2.200" stroke-linejoin="round"/>${path("M-15-67Q0-88 15-67Z", lit > 0 ? v("red") : v("trunk"))}<path d="M0-78V-83" stroke="${v("trunk")}" stroke-width="3" stroke-linecap="round"/></g>`;

/**
 * Savings: a road out of the valley with a lantern for every month. As many burn as the savings last, and there the road
 * stays dark.
 */
export function Lanterns({ months, today, light, scene, children }: { months: number | null; today: Day; light: Light; scene: Look["scene"]; /** What it says over the last lantern that burns. */ children?: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null), id = useId(), [room, setRoom] = useState<{ w: number; h: number; left: number; right: number; sky: number } | null>(null), n = months ?? 0;
  useLayoutEffect(() => {
    const el = ref.current!, title = el.closest(".scroll")!.querySelector(".hello");
    return watchSize(() => {
      const box = el.getBoundingClientRect(), css = getComputedStyle(el), over = title!.getBoundingClientRect().bottom - box.top;
      const next = { w: Math.round(box.width), h: Math.round(box.height), left: parseFloat(css.paddingLeft), right: Math.round(box.width) - parseFloat(css.paddingRight), sky: Math.round(Math.max(120, over + 46)) };
      setRoom((was) => (was && (Object.keys(next) as (keyof typeof next)[]).every((k) => was[k] === next[k]) ? was : next));
    }, el, title);
  }, []);
  // Every lantern stands behind the road, so none covers it.
  const land = useMemo(() => {
    if (!room?.w || room.h < 200) return null;
    const { w, h, left, right, sky } = room, small = right - left < 560, road = roadOf(room), r = rng(23), out: [number, string][] = [], stood: Point[] = [], wide = small ? 19 : 27;
    const spots = Array.from({ length: YEAR }, (_, i) => { const p = road.at((i + 0.55) / (YEAR - 0.1)), side = p.ny > 0 ? -1 : 1, off = (wide + (small ? 7 : 12)) * p.s, x = p.x + side * p.nx * off * 1.1, y = p.y + side * p.ny * off * 0.8; return { ...p, x, y, right: side * p.nx > 0, size: p.s * (small ? 0.72 : 1.08) }; });
    const start = road.at(0), home = start.x < (left + right) / 2 ? 1 : -1, house: Point = [start.x + home * (small ? 62 : 104), start.y - (small ? 4 : 8)];
    const free = (x: number, y: number, pad: number) => { for (let i = 0; i <= 90; i++) { const p = road.at(i / 90); if (Math.hypot(p.x - x, (p.y - y) * 1.3) < pad + (wide + 4) * p.s) return false; } return Math.hypot(house[0] - x, house[1] - 20 - y) > pad + (small ? 50 : 84) && spots.every((p) => Math.hypot(p.x - x, p.y - 30 * p.size - y) > pad + 40 * p.size + 12); };
    for (let i = 0; i < (w * (h - sky)) / 1900; i++) {
      const x = lerp(-20, w + 20, r()), y = lerp(sky + 40, h + 30, r()), k = r(), s = lerp(0.3, small ? 0.62 : 0.85, (y - sky) / (h - sky));
      if (!free(x, y - 10, 14 * s + 10) || stood.some(([a, b]) => Math.hypot(a - x, (b - y) * 1.3) < 74 * s + 14)) continue;
      stood.push([x, y]);
      out.push([y, k < 0.12 ? sheep(x, y, s * 1.7) + sheep(x + 17 * s, y + 6 * s, s * 1.5) : k < 0.3 ? bush(x, y, s * 0.8) : k < 0.5 ? pine(f(x), f(y), s) : roundTree(x, y, s, r, k > 0.75 ? "leaf2" : "leaf")]);
    }
    out.push([house[1], building({ x: house[0], y: house[1], size: small ? 0.72 : 1, icon: "house", tile: "orange" })]);
    return { back: backdrop({ w, h, left, right, sky, sea: h + 100 }, scene).replaceAll("U-", `${id}-`), stand: out.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join("").replaceAll("U-", `${id}-`), road, spots, wide, w, h };
  }, [room, scene, id]);
  const art = useMemo(() => {
    if (!land) return "";
    const { road, spots, wide } = land, to = n >= YEAR ? 1 : (0.05 + n) / (YEAR - 0.1), stones = Array.from({ length: 46 }, (_, i) => { const p = road.at((i + 0.5) / 46), k = ((i * 37) % 11) / 11 - 0.5; return `M${f(p.x + p.nx * k * wide * 1.3 * p.s)} ${f(p.y + p.ny * k * wide * p.s)}h${f(5 * p.s)}`; }).join("");
    return `<defs><radialGradient id="${id}g"><stop offset="0" stop-color="#ffd35c" stop-opacity=".95"/><stop offset=".45" stop-color="#ffd977" stop-opacity=".45"/><stop offset="1" stop-color="#ffe39a" stop-opacity="0"/></radialGradient></defs>`
      + path(P(road.edge(0, 1, wide + 4)), v("land2-d"), 'opacity=".28"') + path(P(road.edge(0, 1, wide)), "#a9b7a4")
      + (n > 0 ? path(P(road.edge(0, to, wide)), v("bank")) + path(P(road.edge(0, to, wide * 0.72)), "#ffe7a6") : "") + line(stones, v("trunk"), 2.4, 'opacity=".2"')
      + [...spots].reverse().map((p, k) => { const i = YEAR - 1 - k; return lantern(p.x, p.y, p.size, Math.max(0, Math.min(1, n - i)), `${id}g`); }).join("");
  }, [land, n, id]);
  const last = land && land.spots[Math.max(0, Math.min(YEAR, Math.ceil(n)) - 1)], small = !!room && room.right - room.left < 560;
  // The furthest ones stand right under the title, which says the same.
  const tip = n > 0 && n < YEAR && last && room ? { x: Math.max(room.left + 122, Math.min(room.right - 122, last.x)), y: last.y - 92 * last.size - (small ? 6 : 10) } : null, clear = tip && tip.y > room!.sky;
  return (
    <section ref={ref} className="wid river lamps" aria-label={months == null ? "A road with a lantern for every month" : `A road with a lantern for every month. ${Math.min(YEAR, Math.floor(n))} are lit.`} style={skin(light) as React.CSSProperties}>
      {land && <>
        <svg viewBox={`0 0 ${land.w} ${land.h}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: land.back + land.stand }} />
        <svg className="l-road" viewBox={`0 0 ${land.w} ${land.h}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: art }} />
        <svg className="l-names" viewBox={`0 0 ${land.w} ${land.h}`} aria-hidden="true">{land.spots.map((p, i) => { const { right } = p, gap = 18 * p.size, under = tip && Math.abs(p.x + (right ? 24 : -24) - tip.x) < 110 && p.y - 8 > tip.y - 52 && p.y - 8 < tip.y + 8; return !under && (i < 7 || i % 2 === 1) && <text key={i} className={i < n ? "" : "off"} x={p.x + (right ? gap : -gap)} y={p.y - 3} textAnchor={right ? "start" : "end"}>{monthName(addMonths(firstOfMonth(today), i + 1)).slice(0, 3)}</text>; })}</svg>
        {clear && children && <div className="l-end" style={{ left: tip.x, top: tip.y, "--tip": `${last!.x - tip.x}px` } as React.CSSProperties}>{children}</div>}
      </>}
    </section>
  );
}
