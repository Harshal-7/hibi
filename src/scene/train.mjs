// Scene C: a small local train rides past Mt Fuji and a quiet lake, from station to station, and gets home.
import { rng, f, v, P, S, path, line, at, roundTree, bush, pine, cloud, stars, mist } from "./draw.mjs";

// phone: a wider view, so Fuji stays below the greeting
export const meta = { name: "Night train", goal: "from home", unit: "station", end: "You’re home. Day done.", ground: "frontb", phone: 0.5, more: { left: 740, up: 400, down: 1500 }, still: { view: "440 142 1060 673", done: 5 } };
export const ART = { x: -700, y: -440, w: 2800, h: 1440 };
export const FOCUS = { x: 10, y: 290, w: 1480, h: 470 };

export const materials = {
  fuji: ["#7088bd", 0.5], hill1: ["#86b3a6", 0.7], hill2: ["#5f9f80", 0.46], lake: ["#2f86ad", 0.08], foam: ["#ffffff", 0.05],
  land1: ["#a3cc6a", 0.2], land1b: ["#74b058", 0.08], rim: ["#8cc05c", 0.12],
  bank: ["#5da852", 0.02], bankb: ["#3a8048", 0], front: ["#2a6a43", 0], frontb: ["#1d5138", 0], dirt: ["#d9c9a8", 0.1],
  leaf: ["#519d57", 0.1], pine: ["#3d8757", 0.2], pine2: ["#2a6a45", 0], trunk: ["#70564a", 0], blossom: ["#ffb7ca", 0.04],
  wall: ["#fff0dc", 0.08], wood: ["#8a6048", 0.06], thatch: ["#c09a62", 0.1], tile: ["#62708f", 0.1], torii: ["#e5472e", 0.06, 0.3], hull: ["#7a4b3d", 0.06],
  stone: ["#d9d0c4", 0.05], gravel: ["#b7aea6", 0.02], tie: ["#6f5548", 0], rail: ["#8d93a6", 0], pole: ["#7b6457", 0.05],
  plank: ["#b98c62", 0.02], timber: ["#a2714f", 0.02], beam: ["#6a4a3a", 0], roof2: ["#5b6b8c", 0.02], tin: ["#c4674a", 0.03, 0.15], board: ["#fffdf6", 0, 0.45], stripe: ["#2f9e6b", 0, 0.45], soot: ["#3a3550", 0], paper: ["#f6d9c4", 0, 0.2],
  cream: ["#fff2d8", 0, 0.6], verm: ["#e2502f", 0, 0.62], top: ["#9aa4b8", 0, 0.25], under: ["#4a4557", 0], pax: ["#6b4a48", 0],
  warn: ["#ffc93c", 0, 0.45], lily: ["#e63f2c", 0, 0.3], grass: ["#5fab5c", 0],
  coat: ["#e8a838", 0, 0.45], skin: ["#f0c3a0", 0, 0.4], hair: ["#3b2f3a", 0], cat: ["#f2a65a", 0, 0.45],
};
export const times = {
  morning: { sunx: "640px", suny: "322px", fujiA: "#e3d6cf", fujiB: "#98a3c6", snowA: "#fffaf3", snowB: "#ccd2e6", refO: "0.4" },
  day: { sunx: "850px", suny: "190px", fujiA: "#bccfe6", fujiB: "#7f9bca", snowA: "#ffffff", snowB: "#c3d6ea", refO: "0.36" },
  evening: { sunx: "712px", suny: "402px", fujiA: "#d3a4a4", fujiB: "#75669f", snowA: "#f3d3ce", snowB: "#a893c0", refO: "0.55" },
  night: { sunx: "1330px", suny: "270px", fujiA: "#2a3770", fujiB: "#5768a5", snowA: "#6673ac", snowB: "#a3aedb", refO: "0.7" },
};

// ---------- Geometry ----------
/** Height of the smooth curve `S(pts)` at x (points run to the right). */
const along = (pts) => (x) => {
  let i = 0; while (i < pts.length - 2 && x > pts[i + 1][0]) i++;
  const a = pts[i - 1] || pts[i], b = pts[i], c = pts[i + 1], e = pts[i + 2] || c;
  const q = [0, 1].map((j) => [b[j], b[j] + (c[j] - a[j]) / 6, c[j] - (e[j] - b[j]) / 6, c[j]]);
  const at3 = (p, t) => p[0] * (1 - t) ** 3 + 3 * p[1] * t * (1 - t) ** 2 + 3 * p[2] * t * t * (1 - t) + p[3] * t ** 3;
  let lo = 0, hi = 1; for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2; if (at3(q[0], m) < x) lo = m; else hi = m; }
  return at3(q[1], lo);
};
const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const SHORE = 508, WATER = 722, DEEP = 1400, HOME = 1370;
// Top of the rails, from edge to edge: a long, low arc with the viaduct at its highest point.
const LINE = [[-1440, 668], [-1100, 684], [-760, 694], [-420, 692], [-120, 680], [130, 663], [380, 646], [620, 637], [850, 638], [1090, 650], [1330, 664], [1520, 668], [1870, 662], [2160, 648]];
const ROUTE = S(LINE), yR = along(LINE);

// Mt Fuji: `u` runs from -1 (left edge) to 1 (right edge) at any height, so snow and gullies follow the slopes.
const FJ = { x: 1120, top: 300, foot: 514, rim: 23, l: 320, r: 296 };
const fjY = (d, s) => FJ.foot + 8 - (FJ.foot + 8 - FJ.top) * Math.exp(-d / s);
const fjHalf = (y, s) => FJ.rim + s * Math.log((FJ.foot + 8 - FJ.top) / (FJ.foot + 8 - y));
const fu = (u, y) => [FJ.x + u * fjHalf(y, u < 0 ? FJ.l : FJ.r), y];
const D = [14, 40, 80, 130, 190, 260, 350, 460, 600, 780, 1000];
const FUJI = S([...D.map((d) => [FJ.x - FJ.rim - d, fjY(d, FJ.l)]).reverse(), [FJ.x - 23, 300.5], [FJ.x - 13, 297], [FJ.x - 3, 300.5], [FJ.x + 8, 298.5], [FJ.x + 17, 296], [FJ.x + 24, 300], ...D.map((d) => [FJ.x + FJ.rim + d, fjY(d, FJ.r) - 4 * Math.exp(-(((d - 128) / 34) ** 2))])]) + "V530H70Z";
const FUJI2 = FUJI.replace("V530H70Z", `V${SHORE - 2}H70Z`);
const TONGUES = [[1.04, 398], [0.93, 414], [0.86, 383], [0.78, 399], [0.71, 376], [0.62, 431], [0.53, 379], [0.45, 402], [0.38, 372], [0.27, 444], [0.17, 384], [0.09, 409], [0.02, 378], [-0.09, 452], [-0.2, 386], [-0.27, 404], [-0.34, 374], [-0.44, 437], [-0.54, 381], [-0.61, 401], [-0.68, 377], [-0.77, 424], [-0.86, 384], [-0.94, 405], [-1.04, 392]];
const SNOW = P([[FJ.x - 200, 392], [FJ.x - 40, 280], [FJ.x + 40, 280], [FJ.x + 200, 398], ...TONGUES.map(([u, y]) => fu(u, y))]);
const RIDGE = [[0.1, 292], [0.42, 320], [0.12, 342], [0.33, 368], [0.1, 396], [0.21, 422], [0.08, 448], [0.15, 474], [0.05, 516]];
const wedge = (u, y0, y1, w, bend = 0) => P([fu(u, y0), fu(u + bend + w, (y0 + y1) / 2), fu(u + w * 0.9, y1), fu(u - w * 0.5, y1), fu(u + bend - w * 0.35, (y0 + y1) / 2)]);

/** Wooded ridge: round crowns with a cedar tip here and there. */
const woods = (pts, step, amp, r, cedar = 0.16, bottom = 540) => {
  const y = along(pts), end = pts[pts.length - 1][0];
  let x = pts[0][0], d = `M${f(x)} ${bottom}V${f(y(x))}`;
  while (x < end - 2) {
    const w = step * (0.5 + r() * 0.95), x2 = Math.min(end, x + w), dx = x2 - x, dy = y(x2) - y(x), h = amp * (0.75 + r() * 0.6);
    d += r() < cedar ? `l${f(dx * 0.42)} ${f(dy * 0.4 - h * 2)}l${f(dx * 0.58)} ${f(dy * 0.6 + h * 2)}` : `a${f(dx * 0.52)} ${f(h)} 0 0 1 ${f(dx)} ${f(dy)}`;
    x = x2;
  }
  return d + `V${bottom}Z`;
};

const LANDL = [[-1440, 498], [-1230, 506], [-980, 496], [-740, 512], [-560, 500], [-380, 506], [-200, 498], [-40, 503], [110, 512], [240, 520], [360, 531], [450, 549], [512, 582], [548, 616], [572, 644]];
const LANDR = [[968, 652], [1000, 640], [1030, 630], [1090, 616], [1170, 602], [1270, 590], [1380, 575], [1500, 556], [1640, 536], [1800, 522], [1960, 512], [2140, 508]];
/** Land behind the track: its skyline, then back along the rails. */
const behind = (pts, a, b) => S(pts) + steps(b, a, Math.round(Math.abs(b - a) / 84)).map((x) => `L${f(x)} ${f(yR(x) + 6)}`).join("") + "Z";
const FRONT = [[-1440, 740], [-1200, 750], [-960, 738], [-740, 748], [-520, 738], [-300, 744], [-90, 758], [120, 780], [330, 804], [560, 822], [800, 829], [1040, 826], [1260, 813], [1440, 794], [1620, 770], [1820, 754], [2140, 758]];
// The bank in front of the track, left and right of the viaduct, with the shore below it.
const SHOREL = `C546 ${WATER + 5} 520 723 470 728S350 742 280 745S150 756 110 766S66 790 40 830`, SHORER = `C1000 ${WATER + 5} 1040 724 1100 729S1230 733 1300 738S1440 744 1500 755S1590 786 1620 830`;
const BANKL = `M-1440 ${DEEP}V${f(yR(-1440) + 3)}` + S(steps(-1440, 546, 18).map((x) => [x, yR(x) + 3])).slice(1).replace(/^[^C]*/, "") + `C556 652 566 690 582 ${WATER + 1}${SHOREL}V${DEEP}Z`;
const BANKR = `M2140 ${DEEP}V${f(yR(2140) + 3)}` + S(steps(2140, 996, 11).map((x) => [x, yR(x) + 3])).slice(1).replace(/^[^C]*/, "") + `C986 660 978 694 962 ${WATER + 1}${SHORER}V${DEEP}Z`;

// ---------- Buildings ----------
const s2 = (n) => Math.round(n * 100) / 100;
/** Farmhouse with a deep hipped roof. Origin at the middle of its foot, about 70 wide and 46 tall. */
const farm = (x, y, s, roof, flip = 1) => `<g transform="translate(${x} ${y}) scale(${s2(s * flip)} ${s2(s)})"><rect x="-26" y="-17" width="52" height="18" fill="${v("wall")}"/><rect x="11" y="-17" width="15" height="18" fill="${v("wall-d")}"/>
<rect x="-23" y="-14" width="13" height="10" fill="${v("win")}"/><rect x="-7" y="-14" width="8" height="14.5" fill="${v("win")}"/><rect x="14" y="-13" width="8" height="8" fill="${v("win")}"/><path d="M-26-15V1M-8.5-15V1M2-15V1M11-15V1M26-15V1M-26-3H-8.5M2-3H26M-16.5-14V-4M-23-9H-10M-3-14V0" stroke="${v("wood")}" stroke-width="1.3" fill="none"/>
${roof === "thatch" ? `<path d="M-37-13C-29-19-23-31-18-41H18C23-31 29-19 37-13L33-10H-33Z" fill="${v("thatch")}"/><path d="M6-41H18C23-31 29-19 37-13L33-10H17C16-21 12-32 6-41Z" fill="${v("thatch-d")}"/><path d="M-37-13H37L33-10H-33Z" fill="${v("wood-d")}" opacity=".55"/><path d="M-21-44.5H21L23-39.5H-23Z" fill="${v("wood")}"/><path d="M-14-45.5v7M-5-45.5v7M4-45.5v7M13-45.5v7" stroke="${v("thatch")}" stroke-width="2"/>`
    : `<path d="M-36-14.5C-29-18-24-26-21-32H21C24-26 29-18 36-14.5V-12.5H-36Z" fill="${v("tile")}"/><path d="M9-32H21C24-26 29-18 36-14.5V-12.5H17C17-20 14-27 9-32Z" fill="${v("tile-d")}"/><path d="M-24-34.5H24V-31.5H-24Z" fill="${v("tile-d")}"/><path d="M-27-20H12M-23.5-26H10" stroke="${v("tile-l")}" stroke-width="1" opacity=".6"/>`}</g>`;
const torii = (x, y, s) => at(x, y, s, `<path d="M-17 0L-14-42H-9.5L-12 0ZM17 0L14-42H9.500L12 0Z" fill="${v("torii")}"/><path d="M17 0L14-42H12L14.500 0Z" fill="${v("torii-d")}"/><path d="M-19-33H19V-29H-19Z" fill="${v("torii")}"/><path d="M-2-42H2V-33H-2Z" fill="${v("torii-d")}"/><path d="M-26-49Q0-42 26-49L24-41.5Q0-37-24-41.5Z" fill="${v("torii")}"/><path d="M-27-52Q0-44.5 27-52L26-48.5Q0-41-26-48.5Z" fill="${v("beam")}"/>`);

/** Cloud-like outline around an ellipse: blossom, seen from afar. */
const puffy = ([cx, cy, rx, ry], n, r, k = 1, dx = 0, dy = 0) => {
  const f = (z) => (rx > 28 ? Math.round(z) : Math.round(z * 10) / 10);
  const a0 = r() * 6, p = steps(0, 1, n).slice(0, -1).map((t) => { const a = a0 + t * Math.PI * 2, q = k * (0.93 + r() * 0.14); return [cx + dx * rx + Math.cos(a) * rx * q, cy + dy * ry + Math.sin(a) * ry * q]; });
  return `M${f(p[0][0])} ${f(p[0][1])}` + p.map((o, i) => { const e = p[(i + 1) % n], R = f(Math.hypot(e[0] - o[0], e[1] - o[1]) * (0.53 + r() * 0.12)); return `A${R} ${R} 0 0 1 ${f(e[0])} ${f(e[1])}`; }).join("") + "Z";
};
/** One mass of blossom: shaded underneath, lit from the upper left. */
const bloom = (blobs, n, r) => path(blobs.map((b) => puffy(b, n, r, 1.02, 0.03, 0.06)).join(""), v("blossom-d")) + path(blobs.map((b) => puffy(b, n, r, 0.9, -0.07, -0.13)).join(""), v("blossom")) + path(blobs.map((b) => puffy(b, Math.max(7, n - 3), r, 0.62, -0.2, -0.28)).join(""), v("blossom-l"), 'opacity=".6"');
/** Small cherry trees, about 82 tall: two shapes, reused at other sizes and mirrored. */
const SAKURA = [[[-24, -48, 20, 15], [22, -50, 22, 16], [-3, -66, 25, 17], [36, -40, 13, 9], [4, -46, 20, 12]], [[-20, -56, 21, 15], [14, -66, 22, 15], [31, -50, 17, 12], [-35, -43, 13, 9], [0, -47, 24, 13], [22, -39, 12, 8]]];
const sakuraShape = (k, r) => `<g id="U-sk${k}"><path d="M-6 1C-2-8-3-20-2-30L-14-44L-11-46L0-36L6-52L9-51L5-34L18-44L20-42L4-26C3-16 4-7 8 1Z" fill="${v("trunk")}"/>${bloom(SAKURA[k], 11, r)}</g>`;
const sakura = (x, y, s, k = 0, flip = 1) => `<use href="#U-sk${k}" transform="translate(${x} ${y}) scale(${s2(s * flip)} ${s2(s)})"/>`;
/** Many short strokes or dots in one path. */
const blades = (n, x0, x1, y, h0, h1, r) => { let d = ""; for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), h = h0 + r() * h1, b = (r() - 0.5) * h * 0.7; d += `M${f(x)} ${f(y(x, r))}q${f(b * 0.2)} ${f(-h * 0.6)} ${f(b)} ${f(-h)}`; } return d; };
const tufts = (n, x0, x1, y, h0, h1, r) => { let d = ""; for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), Y = y(x, r), k = 3 + Math.floor(r() * 3), t = 0.8 + r() * 0.5; for (let j = 0; j < k; j++) { const o = (j - (k - 1) / 2) * 4.4 * t, h = (h0 + r() * h1) * t; d += `M${f(x + o)} ${f(Y)}q${f(o * 0.1)} ${f(-h * 0.6)} ${f(o * 0.75 + (r() - 0.5) * 5)} ${f(-h)}`; } } return d; };
const dots = (n, x0, x1, y, r) => { let d = ""; for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0); d += `M${f(x)} ${f(y(x, r))}h.1`; } return d; };
/** Red spider lily, about 34 tall: thin petals curling back, long threads. Two shapes, reused. */
const lilyShape = (k, h, b) => {
  let d = ""; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.02 + (i / 6) * 0.96), c = Math.cos(a), q = Math.sin(a); d += `M${b} ${-h}q${f(c * 6)} ${f(q * 4 - 3)} ${f(c * 9)} ${f(q * 7 + 3.5)}M${b} ${-h}q${f(c * 9)} ${f(q * 3)} ${f(c * 11)} ${f(q * 12 - 3)}`; }
  return `<g id="U-ly${k}" fill="none" stroke-linecap="round"><path d="M0 0Q0 ${-h / 2} ${b} ${-h}" stroke="${v("grass")}" stroke-width="1.8"/><path d="${d}" stroke="${v("lily")}" stroke-width="1.5"/></g>`;
};

/** Wavy contour of terrace step k (0 = top). */
const rim = (k) => (x) => 536 + k * 18.5 + k * k * 0.75 + (4 + k * 1.1) * Math.sin(x / 88 + k * 0.42) + 3.2 * Math.sin(x / 37 + k * 1.7);
const ease = (t) => { const q = Math.min(1, Math.max(0, t)); return q * (2 - q); };

export function art() {
  const r = rng(23);
  let g = `<defs>
<linearGradient id="U-sky" gradientUnits="userSpaceOnUse" x1="0" y1="-60" x2="0" y2="470"><stop offset="0" style="stop-color:${v("sky1")}"/><stop offset=".56" style="stop-color:${v("sky2")}"/><stop offset="1" style="stop-color:${v("sky3")}"/></linearGradient>
<radialGradient id="U-glow"><stop offset="0" style="stop-color:${v("glow")}" stop-opacity=".95"/><stop offset=".32" style="stop-color:${v("glow")}" stop-opacity=".42"/><stop offset="1" style="stop-color:${v("glow")}" stop-opacity="0"/></radialGradient>
<radialGradient id="U-warm"><stop offset="0" stop-color="#ffdc92" stop-opacity=".9"/><stop offset=".3" stop-color="#ffd488" stop-opacity=".4"/><stop offset=".65" stop-color="#ffce80" stop-opacity=".1"/><stop offset="1" stop-color="#ffce80" stop-opacity="0"/></radialGradient>
<radialGradient id="U-mist"><stop offset="0" style="stop-color:${v("cloud")}" stop-opacity=".9"/><stop offset="1" style="stop-color:${v("cloud")}" stop-opacity="0"/></radialGradient>
<radialGradient id="U-milk"><stop offset="0" stop-color="#c3c4fb" stop-opacity=".8"/><stop offset=".45" stop-color="#b0abf0" stop-opacity=".32"/><stop offset="1" stop-color="#a9a3ee" stop-opacity="0"/></radialGradient>
<radialGradient id="U-lane"><stop offset="0" style="stop-color:${v("sky1")}"/><stop offset="1" style="stop-color:${v("sky1")}" stop-opacity="0"/></radialGradient>
<linearGradient id="U-beam"><stop offset="0" stop-color="#fff0b8" stop-opacity=".85"/><stop offset="1" stop-color="#fff0b8" stop-opacity="0"/></linearGradient>
<linearGradient id="U-spill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffdf94" stop-opacity=".1"/><stop offset=".3" stop-color="#ffdf94" stop-opacity=".5"/><stop offset="1" stop-color="#ffdf94" stop-opacity="0"/></linearGradient>
<linearGradient id="U-fuji" gradientUnits="userSpaceOnUse" x1="0" y1="330" x2="0" y2="515"><stop offset="0" style="stop-color:${v("fuji")}"/><stop offset="1" style="stop-color:${v("hill1")}"/></linearGradient>
<linearGradient id="U-dusk" gradientUnits="userSpaceOnUse" x1="0" y1="296" x2="0" y2="440"><stop offset="0" stop-color="#1c2553" stop-opacity=".58"/><stop offset=".4" stop-color="#1c2553" stop-opacity=".58"/><stop offset="1" stop-color="#1c2553" stop-opacity="0"/></linearGradient>
<linearGradient id="U-fujim" gradientUnits="userSpaceOnUse" x1="0" y1="350" x2="0" y2="480"><stop offset="0" style="stop-color:${v("snowA")}"/><stop offset=".6" style="stop-color:${v("fuji")}"/></linearGradient>
<linearGradient id="U-foot" gradientUnits="userSpaceOnUse" x1="0" y1="404" x2="0" y2="508"><stop offset="0" style="stop-color:${v("sky3")}" stop-opacity="0"/><stop offset="1" style="stop-color:${v("sky3")}" stop-opacity=".85"/></linearGradient>
<linearGradient id="U-lake" gradientUnits="userSpaceOnUse" x1="0" y1="${SHORE}" x2="0" y2="850"><stop offset="0" style="stop-color:${v("sky3")}"/><stop offset=".32" style="stop-color:${v("sky2")}"/><stop offset="1" style="stop-color:${v("sky1")}"/></linearGradient>
<linearGradient id="U-paddy" gradientUnits="userSpaceOnUse" x1="0" y1="530" x2="0" y2="670"><stop offset="0" style="stop-color:${v("sky3")}"/><stop offset="1" style="stop-color:${v("sky2")}"/></linearGradient>
<linearGradient id="U-land" gradientUnits="userSpaceOnUse" x1="0" y1="500" x2="0" y2="680"><stop offset="0" style="stop-color:${v("land1")}"/><stop offset="1" style="stop-color:${v("land1b")}"/></linearGradient>
<linearGradient id="U-bank" gradientUnits="userSpaceOnUse" x1="0" y1="650" x2="0" y2="790"><stop offset="0" style="stop-color:${v("bank")}"/><stop offset="1" style="stop-color:${v("bankb")}"/></linearGradient>
<linearGradient id="U-front" gradientUnits="userSpaceOnUse" x1="0" y1="744" x2="0" y2="940"><stop offset="0" style="stop-color:${v("front")}"/><stop offset="1" style="stop-color:${v("frontb")}"/></linearGradient>
${sakuraShape(0, r)}${sakuraShape(1, r)}${lilyShape(0, 30, 2)}${lilyShape(1, 25, -3)}
<clipPath id="U-cf"><path d="${FUJI}"/></clipPath><clipPath id="U-cs"><path d="${SNOW}"/></clipPath><clipPath id="U-cb"><path d="${BANKL}"/><path d="${BANKR}"/></clipPath>
</defs>`;
  // Sky
  g += `<rect x="-1440" y="-840" width="3540" height="1380" fill="url(#U-sky)"/>`;
  g += `<g class="stars">${[[480, 296, 220, 84, -40, 0.09], [566, 176, 250, 104, -48, 0.13], [650, 70, 220, 84, -56, 0.15], [712, 20, 280, 140, -46, 0.09], [742, -78, 250, 96, -58, 0.15], [812, -176, 250, 120, -48, 0.12], [856, -268, 260, 92, -60, 0.13], [915, -396, 270, 130, -50, 0.12]].map(([x, y, a, b, t, o]) => `<ellipse transform="translate(${x} ${y}) rotate(${t})" rx="${a}" ry="${b}" fill="url(#U-milk)" opacity="${o}"/>`).join("")}${[[636, 96, 120, 17, -53], [748, -70, 130, 20, -60], [838, -236, 120, 16, -56]].map(([x, y, a, b, t]) => `<ellipse transform="translate(${x} ${y}) rotate(${t})" rx="${a}" ry="${b}" fill="url(#U-lane)" opacity=".5"/>`).join("")}<path d="${Array.from({ length: 130 }, () => { const t = r(), q = (r() + r() + r() - 1.5) * 95; return `M${f(500 + t * 430 + q * 0.84)} ${f(280 - t * 700 + q * 0.55)}h.1`; }).join("")}" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".55"/></g>`;
  g += stars(150, -690, 2090, -430, 340, r) + stars(40, -1420, -690, -430, 340, rng(5));
  g += `<g class="sun"><circle r="250" fill="url(#U-glow)"/><circle r="42" fill="${v("sunc")}"/><g class="craters" fill="${v("glow")}"><circle cx="-12" cy="-8" r="7"/><circle cx="13" cy="4" r="9"/><circle cx="-6" cy="17" r="5"/></g></g>`;
  g += cloud(330, 330, 0.62, 0.8, "c2") + cloud(1010, 96, 0.92, 0.95, "c1") + cloud(1500, 214, 1.05, 0.9, "c3") + cloud(-470, 330, 0.7, 0.75, "c1") + cloud(620, -190, 0.8, 0.7, "c3") + cloud(1300, -250, 0.85, 0.6, "c1");
  // Mt Fuji
  const shade = P([...RIDGE.map(([u, y]) => fu(u, y)), [2200, 540], [2200, 280]]);
  g += path(FUJI, "url(#U-fuji)") + `<g clip-path="url(#U-cf)">
<path d="${P([[40, 540], ...[[-1, 512], [-1, 296], [0.1, 292]].map(([u, y]) => fu(u, y)), ...RIDGE.map(([u, y]) => fu(u, y))])}" fill="${v("fujiA")}" opacity=".5"/>
<path d="${shade}" fill="${v("fujiB")}" opacity=".75"/>
<path d="${[[-0.44, 404, 506, 0.05, 0.02], [-0.2, 398, 512, 0.045, -0.02], [-0.68, 400, 498, 0.04, 0], [-0.86, 402, 480, 0.035, 0]].map((a) => wedge(...a)).join("")}" fill="${v("fujiB")}" opacity=".5"/>
<path d="${[[0.53, 398, 508, 0.05, 0.02], [0.72, 396, 500, 0.045, 0], [0.38, 402, 500, 0.03, 0.02]].map((a) => wedge(...a)).join("")}" fill="${v("fujiA")}" opacity=".45"/>
<path d="${SNOW}" fill="${v("snowA")}"/><g clip-path="url(#U-cs)"><path d="${shade}" fill="${v("snowB")}"/><path d="${[[-0.5, 330, 400, 0.05, 0], [-0.2, 344, 410, 0.04, 0.02]].map((a) => wedge(...a)).join("")}" fill="${v("snowB")}" opacity=".6"/><path d="${wedge(0.7, 336, 410, 0.06, 0)}" fill="${v("snowA")}" opacity=".6"/></g><rect class="dusk" x="900" y="280" width="500" height="165" fill="url(#U-dusk)"/>
<rect x="60" y="400" width="2100" height="140" fill="url(#U-foot)"/></g>`;
  // Wooded hills
  const H1 = [[-740, 436], [-590, 410], [-430, 424], [-250, 396], [-80, 412], [90, 440], [260, 430], [420, 454], [560, 484], [700, 509]], H1R = [[1470, 509], [1580, 488], [1720, 452], [1860, 424], [1990, 434], [2140, 408]];
  const H1L = [[-1440, 418], [-1290, 402], [-1130, 428], [-960, 414], [-840, 432], [-730, 435]], H2L = [[-1440, 470], [-1260, 456], [-1080, 474], [-900, 452], [-730, 463]];
  const H2 = [[-740, 462], [-600, 470], [-440, 446], [-270, 458], [-110, 476], [40, 466], [190, 478], [330, 494], [470, 509]], H2R = [[1610, 510], [1740, 494], [1880, 474], [2000, 466], [2140, 472]];
  const far = rng(9);
  g += path(woods(H1L, 22, 5, far) + woods(H1, 22, 5, r), v("hill1")) + path(woods(H1R, 22, 5, r), v("hill1")) + path(woods(H2L, 30, 8, far) + woods(H2, 30, 8, r), v("hill2")) + path(woods(H2R, 30, 8, r), v("hill2"));
  g += `<g class="lit" fill="#ffdc8c">${[[-662, 497], [-618, 500], [-512, 496], [-300, 494], [-262, 497], [524, 501], [548, 504], [588, 502], [606, 505], [652, 506], [1524, 504], [1549, 501], [1566, 505], [1628, 503], [1742, 506], [1766, 503]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.5 : 2.1}"/>`).join("")}</g>`;
  // Lake
  g += `<rect x="-1440" y="${SHORE}" width="3540" height="${DEEP - SHORE}" fill="url(#U-lake)"/><rect x="-1440" y="${SHORE}" width="3540" height="${DEEP - SHORE}" fill="${v("lake")}" opacity=".2"/>`;
  g += `<g transform="translate(0 ${2 * SHORE - 2}) scale(1 -1)" opacity=".28"><path d="${FUJI2}" fill="url(#U-fujim)"/></g>`;
  const ripple = (n, x0, x1, y0, y1, w0, w1, c, o, sw = 1.8) => { let d = ""; for (let i = 0; i < n; i++) { const t = r(); d += `M${f(x0 + r() * (x1 - x0))} ${f(y0 + (y1 - y0) * t)}h${f((w0 + r() * w1) * (0.6 + t * 0.7))}`; } return line(d, c, sw, `opacity="${o}"`); };
  g += ripple(18, 520, 1420, 514, 640, 20, 60, v("foam"), 0.2, 1.5) + ripple(16, 520, 1420, 516, 640, 20, 60, v("foam"), 0.36, 1.7);
  g += `<g class="glitter" fill="${v("sunc")}">`;
  for (let i = 0; i < 15; i++) { const y = 511 + i * 8.6, w = 12 + r() * 40 + i * 3; g += `<rect x="${f(-w / 2 + (r() - 0.5) * 30)}" y="${f(y)}" width="${f(w)}" height="2.6" rx="1.3" opacity="${f(0.9 - i * 0.03)}"/>`; }
  g += `</g>` + mist(1120, 500, 1500, 60, 0.7, "m1");
  // Boat and torii
  g += at(938, 540, 0.82, `<g class="boat"><path d="M-19-4Q0 3 21-5L16 3Q0 6-14 3Z" fill="${v("hull")}"/><path d="M-19-4Q0 3 21-5L20-3Q0 5-18-2Z" fill="${v("hull-l")}"/><path d="M-3-1L-2-9Q1-13 4-9L5-1Z" fill="${v("soot")}"/><circle cx="1" cy="-13.5" r="2.8" fill="${v("skin")}"/><path d="M-5.5-14.5Q1-19.5 7.5-14.5Z" fill="${v("thatch-l")}"/><path d="M3-7L18 5" stroke="${v("wood")}" stroke-width="1.4" stroke-linecap="round"/><path d="M-16 6H18M-10 9H12" stroke="${v("foam")}" stroke-width="1.3" opacity=".4" stroke-linecap="round"/></g>`);
  g += at(1092, 586, 1, `<g transform="scale(1 -.7)" opacity=".3">${torii(0, 0, 0.92).replace(/<\/?g[^>]*>/g, "")}</g>`) + torii(1092, 586, 0.92);
  // Left: terraces and the hamlet
  g += path(behind(LANDL, -1440, 572), "url(#U-land)");
  const TL = [-300, -352, -398, -440, -476, -506], TR = [196, 262, 344, 412, 462, 500], CUT = [[-150, 30], [-230, -60, 96], [-280, -120, 70, 200], [-210, -20, 150, 290], [-330, -110, 60, 240, 350], [-240, -40, 130, 330]];
  for (let k = 0; k < 6; k++) {
    const top = rim(k), low = rim(k + 1), a = TL[k], b = TR[k], xs = [...steps(a, a + 72, 8), ...steps(a + 95, b - 95, Math.round((b - a - 190) / 25)), ...steps(b - 72, b, 8)], lip = (x) => top(x) + 7 + (low(x) - top(x) - 7) * ease((x - a) / 70) * ease((b - x) / 70);
    g += path(P([...xs.map((x) => [x, top(x) + 7]), ...xs.slice().reverse().map((x) => [x, lip(x)])]), "url(#U-paddy)") + line(CUT[k].map((x) => `M${f(x + 3)} ${f(top(x + 3) + 7)}L${f(x - 4)} ${f(lip(x - 4) - 1)}`).join(""), v("rim"), 2.4);
    g += `<g transform="translate(0 3.6)" stroke="${v("land1b-d")}" stroke-width="6.4"><path id="U-lip${k}" d="${P(xs.map((x) => [x, lip(x)]), false)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g><use href="#U-lip${k}" stroke="${v("rim-l")}" stroke-width="2.6"/>`;
  }
  g += `<circle class="lit" cx="350" cy="548" r="150" fill="url(#U-warm)" opacity=".5"/>`;
  g += [[-660, 516, 0.62], [-632, 512, 0.78], [-600, 514, 0.56], [-452, 512, 0.6], [-424, 510, 0.76], [178, 520, 0.5], [200, 524, 0.66]].map(([x, y, q]) => pine(x, y, q)).join("") + [[-560, 516, 0.5], [-388, 514, 0.52], [226, 536, 0.42], [298, 540, 0.44]].map(([x, y, q]) => roundTree(x, y, q, r)).join("");
  g += farm(262, 538, 0.86, "thatch") + farm(332, 547, 1.02, "thatch", -1) + roundTree(372, 552, 0.46, r) + farm(404, 558, 0.8, "tile") + farm(456, 574, 0.84, "thatch");
  g += bush(296, 550, 0.36) + bush(430, 576, 0.34) + sakura(498, 600, 0.66) + sakura(-250, 520, 0.6, 1);
  g += pine(-1296, 508, 0.6) + pine(-1268, 510, 0.82) + roundTree(-1226, 510, 0.5, far) + roundTree(-1030, 508, 0.44, far) + farm(-984, 514, 0.8, "thatch") + farm(-918, 518, 0.92, "tile", -1) + bush(-950, 518, 0.36) + sakura(-862, 518, 0.56, 1);
  // Right: the far shore of the lake comes round to the home station
  g += path(behind(LANDR, 968, 2140), "url(#U-land)");
  g += pine(1928, 568, 0.72) + pine(1954, 572, 0.9) + pine(1986, 574, 0.64) + roundTree(1560, 584, 0.6, r) + farm(1882, 590, 0.96, "thatch") + roundTree(1838, 592, 0.62, r) + roundTree(2040, 590, 0.74, r) + roundTree(2076, 594, 0.56, r) + bush(1922, 594, 0.44);
  g += roundTree(1262, 606, 0.56, r) + roundTree(1290, 602, 0.42, r) + sakura(1168, 616, 0.56, 1);
  g += at(1134, 618, 1, `<circle class="lit" cy="-15" r="20" fill="url(#U-warm)"/><path d="M-5 0H5L3-3H-3ZM-1.6-3H1.600V-10H-1.6ZM-4.5-10H4.500V-12H-4.5ZM-6.5-19.5L0-25L6.500-19.5Z" fill="${v("stone")}"/><path d="M-3.3-12h6.600v-7.5h-6.6z" fill="${v("stone-d")}"/><path d="M-1.8-17.8h3.600v4h-3.6z" fill="${v("win")}"/>`);
  // What the water in front mirrors
  const V0 = 556, PITCH = 71, PIER = 15, ARCH = 6, rr = (PITCH - PIER) / 2, VE = V0 + ARCH * PITCH + PIER, FOOT = WATER + 6, holes = steps(0, ARCH - 1, ARCH - 1).map((i) => { const a = V0 + i * PITCH + PIER, b = a + PITCH - PIER; return [a, b, yR((a + b) / 2) + 24 + rr]; });
  const deck = (o, a = V0 - 8, b = VE + 8) => steps(a, b, 8).map((x) => [x, yR(x) + o]);
  const body = (o = 0) => P([...deck(3), [VE + 8 + o, FOOT], [V0 - 8 + o, FOOT]]) + holes.map(([a, b, s]) => `M${f(a + o)} ${FOOT}V${f(s)}A${rr} ${rr} 0 0 1 ${f(b + o)} ${f(s)}V${FOOT}Z`).join("");
  const SHORES = `M582 ${WATER + 1}${SHOREL}M962 ${WATER + 1}${SHORER}`;
  g += `<g transform="translate(0 ${f(FOOT + WATER * 0.56)}) scale(1 -.56)" opacity=".4"><path d="${body()}" fill="${v("stone-d")}" fill-rule="evenodd"/></g>${["url(#U-lake)", v("lake")].map((c, i) => `<path d="M530 ${WATER}H583L552 776H530ZM1024 ${WATER}H961L996 776H1024Z" fill="${c}"${i ? ' opacity=".2"' : ""}/>`).join("")}${[[62, 0.2, 758, 562, 984], [34, 0.28, 744, 570, 975]].map(([w, o, y, a, b]) => `<g opacity="${o}"><path d="M552 ${WATER + 4}${SHOREL}M992 ${WATER + 4}${SHORER}" fill="none" stroke="${v("bankb-d")}" stroke-width="${w}"/><path d="M551.500 ${WATER}H583L${a} ${y}H551.500ZM992.500 ${WATER}H961L${b} ${y}H992.500Z" fill="${v("bankb-d")}"/></g>`).join("")}<g data-id="refl" style="opacity:var(--refO)"></g>`;
  g += ripple(26, 140, 1440, 742, 806, 40, 90, "url(#U-lake)", 0.6, 2) + ripple(13, 150, 1460, 738, 812, 16, 40, v("foam"), 0.16) + ripple(11, 150, 1460, 738, 812, 16, 40, v("foam"), 0.28);
  g += `<g class="glitter g2" fill="${v("sunc")}">`;
  for (let i = 0; i < 9; i++) { const y = 742 + i * 8.4, w = 40 + r() * 70; g += `<rect x="${f(-w / 2 + (r() - 0.5) * 50)}" y="${f(y)}" width="${f(w)}" height="2.6" rx="1.3" opacity="${f(0.55 - i * 0.03)}"/>`; }
  g += `</g>`;
  // Viaduct
  g += path(body(7), v("stone-d"), 'fill-rule="evenodd"') + path(body(), v("stone"), 'fill-rule="evenodd"');
  g += path(steps(0, ARCH, ARCH).map((i) => `M${V0 + i * PITCH + 9.5} ${f(yR(V0 + i * PITCH) + 52)}h${PIER - 9.5}V${FOOT}h${9.5 - PIER}Z`).join(""), v("stone-d"), 'opacity=".45"');
  g += `<path d="${holes.map(([a, b, s]) => `M${f(a - 2.6)} ${f(s)}A${rr + 2.6} ${rr + 2.6} 0 0 1 ${f(b + 2.6)} ${f(s)}`).join("")}" fill="none" stroke="${v("stone-l")}" stroke-width="5" stroke-dasharray="4.6 1.1"/>`;
  g += path(steps(0, ARCH, ARCH).map((i) => `M${V0 + i * PITCH - 2} ${f(yR(V0 + i * PITCH) + 52)}h${PIER + 4}v3.500h${-PIER - 4}Z`).join(""), v("stone-l")) + path(steps(0, ARCH, ARCH).map((i) => `M${V0 + i * PITCH - 3} ${WATER - 1}h${PIER + 6}v7h${-PIER - 6}Z`).join(""), v("stone-d"));
  g += line(P(deck(14.5), false), v("stone-d"), 2, 'opacity=".6"') + line(P(deck(11.5), false), v("stone-l"), 3.4);
  g += path(steps(0, ARCH, ARCH).map((i) => `M${V0 + i * PITCH - 9} ${WATER + 6}h${PIER + 18}v1.800h${-PIER - 18}Z`).join(""), v("foam"), 'opacity=".5"');
  // Banks
  g += path(BANKL, "url(#U-bank)") + path(BANKR, "url(#U-bank)") + line(SHORES, v("foam"), 1.6, 'opacity=".45"');
  // Telegraph poles and their wires
  const POLES = [-1370, -1200, -1030, -860, -690, -520, -350, -180, -10, 148, 312, 475, 637, 800, 962, 1125, 1290, 1524, 1700, 1870, 2040, 2150];
  g += line(POLES.slice(1).map((b, i) => { const a = POLES[i], h = (x, o) => yR(x) - o; return [[90, -8], [90, 8], [81, 0]].map(([o, dx]) => `M${a + dx} ${f(h(a, o))}Q${(a + b) / 2 + dx} ${f((h(a, o) + h(b, o)) / 2 + 15)} ${b + dx} ${f(h(b, o))}`).join(""); }).join(""), v("pole"), 0.9, 'opacity=".55"');
  g += `<g fill="none" stroke="${v("pole")}"><path d="${POLES.map((x) => `M${x} ${f(yR(x) + 4)}V${f(yR(x) - 95)}`).join("")}" stroke-width="2.6"/><path d="${POLES.map((x) => `M${x - 11} ${f(yR(x) - 88)}H${x + 11}M${x - 7} ${f(yR(x) - 80)}H${x + 7}`).join("")}" stroke-width="2"/></g><path d="${POLES.map((x) => [[-8, 88], [8, 88]].map(([o, h]) => `M${x + o} ${f(yR(x) - h)}v-3.5`).join("")).join("")}" stroke="${v("stone-l")}" stroke-width="2.2"/>`;
  // Home
  const hy = f(yR(HOME)), lat = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${v("win-dim")}"/><rect class="hl" x="${x}" y="${y}" width="${w}" height="${h}" fill="${v("win")}"/><path d="M${x + w / 3} ${y}v${h}M${x + (w * 2) / 3} ${y}v${h}M${x} ${y + h / 2}h${w}" stroke="${v("beam")}" stroke-width="1.1"/>`;
  g += `<g data-id="home" transform="translate(${HOME} ${hy})"><circle class="hg" cx="66" cy="-36" r="120" fill="url(#U-warm)"/>
<path d="M-70-62H26V-57H-74Z" fill="${v("roof2")}"/><path d="M-74-57H26V-55H-74Z" fill="${v("roof2-d")}"/><path d="M-60-55V-8M-20-55V-8" stroke="${v("beam")}" stroke-width="3"/><path d="M-60-46L-51-55M-20-46L-29-55M-20-46L-11-55" stroke="${v("beam")}" stroke-width="1.8"/>
<rect x="24" y="-57" width="94" height="49" fill="${v("timber")}"/><rect x="92" y="-57" width="26" height="49" fill="${v("timber-d")}" opacity=".7"/><rect x="24" y="-24" width="94" height="16" fill="${v("beam")}" opacity=".45"/>
${lat(28, -44, 16, 16)}${lat(74, -44, 16, 16)}${lat(97, -44, 16, 16)}<rect x="50" y="-42" width="17" height="34" fill="${v("win-dim")}"/><rect class="hl" x="50" y="-42" width="17" height="34" fill="${v("win")}"/><path d="M58.500-42V-8M50-24H67" stroke="${v("beam")}" stroke-width="1.2"/>
<path d="M25-56V-8M47-56V-8M70-56V-8M93.500-56V-8M117-56V-8" stroke="${v("beam")}" stroke-width="2.6"/>
<path d="M8-55L25-82H112L132-55L128-52H12Z" fill="${v("roof2")}"/><path d="M92-82H112L132-55L128-52H104Z" fill="${v("roof2-d")}"/><path d="M8-55L12-52H128L132-55Z" fill="${v("roof2-d")}"/><path d="M20-86H116V-81H20Z" fill="${v("roof2-d")}"/><path d="M21-68H100M15-61H102" stroke="${v("roof2-l")}" stroke-width="1" opacity=".5"/>
<path d="M32-54L58.500-92L85-54L79-54L58.500-83L38-54Z" fill="${v("roof2-d")}"/><path d="M40-54L58.500-81L77-54Z" fill="${v("timber-l")}"/><circle cx="58.5" cy="-64" r="7.6" fill="${v("beam")}"/><circle cx="58.5" cy="-64" r="6.2" fill="${v("board")}"/><path d="M58.500-64V-68.5M58.500-64L62-62" stroke="${v("soot")}" stroke-width="1.3" stroke-linecap="round"/></g>`;
  g += `<g data-id="stops"></g>`;
  g += `<g transform="translate(${HOME} ${hy})"><rect x="-66" y="-9" width="192" height="13" fill="${v("plank")}"/><rect x="-66" y="-9" width="192" height="3" fill="${v("plank-l")}"/><path d="${steps(-54, 114, 14).map((x) => `M${x}-6V4`).join("")}" stroke="${v("plank-d")}" stroke-width="1"/>
<g transform="translate(11 -9)"><path d="M-3 0L-2.4-9H2.400L3 0H.6L0-6L-.6 0Z" fill="${v("soot")}"/><path d="M-4-7Q-5-16-2.4-18H2.400Q5-16 4-7Z" fill="${v("coat")}"/><path d="M1-7Q3-14 1.6-18H2.400Q5-16 4-7Z" fill="${v("coat-d")}"/><circle cy="-21.5" r="3.7" fill="${v("skin")}"/><path d="M-4-20Q-5-26 0-26.5Q5-26 4-20.5Q3-24-.5-24Q-3-23.5-4-20Z" fill="${v("hair")}"/><path d="M-3-18.5H3.200V-16.5H-3Z" fill="${v("verm")}"/><g class="arm"><path d="M-3.4-15.5L-6-9.5" stroke="${v("coat-l")}" stroke-width="2.3" stroke-linecap="round"/></g></g>
<g transform="translate(20 -9)"><path class="tail" d="M3.500-1Q8-2 6.5-6.5" fill="none" stroke="${v("cat")}" stroke-width="1.7" stroke-linecap="round"/><path d="M-3.5 0Q-4-6-1-7.5H1.500Q4.500-5 4 0Z" fill="${v("cat")}"/><circle cx="-1.2" cy="-8.6" r="2.9" fill="${v("cat")}"/><path d="M-3.8-9.8L-3.7-13L-1.4-11ZM1.200-10L1.500-13L-.8-11.2Z" fill="${v("cat-d")}"/><path d="M-3.5 0Q-4-4-2.4-6L-.6 0Z" fill="${v("cream")}"/></g>
<path d="M-74-55Q-50-49-26-54T24-54Q46-46 70-51T132-52" fill="none" stroke="${v("beam")}" stroke-width="1"/><g class="lan">${[[-62, -50], [-46, -48.5], [-30, -50], [-12, -48.5], [6, -49], [30, -47.5], [44, -45.5], [74, -46.5], [90, -46], [106, -47], [122, -48]].map(([x, y]) => `<circle class="lg" cx="${x}" cy="${y + 2}" r="15" fill="url(#U-warm)"/><ellipse cx="${x}" cy="${y + 2}" rx="3.4" ry="4.2" fill="${v("paper")}"/><ellipse class="ll" cx="${x}" cy="${y + 2}" rx="3.4" ry="4.2"/>`).join("")}</g></g>`;
  // Track
  g += `<g fill="none"><path d="${ROUTE}" stroke="${v("gravel")}" stroke-width="13" transform="translate(0 3)"/><path d="${ROUTE}" stroke="${v("tie")}" stroke-width="9" stroke-dasharray="4 7" transform="translate(0 .5)"/><path d="${ROUTE}" stroke="${v("rail")}" stroke-width="2" transform="translate(0 -3)"/><path data-id="route" d="${ROUTE}" stroke="${v("rail-l")}" stroke-width="2.4"/></g>`;
  g += path("M1545 662H1569L1571 676H1543Z", v("plank")) + path("M1544.500 666H1569.500M1544 671H1570", "none", `stroke="${v("plank-d")}" stroke-width="1.2"`);
  g += `<g clip-path="url(#U-cb)"><g data-id="spill" style="opacity:var(--beamO)"></g></g><g data-id="beam"></g><g data-id="mover"></g>`;
  // The bank: tufts, reeds by the water, a path and the level crossing
  const yF = along(FRONT), shoreY = (x) => (x < 582 ? 723 + (582 - x) ** 2 / 5600 : 723 + (x - 962) ** 2 / 9000);
  g += `<path d="${tufts(24, -680, 540, (x, q) => yR(x) + 20 + q() * 32, 5, 6, r)}${tufts(14, 1000, 1500, (x, q) => yR(x) + 20 + q() * 30, 5, 6, r)}" fill="none" stroke="${v("bank-l")}" stroke-width="1.5" stroke-linecap="round" opacity=".6"/>`;
  g += `<path d="${blades(60, 130, 560, (x) => shoreY(x) + 3, 7, 11, r)}${blades(66, 984, 1500, (x) => shoreY(x) + 3, 7, 11, r)}" fill="none" stroke="${v("bankb-d")}" stroke-width="1.8" stroke-linecap="round"/>`;
  g += path("M1546 672C1560 690 1600 700 1640 716S1720 752 1716 780L1764 780C1760 744 1700 716 1660 702S1580 684 1568 671Z", v("dirt")) + path("M1548 663C1556 641 1586 622 1626 615S1720 612 1772 604S1840 594 1868 590L1874 592C1846 600 1810 608 1776 611S1660 620 1632 625S1576 644 1568 663Z", v("dirt"));
  g += at(1526, 688, 1, `<path d="M0 0V-70" stroke="${v("warn")}" stroke-width="4"/><path d="M0-4V-66" stroke="${v("soot")}" stroke-width="4" stroke-dasharray="7 7"/><g transform="translate(0 -70)">${[-38, 38].map((d) => `<g transform="rotate(${d})"><path d="M-17-2.7H17V2.700H-17Z" fill="${v("warn")}"/><path d="M-11-2.7h5v5.400h-5zM6-2.7h5v5.400h-5z" fill="${v("soot")}"/></g>`).join("")}</g><path d="M-10-47H10" stroke="${v("soot")}" stroke-width="3"/>${[-9, 9].map((x) => `<circle cx="${x}" cy="-47" r="6" fill="${v("soot")}"/><circle cx="${x}" cy="-47" r="3.9" fill="${v("lily-d")}"/>`).join("")}`);
  // Foreground
  g += `<g class="near">` + path(S(FRONT) + "V2520H-1440Z", "url(#U-front)");
  g += path(blades(170, -735, 2135, (x, q) => yF(x) + 5 + q() * 3, 6, 12, r), "none", `stroke="${v("front")}" stroke-width="2" stroke-linecap="round"`) + `</g>`;
  // Big cherry tree on the right, leaning over the platform
  g += `<path d="M1634 800C1652 760 1650 716 1634 672C1622 640 1600 610 1566 586C1530 562 1492 548 1452 540L1454 534C1500 540 1542 550 1578 572C1596 582 1608 594 1616 604C1610 566 1588 520 1556 478L1562 474C1598 512 1622 556 1632 600C1640 556 1642 500 1636 446L1643 445C1654 500 1656 556 1652 604C1672 572 1712 544 1762 528L1764 534C1722 554 1688 588 1672 628C1664 668 1672 740 1698 802Z" fill="${v("trunk")}"/><path d="M1666 804C1664 750 1656 700 1654 640C1656 600 1690 568 1764 534C1722 554 1688 588 1672 628C1664 668 1672 740 1698 802Z" fill="${v("trunk-d")}" opacity=".7"/>`;
  g += bloom([[1520, 470, 62, 34], [1592, 428, 66, 40], [1672, 408, 70, 42], [1748, 440, 62, 38], [1800, 492, 50, 32]], 14, r) + bloom([[1466, 512, 46, 26], [1556, 494, 54, 32], [1634, 468, 58, 34], [1716, 494, 56, 34], [1776, 532, 42, 25]], 13, r) + bloom([[1424, 540, 32, 16], [1506, 540, 36, 19], [1594, 528, 38, 20], [1672, 526, 40, 21], [1738, 552, 32, 17]], 11, r);
  g += `<path d="${dots(46, 1390, 1830, (x, q) => 400 + q() * 170, r)}" stroke="${v("blossom-l")}" stroke-width="4" stroke-linecap="round"/>`;
  g += pine(-1330, 760, 1.05, "pine2") + sakura(-1240, 766, 1.25) + sakura(-930, 758, 1, 1, -1) + sakura(-436, 772, 1.5) + sakura(-356, 778, 1.05, 1) + sakura(-20, 790, 0.95, 1, -1) + pine(-640, 762, 1, "pine2") + pine(-596, 766, 0.76, "pine2") + sakura(1938, 776, 1.3, 0, -1) + pine(2040, 776, 1.05, "pine2");
  // Grass and red spider lilies
  g += `<path d="${tufts(22, -1430, -690, (x, q) => yF(x) + 16 + q() * 58, 10, 13, far)}${tufts(46, -690, 470, (x, q) => yF(x) + 16 + q() * 58, 10, 13, r)}${tufts(30, 1170, 2090, (x, q) => yF(x) + 16 + q() * 58, 10, 13, r)}${tufts(16, 470, 1170, (x, q) => yF(x) + 14 + q() * 26, 8, 10, r)}" fill="none" stroke="${v("grass")}" stroke-width="2" stroke-linecap="round" opacity=".75"/>`;
  const L = [[-250, 792], [-232, 800], [-212, 790], [-196, 802], [70, 806], [88, 816], [106, 804], [124, 820], [146, 810], [402, 838], [420, 846], [440, 836], [1230, 842], [1250, 852], [1270, 838], [1292, 848], [1312, 836], [1384, 830], [1404, 822], [1880, 800], [1900, 792]];
  g += `<g class="near">` + L.map(([x, y], i) => `<use href="#U-ly${i % 2}" transform="translate(${x} ${y}) scale(${s2((0.86 + r() * 0.34) * (i % 3 ? 1 : -1))} ${s2(0.86 + r() * 0.34)})"/>`).join("") + `</g>`;
  // Close by the bank lies in shade. Only a page with few cards shows it.
  const near = rng(12), clumps = (list, k, o) => `<path transform="scale(${k})" d="${list.map(([x, y]) => tufts(5, (x - 90) / k, (x + 90) / k, (_, q) => (y + q() * 40) / k, 10, 13, near)).join("")}" fill="none" stroke="${v("grass")}" stroke-width="2" stroke-linecap="round" opacity="${o}"/>`;
  g += clumps([[-1210, 920], [-790, 900], [-420, 950], [-40, 930], [330, 975], [715, 950], [1030, 940], [1330, 960], [1610, 910], [1930, 930]], 1.5, 0.62) + clumps([[-1000, 1060], [-210, 1090], [540, 1110], [1190, 1090], [1800, 1050]], 2.1, 0.36) + clumps([[-640, 1250], [180, 1280], [930, 1270], [1560, 1230]], 2.9, 0.2);
  g += [[-850, 906, 1.4], [-806, 928, 1.6], [-758, 908, 1.3], [-94, 936, 1.5], [-44, 960, 1.7], [4, 938, 1.4], [676, 954, 1.6], [724, 976, 1.8], [1572, 916, 1.6], [1620, 938, 1.7], [1668, 920, 1.4]].map(([x, y, q], i) => `<use href="#U-ly${i % 2}" transform="translate(${x} ${y}) scale(${q})" opacity=".85"/>`).join("");
  // Petals on the wind
  g += `<g fill="${v("blossom-l")}">${Array.from({ length: 14 }, (_, i) => `<g transform="translate(${f(1180 + r() * 560)} ${f(410 + r() * 190)})"><path class="petal" d="M0 0Q4-4 7 0Q4 3 0 0Z" style="animation-duration:${f(11 + r() * 8)}s;animation-delay:-${f((i / 14) * 15)}s"/></g>`).join("")}</g>`;
  // Same drawing, shorter text: no needless spaces and zeros in the path data.
  return g.replace(/ d="([^"]+)"/g, (_, d) => ` d="${d.replace(/ ?([a-zA-Z]) ?/g, "$1").replace(/ -/g, "-").replace(/(^|[^\d.])0\./g, "$1.")}"`);
}

export const css = `
/* On phones the page writes the greeting across the summit; at night the snow steps back so the words stay readable. */
.sc-train .dusk{opacity:0}
@container dev (max-width:759px){.sc-train .dusk{opacity:var(--starsO)}}
.sc-train .glitter{transform:translate(var(--sunx),0);opacity:var(--glitterO)}
.sc-train .lit{opacity:var(--lampO)}
.sc-train .petal{animation:sc-train-petal 14s linear infinite}
.sc-train .g2{opacity:calc(var(--glitterO)*.7)}
.sc-train .boat{animation:sc-train-row 7s ease-in-out infinite alternate}
.sc-train .sg{opacity:0;transition:opacity 1s}
.sc-train .done .sg{opacity:calc(.3 + var(--lampO)*.62)}
.sc-train .sl{opacity:0;transition:opacity .6s}
.sc-train .done .sl{opacity:1}
.sc-train .hl{opacity:.35;transition:opacity 1.2s}
.sc-train .hg,.sc-train .lg,.sc-train .ll{opacity:0;transition:opacity .9s}
.sc-train .ll{fill:#ffc65c}
.sc-train.arrived .hl,.sc-train.arrived .ll{opacity:1}
.sc-train.arrived .hg{opacity:calc(.2 + var(--lampO)*.5)}
.sc-train.arrived .ray{display:none}
.sc-train.arrived .lg{opacity:calc(.35 + var(--lampO)*.45)}
.sc-train .tail{transform-origin:3.5px -1px;animation:sc-train-tail 1.8s ease-in-out infinite alternate}
.sc-train .arm{transform-origin:-3.4px -15.5px;transition:transform .6s}
.sc-train.arrived .arm{transform:rotate(148deg)}
@keyframes sc-train-petal{0%{transform:translate(0,0) rotate(0);opacity:0}8%{opacity:.95}45%{transform:translate(-150px,70px) rotate(200deg)}90%{opacity:.9}100%{transform:translate(-360px,190px) rotate(420deg);opacity:0}}
@keyframes sc-train-row{from{transform:translate(-8px,0) rotate(-1deg)}to{transform:translate(10px,1px) rotate(1deg)}}
@keyframes sc-train-tail{from{transform:rotate(-8deg)}to{transform:rotate(16deg)}}
`;

/** Runs in the browser. Puts n stations on the line and returns how to move the train. */
export function mount(svg, n, kit) {
  const q = (k) => svg.querySelector(`[data-id="${k}"]`), route = kit.way(q("route")), V = (k) => `var(--${k})`;
  for (const k of ["stops", "refl", "spill", "beam", "mover"]) q(k).innerHTML = "";
  const x0 = 230, x1 = 1370, gap = (x1 - x0) / n, stops = Array.from({ length: n + 1 }, (_, i) => kit.lenAtX(route, x0 + gap * i)), WATER = 722;
  q("home").setAttribute("data-stop", n);
  // Stations: the name board stands where the nose of the train stops, the platform lies to its left.
  const w = Math.round(Math.max(40, Math.min(66, gap * 0.41)));
  stops.slice(0, n).forEach((len, i) => {
    const p = kit.pose(route, len), kind = i % 3, roofed = w > 50;
    const shed = kind === 0
      ? `<rect x="${-w + 8}" y="-40" width="32" height="31" fill="${V("timber-d")}"/><rect x="${-w + 13}" y="-35" width="22" height="13" fill="${V("win-dim")}"/><rect class="sl" x="${-w + 13}" y="-35" width="22" height="13" fill="${V("win")}"/><path d="M${-w + 24}-35v13M${-w + 8}-19h32" stroke="${V("beam")}" stroke-width="1.4"/><path d="M${-w + 9}-40V-9M${-w + 39}-40V-9" stroke="${V("beam")}" stroke-width="2.2"/><path d="M${-w + 2}-39L${-w + 9}-53H${-w + 39}L${-w + 47}-39Z" fill="${V("tin")}"/><path d="M${-w + 28}-53H${-w + 39}L${-w + 47}-39H${-w + 32}Z" fill="${V("tin-d")}"/>`
      : kind === 1
        ? `<path d="M${-w + 9}-46V-9M${-w + 37}-46V-9" stroke="${V("beam")}" stroke-width="2.4"/><path d="M${-w + 9}-18H${-w + 37}M${-w + 9}-24H${-w + 37}" stroke="${V("plank-l")}" stroke-width="2.6"/><path d="M${-w + 1}-45L${-w + 23}-56L${-w + 45}-45V-42.5H${-w + 1}Z" fill="${V("roof2")}"/><path d="M${-w + 23}-56L${-w + 45}-45V-42.5H${-w + 23}Z" fill="${V("roof2-d")}"/>`
        : `<path d="M${-w + 10}-9V-17H${-w + 34}V-9M${-w + 8}-17H${-w + 36}" fill="none" stroke="${V("beam")}" stroke-width="2.4"/>`;
    kit.add(`<g ${i ? `data-stop="${i}"` : 'class="done"'} transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) skewY(${p.deg.toFixed(2)})"><circle class="sg" cx="-9" cy="-60" r="44" fill="url(#U-warm)"/>${roofed ? shed : ""}
<rect x="${-w}" y="-9" width="${w + 32}" height="13" fill="${V("plank")}"/><rect x="${-w}" y="-9" width="${w + 32}" height="2.8" fill="${V("plank-l")}"/><path d="${Array.from({ length: Math.floor((w + 28) / 11) }, (_, k) => `M${-w + 8 + k * 11}-6V4`).join("")}" stroke="${V("plank-d")}" stroke-width="1"/>
<path d="M-9-9V-66" stroke="${V("beam")}" stroke-width="2.2"/><path d="M-9-66H-3" stroke="${V("beam")}" stroke-width="1.6"/><path d="M-14-60L-12-67H-6L-4-60Z" fill="${V("beam")}"/><path d="M-13-60H-5L-6.5-54.5H-11.5Z" fill="${V("win-dim")}"/><path class="sl" d="M-13-60H-5L-6.5-54.5H-11.5Z" fill="#ffd873"/>
<path d="M8-9V-24M26-9V-24" stroke="${V("beam")}" stroke-width="1.8"/><rect x="3" y="-38" width="28" height="16" rx="1.2" fill="${V("board")}"/><rect x="3" y="-27" width="28" height="3.6" fill="${V("stripe")}"/><path d="M11-34H23M8-30H12.500M21.500-30H26" stroke="${V("soot")}" stroke-width="1.7"/></g>`, q("stops"));
  });
  // The train: two cars joined at their flat ends, rounded cabs outside.
  const wins = [-41, -30, -19, -8, 3, 14, 25], box = (x, y, a, b) => `M${x} ${y}h${a}v${b}h${-a}Z`;
  const car = (front, heads) => `<ellipse cy="2" rx="60" ry="4" fill="#000" opacity=".22"/><path d="M-61-32H-56V-12H-61Z" fill="${V("under")}"/><path d="M-50-10H50V-6H-50ZM-20-8H-3V-3H-20ZM4-8H17V-3.5H4Z" fill="${V("under")}"/>
<path d="M-49-7.5H-23V-4H-49ZM23-7.5H49V-4H23Z" fill="${V("under-d")}"/>${[-43, -29, 29, 43].map((x) => `<g class="whl" data-x="${x}"><circle r="4.7" fill="#2a2733"/><circle r="2.4" fill="#8d8a99"/><path d="M0-3.6V3.600" stroke="#2a2733" stroke-width="1.2"/></g>`).join("")}
<path d="M-54-39.5Q-53-46-46-46H36Q47-46 52-38.5Z" fill="${V("top")}"/><path d="M-52-43Q-50-46-46-46H36Q42-46 46-43.5Z" fill="${V("top-l")}"/><path d="M-38-50H-22V-45.5H-38ZM-10-49H12V-45.5H-10ZM22-49.5H31V-45.5H22Z" fill="${V("top-d")}"/>
<path d="M-57-12V-36Q-57-40.5-52-40.5H40Q51.500-40.5 55-31L57.800-14Q58.300-9.5 54.5-9.5H-55Q-57-9.5-57-12Z" fill="${V("verm")}"/><path d="M-57-22V-36Q-57-40.5-52-40.5H40Q51.500-40.5 55-31L56.500-22Z" fill="${V("cream")}"/><path d="M-57-13.5H57.800Q58.300-9.5 54.5-9.5H-55Q-57-9.5-57-13.5Z" fill="${V("verm-d")}"/><path d="M-57-18.2H57.200" stroke="${V("cream")}" stroke-width="1.5"/><path d="M44-40.5Q52-39.5 55-31L57.800-14Q58.300-9.5 54.5-9.5H50Q54-24 44-40.5Z" fill="${V("shadow")}" opacity=".16"/>
<path d="M-54-37.5H-45.5V-10H-54ZM35.500-37.5H44V-10H35.500Z" fill="${V("shadow")}" opacity=".1"/><path d="${wins.map((x) => box(x, -36, 9, 11)).join("")}${box(-52.5, -35.5, 5.5, 9)}${box(37, -35.5, 5.5, 9)}M47-36H49.500Q52.500-33.5 53.8-27H47Z" fill="${V("win")}"/>
<path d="${heads.map(([k, s]) => { const x = wins[k] + 4.5; return `M${x - 3.4 * s}-25Q${x - 3.4 * s}-29 ${x}-29T${x + 3.4 * s}-25ZM${x - 2.2 * s} ${-25 - 5.6 * s}a${2.2 * s} ${2.4 * s} 0 1 0 ${4.4 * s} 0a${2.2 * s} ${2.4 * s} 0 1 0 ${-4.4 * s} 0Z`; }).join("")}" fill="${V("pax")}" opacity=".8"/>
<circle cx="52" cy="-37.5" r="2.3" fill="${front ? "#fff2c2" : V("top-d")}"/><circle cx="56" cy="-16.5" r="1.7" fill="${front ? "#fff2c2" : "#ff5a3c"}"/>`;
  const halo = `<ellipse cy="-24" rx="96" ry="52" fill="url(#U-warm)" style="opacity:calc(var(--beamO)*.36)"/>`;
  const cars = [kit.add(`<g>${halo}${car(true, [[1, 1], [2, 0.86], [5, 1]])}</g>`, q("mover")), kit.add(`<g>${halo}<g transform="scale(-1 1)">${car(false, [[0, 1], [3, 1], [6, 0.9]])}</g></g>`, q("mover"))];
  const beam = kit.add(`<g><polygon class="ray" points="54,-39 236,-62 236,10 54,-34" fill="url(#U-beam)" style="opacity:var(--beamO)"/></g>`, q("beam"));
  const spill = [0, 1].map(() => kit.add(`<g><ellipse cx="4" cy="14" rx="84" ry="30" fill="url(#U-warm)" opacity=".7"/><path d="${wins.map((x) => `M${x * 1.06 - 0.8} 7h10L${x * 1.26 + 12} 36h-13Z`).join("")}" fill="url(#U-spill)" opacity=".5"/></g>`, q("spill")));
  const bar = (x, y, a, h) => `M${x} ${y}h${a}q2 ${h / 2} 0 ${h}h${-a}q-2 ${-h / 2} 0 ${-h}Z`;
  const refl = [0, 1].map(() => kit.add(`<g><path d="${bar(-55, -14, 110, 4.6)}${bar(-58, -21, 113, 5.4)}" fill="${V("verm")}"/><path d="${bar(-54, -27, 111, 4.8)}${bar(-57, -34, 111, 5.6)}${bar(-52, -40, 106, 4.4)}" fill="${V("cream")}"/><path d="${bar(-50, -46, 96, 4)}" fill="${V("top")}"/><path d="${wins.map((x, i) => box(x + (i % 2), -27, 8, 4.8) + box(x - 1, -34, 9, 5.6) + box(x + 1, -40, 8, 4.4) + box(x, -53, 7, 11) + box(x + 1, -64, 5, 8)).join("")}" fill="${V("win")}"/></g>`, q("refl")));
  const wheels = cars.map((c) => [...c.querySelectorAll(".whl")]);
  return {
    stops,
    place(len) {
      cars.forEach((c, k) => {
        const mid = len - 58 - k * 121, a = route.at(mid - 36), b = route.at(mid + 36);
        const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, deg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI, t = `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${deg.toFixed(2)})`;
        c.setAttribute("transform", t); if (!k) beam.setAttribute("transform", t);
        spill[k].setAttribute("transform", t);
        refl[k].setAttribute("transform", `translate(${x.toFixed(2)} ${(WATER + (WATER - y) * 0.56).toFixed(2)}) rotate(${(-deg).toFixed(2)}) scale(1 -.62)`);
        wheels[k].forEach((e) => e.setAttribute("transform", `translate(${e.dataset.x} -4.7) rotate(${(((k ? -1 : 1) * len / 4.7) * 57.3).toFixed(1)})`));
      });
    },
    point: route.at,
  };
}
