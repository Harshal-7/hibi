import type { Light, Look } from "@/lib/look";
import { band, beside, ease, type Course, type Lane, type Point } from "@/lib/planner/money-course";
import { at, bush, cloud, f, lerp, line, P, palette, path, pine, rng, roundTree, S, stars, v } from "@/scene/draw.mjs";
import { TIMES } from "@/scene/times.mjs";

import { boat, building, LAMP, palm, sheep, type House } from "./money-houses";

/** The valley the river runs through. Everything here is drawing: SVG text in the colours of the light of now. */
export type Land = {
  w: number; h: number;
  /** The part that no card covers. */
  left: number; right: number;
  /** Where the land begins, and where the sea does. */
  sky: number; sea: number;
};
type Box = [left: number, top: number, right: number, bottom: number];
type Free = (x: number, y: number, r: number) => boolean;

const MATERIALS = {
  far1: ["#8ba79a", 0.84], far2: ["#719f86", 0.62], hill: ["#8fbd63", 0.24], snow: ["#ffffff", 0.2], rock: ["#8693b8", 0.5],
  land: ["#a9d071", 0.06], land2: ["#7fbb5d", 0.01], mead: ["#97c768", 0.04], mead2: ["#bcdc80", 0.04], field: ["#cbd870", 0.04], field2: ["#ead67e", 0.03], field3: ["#86bf62", 0.02], field4: ["#d3b57c", 0.03],
  bank: ["#f3dfae", 0], bed: ["#dfc28a", 0], water: ["#3d9fd0", 0], deep: ["#125487", 0], shoal: ["#86d3da", 0.02], foam: ["#ffffff", 0], sand: ["#f8e2b3", 0], sand2: ["#e9cc90", 0],
  leaf: ["#519d57", 0.02], leaf2: ["#33784a", 0], pine: ["#3d8757", 0.04], trunk: ["#70564a", 0], blossom: ["#f3a9c0", 0.02],
  wall: ["#fff2df", 0], door: ["#7d4b42", 0], stone: ["#c9ccd0", 0], wood: ["#a37055", 0], cream: ["#fff5e6", 0, 0.3], sail: ["#ffffff", 0], hull: ["#c2483c", 0],
  red: ["#d83d31", 0, 0.35], pink: ["#cf3e79", 0, 0.35], orange: ["#e87513", 0, 0.35], teal: ["#03857f", 0, 0.35], blue: ["#3f6be0", 0, 0.35], violet: ["#8553d6", 0, 0.35], slate: ["#66708a", 0, 0.35], night: ["#2c3470", 0, 0.35],
};
/** The same colours in each of the four lights, as the pictures have them. */
export const skin = (light: Light) => Object.fromEntries(Object.entries(palette(MATERIALS, TIMES[light])).map(([k, x]) => [`--${k}`, x])) as React.CSSProperties;

// ---------- Behind the valley ----------
const mesa = (x: number, y: number, w: number, h: number, c: string) => { const X = (k: number) => f(x + w * k), Y = (k: number) => f(y - h * k); return path(`M${X(-0.62)} ${y}L${X(-0.36)} ${Y(0.42)}L${X(-0.29)} ${Y(0.47)}L${X(-0.235)} ${Y(0.93)}L${X(-0.17)} ${Y(1)}L${X(0.15)} ${Y(0.97)}L${X(0.21)} ${Y(0.88)}L${X(0.27)} ${Y(0.45)}L${X(0.36)} ${Y(0.38)}L${X(0.64)} ${y}Z`, v(c)) + path(`M${X(-0.62)} ${y}L${X(-0.36)} ${Y(0.42)}L${X(-0.29)} ${Y(0.47)}L${X(-0.235)} ${Y(0.93)}L${X(-0.17)} ${Y(1)}L${X(-0.12)} ${Y(0.5)}L${X(-0.2)} ${Y(0.36)}L${X(-0.3)} ${y}Z`, v(`${c}-d`), 'opacity=".55"') + line(`M${X(-0.22)} ${Y(0.74)}H${X(0.22)}M${X(-0.25)} ${Y(0.56)}H${X(0.25)}`, v(`${c}-d`), 2.6, 'opacity=".34"'); };
const fort = (x: number, y: number) => path(`M${x - 34} ${y + 6}V${y - 8}h7v-5h6v5h12v-9h6v-5h7v5h6v9h14v-5h6v5h6V${y + 6}Z`, v("far1-d")) + line(`M${x + 2} ${y - 22}V${y - 40}`, v("far1-d"), 2) + path(`M${x + 2} ${y - 40}l16 4.5-16 5.5Z`, v("orange"));
const snowtop = (x: number, y: number, w: number, h: number) => {
  const X = (k: number) => f(x + w * k), Y = (k: number) => f(y - h * k), at = (list: [number, number][]) => list.map(([a, b]) => `${X(a)} ${Y(b)}`).join("L");
  const slope = `M${X(-0.55)} ${y}C${X(-0.34)} ${Y(0.1)} ${X(-0.17)} ${Y(0.5)} ${X(-0.055)} ${Y(1)}`, rim: [number, number][] = [[-0.055, 1], [-0.02, 0.975], [0.02, 0.985], [0.055, 1]], hem: [number, number][] = [[0.14, 0.6], [0.1, 0.66], [0.075, 0.52], [0.04, 0.68], [0.005, 0.48], [-0.03, 0.67], [-0.07, 0.5], [-0.1, 0.66], [-0.14, 0.6]];
  return path(`${slope}L${at(rim)}C${X(0.17)} ${Y(0.5)} ${X(0.34)} ${Y(0.1)} ${X(0.55)} ${y}Z`, v("rock")) + path(`${slope}L${at([rim[1], [-0.03, 0.6], [0.02, 0.3], [-0.04, 0]])}Z`, v("rock-d"), 'opacity=".5"') + path(`M${at(rim)}Q${X(0.09)} ${Y(0.8)} ${at(hem)}Q${X(-0.09)} ${Y(0.8)} ${X(-0.055)} ${Y(1)}Z`, v("snow"));
};

/** The sun or the moon keeps clear of the title, and of the button in the corner of a larger window. */
const sunOf = (left: number, right: number, sky: number): Point => { const wide = right - left, [x, y] = wide >= 700 ? [0.66, 0.38] : wide > 420 ? [0.8, 0.64] : [0.84, 0.3]; return [left + wide * x, sky * y]; };
/** Sky, mountains and the bare ground. The mountains are the ones of the chosen picture. */
export function backdrop({ w, h, left, right, sky }: Land, scene: Look["scene"]): string {
  const r = rng(11), wide = right - left, from = -60, to = w + 60, big = wide >= 700, sun = sunOf(left, right, sky);
  const behind = scene === "train" ? snowtop(left + wide * (wide < 560 ? 0.84 : 0.3), sky + 16, Math.min(wide * 0.62, 560), Math.min(sky * 0.56, 128)) : [[0.06, 0.74, 0.44], [0.42, 0.62, 0.36], [0.82, 0.8, 0.5]].map(([x, k, big]) => mesa(left + wide * x, sky + 14, Math.max(230, wide * big), Math.min(sky * 0.5, 112) * k, "far1")).join("") + (scene === "fort" ? fort(left + wide * 0.8, sky + 14 - Math.min(sky * 0.5, 112) * 0.79) : "");
  const near = Array.from({ length: Math.ceil(w / 210) + 1 }, (_, i) => mesa(from + i * 210 + r() * 60, sky + 22, 250 + r() * 90, Math.min(sky * 0.26, 54) * (0.6 + r() * 0.4), "far2")).join("");
  const ridge = (y: number, amp: number, step: number) => S(Array.from({ length: Math.ceil((to - from) / step) + 1 }, (_, i): Point => [from + i * step, y - r() * amp]));
  return `<defs>
<linearGradient id="U-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${v("sky1")}"/><stop offset=".56" stop-color="${v("sky2")}"/><stop offset="1" stop-color="${v("sky3")}"/></linearGradient>
<linearGradient id="U-land" gradientUnits="userSpaceOnUse" x1="0" y1="${sky}" x2="0" y2="${h}"><stop offset="0" stop-color="${v("land")}"/><stop offset="1" stop-color="${v("land2")}"/></linearGradient>
<linearGradient id="U-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${v("sky3")}" stop-opacity="0"/><stop offset="1" stop-color="${v("sky3")}" stop-opacity=".78"/></linearGradient>
<radialGradient id="U-glow"><stop offset="0" stop-color="${v("glow")}" stop-opacity=".95"/><stop offset=".32" stop-color="${v("glow")}" stop-opacity=".42"/><stop offset="1" stop-color="${v("glow")}" stop-opacity="0"/></radialGradient>
${LAMP}</defs>
<rect x="${from}" width="${to - from}" height="${sky + 40}" fill="url(#U-sky)"/><g opacity="var(--starsO)">${stars(Math.round(w / 16), 0, w, 6, sky * 0.9, r)}</g>`
    + (sky < 120 ? "" : at(sun[0], sun[1], 1, `<circle r="150" fill="url(#U-glow)"/><circle r="26" fill="${v("sunc")}"/><g fill="${v("glow")}" style="opacity:calc(var(--starsO)*.32)"><circle cx="-8" cy="-5" r="4.5"/><circle cx="8" cy="3" r="5.5"/><circle cx="-4" cy="11" r="3.2"/></g>`))
    + (big ? cloud(f(left + wide * 0.55), f(sky * 0.56), 0.5, 0.95) + cloud(f(left + wide * 0.93), f(sky * 0.62), 0.42, 0.85) + cloud(f(left + wide * 0.76), f(sky * 0.7), 0.3, 0.7) : cloud(f(left + wide * 0.9), f(sky * 0.7), 0.36, 0.9))
    + behind + near + `<rect x="${from}" y="${sky - 60}" width="${to - from}" height="90" fill="url(#U-haze)"/>`
    + path(`${ridge(sky + 14, 22, 170)}V${h}H${from}Z`, v("hill")) + path(`${ridge(sky + 26, 16, 230)}V${h}H${from}Z`, "url(#U-land)")
    + Array.from({ length: Math.round((w * h) / 42_000) }, (_, i) => { const a = 60 + r() * 120; return `<ellipse cx="${f(lerp(from, to, r()))}" cy="${f(lerp(sky + 70, h, r()))}" rx="${f(a)}" ry="${f(a * (0.3 + r() * 0.2))}" fill="${v(i % 2 ? "mead" : "mead2")}" opacity=".45"/>`; }).join("");
}

// ---------- The water ----------
/** A creek of a few rupees is still a line you can see, a dry bed is still a bed, and a month begins with a small stream. */
const HAIR = 1.6, BED = 6, YOUNG = 3.6;
const over = (w: number) => 5 + Math.min(5, w * 0.3);
/** A stream comes from far away, so it starts small. It is as wide as its amount where it is near. */
const nearing = ({ points, far }: Course["streams"][number], w: number, more: number): Point[] => { const half = (i: number) => (Math.max(w * (far[i] ?? 1), HAIR) + more * (0.25 + 0.75 * (far[i] ?? 1))) / 2; return [...points.map(([x, y], i): Point => [x - half(i), y]), ...points.map(([x, y], i): Point => [x + half(i), y]).reverse()]; };
const MOUTH = 64, OUT = 40;
/** The river opens where it meets the sea, and goes on under the waves for a bit. */
const seaward = (l: Lane): Point[] => { const [x, y] = l.bed.at(-1)!; return [...l.bed, ...[1, 2, 3, 4].map((i): Point => [x, y + (OUT * i) / 4])]; };
const opening = (l: Lane, more = 0) => { const long = l.bed.at(-1)![1] - l.bed[0][1] + OUT; return (t: number) => Math.max(l.w, HAIR) + more + ease((t * long - long + OUT + MOUTH) / (OUT + MOUTH)) * (26 + l.w * 0.5); };
/** On its side a pond has to be turned, to lie flat again. */
const pond = ([x, y]: Point, side: number, w: number, more: number, lying: boolean) => { const [rx, ry] = lying ? [w * 0.36 + 4.5, w / 2 + 8] : [w / 2 + 11, w * 0.4 + 7]; return `<ellipse cx="${f(x + side * (lying ? 1 : 5))}" cy="${f(y)}" rx="${f(rx + more)}" ry="${f(ry + more)}"/>`; };

/** The outline of the coast: x and how far the shore lies there. */
const coast = ({ w, sea }: Land): Point[] => Array.from({ length: Math.ceil((w + 160) / 70) + 1 }, (_, i) => [-80 + i * 70, sea + 2 + Math.sin(i * 1.1) * 7 + Math.sin(i * 0.43 + 1) * 6]);
export function river(land: Land, c: Course, lying = false): string {
  const { h, sea } = land, deep = lying ? 38 : 72, all = [...c.lanes, c.sea], shore = coast(land), below = (d: number, wave = 0) => `${S(shore.map(([x, y], i): Point => [x, y + d + Math.sin(i * 0.9) * wave]))}V${h + 20}H-80Z`;
  const group = (inner: string, fill: string, more = "") => `<g fill="${fill}" ${more}>${inner}</g>`, shape = (pts: Point[]) => `<path d="${P(pts)}"/>`;
  const beds = (more: number) => [...c.streams, ...(c.bed ? [c.bed] : [])].map((s) => shape(nearing(s, Math.max(s.w, BED), over(s.w) * more))).join("") + c.lanes.map((l) => shape(band(l.bed, Math.max(l.w, BED) + over(l.w) * more)) + pond(l.bed.at(-1)!, l.side, l.w, (over(l.w) * more) / 2, lying)).join("") + (runs(c.sea) ? shape(band(seaward(c.sea).slice(0, -3), opening(c.sea, over(c.sea.w) * more))) : shape(band(c.sea.bed, BED + 6 * more)));
  const wet = all.filter((l) => l.wet > 0), least = c.young ? YOUNG : HAIR, broad = wet.filter((l) => l.wet > 9);
  /** The edge of the water on one side, wherever it is the river's own bank. */
  const edge = (side: 1 | -1, inset: number) => broad.map((l) => {
    const last = c.lanes.findLast((x) => x.side === side), from = l.side === side ? l.rim : l.side ? l.cut + 3 : last ? l.water.findIndex((p) => p[1] > last.bed[last.cut][1]) : 0;
    return P(beside(l.water.slice(from, l.side ? undefined : -4), side * (l.wet / 2 - inset)), false);
  }).join("");
  const dry = c.young ? [] : all.filter((l) => l.wet < l.w || !l.w), runs = (l: { w: number }) => c.young || l.w > 0;
  return `<defs><linearGradient id="U-sea" gradientUnits="userSpaceOnUse" x1="0" y1="${sea + deep * 0.1}" x2="0" y2="${sea + deep}"><stop offset="0" stop-color="${v("water")}"/><stop offset="1" stop-color="${v("deep")}"/></linearGradient><linearGradient id="U-mouth" gradientUnits="userSpaceOnUse" x1="0" y1="${sea + 6}" x2="0" y2="${sea + OUT}"><stop offset="0" stop-color="${v("water")}"/><stop offset="1" stop-color="${v("water")}" stop-opacity="0"/></linearGradient></defs>`
    + group(beds(4), v("land2-d"), 'opacity=".2"') + path(below(-20, 3), v("sand")) + group(beds(2), v("bank")) + path(below(-7, 2), v("sand2")) + (dry.length ? group(beds(0), v("bed")) + line(dry.map((l) => P(l.bed, false)).join(""), v("bed-d"), 2, 'stroke-dasharray="1 9" opacity=".55"') : "")
    + path(below(-3), v("foam"), 'opacity=".85"') + path(below(0), v("shoal")) + path(below(deep * 0.2, 4), "url(#U-sea)")
    + group(c.streams.filter(runs).map((s) => shape(nearing(s, Math.max(s.w, least), 0))).join("") + c.lanes.filter((l) => c.young || l.wet).map((l) => shape(band(l.water, Math.max(l.wet, least))) + pond(l.water.at(-1)!, l.side, l.wet, 0, lying)).join(""), v("water")) + (runs(c.sea) ? group(shape(band(seaward(c.sea), opening(c.sea, c.young ? least : 0))), "url(#U-mouth)") : "")
    + (lying ? "" : line(edge(1, 1.8), v("water-d"), 3.4, 'opacity=".4"') + line(edge(-1, 1.6), v("foam"), 1.8, 'opacity=".42"'));
}

/** The current. It is apart from the rest, so a browser doesn't paint the whole valley again for every step of it. */
export function current(c: Course): string {
  const flow = [...c.lanes, c.sea].filter((l) => l.wet > 9).flatMap((l, i) => (l.wet > 34 ? [-0.27, 0.03, 0.3] : [0]).map((k, j) => `<path d="${P(beside(l.water, k * l.wet).filter((_, n) => n % 2 === 0), false)}" stroke-dashoffset="${-(i * 17 + j * 29)}"/>`)).join("");
  return `<g class="flow" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-dasharray="11 35" opacity=".5">${flow}</g>`;
}
/** All of one place's water, from where it comes in to where it ends. */
export const armOf = (c: Course, id: string): string => {
  const lane = c.lanes.find((l) => l.id === id), stream = c.streams.find((s) => s.id === id);
  return lane ? P(band(lane.water, Math.max(lane.wet, HAIR))) : stream ? P(nearing(stream, stream.w, 0)) : "";
};

// ---------- What stands on the land ----------
/** Says where nothing stands in the way of the water, the labels or the words. */
export function freeOf(c: Course, taken: Box[] = []): Free {
  const wet = [...c.lanes, c.sea].flatMap((l) => l.bed.map(([x, y]) => [x, y, Math.max(l.w, BED) / 2] as const)).concat(c.streams.flatMap((s) => s.points.map(([x, y]) => [x, y, s.w / 2] as const)));
  return (x, y, r) => wet.every(([a, b, w]) => Math.abs(b - y) > r + w + 9 || Math.hypot(a - x, b - y) > r + w + 9) && taken.every(([l, t, right, b]) => x + r < l || x - r > right || y + r < t || y - r > b);
}
/** Fields lie in small quilts, each a bit turned. They say where they are, so a tree stands beside one and not in it. */
export function farms({ w, sky, sea }: Land, free: Free, scene: Look["scene"]): { art: string; taken: Box[] } {
  const r = rng(29), done: Point[] = [], taken: Box[] = [], tones = scene === "train" ? ["field3", "shoal", "field", "field3"] : scene === "fort" ? ["field2", "field4", "field", "field2"] : ["field", "field2", "field3", "field"];
  let out = "";
  for (let i = 0; i < (w * (sea - sky)) / 3600; i++) {
    const x = lerp(-30, w + 30, r()), y = lerp(sky + 74, sea - 44, r()), turn = (r() - 0.5) * 0.5, cols = r() < 0.5 ? 2 : 3, W = 40 + r() * 12, H = 25 + r() * 7, lean = (r() - 0.3) * 10;
    const spot = (a: number, b: number): Point => { const X = (a - cols / 2) * W + (b - 1) * lean, Y = (b - 1) * H; return [x + X * Math.cos(turn) - Y * Math.sin(turn), y + X * Math.sin(turn) + Y * Math.cos(turn)]; };
    if (done.some(([a, b]) => Math.hypot(a - x, (b - y) * 1.3) < 170) || !Array.from({ length: (cols + 1) * 3 }, (_, k) => spot(k % (cols + 1), Math.floor(k / (cols + 1)))).every(([a, b]) => free(a, b, 7))) continue;
    done.push([x, y]);
    taken.push([x - (cols * W) / 2 + 12, y - H + 14, x + (cols * W) / 2 - 12, y + H]);
    for (let b = 0; b < 2; b++) for (let a = 0; a < cols; a++) {
      const g = 0.035, [p, q, s, t] = [spot(a + g, b + g), spot(a + 1 - g, b + g), spot(a + 1 - g, b + 1 - g), spot(a + g, b + 1 - g)], c = tones[Math.floor(r() * 4)], mix = (m: Point, n: Point, k: number) => `${f(lerp(m[0], n[0], k))} ${f(lerp(m[1], n[1], k))}`, across = r() < 0.6;
      out += path(P([p, q, s, t]), v(c), `stroke="${v(c)}" stroke-width="2.5" stroke-linejoin="round"`) + line([0.2, 0.4, 0.6, 0.8].map((k) => (across ? `M${mix(p, t, k)}L${mix(q, s, k)}` : `M${mix(p, q, k)}L${mix(t, s, k)}`)).join(""), v(`${c}-d`), 1.5, 'opacity=".4"');
    }
  }
  return { art: out, taken };
}
/** Everything that stands up, from the back to the front: trees, houses, sheep, and the boat that is as far as the month. */
export function things(land: Land, c: Course, free: Free, places: House[], scene: Look["scene"], day: { of: number; on: number } | null): string {
  const { w, h, left, right, sky, sea } = land, r = rng(7), out: [number, string][] = [], stood: Point[] = [], add = (y: number, s: string) => out.push([y, s]);
  const tree = (x: number, y: number, s: number, k: number) => (k < 0.2 ? pine(f(x), f(y), s) : scene === "train" && k > 0.74 ? roundTree(x, y, s, r, "blossom") : roundTree(x, y, s, r, k > 0.55 ? "leaf2" : "leaf"));
  for (let i = 0; i < (w * (sea - sky)) / 2400; i++) {
    const x = lerp(-20, w + 20, r()), y = lerp(sky + 56, sea - 30, r()), k = r(), n = k < 0.42 ? 1 : k < 0.8 ? 3 : 5, kind = r() * (y < sky + 170 ? 0.7 : 1);
    if (stood.some(([a, b]) => Math.hypot(a - x, (b - y) * 1.4) < 58) || !free(x, y - 12, 13 + n * 3)) continue;
    stood.push([x, y]);
    for (let j = 0; j < n; j++) { const a = x + (j ? (j % 2 ? -1 : 1) * (9 + r() * 8) * Math.ceil(j / 2) : 0), b = y + (j ? (r() - 0.35) * 13 : 0); add(b, tree(a, b, 0.36 + r() * 0.16, Math.min(0.99, kind + (r() - 0.5) * 0.3))); }
    if (k > 0.3 && k < 0.5) add(y + 4, bush(x + 17, y + 4, 0.42));
  }
  for (let i = 0, herd = 0; i < 80 && herd < Math.max(1, Math.round((w * h) / 420_000)); i++) { const x = lerp(left + 20, right - 20, r()), y = lerp(sky + 90, sea - 60, r()); if (!free(x, y, 22) || stood.some(([a, b]) => Math.hypot(a - x, b - y) < 44)) continue; herd++; stood.push([x, y]); for (const [a, b, s] of [[-13, 2, 0.8], [2, -7, 0.72], [14, 5, 0.86]]) add(y + b, sheep(x + a, y + b, s)); }
  for (const p of places) add(p.y, building(p));
  for (const x of [0.07, 0.115, 0.93].map((k) => left + (right - left) * k)) if (free(x, sea - 26, 12)) add(sea - 12, palm(f(x), sea - 13, 0.62));
  const wave = Array.from({ length: Math.round(w / 24) }, () => `M${f(lerp(0, w, r()))} ${f(lerp(sea + 46, h - 8, r()))}h${f(9 + r() * 26)}`).join("");
  let front = line(wave, v("foam"), 1.8, 'opacity=".26"') + `<g style="opacity:var(--glitterO)">${line(Array.from({ length: 12 }, (_, i) => `M${f(sunOf(left, right, sky)[0] - 8 - r() * 16 - i)} ${f(sea + 34 + i * 9)}h${f(14 + r() * 22 + i * 2)}`).join(""), v("sunc"), 2.2, 'opacity=".7"')}</g>`;
  front += boat(f(left + (right - left) * 0.13), sea + 62, 0.5);
  if (day) {
    const [x, y] = c.at(lerp(c.sea.bed[0][1] + 34, sea - 8, (day.on - 1) / (day.of - 1))), dry = !c.sea.wet && !c.young, pool = (r: number, c: string) => `<ellipse cx="${f(x)}" cy="${f(y + 6)}" rx="${r + 24}" ry="${r}" fill="${v(c)}"/>`;
    // A river narrower than the boat has a pool for it.
    add(y + 200, (dry || c.sea.wet > 26 ? "" : pool(15, "bank") + pool(10, "water")) + boat(f(x), f(y), 0.92, String(day.on), dry));
  }
  return front + out.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join("");
}

/** The same river in small, for the tile on More. It lies on its side: `c` was worked out for a page as wide as the tile is high. */
export function small(w: number, h: number, sea: number, c: Course, places: House[], day: { of: number; on: number }): string {
  const r = rng(12), free = freeOf(c, places.map(({ x, y }): Box => [y - 24, x - 14, y + 4, x + 14])), stood: Point[] = [], trees: [number, string][] = [], s = lerp(c.sea.bed[0][1] + 16, sea - 6, (day.on - 1) / (day.of - 1));
  for (let i = 0; i < 90; i++) {
    const x = lerp(4, sea - 20, r()), y = lerp(12, h - 3, r()), k = r();
    if (!free(y - 7, x, 4) || stood.some(([a, b]) => Math.hypot(a - x, b - y) < 17)) continue;
    stood.push([x, y]);
    trees.push([y, k < 0.2 ? pine(f(x), f(y), 0.2) : k < 0.8 ? roundTree(x, y, 0.23, r, k < 0.5 ? "leaf" : "leaf2") : bush(x, y, 0.26)]);
  }
  return `<defs>${LAMP}</defs>${path(`M0 0H${w}V${h}H0Z`, v("land"))}${Array.from({ length: 9 }, (_, i) => `<ellipse cx="${f(r() * w)}" cy="${f(r() * h)}" rx="${f(26 + r() * 40)}" ry="${f(9 + r() * 12)}" fill="${v(i % 2 ? "mead" : "mead2")}" opacity=".5"/>`).join("")}<g transform="matrix(0 1 1 0 0 0)">${river({ w: h, h: w, left: 0, right: h, sky: 0, sea }, c, true)}${current(c)}</g>`
    + [...trees, ...places.map((p): [number, string] => [p.y, building(p)])].sort((a, b) => a[0] - b[0]).map((x) => x[1]).join("") + boat(f(s), f(c.at(s)[0]), 0.42, "", !c.sea.wet && !c.young);
}
