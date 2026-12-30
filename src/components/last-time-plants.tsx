"use client";

import type { CSSProperties } from "react";

import { thirst, type RareFacts } from "@/lib/planner/rares";
import type { Rare } from "@/lib/planner/types";
import { f, lerp, S } from "@/scene/draw.mjs";

import { useGlide } from "./glide";
import { MarkIcon } from "./icon";

/**
 * Potted plants as SVG text. 0 0 is the middle of the pot's mouth and up is minus. `dry` goes from 0, just watered, to 1,
 * long thirsty: the stems bow until the leaves hang beside the pot. Colours are in last-time.css.
 */
type Point = [x: number, y: number, angle: number];
const RAD = Math.PI / 180, side = (n: number) => (n < 0 ? -1 : 1);
/** A stem that leaves the pot at angle `a` and bows by `bow` until its tip. `late` keeps the bow for the end. */
function stem(x: number, a: number, length: number, bow: number, late = 1.3, n = 6): Point[] {
  const out: Point[] = [[x, 2, a]];
  for (let i = 1, y = 2; i <= n; i++) {
    const angle = a + bow * (i / n) ** late;
    x += (Math.sin(angle * RAD) * length) / n;
    y -= (Math.cos(angle * RAD) * length) / n;
    out.push([x, y, angle]);
  }
  return out;
}
const tip = (p: Point[]) => p[p.length - 1], line = (p: number[][], width: number) => `<path class="st" stroke-width="${width}" d="${S(p)}"/>`;
const put = ([x, y]: number[], angle: number, inner: string, size = 1) => `<g transform="translate(${f(x)} ${f(y)})rotate(${f(angle)})${size === 1 ? "" : `scale(${size})`}">${inner}</g>`;
/** A blade along a stem, `wide(t)` to each side of it: the whole of it, and its shaded half. */
function blade(p: Point[], wide: (t: number) => number, half = 1, tone = "g2"): string {
  const edge = (s: number) => p.map(([x, y, a], i) => [x + Math.cos(a * RAD) * wide(i / (p.length - 1)) * s, y + Math.sin(a * RAD) * wide(i / (p.length - 1)) * s]), back = (s: number) => `L${S(edge(s).reverse()).slice(1)}Z`;
  return `<path class="${tone}" d="${S(edge(-1))}${back(1)}"/>${half ? `<path class="g3" d="${S(p)}${back(half)}"/>` : ""}`;
}
/** An oval leaf from 0 0 up to its tip. */
function oval(length: number, width: number, lean = 0): string {
  const w = width * 1.33, right = `C${f(w * 0.92 + lean)} ${f(-length * 0.72)} ${f(w)} ${f(-length * 0.18)} 0 0Z`, mid = `Q${f(lean * 0.2)} ${f(-length / 2)}`;
  return `<path class="g2" d="M0 0C${f(-w)} ${f(-length * 0.18)} ${f(-w * 0.92 + lean)} ${f(-length * 0.72)} ${lean} ${-length}${right}"/><path class="g3" d="M0 0${mid} ${lean} ${-length}${right}"/><path class="rib" d="M0-2${mid} ${f(lean * 0.86)} ${f(-length * 0.84)}"/>`;
}
const ring = (n: number, one: (i: number) => string) => Array.from({ length: n }, (_, i) => one(i)).join("");

const SPLIT = `<path class="g2 r" d="M0 2C-3 9-12 10-16 4.5L-6.5-2L-19-3C-20.5-8-20-12-18.5-15.5L-7-11.5L-16.5-20.5C-14.5-25-12-28-9-30.5L-4.8-20L-5.5-33.5C-3-36.5-1-38.5 0-40Z"/><path class="g3 r" d="M0 2C3 9 12 10 16 4.5L6.500-2L19-3C20.500-8 20-12 18.5-15.5L7-11.5L16.500-20.5C14.500-25 12-28 9-30.5L4.800-20L5.500-33.5C3-36.5 1-38.5 0-40Z"/><path class="rib" d="M0 0V-33"/>`;
const TULIP = '<path class="p2" d="M0 1C-9 1-11-9-9.5-19Q-6-16-4.5-13Q-2.5-19 0-22Q2.500-19 4.5-13Q6-16 9.5-19C11-9 9 1 0 1Z"/><path class="p3" d="M0 1C9 1 11-9 9.5-19Q6-16 4.5-13C6-8 4-2 0 1Z"/><path class="p1" d="M0 1C-5-3-5.5-10-4.5-13Q-2.5-19 0-22Q2.500-19 4.5-13C5.500-10 5-3 0 1Z"/>';
const DAISY = `<g class="p1">${ring(11, (i) => `<ellipse cy="-8.5" rx="3.3" ry="5.7" transform="rotate(${f((i * 360) / 11)})"/>`)}</g><circle class="eye" r="4.7"/>`;
const BLOOM = [-52, 52, -26, 26, 0].map((a, i) => `<path class="p${i > 3 ? 1 : i > 1 ? 2 : 3}" d="M0 2C-7-3-6-14 0-19C6-14 7-3 0 2Z" transform="rotate(${a})"/>`).join("");
const coin = (r: number) => `<ellipse class="g2" cy="${f(-r * 0.55)}" rx="${r}" ry="${f(r * 0.94)}"/><path class="g3" d="M0 ${f(r * 0.39)}A${r} ${f(r * 0.94)} 0 0 0 0 ${f(-r * 1.49)}Q${f(r * 0.5)} ${f(-r * 0.6)} 0 ${f(r * 0.39)}Z"/><circle class="g1" cy="-1.5" r="1.9"/>`;

/** Each kind of plant, by how dry it is. */
const PLANTS: ((dry: number) => string)[] = [
  function rubber(d) {
    const s = stem(0, -3, 62, 6 + d * 30, 1.2, 8), leaves = [[1, 1, 27, 10.5, 70], [2, -1, 31, 11.5, 64], [3, 1, 33, 12, 56], [5, -1, 31, 11.5, 48], [6, 1, 28, 10.5, 40], [7, -1, 25, 9, 26]];
    return line(s, 3) + leaves.map(([i, k, length, width, a]) => put(s[i], lerp(s[i][2] + k * a, k * 158 + s[i][2] * 0.4, d * 0.86), oval(length, width, k * 2))).join("") + put(tip(s), lerp(tip(s)[2], 150, d * 0.8), oval(22, 7.5));
  },
  function daisies(d) {
    const flowers = [[-25, 48, -1, 0.94], [23, 46, 1, 0.98], [-2, 64, 1, 1.12]].map(([a, length, k, size]) => {
      const s = stem(a * 0.06, a, length, k * d * 128, 2.1, 7);
      return line(s, 2.3) + put(tip(s), k * d * 46, `<g transform="scale(1 ${f(1 - d * 0.3)})">${DAISY}</g>`, size);
    });
    return flowers.join("") + [[-66, 28, 7], [64, 28, 7], [-34, 31, 7.5], [36, 30, 7.5]].map(([a, length, width]) => put([a * 0.05, 2], lerp(a, side(a) * 122, d * 0.8), oval(length, width, side(a) * -2))).join("");
  },
  function splitLeaves(d) {
    return [[-60, 38, -1, 0.72], [56, 36, 1, 0.7], [-31, 48, -1, 0.86], [30, 45, 1, 0.84], [-2, 52, 1, 0.96]].map(([a, length, k, size]) => {
      const s = stem(a * 0.05, a, length, -a * 0.3 * (1 - d) + k * d * (108 - Math.abs(a) * 0.55), 1.5);
      return line(s, 2.6) + put(tip(s), lerp(tip(s)[2] + a * 0.3, k * 166, d * 0.9), SPLIT, size);
    }).join("");
  },
  function coins(d) {
    return [[-66, 34, 8.6, -1], [64, 36, 8.8, 1], [-42, 46, 10, -1], [41, 48, 10.4, 1], [-19, 56, 10.8, -1], [20, 60, 11.2, 1], [-2, 50, 9.6, 1]].map(([a, length, r, k]) => {
      const s = stem(a * 0.05, a, length, -a * 0.25 * (1 - d) + k * d * (130 - Math.abs(a) * 0.7), 1.6);
      return line(s, 1.9) + put(tip(s), lerp(tip(s)[2] - a * 0.4, k * 172, d * 0.8), coin(r));
    }).join("");
  },
  function snake(d) {
    return [[-9, -17, 50, 6.2, -1, 96], [10, 18, 46, 6, 1, 98], [-4, -7, 68, 7, -1, 92], [6, 9, 62, 6.6, 1, 104], [1, 1, 80, 7.4, 1, 78]].map(([x, a, length, width, k, bow]) => {
      const s = stem(x, a, length, k * d * bow, 2, 9), wide = (t: number) => width * Math.min(1, 0.72 + t * 0.9) * (1 - t ** 3.2);
      const bands = s.slice(1, 7).map(([px, py, pa]) => { const c = Math.cos(pa * RAD), n = Math.sin(pa * RAD), q = width * 0.56; return `M${f(px - c * q)} ${f(py - n * q)}Q${f(px + n * 3)} ${f(py - c * 3)} ${f(px + c * q)} ${f(py + n * q)}`; });
      return blade(s, wide, 0, "g1") + blade(s.slice(0, -1), (t) => Math.max(0, wide(t * 0.9) - 2.1), k) + `<path class="band" d="${bands.join("")}"/>`;
    }).join("");
  },
  function tulips(d) {
    const flowers = [[-13, 54, -1], [12, 60, 1]].map(([a, length, k]) => { const s = stem(a * 0.1, a, length, -a * 0.6 * (1 - d) + k * d * 158, 2.6, 8); return line(s, 2.8) + put(tip(s), tip(s)[2], TULIP); });
    return flowers.join("") + [[-34, 48, 7.2], [33, 46, 7.2], [-10, 40, 7], [15, 38, 6.8]].map(([a, length, width]) => blade(stem(a * 0.12, a * (1 - d * 0.1), length, side(a) * (22 + d * 92), 1.6, 7), (t) => (t < 1 ? width * Math.sin(Math.PI * (0.2 + t * 0.8)) : 0), side(a))).join("");
  },
  function palm(d) {
    return [[-62, 46, -1], [60, 45, 1], [-44, 56, -1], [43, 58, 1], [-20, 64, -1], [21, 66, 1], [-1, 68, 1]].map(([a, length, k]) => {
      const n = 11, s = stem(a * 0.04, a * 0.78, length, k * (30 + d * (104 - Math.abs(a) * 0.4)), 1.3, n);
      const half = (q: number) => s.slice(2).map(([x, y, angle], at) => {
        const i = at + 2, t = i / n, long = i === n ? 13 : 17 * Math.sin(Math.PI * (0.18 + t * 0.74)), o = (angle + q * (i === n ? 9 : lerp(52, 30, t) * (1 - d * 0.35))) * RAD;
        const ex = x + Math.sin(o) * long, ey = y - Math.cos(o) * long, nx = Math.cos(o) * 2, ny = Math.sin(o) * 2, mx = (x + ex) / 2, my = (y + ey) / 2;
        return `M${f(x)} ${f(y)}Q${f(mx - nx)} ${f(my - ny)} ${f(ex)} ${f(ey)}Q${f(mx + nx)} ${f(my + ny)} ${f(x)} ${f(y)}Z`;
      }).join("");
      return `${line(s, 1.7)}<path class="g2" d="${half(-k)}"/><path class="g3" d="${half(k)}"/>`;
    }).join("");
  },
  function cactus(d) {
    const s = stem(0, 0, 60, d * 26, 1.3, 7), up = lerp(1, -0.75, d), round = (t: number) => (11 - d * 1.4) * (t > 0.86 ? Math.sqrt(Math.max(0, 1 - ((t - 0.86) / 0.14) ** 2)) : 1);
    const arm = ([x, y]: Point, out: number, high: number) => `<path class="arm" d="M${f(x)} ${f(y)}h${f(out / 2)}Q${f(x + out)} ${f(y)} ${f(x + out)} ${f(y - high * 0.4 * up)}V${f(y - high * up)}"/>`;
    const spikes = s.slice(1, -1).map(([x, y, a], i) => `M${f(x + Math.cos(a * RAD) * (i % 2 ? 6 : -6))} ${f(y)}l-1.8-1.8m1.800 1.8l1.800-1.8`).join("");
    return arm(s[3], -24, 17) + arm(s[2], 23, 23) + blade(s, round) + `<path class="spike" d="${spikes}"/>` + put(tip(s), tip(s)[2] + d * 40, `<g transform="translate(0-1)scale(.62 ${f(0.62 - d * 0.16)})">${BLOOM}</g>`);
  },
];
const SPROUT = line([[0, 2], [0.6, -7], [1, -16]], 2.4) + put([1, -15], -48, oval(17, 6.4, 2)) + put([1, -15], 52, oval(15, 5.8, -2));
const SEEDLING = line([[0, 0], [0.4, -8]], 2.2) + put([0.4, -7], -42, oval(9, 3.6)) + put([0.4, -7], 46, oval(8, 3.3));

/** The shapes a pot can have: its body and the shaded side of it. */
const POTS = [
  ["M-25 6H25L19.500 44Q18.500 50 12.5 50H-12.5Q-18.5 50-19.5 44Z", "M8 6H25L19.500 44Q18.500 50 12.5 50H4Q9 28 8 6Z"],
  ["M-24 6H24C27 20 26 34 19 44Q15 50 9 50H-9Q-15 50-19 44C-26 34-27 20-24 6Z", "M8 6H24C27 20 26 34 19 44Q15 50 9 50H3Q12 30 8 6Z"],
  ["M-23.5 6H23.500V41Q23.500 50 14.5 50H-14.5Q-23.5 50-23.5 41Z", "M10 6H23.500V41Q23.500 50 14.5 50H5Q11 40 10 30Z"],
];
const pot = ([body, shade]: string[]) => `<path class="pot" d="${body}"/><path class="dim" d="${shade}"/><path class="dim" d="M-24.5 6H24.500L23.900 11H-23.9Z"/><rect class="pot" x="-29" y="-4" width="58" height="11.5" rx="4.5"/><path class="dim" d="M8-4H24.500A4.500 4.5 0 0 1 29 .5V3A4.500 4.5 0 0 1 24.5 7.5H8Q10 2 8-4Z"/><path class="lit" d="M-24.5-4H24.500A4.500 4.5 0 0 1 29 .5V1.200A4.500 4.5 0 0 0 24.5-2.5H-24.5A4.500 4.5 0 0 0-29 1.2V.5A4.500 4.5 0 0 1-24.5-4Z"/>`;
const GROUND = '<ellipse class="under" cx="2" cy="51" rx="25" ry="3.2"/><path class="soil" d="M-22-2Q-10-8 2-6.5Q14-8 22-2Z"/>';

/** A plant stands up once the first drops have reached it, and swings a little past where it ends. */
const swing = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;

/** The plant of a thing. The pot has its colour and icon. The plant says how it is doing: a seedling before the first time, a sprout while Hibi has no rhythm yet, then a plant that hangs its head when it is time again. `ghost` shows what could grow there. */
export function Potted({ rare, days, every, age, ghost }: Pick<RareFacts, "days" | "every" | "age"> & { rare: Pick<Rare, "tile" | "icon" | "sort"> & Partial<Pick<Rare, "plant">>; ghost?: boolean }) {
  const dry = useGlide(thirst(age), 280, 110, swing), nth = Math.abs(rare.plant ?? rare.sort), plant = ghost || every != null && days.length ? PLANTS[nth % PLANTS.length](dry) : days.length ? SPROUT : SEEDLING;
  return (
    <span className={`potted ${rare.tile} ${ghost ? "ghost" : ""}`} style={{ "--dry": Math.max(0, dry) } as CSSProperties} aria-hidden>
      <svg viewBox="-64 -92 128 146" dangerouslySetInnerHTML={{ __html: `${GROUND}<g class="plant">${plant}</g>` + pot(POTS[nth % POTS.length]) }} />
      <MarkIcon mark={rare.icon} />
    </span>
  );
}
