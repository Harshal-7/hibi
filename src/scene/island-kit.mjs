// Shapes the island is made of: coast, cliffs, woods, and the small things that stand in many places. Light comes from the right.
import { at, f, jag, lerp, line, path, rng, v } from "./draw.mjs";

const round = (n) => Math.round(n);
/** Smooth closed curve through points. */
export const loop = (p, k = 1 / 6) => {
  const n = p.length, q = (i) => p[(i + n) % n];
  let d = `M${round(p[0][0])} ${round(p[0][1])}`;
  for (let i = 0; i < n; i++) { const a = q(i - 1), b = q(i), c = q(i + 1), e = q(i + 2); d += `C${round(b[0] + (c[0] - a[0]) * k)} ${round(b[1] + (c[1] - a[1]) * k)} ${round(c[0] - (e[0] - b[0]) * k)} ${round(c[1] - (e[1] - b[1]) * k)} ${round(c[0])} ${round(c[1])}`; }
  return d + "Z";
};
/** The same outline further out, or in with a minus. Flatter from back to front, because we look at it from an angle. */
export const grow = (p, by, flat = 0.55) => {
  const n = p.length, area = p.reduce((s, [x, y], i) => s + x * p[(i + 1) % n][1] - p[(i + 1) % n][0] * y, 0), s = area > 0 ? by : -by;
  return p.map(([x, y], i) => { const a = p[(i - 1 + n) % n], c = p[(i + 1) % n], tx = c[0] - a[0], ty = c[1] - a[1], l = Math.hypot(tx, ty) || 1; return [x + (s * ty) / l, y - (s * flat * tx) / l]; });
};
/** Small bays and noses between the points of a coast. */
export const rough = (p, amp, r) => p.flatMap(([x, y], i) => { const [a, b] = p[(i + 1) % p.length], l = Math.hypot(a - x, b - y); if (l < 30) return [[x, y]]; const o = (r() - 0.5) * 2 * amp; return [[x, y], [lerp(x, a, 0.5) + ((b - y) / l) * o, lerp(y, b, 0.5) - ((a - x) / l) * o * 0.6]]; });

export const shade = (rx, x = -5, y = 1, o = 0.16) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${f(rx * 0.2)}" fill="${v("shadow")}" opacity="${o}"/>`;
export const copy = (id, x, y, s = 1, flip = 1) => `<use href="#U-${id}" transform="translate(${round(x)} ${round(y)})${s === 1 && flip === 1 ? "" : ` scale(${flip === 1 ? f2(s) : `${f2(-s)} ${f2(s)}`})`}"/>`;
const f2 = (n) => +n.toFixed(2);

/** Leafy crown as one bumpy closed path. */
const crown = (x, y, w, h, r, k = w < 34 ? 5 : 7) => {
  const o = r() * 6, pts = Array.from({ length: k }, (_, i) => { const a = o + (i / k) * Math.PI * 2 + (r() - 0.5) * 0.3, q = 0.9 + r() * 0.16; return [f(x + (Math.cos(a) * w * q) / 2), f(y + (Math.sin(a) * h * q) / 2)]; });
  return `M${pts[0][0]} ${pts[0][1]}` + pts.map((p, i) => { const q = pts[(i + 1) % k], c = f(Math.hypot(p[0] - q[0], p[1] - q[1]) * 0.56); return `a${c} ${c} 0 0 1 ${f(q[0] - p[0])} ${f(q[1] - p[1])}`; }).join("") + "z";
};
/** Many trees in a few paths: shaded at the lower left, sunlit at the upper right. list: [x, foot y, width, height, trunk]. */
export const grove = (list, r, c = "leaf") => {
  let a = "", b = "", d = "", t = "";
  for (const [x, y, w, h, k = 5] of [...list].sort((p, q) => p[1] - q[1])) { const cy = y - k - h * 0.46; if (k) t += `M${round(x)} ${round(y)}V${round(cy)}`; a += crown(x, cy, w, h, r); b += crown(x + w * 0.06, cy - h * 0.07, w * 0.84, h * 0.82, r); d += crown(x + w * 0.17, cy - h * 0.18, w * 0.44, h * 0.38, r, 5); }
  return line(t, v("trunk"), 3) + path(a, v(c + "-d")) + path(b, v(c)) + path(d, v(c + "-l"), 'opacity=".75"');
};
/** Points spread over a slanted box: [x, y] of n things, back ones first. */
export const spread = (n, x0, x1, y0, y1, r) => Array.from({ length: n }, () => [lerp(x0, x1, r()), lerp(y0, y1, r())]).sort((a, b) => a[1] - b[1]);
/** Round dots as one path: flowers, fruit, crumbs. */
export const dots = (pts, col, size, more = "") => `<path d="${pts.map(([x, y]) => `M${round(x)} ${round(y)}h.1`).join("")}" stroke="${v(col)}" stroke-width="${size}" stroke-linecap="round" fill="none"${more && ` ${more}`}/>`;
/** Grass tufts as one path. */
export const tufts = (pts, h, col, r, w = 1.8) => `<path d="${pts.map(([x, y]) => [-1, 0, 1].map((i) => `M${f(x + i * h * 0.24)} ${round(y)}q${f(i * 0.6)} ${f(-h * 0.6)} ${f(i * h * 0.3 + (r() - 0.5) * 3)} ${f(-h * (0.75 + r() * 0.5))}`).join("")).join("")}" stroke="${v(col)}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
/** Boulders. list: [x, foot y, width, height]. */
export const rocks = (list, r) => {
  let a = "", b = "", c = "";
  for (const [x, y, w, h] of list) { const j = () => (r() - 0.5) * w * 0.1, A = [x - w * 0.5, y], B = [x - w * 0.42 + j(), y - h * 0.55], C = [x - w * 0.14 + j(), y - h], D = [x + w * 0.2 + j(), y - h * 0.94], E = [x + w * 0.44 + j(), y - h * 0.5], F = [x + w * 0.52, y], M = [x + w * 0.02 + j(), y - h * 0.5], p = (l) => "M" + l.map(([m, n]) => `${f(m)} ${f(n)}`).join("L") + "Z"; a += p([A, B, C, D, E, F]); b += p([A, B, C, M, [x - w * 0.06, y]]); c += p([C, D, E, M]); }
  return path(a, v("rock")) + path(b, v("rock-d")) + path(c, v("rockl"));
};
/** A band of dark rock between two lines, in columns of light and shade, with grass growing up into its foot. */
export const crag = (top, foot, n, r) => {
  const T = jag(top, 2, 20, r), y = (p, x) => { for (let i = 0; i < p.length - 1; i++) if (x >= p[i][0] && x <= p[i + 1][0]) return lerp(p[i][1], p[i + 1][1], (x - p[i][0]) / (p[i + 1][0] - p[i][0] || 1)); return x < p[0][0] ? p[0][1] : p.at(-1)[1]; };
  const [x0, x1, b0, b1] = [top[0][0], top.at(-1)[0], foot[0][0], foot.at(-1)[0]], cuts = Array.from({ length: n + 1 }, (_, i) => (i % n ? (i + (r() - 0.5) * 0.6) / n : i / n)), tone = { "rock-d": "", rock: "", "rock-l": "", rockl: "" };
  let crack = "";
  for (let i = 0; i < n; i++) {
    const [a, b] = [cuts[i], cuts[i + 1]], tx = [lerp(x0, x1, a), lerp(x0, x1, b)], bx = [lerp(b0, b1, a), lerp(b0, b1, b)], my = (tx[0] + bx[0]) / 2 + (r() - 0.5) * 5, k = r(), t = i === 0 || k < 0.26 ? "rock-d" : a > 0.6 ? (k < 0.66 ? "rockl" : "rock-l") : k < 0.5 ? "rock-l" : "rock";
    tone[t] += `M${round(tx[0])} ${round(y(T, tx[0]))}L${round(tx[1])} ${round(y(T, tx[1]))}L${round(bx[1])} ${round(y(foot, bx[1]) - 2 + r() * 7)}L${round(lerp(bx[0], bx[1], 0.6))} ${round(y(foot, (bx[0] + bx[1]) / 2) - 8 - r() * 13)}L${round(bx[0])} ${round(y(foot, bx[0]) + r() * 7)}Z`;
    if (r() < 0.7) crack += `M${round(lerp(tx[0], tx[1], 0.5))} ${round(y(T, tx[0]) + 6)}L${round((my + bx[1]) / 2)} ${round(lerp(y(T, tx[0]), y(foot, bx[0]), 0.4 + r() * 0.3))}`;
  }
  return path("M" + [...T, ...[...foot].reverse()].map(([a, b]) => `${round(a)} ${round(b)}`).join("L") + "Z", v("rock")) + Object.entries(tone).map(([c, d]) => (d ? path(d, v(c)) : "")).join("") + line(crack, v("rock-d"), 1.6, 'opacity=".6"');
};
/** Snow mountain, h tall and w wide at its foot. */
export const snowtop = (x, y, w, h) => {
  const X = (a) => round(x + a * w), Y = (b) => round(y - b * h), pt = (l) => l.map(([a, b]) => `${X(a)} ${Y(b)}`).join("L"), rim = [[-0.07, 1], [-0.044, 0.975], [-0.02, 0.985], [0.008, 0.966], [0.036, 0.98], [0.062, 1]], hem = [[0.196, 0.5], [0.17, 0.54], [0.152, 0.43], [0.118, 0.55], [0.094, 0.36], [0.058, 0.52], [0.03, 0.3], [-0.004, 0.5], [-0.03, 0.4], [-0.056, 0.53], [-0.092, 0.37], [-0.122, 0.55], [-0.15, 0.46], [-0.2, 0.5]];
  const left = `C${X(-0.13)} ${Y(0.7)} ${X(-0.1)} ${Y(0.84)} ${X(-0.07)} ${Y(1)}`, right = `C${X(0.094)} ${Y(0.84)} ${X(0.128)} ${Y(0.7)} ${X(0.196)} ${Y(0.5)}`, ridge = [[0.008, 0.966], [-0.012, 0.8], [0.014, 0.66], [-0.004, 0.5], [0.03, 0.3], [0.01, 0.16], [0.06, 0]];
  return path(`M${X(-0.5)} ${Y(0)}C${X(-0.32)} ${Y(0.12)} ${X(-0.26)} ${Y(0.36)} ${X(-0.2)} ${Y(0.5)}${left}L${pt(rim)}${right}C${X(0.26)} ${Y(0.36)} ${X(0.32)} ${Y(0.12)} ${X(0.5)} ${Y(0)}Z`, "url(#U-fuji)")
    + path(`M${pt(ridge)}H${X(-0.5)}C${X(-0.32)} ${Y(0.12)} ${X(-0.26)} ${Y(0.36)} ${X(-0.2)} ${Y(0.5)}${left}L${pt(rim.slice(0, 3))}Z`, v("fuji-d"), 'opacity=".42"')
    + path(`M${pt([[0.1, 0.44], [0.19, 0.22], [0.16, 0.1], [0.27, 0], [0.2, 0], [0.12, 0.12], [0.13, 0.26]])}ZM${pt([[0.2, 0.42], [0.3, 0.12], [0.4, 0.02], [0.33, 0.02], [0.25, 0.14]])}ZM${pt([[-0.12, 0.42], [-0.2, 0.2], [-0.17, 0.1], [-0.27, 0], [-0.2, 0], [-0.12, 0.13], [-0.14, 0.24]])}Z`, v("fuji-l"), 'opacity=".5"')
    + path(`M${pt(rim)}${right}L${pt(hem)}${left}Z`, v("snow")) + path(`M${pt(ridge.slice(0, 4))}L${pt(hem.slice(8))}${left}L${pt(rim.slice(0, 4))}Z`, v("snow-d"), 'opacity=".62"');
};
/** Stone bridge with n arches from x0 to x1. Its road is at y, the water h below. */
export const bridge = (x0, x1, y, h, n) => {
  const w = (x1 - x0) / n, pier = w * 0.21, r = f((w - pier) / 2), xs = Array.from({ length: n }, (_, i) => x0 + i * w), spring = y + h * 0.56;
  const body = (o) => `M${x0 - 12 + o} ${y}H${x1 + 12 + o}V${y + h}H${x0 - 12 + o}Z` + xs.map((a) => `M${f(a + pier / 2 + o)} ${y + h}V${f(spring)}A${r} ${r} 0 0 1 ${f(a + w - pier / 2 + o)} ${f(spring)}V${y + h}Z`).join("");
  return line([...xs, x1].map((a) => `M${f(a)} ${y + h + 6}v44`).join(""), v("stone"), f(pier), 'opacity=".22"') + path(body(-7), v("stone-d"), 'fill-rule="evenodd"') + path(body(0), v("stone"), 'fill-rule="evenodd"')
    + `<path d="${xs.map((a) => `M${f(a + pier / 2 - 2)} ${f(spring)}A${f(+r + 2)} ${f(+r + 2)} 0 0 1 ${f(a + w - pier / 2 + 2)} ${f(spring)}`).join("")}" fill="none" stroke="${v("stone-l")}" stroke-width="5" stroke-dasharray="4.6 1.2"/>`
    + path([...xs, x1].map((a) => `M${f(a - pier / 2 - 3)} ${f(spring)}h${f(pier + 6)}v4h${f(-pier - 6)}ZM${f(a - pier / 2 - 4)} ${y + h - 5}h${f(pier + 8)}v7h${f(-pier - 8)}Z`).join(""), v("stone-l")) + path(xs.concat(x1).map((a) => `M${f(a - pier / 2)} ${f(spring + 4)}h${f(pier * 0.4)}V${y + h - 5}h${f(-pier * 0.4)}Z`).join(""), v("stone-d"), 'opacity=".55"')
    + line(xs.concat(x1).map((a) => `M${f(a - pier)} ${y + h + 4}h${f(pier * 2)}`).join(""), v("foam"), 2.4, 'opacity=".6"') + line(`M${x0 - 12} ${y + 7}H${x1 + 12}`, v("stone-d"), 1.6, 'opacity=".7"') + line(`M${x0 - 12} ${y}H${x1 + 12}`, v("stone-l"), 4);
};

/** Things that stand in many places, drawn once. */
export const shapes = () => {
  const r = rng(21), tree = (id, w, h, c) => `<g id="U-${id}">${shade(w * 0.5, -5, 0)}${grove([[0, 0, w, h, 7]], r, c)}</g>`;
  const palm = (id, h, lean) => {
    const fr = (dx, dy, b, c) => `<path d="M0 0Q${f(dx * 0.5)} ${f(dy * 0.5 - b - 5)} ${dx} ${dy}Q${f(dx * 0.51)} ${f(dy * 0.5 - b + 9)} 0 0Z" fill="${v(c)}"/>`;
    return `<g id="U-${id}">${shade(20)}<path d="M-4 2C${f(lean * 0.1 - 3)} ${f(-h * 0.45)} ${f(lean * 0.55 - 3)} ${f(-h * 0.8)} ${lean - 2} ${-h}L${lean + 3} ${-h}C${f(lean * 0.6 + 4)} ${f(-h * 0.78)} ${f(lean * 0.15 + 5)} ${f(-h * 0.45)} 5 2Z" fill="${v("ptrunk")}"/><g transform="translate(${lean} ${-h})">${fr(-44, 20, 20, "palm2")}${fr(-22, 34, 12, "palm2")}${fr(24, 34, 12, "palm2")}${fr(42, 22, 20, "palm")}${fr(-52, -2, 16, "palm")}${fr(50, 0, 17, "palm-l")}${fr(-34, -22, 10, "palm")}${fr(33, -23, 10, "palm-l")}${fr(2, -32, 2, "palm-l")}<circle cx="-4" cy="4" r="3.4" fill="${v("ptrunk-d")}"/><circle cx="4" cy="5" r="3.4" fill="${v("ptrunk-d")}"/></g></g>`;
  };
  const home = (id, roof) => `<g id="U-${id}">${shade(25)}<path d="M9-30V-43H15V-26Z" fill="${v("stone")}"/><path d="M-19 1V-19H19V1Z" fill="${v("wall")}"/><path d="M-19 1V-19H-7V1Z" fill="${v("wall-d")}"/><path d="M-26-17L-15-36H15L26-17Z" fill="${v(roof)}" stroke="${v(roof)}" stroke-width="2" stroke-linejoin="round"/><path d="M-26-17L-15-36H-3L-9-17Z" fill="${v(roof + "-d")}"/><path d="M-8-23H22M-6-29H18" stroke="${v(roof + "-l")}" stroke-width="1.2" opacity=".7"/><path d="M-3-12.5Q0-15 3-12.5V1H-3Z" fill="${v("door")}"/><path d="M7.500-13H14.500V-6H7.500ZM-15.5-13H-9.5V-6H-15.5Z" fill="${v("win")}" stroke="${v("wall-l")}" stroke-width="1.2"/><path d="M6.500-5H15.500V-3H6.500Z" fill="${v("blossom")}"/></g>`;
  const cherry = (id, blobs) => `<g id="U-${id}">${shade(28)}<path d="M-6 1C-2-8-3-20-2-30L-14-44L-11-46L0-36L6-52L9-51L5-34L18-44L20-42L4-26C3-16 4-7 8 1Z" fill="${v("trunk")}"/>${[["-d", 1.04, -0.04, 0.08, 1], ["", 0.88, 0.06, -0.1, 1], ["-l", 0.5, 0.22, -0.3, 0.7]].map(([t, k, dx, dy, o]) => `<path d="${blobs.map(([x, y, rx, ry], i) => { const n = 9; return "M" + Array.from({ length: n }, (_, j) => { const a = i * 1.3 + (j / n) * Math.PI * 2, b = a + (Math.PI * 2) / n, p = (z) => [x + dx * rx + Math.cos(z) * rx * k, y + dy * ry + Math.sin(z) * ry * k], [ax, ay] = p(a), [bx, by] = p(b), R = f(Math.hypot(bx - ax, by - ay) * 0.56); return `${j ? "" : `${f(ax)} ${f(ay)}`}A${R} ${R} 0 0 1 ${f(bx)} ${f(by)}`; }).join("") + "Z"; }).join("")}" fill="${v("blossom" + t)}"${o < 1 ? ` opacity="${o}"` : ""}/>`).join("")}</g>`;
  return tree("ta", 44, 42, "leaf") + tree("tb", 38, 40, "leaf") + tree("tc", 50, 42, "leaf") + tree("td", 46, 42, "leaf2") + tree("te", 36, 38, "leaf2") + `<g id="U-pn">${shade(20, -4, 1, 0.14)}<path d="M-3-14H3V0H-3Z" fill="${v("trunk")}"/><path d="M0-92L16-62H9L23-38H13L29-12H-29L-13-38H-23L-9-62H-16Z" fill="${v("pine")}" stroke="${v("pine")}" stroke-width="3" stroke-linejoin="round"/><path d="M0-92L-16-62H-9L-23-38H-13L-29-12H-3L-5-38H-1L-3-62H1Z" fill="${v("pine-d")}" opacity=".62"/></g>`
    + `<g id="U-ps"><use href="#U-pn"/><path d="M0-92L10-74L4-77L0-71L-5-77L-10-74ZM16-62L22-48L14-52L8-47L2-53L9-62ZM-16-62L-20-50L-14-53L-8-49L-9-62ZM26-20L29-12L20-15L12-11L4-16L20-24ZM-26-20L-29-12L-20-15L-12-11L-10-18Z" fill="${v("snow")}"/></g>`
    + palm("pa", 74, 14) + palm("pb", 88, -12) + home("ha", "roof") + home("hb", "roof2") + home("hc", "thatch")
    + cherry("ca", [[-24, -48, 20, 15], [22, -50, 22, 16], [36, -40, 13, 9], [4, -46, 20, 12], [-2, -65, 25, 17]]) + cherry("cb", [[-20, -54, 21, 15], [31, -50, 17, 12], [-35, -43, 13, 9], [0, -47, 24, 13], [14, -66, 22, 15]]);
};
export { at, f, jag, lerp, line, path, v };
