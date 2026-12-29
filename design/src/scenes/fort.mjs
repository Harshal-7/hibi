// Scene B: a day's climb up a Sahyadri mountain to a hill fort. A trekker and a village dog walk the zigzag trail.
// Light always comes from the right, in every drawing here.
import { rng, f, lerp, v, P, S, jag, yAt, path, line, at, cloud, stars, mist } from "../lib.mjs";

export const meta = { id: "fort", name: "Fort trek", goal: "to the fort", unit: "stop", end: "You’re at the top. Day done.", ground: "front2", sky: "right", peak: 1104 };
export const ART = { x: -760, y: -440, w: 2920, h: 2120 };
export const FOCUS = { x: 230, y: 186, w: 1290, h: 756 };

export const materials = {
  far3: ["#a3b8c9", 0.92], far2: ["#86a1b2", 0.78], far1: ["#76998f", 0.6],
  hill: ["#93b86c", 0.36], hill2: ["#6b9d62", 0.3], field: ["#cfd87a", 0.3], field2: ["#b7cf66", 0.3],
  gu: ["#a8c266", 0.26], gu2: ["#84ae5c", 0.2], gl: ["#8db95a", 0.14], gl2: ["#5b984c", 0.06],
  rock: ["#7a6a74", 0.18], rockl: ["#a8948f", 0.16], rock2: ["#6a5b66", 0.12],
  wall: ["#b6a08c", 0.1], wood: ["#6f4d3d", 0.04], roof: ["#cf5f41", 0.05], plaster: ["#fff0d8", 0.05],
  trail: ["#f0dcb0", 0.03, 0.12], step: ["#e4d3b4", 0.05, 0.1],
  tree: ["#4f8f4e", 0.14], tree2: ["#3a7a48", 0.04], trunk: ["#6b5143", 0.02],
  mead1: ["#6fb159", 0.05], mead2: ["#4c9650", 0.01], front: ["#37804b", 0], front2: ["#1f5540", 0],
  saffron: ["#ff8412", 0, 0.82], pale: ["#ffe3bd", 0, 0.2], gold: ["#f3bf4c", 0, 0.4],
  pink: ["#f27fae", 0, 0.12], violet: ["#9a6fd8", 0, 0.12], yellow: ["#ffd23e", 0, 0.12], white: ["#fff6ee", 0, 0.12], blade: ["#6bb257", 0],
  board: ["#fff3d6", 0, 0.45], ink: ["#5b2433", 0, 0.5],
  coat: ["#ffd21c", 0, 0.62], pack: ["#11808c", 0, 0.5], cap: ["#e8463f", 0, 0.5], skin: ["#b97a52", 0, 0.4], pants: ["#333f63", 0, 0.4], boot: ["#5a3626", 0, 0.3], mat: ["#fff1dc", 0, 0.4], dog: ["#c07a3e", 0, 0.4], dogl: ["#f0cf9f", 0, 0.4],
};
// The sun and moon stay right of the flag and below the page menu at every hour.
export const times = {
  morning: { sunx: "1330px", suny: "424px" }, day: { sunx: "1318px", suny: "300px" },
  evening: { sunx: "1330px", suny: "520px" }, night: { sunx: "1440px", suny: "300px", trail: "#a3a2bd", step: "#8587ac", "step-l": "#a9b0dc", "saffron-l": "#f7a04e" },
};

// ---------- Building blocks ----------
/** The part of a line between two x values. */
const seg = (pts, a, b) => [[a, yAt(pts, a)], ...pts.filter((p) => p[0] > a + 0.5 && p[0] < b - 0.5), [b, yAt(pts, b)]];
/** Foot of a cliff: grass rises into the rock in points of all sizes. */
const foot = (pts, amp, r) => {
  const out = [pts[0]], end = pts[pts.length - 1][0];
  for (let x = pts[0][0] + 5; x < end - 12; ) {
    const big = r() < 0.36, w = big ? 22 + r() * 26 : 8 + r() * 14, h = amp * (big ? 0.8 + r() * 0.8 : 0.1 + r() * 0.34);
    out.push([x + w * (0.35 + r() * 0.3), yAt(pts, x) - h]); x += w; out.push([x, yAt(pts, x) + r() * amp * 0.3]);
    if (r() < 0.5) { x += 6 + r() * 16; out.push([x, yAt(pts, x) + (r() - 0.35) * amp * 0.3]); }
  }
  return [...out.filter((p) => p[0] < end - 3), pts[pts.length - 1]];
};
/**
 * A band of basalt between a top and a bottom line.
 * cols: [u, tone] from left to right. Tone d = shade, b = plain, l = sun, h = full sun, g = deep gully.
 * steps: where (0 top .. 1 foot) the rock steps outwards. ledges: [height, from u, to u, colour] strips of grass.
 */
const cliff = (top0, bot0, cols, r, { c = "rock", ledges = [], steps = [], crack = 22, amp = 12 } = {}) => {
  const top = jag(top0, 1.8, 24, r), bot = foot(bot0, amp, r);
  const X = (pts, u) => lerp(pts[0][0], pts[pts.length - 1][0], u), T = (u) => [X(top, u), yAt(top, X(top, u))], B = (u) => [X(bot, u), yAt(bot, X(bot, u))], wide = top[top.length - 1][0] - top[0][0];
  const bend = (t) => (steps.length ? t * 0.3 + (0.7 * steps.filter((s) => t > s).length) / steps.length : t), mixP = (p, q, t) => [lerp(p[0], q[0], bend(t)), lerp(p[1], q[1], t)];
  const edge = (u) => {
    const p = T(u), q = B(u), n = Math.max(2, Math.round((q[1] - p[1]) / 24)), out = [p];
    const ts = [...Array.from({ length: n - 1 }, (_, i) => (i + 1 + (r() - 0.5) * 0.5) / n), ...steps.flatMap((s) => [s - 0.001, s + 0.03])].sort((a, b) => a - b);
    for (const t of ts) { const [x, y] = mixP(p, q, t), o = (r() - 0.5) * 6; out.push([x + o, y]); }
    return [...out, q];
  };
  const us = [...cols.map((k) => k[0]), 1], E = us.map(edge), tone = { d: "", l: "", h: "", g: "" };
  const box = (i, j) => P([...seg(top, T(us[i])[0], T(us[j])[0]), ...E[j].slice(1), ...seg(bot, B(us[i])[0], B(us[j])[0]).reverse().slice(1), ...E[i].slice(1, -1).reverse()]);
  cols.forEach(([, t], i) => { if (t !== "b") tone[t] += box(i, i + 1); });
  let cracks = "";
  for (let i = 0; i < cols.length; i++) {
    const w = us[i + 1] - us[i], k = Math.round((w * wide) / crack);
    for (let j = 0; j < k; j++) { const u = us[i] + w * ((j + 0.25 + r() * 0.5) / k), p = T(u), q = B(u), lv = [0, ...steps, 1], z0 = Math.floor(r() * (lv.length - 1)), t0 = lv[z0] + (z0 ? 0.05 : 0.01), t1 = lv[z0 + 1] - 0.03, a = r() < 0.55 ? t0 : lerp(t0, t1, r() * 0.4), b = lerp(a, t1, 0.5 + r() * 0.5), m = (a + b) / 2, z = 0.9 + r() * 1.5, o = (r() - 0.5) * 4, A = mixP(p, q, a), M = mixP(p, q, m), C = mixP(p, q, b); cracks += P([[A[0] - z, A[1]], [A[0] + z, A[1] - 1], [M[0] + o + z * 0.6, M[1]], [C[0] + o * 0.4, C[1]], [M[0] + o - z * 0.6, M[1]]]); }
  }
  let g = path(box(0, us.length - 1), v(c)) + (tone.d && path(tone.d, v(c + "-d"))) + (tone.l && path(tone.l, v("rockl"))) + (tone.h && path(tone.h, v("rockl-l"))) + (tone.g && path(tone.g, v(c + "-d")) + path(tone.g, v("shadow"), 'opacity=".28"')) + (cracks && path(cracks, v(c + "-d"), 'opacity=".8"'));
  for (const [t, a, b, col] of ledges) {
    const up = [], n = Math.max(3, Math.round(((b - a) * wide) / 13));
    const M = (u) => { const x1 = X(top0, u), x2 = X(bot0, u); return mixP([x1, yAt(top0, x1)], [x2, yAt(bot0, x2)], t); }, A = M(a), Z = M(b);
    for (let i = 0; i <= n; i++) { const [x, y] = M(lerp(a, b, i / n)); up.push([x, lerp(y, lerp(A[1], Z[1], i / n), 0.7) + (r() - 0.5) * 3]); }
    const low = up.map(([x, y], i) => [x, y + (i === 0 || i === n ? 0.6 : 2.6 + r() * 3.6)]).reverse();
    g += path(P([...low.slice().reverse().map(([x, y]) => [x, y - 1]), ...low.map(([x, y]) => [x + 1, y + 3])]), v("shadow"), 'opacity=".25"') + path(P([...up, ...low]), v(col || "gu"));
  }
  return g;
};
/**
 * Grass ribs running down a slope: shade on the left of each crest, sun on the right, with side ribs branching off.
 * rib: [crest points, shade width, sun width].
 */
const ribs = (list, c, r, o = [0.6, 0.2]) => {
  const side = (crest, w, sgn) => {
    const n = crest.length - 1, out = [];
    for (let i = n; i >= 1; i--) {
      const [x, y] = crest[i], [a, b] = crest[i - 1], t = i / n, q = w * t ** 1.1 * (0.75 + r() * 0.5), dy = y - b;
      out.push([x + sgn * q, y + dy * (0.05 + r() * 0.2)], [lerp(a, x, 0.52) + sgn * q * (0.28 + r() * 0.14), lerp(b, y, 0.5 + r() * 0.12)]);
    }
    return out;
  };
  let d = "", l = "";
  for (const [crest, wl, wr] of list) {
    const C = S(crest);
    if (wl) d += C + "L" + side(crest, wl, -1).map((p) => `${f(p[0])} ${f(p[1])}`).join("L") + "Z";
    if (wr) l += C + S(crest.map(([x, y], i) => [x + wr * (i / (crest.length - 1)) ** 1.2 * (0.8 + r() * 0.4), y + (i ? (r() - 0.5) * 10 : 0)]).reverse()).replace("M", "L") + "Z";
  }
  return path(d, v(c + "-d"), `opacity="${o[0]}"`) + path(l, v(c + "-l"), `opacity="${o[1]}"`);
};
/** Numbers joined as tightly as SVG allows. */
const tight = (...n) => n.map((x, i) => { const t = String(f(x)).replace(/^(-?)0\./, "$1."); return i && t[0] !== "-" ? " " + t : t; }).join("");
/** Leafy crown as one bumpy closed path. */
const crown = (x, y, w, h, r, k = w < 34 ? 5 : 7) => {
  const o = r() * 6, z = w > 36 ? 1 : 2, g = (n) => Math.round(n * z) / z, pts = Array.from({ length: k }, (_, i) => { const a = o + (i / k) * Math.PI * 2 + (r() - 0.5) * 0.3, q = 0.9 + r() * 0.16; return [g(x + (Math.cos(a) * w * q) / 2), g(y + (Math.sin(a) * h * q) / 2)]; });
  let d = `M${tight(...pts[0])}`;
  for (let i = 1; i <= k; i++) { const p = pts[i % k], q = pts[i - 1], c = f(Math.hypot(p[0] - q[0], p[1] - q[1]) * 0.56); d += `a${tight(c, c)} 0 0 1${tight(p[0] - q[0], p[1] - q[1]).replace(/^(?!-)/, " ")}`; }
  return d + "z";
};
/** Many trees or bushes in a few paths: shaded rim at the lower left, sunlit rim at the upper right. list: [x, foot y, width, height, trunk]. */
const grove = (list, r, c = "tree") => {
  let a = "", b = "", d = "", e = "", t = "";
  for (const [x, y, w, h, k = 0] of list) {
    const cy = y - k - h * 0.46;
    if (k) t += `M${f(x)} ${f(y)}V${f(cy)}`;
    a += crown(x, cy, w, h, r); d += crown(x + w * 0.075, cy - h * 0.09, w * 0.86, h * 0.84, r); b += crown(x + w * 0.02, cy - h * 0.03, w * 0.84, h * 0.8, r); if (w > 36) e += crown(x + w * 0.16, cy - h * 0.16, w * 0.4, h * 0.34, r, 5);
  }
  return (t ? line(t, v("trunk"), 3) : "") + path(a, v(c + "-d")) + path(d, v(c + "-l")) + path(b, v(c)) + (e && path(e, v(c + "-l"), 'opacity=".32"'));
};
/** Scatter of round dots as one path (flowers). */
const dots = (pts, col, size) => { let d = "", X = 0, Y = 0; [...pts].sort((a, b) => a[0] - b[0]).forEach(([x, y], i) => { x = Math.round(x); y = Math.round(y * 2) / 2; d += (i ? "m" : "M") + tight(x - X, y - Y) + "h.01"; X = x; Y = y; }); return `<path d="${d}" stroke="${v(col)}" stroke-width="${size}" stroke-linecap="round" fill="none"/>`; };
/** Many grass tufts as one path. list: [x, y, height]. */
const blades = (list, col, w, r) => {
  let d = "", X = 0, Y = 0;
  for (const [x, y, h] of list) { const n = 3 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const z = h > 10 ? 1 : 2, g = (k) => Math.round(k * z) / z, a = g(x + (i - (n - 1) / 2) * h * 0.26), q = g(h * (0.7 + r() * 0.6)), b = g((a - x) * 0.8 + (r() - 0.5) * h * 0.3), yy = g(y); d += (d ? "m" : "M") + tight(a - X, yy - Y) + "q" + tight(0, g(-q * 0.6), b, -q); X = a + b; Y = yy - q; } }
  return `<path d="${d}" stroke="${v(col)}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
};
/** Basalt boulders. list: [x, foot y, width, height]. */
const rocks = (list, r) => {
  let a = "", b = "", c = "";
  for (const [x, y, w, h] of list) { const j = () => (r() - 0.5) * w * 0.08, A = [x - w * 0.5, y], B = [x - w * 0.45 + j(), y - h * 0.5], C = [x - w * 0.2 + j(), y - h * 0.94], D = [x + w * 0.16 + j(), y - h], E = [x + w * 0.42 + j(), y - h * 0.6], F = [x + w * 0.52, y], M = [x - w * 0.02 + j(), y - h * 0.52]; a += P([A, B, C, D, E, F]); b += P([A, B, C, M, [x - w * 0.12, y]]); c += P([C, D, E, M]); }
  return path(a, v("rock2")) + path(b, v("rock2-d")) + path(c, v("rockl"));
};
/** Wall torch: dark until the trekker arrives. */
const torch = (x, y, s = 1) => at(x, y, s, `<path d="M0 6V-1M-3-1H3" stroke="${v("wood-d")}" stroke-width="2.200" stroke-linecap="round"/><g class="torch"><circle cy="-6" r="34" fill="url(#U-warm)"/><path class="flame" d="M0-1C-5.500-4-4.500-9 0-15.500C4.500-9 5.500-4 0-1Z" fill="${v("saffron")}"/><path class="flame" d="M0-1.500C-2.800-4-2.300-7 0-10.500C2.300-7 2.800-4 0-1.500Z" fill="#fff0b0"/></g>`);

// ---------- Fort and village parts ----------
const merlon = (x, y, w, h) => `M${f(x - w / 2)} ${f(y + 1.5)}V${f(y - h * 0.4)}Q${f(x - w / 2)} ${f(y - h * 0.8)} ${f(x)} ${f(y - h)}Q${f(x + w / 2)} ${f(y - h * 0.8)} ${f(x + w / 2)} ${f(y - h * 0.4)}V${f(y + 1.5)}Z`;
/** Short joints that suggest courses of stone. */
const joints = (x1, x2, y1, y2, n, r) => { let d = ""; for (let i = 0; i < n; i++) d += `M${f(lerp(x1, x2, r()))} ${f(lerp(y1, y2, r()))}h${f(3 + r() * 5)}`; return `<path d="${d}" stroke="${v("wall-d")}" stroke-width="1.3" opacity=".55" fill="none"/>`; };
/** Round bastion with a notched top. x centre, y top, y2 foot, w width at the top. */
const bastion = (x, y, y2, w, r) => {
  const a = w / 2, b = a * 1.16, k = w * 0.07, h = Math.max(7, w * 0.23), m = Math.round(w / 6.4);
  let md = "", ml = "", dk = "";
  for (let i = 0; i < m; i++) { const t = ((i + 0.5) / m - 0.5) * 2.3, px = x + a * Math.sin(t) * 1.02, d = merlon(px, y + k * 1.7 * Math.cos(t), Math.max(3.6, 6.2 * Math.cos(t)), h * (0.72 + 0.28 * Math.cos(t))); t > 0.55 ? (ml += d) : t < -0.5 ? (dk += d) : (md += d); }
  return `<path d="M${f(x - a)} ${y}Q${x} ${f(y + 2 * k)} ${f(x + a)} ${y}L${f(x + b)} ${y2}Q${x} ${f(y2 + 2.4 * k)} ${f(x - b)} ${y2}Z" fill="${v("wall")}"/><path d="M${f(x - a)} ${y}Q${f(x - a * 0.6)} ${f(y + k)} ${f(x - a * 0.25)} ${f(y + k)}L${f(x - b * 0.3)} ${f(y2 + k * 1.1)}Q${f(x - b * 0.7)} ${f(y2 + k)} ${f(x - b)} ${y2}Z" fill="${v("wall-d")}"/><path d="M${f(x + a)} ${y}Q${f(x + a * 0.7)} ${f(y + k * 0.7)} ${f(x + a * 0.42)} ${f(y + k * 0.9)}L${f(x + b * 0.46)} ${f(y2 + k)}Q${f(x + b * 0.8)} ${f(y2 + k * 0.7)} ${f(x + b)} ${y2}Z" fill="${v("wall-l")}"/>${joints(x - a * 0.7, x + a * 0.55, y + h + 6, y2 - 3, Math.round(((y2 - y) * w) / 170), r)}
<path d="${dk}" fill="${v("wall-d")}"/><path d="${md}" fill="${v("wall")}"/><path d="${ml}" fill="${v("wall-l")}"/><path d="M${f(x - a * 1.03)} ${f(y + 8)}Q${x} ${f(y + 8 + 2 * k)} ${f(x + a * 1.03)} ${f(y + 8)}" fill="none" stroke="${v("wall-d")}" stroke-width="3.2"/><path d="M${f(x - a * 1.03)} ${f(y + 6.6)}Q${x} ${f(y + 6.6 + 2 * k)} ${f(x + a * 1.03)} ${f(y + 6.6)}" fill="none" stroke="${v("wall-l")}" stroke-width="1.6"/>`;
};
/** Straight wall with a notched top following a line of points; h is its height. */
const rampart = (pts, h, r, { w = 6.4, gap = 2.6, tall = 7.5, tone = "wall" } = {}) => {
  const x1 = pts[0][0], x2 = pts[pts.length - 1][0], n = Math.max(1, Math.round((x2 - x1) / (w + gap)));
  let d = "";
  for (let i = 0; i < n; i++) { const x = lerp(x1, x2, (i + 0.5) / n); d += merlon(x, yAt(pts, x), w, tall); }
  return path(P([...pts, ...pts.map(([x, y]) => [x, y + h]).reverse()]) + d, v(tone)) + `<path d="${P(pts.map(([x, y]) => [x, y + 4.4]), false)}" fill="none" stroke="${v("wall-d")}" stroke-width="2"/>` + joints(x1 + 2, x2 - 8, Math.max(...pts.map((p) => p[1])) + 8, Math.min(...pts.map((p) => p[1])) + h - 2, Math.round(((x2 - x1) * h) / 190), r);
};
/** Small temple with a curved tower, gold tip and a flag. Foot at the origin, about 74 tall. */
const temple = (x, y, s, door = true) => at(x, y, s, `<path d="M-17 0V-24H17V0Z" fill="${v("plaster")}"/><path d="M-17 0V-24H-6V0Z" fill="${v("plaster-d")}"/><path d="M-20-23H20V-27H-20Z" fill="${v("plaster-l")}"/><path d="M-15-27C-14-42-8-54-2.500-61H2.500C8-54 14-42 15-27Z" fill="${v("plaster")}"/><path d="M-15-27C-14-42-8-54-2.500-61H-1C-4-52-7-40-7-27Z" fill="${v("plaster-d")}"/><path d="M15-27C14-42 8-54 2.500-61H1C4-52 7-40 7-27Z" fill="${v("plaster-l")}"/><path d="M-14-34H14M-12-42H12M-9-50H9" stroke="${v("plaster-d")}" stroke-width="1.400"/><path d="M-4-61H4L2.500-64H-2.500Z" fill="${v("gold-d")}"/><circle cy="-66" r="2.900" fill="${v("gold")}"/><path d="M0-68V-84" stroke="${v("wood")}" stroke-width="1.400"/><path class="flag" d="M0-84L13-80L0-75Z" fill="${v("saffron")}"/>${door ? `<path d="M-5.500 0V-12Q-5.500-17 0-19Q5.500-17 5.500-12V0Z" fill="${v("wood-d")}"/><path class="lit" d="M-3.500 0V-11.500Q-3.500-15 0-16.500Q3.500-15 3.500-11.500V0Z" fill="${v("win")}"/>` : ""}`);

/** Rock-cut steps from (x1, y1) up to (x2, y2), with a solid sunlit cheek on the outer side. */
const stairs = (x1, y1, x2, y2, n, w, r) => {
  const L = [], R = []; let t = "", b = "";
  const h = (y2 - y1) / n, dx = (x2 - x1) / n;
  for (let i = 0; i < n; i++) {
    const x = x1 + dx * (i + 0.5), y = y1 + h * i, a = x - w / 2 - r() * 1.6, c = x + w / 2 + r() * 1.6;
    L.push([a, y], [a, y + h]); R.push([c, y], [c, y + h]);
    t += `M${f(a)} ${f(y + h)}H${f(c)}V${f(y + h + 3)}H${f(a)}Z`; b += `M${f(a)} ${f(y - 2)}H${f(c)}V${f(y)}H${f(a)}Z`;
  }
  const q = w / 2 + 9;
  return path(P([...L, [x2 + q, y2], [x1 + q + 3, y1 + 7], [x1 - w / 2 - 5, y1 + 6]]), v("shadow"), 'opacity=".34" transform="translate(-5 1)"') + path(P([...R, [x2 + q - 2, y2], [x1 + q, y1 + 5], [x1 - w / 2, y1 + 5], [x1 - w / 2, y1]]), v("rockl")) + path(P([...L, ...R.reverse()]), v("step")) + path(b, v("step-d")) + path(t, v("step-l"));
};
/** Village house with a tiled roof. Foot at the origin, about 66 wide. side 1: the end wall catches the light; -1: it is in shade. */
const house = (x, y, s, side = 1, wall = "plaster", porch = 0) => {
  const X = (n) => f(n * side), e = side > 0 ? "-l" : "-d";
  return at(x, y, s, `<path d="M${X(-25)} 0V-23H${X(15)}V0Z" fill="${v(wall)}"/><path d="M${X(15)} 0V-23L${X(24.5)}-40L${X(34)}-23V0Z" fill="${v(wall + e)}"/><path d="M${X(-25)}-23H${X(15)}V-18.500H${X(-25)}Z" fill="${v("shadow")}" opacity=".26"/>
<path d="M${X(-7)} 0V-15H${X(1.5)}V0Z" fill="${v("wood-d")}"/><path d="M${X(-20)}-15H${X(-12)}V-7H${X(-20)}ZM${X(5)}-15H${X(11.5)}V-7H${X(5)}Z" fill="${v("win")}"/>${side > 0 ? `<path d="M21.500-17H28V-9H21.500Z" fill="${v("win")}"/>` : ""}
<path d="M${X(-31)}-20.500L${X(-22)}-42H${X(25)}L${X(16.5)}-20.500Z" fill="${v("roof")}"/><path d="M${X(-29)}-25.500H${X(18.5)}M${X(-27)}-30.500H${X(20.5)}M${X(-24.8)}-35.500H${X(22.4)}" stroke="${v("roof-d")}" stroke-width="1.300" opacity=".65" fill="none"/><path d="M${X(-22.6)}-42.600H${X(25)}V-40H${X(-23.6)}Z" fill="${v("roof-l")}"/><path d="M${X(24.6)}-42.600L${X(37)}-19.500L${X(33.4)}-19.500L${X(22.8)}-39.500Z" fill="${v("roof" + e)}"/>${porch ? `<path d="M${X(-34)}-10L${X(-27)}-18H${X(15.5)}L${X(12.5)}-10Z" fill="${v("roof-d")}"/><path d="M${X(-31)} 0V-10M${X(-16)} 0V-10M${X(9.5)} 0V-10" stroke="${v("wood")}" stroke-width="2" fill="none"/>` : ""}`);
};
/** Old banyan with hanging roots on a round stone seat. Foot at the origin, about 150 wide. */
const banyan = (x, y, s, r) => {
  const c = [[-52, -66, 66, 48], [-20, -88, 78, 60], [24, -90, 80, 58], [58, -66, 66, 46], [0, -62, 116, 44]], join = (dx, dy, k) => c.map(([a, b, w, h]) => crown(a + dx * w, b + dy * h, w * k, h * k, r, 8)).join("");
  return at(x, y, s, `<path d="M-13 0C-8-16-10-32-22-52L-8-50C-4-42 0-40 2-50L16-58C10-40 9-18 15 0Z" fill="${v("trunk")}"/><path d="M4-46C6-30 8-14 15 0H6C3-14 1-30 4-46Z" fill="${v("trunk-l")}" opacity=".7"/><path d="M-44-50C-42-30-43-16-42 0M-34-48C-32-32-34-18-33 0M34-52C32-34 34-18 33 0M46-50C45-34 46-20 45 0M24-50V-14" stroke="${v("trunk")}" stroke-width="2.200" fill="none"/>${path(join(0, 0, 1), v("tree2-d"))}${path(join(0.07, -0.08, 0.88), v("tree2-l"))}${path(join(0.02, -0.02, 0.87), v("tree2"))}${path([c[1], c[2], c[3], c[0]].map(([a, b, w, h]) => crown(a + w * 0.16, b - h * 0.18, w * 0.46, h * 0.34, r, 6)).join(""), v("tree2-l"), 'opacity=".32"')}
<path d="M-26 2V-8H28V2Q1 8-26 2Z" fill="${v("wall")}"/><path d="M-26 2V-8H-8V5Q-19 4-26 2Z" fill="${v("wall-d")}"/><path d="M-28-8H30V-11H-28Z" fill="${v("wall-l")}"/>`);
};
/** Long flat cloud, partly see-through. */
const flat = (x, y, w, o, cls) => `<g class="cloud ${cls}"><path transform="translate(${x} ${y}) scale(${f(w / 320)} ${f((w / 320) * 0.9)})" d="M-160 0C-134-3-128-13-100-13C-88-25-56-27-40-16C-20-31 22-29 34-14C58-22 84-17 94-8C120-9 140-4 160 0C96 7-96 7-160 0Z" fill="url(#U-fog)" opacity="${o}"/></g>`;

// ---------- The mountain ----------
const PEAK_TOP = [[752, 376], [790, 372], [842, 375], [930, 373], [1010, 370], [1084, 374]];
const PEAK_BOT = [[726, 488], [760, 482], [800, 496], [846, 504], [880, 490], [912, 512], [962, 527], [1004, 516], [1034, 494], [1072, 504], [1124, 500]];
const WAY = [[258, 958], [330, 957], [400, 955], [480, 949], [560, 934], [650, 914], [760, 903], [870, 888], [985, 866], [1062, 846], [1100, 828], [1098, 811], [1058, 801], [960, 796], [860, 782], [760, 771], [682, 754], [642, 740], [642, 727], [676, 720], [706, 712], [800, 641], [850, 628], [930, 617], [1020, 603], [1100, 588], [1142, 571], [1140, 556], [1096, 549], [1010, 547], [920, 536], [836, 525], [780, 511], [762, 501], [776, 491], [862, 384], [884, 380], [908, 366], [930, 353], [982, 352]];
const ROUTE = S(WAY), TRAIL = S(WAY.slice(0, -5));

const FLAG = "M1002 193C1016 184 1031 184 1046 191S1076 197 1099 187L1080 212L1103 236C1088 246 1070 246 1053 241S1020 235 1002 245Z";

export function art() {
  const r = rng(23);
  const UP = P([[770, 440], [1070, 440], [1100, 486], [1124, 500], [1152, 530], [1186, 566], [1224, 592], [1256, 606], [1300, 604], [1360, 608], [1430, 602], [1502, 607], [1502, 700], [560, 700], [556, 622], [602, 588], [640, 556], [662, 530], [726, 480]]);
  const LOW = S([[528, 704], [474, 748], [396, 802], [290, 852], [150, 890], [-20, 917], [-220, 936], [-460, 948], [-800, 954]]).replace("M", "M1000 660L") + "L-800 1040L2200 1040L2200 926L1960 902L1830 870L1720 828L1630 784L1562 742L1532 716Z";
  let g = `<defs>
<linearGradient id="U-sky" gradientUnits="userSpaceOnUse" x1="0" y1="-60" x2="0" y2="700"><stop offset="0" style="stop-color:${v("sky1")}"/><stop offset=".56" style="stop-color:${v("sky2")}"/><stop offset="1" style="stop-color:${v("sky3")}"/></linearGradient>
<radialGradient id="U-glow"><stop offset="0" style="stop-color:${v("glow")}" stop-opacity=".95"/><stop offset=".32" style="stop-color:${v("glow")}" stop-opacity=".42"/><stop offset="1" style="stop-color:${v("glow")}" stop-opacity="0"/></radialGradient>
<radialGradient id="U-warm"><stop offset="0" stop-color="#ffd98a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
<radialGradient id="U-mist"><stop offset="0" style="stop-color:${v("cloud")}" stop-opacity=".9"/><stop offset="1" style="stop-color:${v("cloud")}" stop-opacity="0"/></radialGradient>
<linearGradient id="U-gu" gradientUnits="userSpaceOnUse" x1="0" y1="480" x2="0" y2="660"><stop offset="0" style="stop-color:${v("gu")}"/><stop offset="1" style="stop-color:${v("gu2")}"/></linearGradient>
<linearGradient id="U-gl" gradientUnits="userSpaceOnUse" x1="0" y1="700" x2="0" y2="980"><stop offset="0" style="stop-color:${v("gl")}"/><stop offset="1" style="stop-color:${v("gl2")}"/></linearGradient>
<linearGradient id="U-front" gradientUnits="userSpaceOnUse" x1="0" y1="1190" x2="0" y2="1400"><stop offset="0" style="stop-color:${v("front")}"/><stop offset="1" style="stop-color:${v("front2")}"/></linearGradient>
<linearGradient id="U-sh" gradientUnits="userSpaceOnUse" x1="430" y1="0" x2="-240" y2="0"><stop offset="0" style="stop-color:${v("gl-d")}" stop-opacity=".68"/><stop offset="1" style="stop-color:${v("gl-d")}" stop-opacity="0"/></linearGradient>
${["pink", "violet", "yellow", "white"].map((c) => `<linearGradient id="U-d${c}"><stop offset="0" style="stop-color:${v(c)}" stop-opacity="0"/><stop offset=".3" style="stop-color:${v(c)}" stop-opacity=".9"/><stop offset=".7" style="stop-color:${v(c)}" stop-opacity=".9"/><stop offset="1" style="stop-color:${v(c)}" stop-opacity="0"/></linearGradient>`).join("")}
<linearGradient id="U-fog"><stop offset="0" style="stop-color:${v("cloud")}" stop-opacity="0"/><stop offset=".3" style="stop-color:${v("cloud")}" stop-opacity=".9"/><stop offset=".68" style="stop-color:${v("cloud")}" stop-opacity=".9"/><stop offset="1" style="stop-color:${v("cloud")}" stop-opacity="0"/></linearGradient>
<clipPath id="U-cg"><path d="${FLAG}"/></clipPath><clipPath id="U-cu"><path d="${UP}"/></clipPath><clipPath id="U-cl"><path d="${LOW}"/></clipPath>
</defs>`;
  // Sky
  g += `<rect x="-760" y="-440" width="2920" height="1300" fill="url(#U-sky)"/>${stars(90, -740, 2140, -420, 480, r)}`;
  g += `<g class="sun"><circle r="270" fill="url(#U-glow)"/><circle r="44" fill="${v("sunc")}"/><g class="craters" fill="${v("glow")}"><circle cx="-12" cy="-8" r="7"/><circle cx="13" cy="4" r="9"/><circle cx="-6" cy="17" r="5"/></g></g>`;
  g += cloud(1576, 236, 0.9, 0.9, "c1") + cloud(1650, 390, 0.7, 0.8, "c2") + cloud(1200, 100, 0.62, 0.7, "c3") + cloud(1800, 180, 1.1, 0.8, "c3");
  // Birds of prey, circling
  g += `<g class="birds">` + [[1180, 402, 40, 0, 1], [1206, 372, 46, -9, 0.8], [1164, 356, 30, -20, 0.64]].map(([x, y, R, d, k]) => `<g transform="translate(${x} ${y}) scale(1 .42)"><g class="turn" style="animation-delay:${d}s"><g transform="translate(${R} 0)"><g class="back" style="animation-delay:${d}s"><path transform="scale(${k} ${f(k * 2.4)})" d="M0 1.500C-4 2-6-3-11-4C-16-5-20-2-24 1C-19 0-16 1-12 2.500C-7 4-3 4-1.500 4.500L-2.500 8L0 6.800L2.500 8L1.500 4.500C3 4 7 4 12 2.500C16 1 19 0 24 1C20-2 16-5 11-4C6-3 4 2 0 1.500Z" fill="${v("bird")}"/></g></g></g></g>`).join("") + `</g>`;
  // Far ranges
  const FAR3 = [[-800, 640], [-690, 622], [-660, 600], [-520, 596], [-498, 612], [-420, 632], [-330, 640], [-290, 612], [-268, 590], [-110, 586], [-84, 604], [-20, 630], [60, 646], [140, 634], [330, 640], [480, 620], [700, 600], [1080, 590], [1150, 566], [1176, 548], [1330, 544], [1362, 560], [1430, 586], [1510, 592], [1560, 566], [1584, 540], [1760, 534], [1792, 552], [1880, 590], [1960, 596], [2000, 570], [2030, 556], [2200, 552]];
  g += path(P([...FAR3, [2200, 900], [-800, 900]]), v("far3"));
  g += mist(300, 700, 1500, 120, 0.5, "m1") + mist(1500, 660, 1300, 120, 0.5, "m2");
  const FAR2 = [[-800, 706], [-640, 700], [-560, 676], [-520, 654], [-380, 650], [-350, 668], [-260, 700], [-120, 712], [0, 706], [120, 690], [196, 676], [244, 660], [262, 620], [276, 584], [287, 556], [296, 552], [306, 574], [316, 616], [332, 654], [372, 680], [470, 700], [640, 690], [1100, 690], [1300, 680], [1480, 664], [1560, 640], [1600, 612], [1620, 604], [1770, 602], [1800, 618], [1880, 656], [1990, 668], [2200, 640]];
  g += path(P([...FAR2, [2200, 940], [-800, 940]]), v("far2"));
  g += mist(150, 770, 1400, 130, 0.55, "m2") + mist(1700, 740, 1100, 120, 0.5, "m1");
  const FAR1 = [[-800, 770], [-600, 764], [-500, 742], [-440, 728], [-300, 726], [-260, 742], [-140, 778], [0, 792], [150, 780], [300, 800], [500, 800], [1400, 760], [1560, 744], [1680, 716], [1730, 700], [1880, 698], [1920, 714], [2020, 744], [2200, 750]];
  g += path(P([...FAR1, [2200, 980], [-800, 980]]), v("far1"));
  g += mist(100, 850, 1300, 110, 0.5, "m1") + mist(1800, 820, 1000, 110, 0.45, "m2");
  // Rolling land on both sides
  g += path(S([[-800, 846], [-560, 826], [-380, 832], [-200, 852], [-40, 846], [120, 852], [300, 872], [460, 900]]) + "L460 1000L-800 1000Z", v("hill"));
  g += path(S([[1480, 880], [1620, 862], [1760, 836], [1900, 822], [2030, 830], [2200, 822]]) + "L2200 1000L1480 1000Z", v("hill"));

  // Side tower on the left shoulder, then the peak
  g += cliff([[676, 454], [706, 448], [752, 452]], [[656, 540], [700, 534], [760, 526]], [[0, "d"], [0.4, "b"], [0.72, "l"]], r, { steps: [0.55] });
  g += path(UP, "url(#U-gu)") + `<g clip-path="url(#U-cu)">` + path("M726 480L744 520L716 566L672 610L640 660L540 660L540 600Z", v("gu-d"), 'opacity=".6"') + ribs([
    [[[908, 510], [900, 542], [882, 574], [872, 610], [850, 660]], 62, 40], [[[1000, 514], [1012, 548], [1016, 580], [1032, 616], [1040, 660]], 70, 46], [[[1096, 510], [1116, 542], [1140, 572], [1160, 610], [1190, 660]], 58, 60],
  ], "gu", r) + `</g>`;
  g += cliff(PEAK_TOP, PEAK_BOT, [[0, "d"], [0.05, "b"], [0.1, "l"], [0.145, "g"], [0.35, "d"], [0.42, "b"], [0.5, "d"], [0.525, "b"], [0.64, "l"], [0.72, "h"], [0.745, "g"], [0.795, "d"], [0.85, "b"], [0.92, "l"], [0.97, "h"]], r, { steps: [0.48], ledges: [[0.48, 0, 0.13], [0.5, 0.36, 0.6], [0.48, 0.8, 1], [0.24, 0.42, 0.7], [0.76, 0.52, 0.74]] });
  g += cliff([[1100, 484], [1136, 480], [1178, 488]], [[1092, 534], [1140, 540], [1194, 546]], [[0, "d"], [0.2, "b"], [0.62, "l"], [0.86, "h"]], r, {});
  // Lower slope
  g += path(LOW, "url(#U-gl)") + `<g clip-path="url(#U-cl)">` + path(S([[660, 700], [628, 752], [576, 800], [520, 846], [452, 890], [392, 936], [340, 1040]]) + "L-800 1040L-800 940L528 690Z", "url(#U-sh)") + ribs([
    [[[640, 712], [612, 764], [566, 806], [514, 850], [448, 894], [390, 940], [330, 1040]], 0, 62], [[[770, 716], [752, 764], [716, 806], [694, 860], [654, 916], [630, 1040]], 84, 60], [[[902, 710], [904, 770], [884, 822], [880, 880], [858, 940], [850, 1040]], 120, 70],
    [[[1080, 720], [1094, 776], [1086, 826], [1104, 880], [1100, 940], [1120, 1040]], 130, 84], [[[1290, 740], [1306, 790], [1346, 836], [1366, 884], [1420, 940], [1470, 1040]], 130, 96], [[[1440, 744], [1480, 796], [1540, 840], [1590, 890], [1690, 944], [1760, 1040]], 110, 90], [[[1526, 720], [1586, 778], [1680, 836], [1770, 876], [1900, 916], [2040, 1040]], 110, 40],
  ], "gl", r) + `</g>`;
  g += cliff([[696, 640], [800, 634], [880, 644], [946, 638]], [[688, 728], [740, 718], [800, 702], [860, 718], [938, 704]], [[0, "g"], [0.42, "d"], [0.5, "b"], [0.74, "l"], [0.92, "h"]], r, { c: "rock2", ledges: [[0.45, 0.42, 0.9]] });
  g += cliff([[554, 622], [600, 630], [660, 628], [712, 638]], [[524, 714], [580, 732], [640, 718], [690, 734], [718, 722]], [[0, "d"], [0.24, "b"], [0.66, "l"], [0.9, "h"]], r, { c: "rock2", steps: [0.4], ledges: [[0.4, 0, 0.5]] });
  g += cliff([[988, 652], [1060, 640], [1150, 650]], [[974, 716], [1040, 732], [1100, 712], [1164, 724]], [[0, "d"], [0.14, "b"], [0.36, "l"], [0.46, "d"], [0.52, "b"], [0.8, "l"], [0.94, "h"]], r, { c: "rock2", ledges: [[0.5, 0.0, 0.42]] });
  g += cliff([[1254, 610], [1300, 605], [1360, 609], [1430, 603], [1502, 607]], [[1226, 746], [1280, 732], [1330, 754], [1390, 740], [1450, 752], [1534, 726]], [[0, "d"], [0.1, "b"], [0.24, "l"], [0.31, "h"], [0.34, "g"], [0.4, "d"], [0.48, "b"], [0.62, "l"], [0.68, "g"], [0.73, "d"], [0.79, "b"], [0.91, "l"], [0.97, "h"]], r, { steps: [0.42], ledges: [[0.42, 0, 0.33], [0.42, 0.7, 1], [0.6, 0.4, 0.66]] });
  // Fort: back buildings, walls, gate
  g += temple(812, 356, 0.98, false);
  g += `<path d="M1014 352V330H1066V352Z" fill="${v("plaster-d")}"/><path d="M1020 352V338H1028V352ZM1033 352V338H1041V352Z" fill="${v("win")}"/><path d="M1006 332L1019 306H1062L1076 332Z" fill="${v("roof")}"/><path d="M1006 332L1019 306H1030L1020 332Z" fill="${v("roof-d")}"/><path d="M1062 306L1076 332H1064L1054 306Z" fill="${v("roof-l")}"/><path d="M1010 325H1072M1013 318.500H1069M1017 312H1065" stroke="${v("roof-d")}" stroke-width="1.200" opacity=".6"/>`;
  g += `<path d="M926 352L1052 350L1054 384L926 386Z" fill="${v("wall")}"/><path d="M926 348L1052 346V353L926 355Z" fill="${v("trail")}"/><path d="M926 355L1052 353V357L926 359Z" fill="${v("wall-d")}"/>` + joints(936, 1040, 362, 378, 16, r);
  g += rampart([[786, 350], [838, 351]], 34, r) + bastion(771, 334, 386, 40, r) + bastion(852, 324, 386, 36, r) + bastion(1064, 338, 388, 42, r);
  g += rampart([[864, 322], [902, 322]], 62, r) + `<path d="M871 384V352Q871 341 883 334Q895 341 895 352V384Z" fill="${v("wall-d")}"/><path d="M873.500 384V353Q873.500 343 883 337Q892.500 343 892.500 353V384Z" fill="${v("shadow")}" opacity=".62"/>`;
  g += `<path d="M984 350V344H1018V350ZM990 344V338H1012V344Z" fill="${v("wall")}"/><path d="M1008 350V344H1018V350ZM1005 344V338H1012V344Z" fill="${v("wall-l")}"/><path d="M1001 340V189" stroke="${v("wood")}" stroke-width="3.200"/><path d="M1002 340V189" stroke="${v("wood-l")}" stroke-width="1.200"/><circle cx="1001" cy="186" r="3.800" fill="${v("gold")}"/><g class="big" data-id="goal"><g class="flag"><path d="${FLAG}" fill="${v("saffron")}"/><g clip-path="url(#U-cg)"><path d="M1000 180H1010C1018 202 1008 224 1016 256H1000ZM1054 180C1066 204 1052 228 1062 258H1080C1068 230 1082 206 1072 180Z" fill="${v("saffron-d")}" opacity=".55"/><path d="M1028 180C1038 204 1026 226 1036 256H1052C1042 228 1054 204 1044 180Z" fill="${v("saffron-l")}" opacity=".75"/></g></g></g>`;
  // Fortified shoulder
  g += rampart([[1262, 592], [1300, 589], [1360, 592], [1430, 587], [1478, 590]], 22, r, { w: 6, gap: 2.6, tall: 6.5 }) + bastion(1334, 582, 620, 30, r) + bastion(1484, 578, 622, 34, r) + bastion(1268, 586, 618, 26, r);
  // Trees on the slopes
  g += grove([[1118, 648, 20, 14], [1206, 634, 30, 20], [1186, 646, 24, 17], [1228, 652, 26, 18], [962, 652, 22, 15], [976, 664, 26, 18], [690, 592, 20, 14], [664, 604, 24, 16]], r);
  g += grove([[1186, 776, 40, 26], [1214, 792, 34, 24], [1236, 772, 30, 22], [1360, 792, 44, 28], [1392, 806, 36, 26], [1332, 780, 28, 20], [1566, 790, 40, 26], [1600, 806, 36, 26], [1520, 776, 26, 18]], r);
  g += grove([[452, 806, 30, 22], [474, 792, 26, 18], [404, 838, 36, 26], [430, 846, 28, 20], [520, 770, 22, 16], [336, 872, 40, 28], [306, 884, 32, 24]], r, "tree2");
  g += grove([[1262, 880, 54, 36], [1300, 896, 60, 40], [1228, 896, 46, 34], [1492, 866, 50, 34], [1530, 882, 56, 38], [1660, 880, 54, 34], [1704, 894, 60, 38]], r);
  // Cave shelter half-way, with a lantern
  g += path("M594 724V700Q596 668 634 666Q672 668 674 700V724Z", v("shadow"), 'opacity=".62"') + path("M586 734L596 720H676L688 734L668 741H602Z", v("rockl")) + path("M586 734L596 720H624L616 740L602 741Z", v("rock2")) + path("M606 721V692H662V721Z", v("rock2-d")) + `<path class="lamp" d="M606 721V692H662V721Z" fill="${v("win")}"/><path d="M620 721V712Q620 707 626 707T632 712V721ZM612 708H616V721H612Z" fill="${v("rock2-d")}" opacity=".8"/><path d="M600 721V690H608V721ZM636 721V690H643V721ZM660 721V690H668V721Z" fill="${v("wall")}"/><path d="M605.500 721V690H608V721ZM640.500 721V690H643V721ZM665 721V690H668V721Z" fill="${v("wall-l")}"/><path d="M594 691L601 681H668L676 691Z" fill="${v("wall-l")}"/><path d="M594 691H676V695H594Z" fill="${v("wall-d")}"/>`;
  g += `<circle class="lamp" cx="680" cy="706" r="62" fill="url(#U-warm)"/><path d="M674 694H681V698" stroke="${v("wood-d")}" stroke-width="1.700" fill="none"/><path d="M677 699H685L687 711H675Z" fill="${v("win")}"/><path d="M675.500 699.500L681 695L686.500 699.500ZM674 711H688V714H674Z" fill="${v("wood-d")}"/>`;
  // Village at the foot
  g += grove([[262, 924, 56, 44, 6], [292, 916, 48, 40, 6], [486, 918, 46, 38, 6], [458, 910, 40, 32, 5], [382, 912, 44, 36, 6]], r, "tree2");
  g += `<ellipse cx="352" cy="956" rx="150" ry="13" fill="${v("trail")}" opacity=".5"/>` + temple(318, 934, 0.9) + house(412, 932, 0.86, -1) + house(356, 948, 1, 1) + house(462, 945, 1.02, 1, "plaster", 1) + banyan(214, 964, 1, r);
  // Trail
  g += line(TRAIL, v("shadow"), 12, 'opacity=".22" transform="translate(0 3.5)"') + line(TRAIL, v("trail"), 9) + `<path data-id="route" d="${ROUTE}" fill="none"/>`;
  g += stairs(704, 716, 802, 640, 9, 27, r) + stairs(774, 494, 862, 384, 13, 25, r) + path("M848 379H900V385H851Z", v("step-l")) + path("M851 385H900V391H856Z", v("step-d"));
  g += [[771, 366, 0.9], [812, 372, 0.8], [858, 356, 1], [990, 371, 0.8], [1064, 368, 0.9], [1268, 606, 0.7], [1334, 604, 0.8], [1408, 604, 0.7], [1484, 602, 0.8]].map((t) => torch(...t)).join("") + `<g data-id="stops"></g><g data-id="mover"></g>` + bastion(912, 324, 387, 32, r) + torch(910, 356);
  g += flat(1370, 784, 420, 0.72, "c2") + flat(470, 742, 300, 0.6, "c1");
  // Meadow and flowers in front
  g += grove([[640, 1002, 46, 32], [674, 1008, 40, 28], [960, 1000, 60, 38], [1004, 1008, 50, 32], [1240, 996, 70, 46], [1290, 1002, 60, 40], [1420, 992, 64, 42], [1560, 990, 70, 46], [1610, 996, 60, 40], [1780, 990, 76, 50]], r, "tree2");
  const E1 = [[-800, 1010], [-400, 996], [0, 1006], [400, 994], [800, 1006], [1200, 990], [1700, 984], [2200, 1000]], E2 = [[-800, 1094], [-380, 1070], [-40, 1088], [330, 1066], [760, 1086], [1150, 1068], [1560, 1090], [2200, 1072]], E3 = [[-800, 1206], [-300, 1184], [120, 1208], [560, 1188], [980, 1212], [1420, 1186], [1800, 1208], [2200, 1192]], down = "L2200 1700L-800 1700Z";
  /** One fold of the meadow: tapered streaks of colour, then their single flowers on top. drift: [colour, x, y, half width, half height]. */
  const fold = (list, n, size, o) => {
    const bank = {}; let g = "";
    for (const [c, cx, cy, rx, ry] of list) {
      const q = (k) => Math.round(ry * k * (0.75 + r() * 0.5)), w = Math.round(rx * (0.4 + r() * 0.2)), h = q(1.05), l = q(1);
      g += path(`M${cx - rx} ${cy}q${w} ${-q(1.15)} ${rx} ${-h}q${w} ${q(0.2)} ${rx} ${h}q${-w} ${q(1.25)} ${-rx} ${l}q${-w} ${-q(0.15)} ${-rx} ${-l}Z`, `url(#U-d${c})`, `opacity="${o}"`);
      for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, k = r() ** 0.7; (bank[c + (i % 3 ? "-l" : "")] ||= []).push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k * 1.35]); }
    }
    return g + Object.entries(bank).map(([c, pts]) => dots(pts, c, size)).join("");
  };
  const tufts = (n, y1, y2, h) => Array.from({ length: n }, () => [-750 + r() * 2900, lerp(y1, y2, r()), h * (0.8 + r() * 0.5)]);
  g += path(S(E1) + down, v("mead1"));
  g += fold([["pink", -470, 1020, 300, 6], ["violet", -150, 1016, 280, 5], ["pink", 110, 1022, 300, 6], ["white", 330, 1012, 200, 3], ["violet", 440, 1024, 290, 6], ["pink", 760, 1020, 270, 5], ["yellow", 980, 1014, 220, 4], ["violet", 1160, 1010, 270, 5], ["pink", 1420, 1004, 290, 6], ["white", 1640, 1000, 200, 3], ["violet", 1860, 1006, 270, 6], ["yellow", -330, 1034, 230, 4], ["pink", 1960, 1026, 230, 6],
    ["violet", -560, 1048, 240, 8], ["white", -60, 1042, 230, 4], ["yellow", 240, 1040, 260, 5], ["pink", 560, 1044, 330, 8], ["violet", 920, 1042, 300, 8], ["white", 1170, 1032, 230, 4], ["pink", 1230, 1050, 320, 8], ["yellow", 1540, 1030, 260, 5], ["violet", 1600, 1054, 300, 8], ["pink", -240, 1062, 300, 8], ["violet", 200, 1062, 290, 7], ["yellow", 780, 1066, 240, 5]], 34, 2.2, 0.85);
  g += blades(tufts(40, 1016, 1066, 6), "blade", 1.4, r);
  g += path(S(E2) + down, v("mead2")) + line(S(E2), v("mead2-l"), 3, 'opacity=".5"');
  g += fold([["violet", -420, 1100, 330, 11], ["pink", 20, 1112, 360, 12], ["yellow", 330, 1094, 240, 6], ["white", 520, 1110, 270, 7], ["violet", 800, 1116, 340, 13], ["pink", 1120, 1100, 330, 11], ["yellow", 1390, 1114, 270, 8], ["violet", 1640, 1118, 300, 12], ["white", 1900, 1100, 240, 7], ["pink", 1990, 1130, 260, 13], ["yellow", -240, 1138, 260, 9], ["violet", 300, 1146, 340, 14], ["pink", 620, 1156, 340, 14], ["white", 1010, 1150, 280, 9], ["pink", 1420, 1156, 340, 15], ["white", -580, 1150, 230, 9], ["pink", -90, 1176, 330, 14], ["violet", 1190, 1180, 330, 14], ["yellow", 850, 1186, 260, 9], ["violet", 1780, 1166, 300, 14]], 28, 3.6, 0.6);
  g += rocks([[-330, 1094, 60, 30], [-286, 1098, 34, 18], [1284, 1090, 58, 30], [1326, 1096, 34, 17], [160, 1130, 44, 22]], r) + blades(tufts(44, 1092, 1180, 14), "blade", 2, r);
  g += path(S(E3) + down, "url(#U-front)") + line(S(E3), v("front-l"), 3.4, 'opacity=".4"');
  g += fold([["pink", -400, 1234, 360, 16], ["yellow", 60, 1250, 340, 14], ["violet", 460, 1236, 380, 18], ["white", 860, 1256, 330, 13], ["pink", 1240, 1236, 390, 18], ["violet", 1720, 1246, 360, 18], ["violet", -160, 1300, 380, 20], ["pink", 640, 1304, 400, 20], ["yellow", 1420, 1300, 380, 17]], 30, 5.2, 0.42);
  g += rocks([[1130, 1242, 84, 40], [1186, 1250, 46, 22]], r) + blades(tufts(38, 1206, 1330, 24), "mead2", 3, r);
  g += at(570, 1014, 1, `<path d="M-32 0V-46M32 0V-46" stroke="${v("wood")}" stroke-width="5"/><path d="M34.500 0V-46" stroke="${v("wood-l")}" stroke-width="1.500"/><path d="M-54-59L52-61L70-45L53-29L-54-27Z" fill="${v("board")}"/><path d="M-54-31L53-33L53-29L-54-27Z" fill="${v("board-d")}"/><text class="word" x="-15" y="-37" text-anchor="middle">गडाकडे</text><path d="M28-46H48M41-52.500L49-46L41-39.500" stroke="${v("cap")}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`);
  return g;
}

export const css = `
.sc-fort .word{font:700 21px "Kohinoor Devanagari","Noto Sans Devanagari","Nirmala UI","Mangal",sans-serif;fill:var(--ink)}
.sc-fort .lamp{opacity:var(--lampO);transition:opacity 1.2s}
.sc-fort .turn{animation:sc-fort-turn 34s linear infinite}
.sc-fort .back{animation:sc-fort-turn 34s linear infinite reverse}
@keyframes sc-fort-turn{to{transform:rotate(360deg)}}
.sc-fort .torch{opacity:0;transition:opacity 1.2s}
.sc-fort.arrived .torch{opacity:1}
.sc-fort .torch circle{opacity:calc(.45 + var(--lampO)*.5)}
.sc-fort .flame{animation:sc-fort-flame .7s ease-in-out infinite alternate}
.sc-fort .flame+.flame{animation-duration:.5s}
@keyframes sc-fort-flame{from{transform:scale(1,.9)}to{transform:scale(.88,1.12)}}
.sc-fort .pen-in{transform:scale(.84);transition:transform .7s cubic-bezier(.3,1.7,.5,1)}
.sc-fort .pen .on{opacity:0;transition:opacity .5s}
.sc-fort .pen .off{transition:opacity .5s}
.sc-fort .done .pen-in{transform:scale(1.16)}
.sc-fort .done .on{opacity:1}
.sc-fort .done .off{opacity:0}
.sc-fort .big{transform-origin:1001px 214px;transition:transform 1s cubic-bezier(.3,1.5,.5,1)}
.sc-fort.arrived .big{transform:scale(1.14)}
`;

/** Runs in the browser. Plants n flags beside the trail and returns how to move the trekker and the dog. */
export function mount(svg, n, kit) {
  const q = (k) => svg.querySelector(`[data-id="${k}"]`), route = q("route"), V = (k) => `var(--${k})`;
  for (const k of ["stops", "mover"]) q(k).innerHTML = "";
  const L = route.getTotalLength(), a = 266, stops = Array.from({ length: n + 1 }, (_, i) => a + ((L - a) * i) / n);
  q("goal").setAttribute("data-stop", n);
  for (let i = 1; i < n; i++) {
    const here = kit.pose(route, stops[i]), dir = here.dx < 0 ? -1 : 1, p = kit.pose(route, stops[i] + 15 * dir);
    kit.add(`<g class="pen" data-stop="${i}" transform="translate(${p.x.toFixed(1)} ${(p.y - 5).toFixed(1)})"><path d="M-5 2Q-4.500-3 0-3T5 2Z" fill="${V("wall-d")}"/><g class="pen-in"><path d="M0 0V-37" stroke="${V("wood")}" stroke-width="1.900" stroke-linecap="round"/><g class="flag"><path class="off" d="M.8-36.500L19-31L.8-25Z" fill="${V("pale")}"/><path class="on" d="M.8-37Q7-40.500 13-37.500T25-38L20-31.500L25-24.500Q18-22.500 12-25T.8-24Z" fill="${V("saffron")}"/></g></g></g>`, q("stops"));
  }
  const dog = kit.add(`<g><ellipse cy=".6" rx="11" ry="2" fill="${V("shadow")}" opacity=".3"/><g fill="none" stroke-linecap="round" stroke-width="2.500"><path class="d1" d="M-6-8L-6.500-.8" stroke="${V("dog-d")}"/><path class="d2" d="M5-8L5.500-.8" stroke="${V("dog-d")}"/><path d="M-8.500-11Q-13.500-13-12-17.500Q-11-19.800-9-18.600" stroke="${V("dog")}" stroke-width="2.300"/></g><path d="M-9.600-10Q-9.400-13.400-5.500-13.400L5-13.600Q8.600-13.800 9.400-10.400Q9-6.600 5.500-6.600L-5.500-6.400Q-9.400-6.600-9.600-10Z" fill="${V("dog")}"/><path d="M-4-7Q2-5.600 7-7.400Q6-9 1-8.600Z" fill="${V("dogl")}"/><path d="M5-12L8.500-18.500Q10.500-20.500 13-18.600L18-16Q18.600-14.200 16.500-14L12.600-13.200L9-9Z" fill="${V("dog")}"/><path d="M12.600-15.400L18-16Q18.600-14.200 16.500-14L12.600-13.200Z" fill="${V("dogl")}"/><path d="M8.200-18L7.600-22.600L11.800-19.600Z" fill="${V("dog-d")}"/><circle cx="17.600" cy="-15.900" r=".9" fill="#2b1c18"/><g fill="none" stroke-linecap="round" stroke-width="2.500"><path class="d2" d="M-7.600-8L-7.600-.8" stroke="${V("dog")}"/><path class="d1" d="M6.800-8L6.800-.8" stroke="${V("dog")}"/></g></g>`, q("mover"));
  const who = kit.add(`<g><ellipse cx="1" cy=".6" rx="13" ry="2.400" fill="${V("shadow")}" opacity=".3"/><path class="pole" d="M11.600-29L16.400 0" stroke="${V("boot-d")}" stroke-width="1.500" stroke-linecap="round"/>
<g class="l2"><path d="M-2.800-18.500H2.600L2-4.500H-2Z" fill="${V("pants-d")}"/><path d="M-2.400-5.200H2.300L2.700-3Q5.800-2.600 6 0H-2.600Z" fill="${V("boot-d")}"/></g><g class="l1"><path d="M-2.800-18.500H2.800L2.200-4.500H-2Z" fill="${V("pants")}"/><path d="M-2.400-5.200H2.500L2.900-3Q6-2.600 6.200 0H-2.600Z" fill="${V("boot")}"/></g>
<g class="body"><path d="M-3.600-33H-10.600Q-15.200-32.600-15.400-28L-15.600-20.500Q-15.400-16.400-11.600-16.200L-3.600-16.600Z" fill="${V("pack")}"/><path d="M-15.500-24.500H-9.500Q-8.600-24.500-8.600-23.500V-17.600Q-8.600-16.600-9.600-16.500L-11.600-16.200Q-15.400-16.400-15.600-20.500Z" fill="${V("pack-d")}"/><path d="M-3.600-36H-10Q-14.600-35.800-15-31.400H-3.600Z" fill="${V("pack-l")}"/><rect x="-14" y="-40.400" width="11" height="5" rx="2.500" fill="${V("mat")}"/>
<path d="M-5.400-17.500H5.400L5.900-26.500Q5.900-32 1.800-32.800H-1.800Q-5.500-32.200-5.500-27.500Z" fill="${V("coat")}"/><path d="M-5.400-17.500H-1.600L-2-32.800Q-5.500-32.200-5.500-27.500Z" fill="${V("coat-d")}"/><path d="M1.400-32.600Q4.600-29.600 3.600-22.500" stroke="${V("pack")}" stroke-width="2" fill="none"/>
<path d="M-1.200-35.500H3V-31.500Q1-30.600-1.200-31.800Z" fill="${V("skin-d")}"/><circle cx="2" cy="-37" r="4.500" fill="${V("skin")}"/><path d="M-2.600-38.600Q-3.200-34.600-.6-33.400L.4-37.400Z" fill="#33241f"/><path d="M-2.800-38Q-3-42.800 2-43Q6.600-43 7.100-39L11.600-38.200Q12-36.900 10.600-36.800L-2.600-37.200Z" fill="${V("cap")}"/><path d="M-2.800-38Q-3-42.800 2-43Q0-40.600 .2-37.100L-2.600-37.200Z" fill="${V("cap-d")}"/>
<path d="M.6-29.800L5.400-23.800L11-26" stroke="${V("coat-l")}" stroke-width="3.800" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="11.600" cy="-26.300" r="1.900" fill="${V("skin")}"/></g></g>`, q("mover"));
  const g1 = (e, k) => [...e.querySelectorAll(k)], l1 = who.querySelector(".l1"), l2 = who.querySelector(".l2"), body = who.querySelector(".body"), pole = who.querySelector(".pole"), d1 = g1(dog, ".d1"), d2 = g1(dog, ".d2");
  return {
    stops,
    place(len, moving) {
      const p = kit.pose(route, len, 8), dir = p.dx < -0.01 ? -1 : 1, w = Math.sin(len / 6.2), a1 = moving ? -26 * w : -11, a2 = moving ? 26 * w : 12, up = moving ? Math.abs(Math.cos(len / 6.2)) * 1.4 : 0;
      who.setAttribute("transform", `translate(${p.x.toFixed(2)} ${(p.y + 1).toFixed(2)}) scale(${(1.06 * dir).toFixed(2)} 1.06)`);
      l1.setAttribute("transform", `rotate(${a1.toFixed(1)} 0 -18)`); l2.setAttribute("transform", `rotate(${a2.toFixed(1)} 0 -18)`);
      body.setAttribute("transform", `translate(0 ${(-up).toFixed(2)}) rotate(3 0 -18)`); pole.setAttribute("transform", `rotate(${(moving ? 9 * w : 0).toFixed(1)} 11.600 -27)`);
      const b = kit.pose(route, Math.max(0, len - 36), 8), s = b.dx < -0.01 ? -1 : 1, z = Math.sin(len / 4.1), c1 = moving ? 28 * z : 4, c2 = moving ? -28 * z : -4;
      dog.setAttribute("transform", `translate(${b.x.toFixed(2)} ${(b.y + 1).toFixed(2)}) scale(${s} 1)`);
      d1.forEach((e, i) => e.setAttribute("transform", `rotate(${c1.toFixed(1)} ${i ? 6.8 : -6} -8)`)); d2.forEach((e, i) => e.setAttribute("transform", `rotate(${c2.toFixed(1)} ${i ? -7.6 : 5} -8)`));
    },
    point: (len) => route.getPointAtLength(len),
  };
}
