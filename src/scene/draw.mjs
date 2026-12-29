// Drawing helpers shared by the three scenes. Everything is plain SVG text; colours are CSS variables.

export const rng = (seed) => {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export const f = (n) => +n.toFixed(1);
export const lerp = (a, b, t) => a + (b - a) * t;
export const v = (name) => `var(--${name})`;

/** Straight-edged shape through points. */
export const P = (pts, close = true) => "M" + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join("L") + (close ? "Z" : "");

/** Smooth curve through points. */
export const S = (pts, close = false, k = 1 / 6) => {
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i - 1] || pts[i], b = pts[i], c = pts[i + 1], e = pts[i + 2] || c;
    d += `C${f(b[0] + (c[0] - a[0]) * k)} ${f(b[1] + (c[1] - a[1]) * k)} ${f(c[0] - (e[0] - b[0]) * k)} ${f(c[1] - (e[1] - b[1]) * k)} ${f(c[0])} ${f(c[1])}`;
  }
  return d + (close ? "Z" : "");
};

/** Breaks a line into short pieces and roughens it, so rock doesn't look ruled. */
export const jag = (pts, amp, step, r) => {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], len = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.round(len / step));
    const nx = -(y2 - y1) / (len || 1), ny = (x2 - x1) / (len || 1);
    for (let k = 0; k < n; k++) {
      const t = k / n, o = k ? (r() - 0.5) * 2 * amp : 0;
      out.push([lerp(x1, x2, t) + nx * o, lerp(y1, y2, t) + ny * o]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
};

/** Height on a poly-line at x. */
export const yAt = (pts, x) => {
  for (let i = 0; i < pts.length - 1; i++) if (x >= pts[i][0] && x <= pts[i + 1][0]) return lerp(pts[i][1], pts[i + 1][1], (x - pts[i][0]) / (pts[i + 1][0] - pts[i][0] || 1));
  return x < pts[0][0] ? pts[0][1] : pts[pts.length - 1][1];
};

export const path = (d, fill, more = "") => `<path d="${d}" fill="${fill}"${more ? " " + more : ""}/>`;
export const line = (d, stroke, w, more = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${more ? " " + more : ""}/>`;
export const at = (x, y, s, inner, more = "") => `<g transform="translate(${f(x)} ${f(y)})${s === 1 ? "" : ` scale(${+s.toFixed(3)})`}"${more ? " " + more : ""}>${inner}</g>`;

// ---------- Plants ----------
/** Round, leafy tree. Origin at the foot of the trunk, about 70 tall. */
export const roundTree = (x, y, s, r, c = "leaf") => {
  const w = 1 + (r() - 0.5) * 0.24;
  return at(x, y, s, `<path d="M-3 0L-2.2-24L2.2-24L3 0Z" fill="${v("trunk")}"/><path d="M0-20L9-32M0-24L-8-34" stroke="${v("trunk")}" stroke-width="2.4" stroke-linecap="round"/>
<path d="M-${f(23 * w)}-34C-${f(29 * w)}-46-${f(20 * w)}-58-9-58C-6-70 12-72 16-61C27-60 31-46 24-37C20-28 8-26 1-29C-8-24-20-26-${f(23 * w)}-34Z" fill="${v(c)}"/>
<path d="M-${f(23 * w)}-34C-${f(29 * w)}-46-${f(20 * w)}-58-9-58C-6-69 8-71 14-64C4-64-2-58-3-52C-12-53-18-46-17-38C-19-35-21-33-${f(23 * w)}-34Z" fill="${v(c + "-l")}" opacity=".85"/>
<path d="M24-37C20-28 8-26 1-29C10-30 17-34 20-41C24-43 26-41 24-37Z" fill="${v(c + "-d")}" opacity=".7"/>`);
};
/** Low bush. */
export const bush = (x, y, s, c = "leaf") => at(x, y, s, `<path d="M-26 0C-32-10-22-20-13-17C-9-28 9-28 12-18C24-21 32-8 26 0Z" fill="${v(c)}"/><path d="M-26 0C-32-10-22-20-13-17C-10-25 2-27 8-23C-2-20-6-14-5-9C-14-11-20-6-20 0Z" fill="${v(c + "-l")}" opacity=".7"/>`);
/** Pine, 3 tiers, about 92 tall. */
export const pine = (x, y, s, c = "pine") => at(x, y, s, `<rect x="-3" y="-14" width="6" height="14" fill="${v("trunk")}"/>
<path d="M0-92L16-62H9L23-38H13L29-12H-29L-13-38H-23L-9-62H-16Z" fill="${v(c)}" stroke="${v(c)}" stroke-width="3" stroke-linejoin="round"/>
<path d="M0-92L16-62H9L23-38H13L29-12H2L4-38H0L3-62H-1Z" fill="${v(c + "-d")}" opacity=".62"/>`);
/** Puffy blossom tree. */
export const blossom = (x, y, s, r) => {
  const blobs = [[-26, -50, 19], [-6, -64, 22], [18, -58, 20], [32, -44, 15], [6, -46, 20], [-14, -40, 15]];
  let g = `<path d="M-4 0C-3-14-4-22-1-34M-1-24C6-32 12-36 18-46M-2-20C-9-28-14-34-22-42" stroke="${v("trunk")}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  g += blobs.map(([a, b, q]) => `<circle cx="${a}" cy="${b}" r="${q}" fill="${v("blossom")}"/>`).join("");
  g += blobs.slice(0, 4).map(([a, b, q]) => `<circle cx="${a - q * 0.24}" cy="${b - q * 0.28}" r="${f(q * 0.68)}" fill="${v("blossom-l")}"/>`).join("");
  g += `<path d="M44-36C36-28 24-30 18-32C4-24-14-26-26-34C-14-20 6-18 18-22C30-20 42-26 44-36Z" fill="${v("blossom-d")}" opacity=".65"/>`;
  for (let i = 0; i < 9; i++) g += `<circle cx="${f(-34 + r() * 74)}" cy="${f(-78 + r() * 48)}" r="${f(1.2 + r() * 1.3)}" fill="${v("blossom-l")}"/>`;
  return at(x, y, s, g);
};
/** A tuft of grass. */
export const tuft = (x, y, s, c, r) => {
  let d = ""; const n = 3 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 5, h = 12 + r() * 14, b = a * 1.7 + (r() - 0.5) * 6; d += `M${f(a)} 0Q${f(a)} ${f(-h * 0.6)} ${f(b)} ${f(-h)}`; }
  return `<path transform="translate(${f(x)} ${f(y)}) scale(${f(s)})" d="${d}" fill="none" stroke="${v(c)}" stroke-width="2.2" stroke-linecap="round"/>`;
};

// ---------- Sky ----------
export const puff = "M-70 0C-88-1-90-24-70-27C-70-47-42-54-32-40C-22-66 20-66 27-39C38-52 62-44 60-27C82-27 86-1 68 0Z";
export const cloud = (x, y, s, o, cls = "") => `<g class="cloud ${cls}"><g transform="translate(${x} ${y}) scale(${s})" opacity="${o}"><path d="${puff}" fill="${v("cloud")}"/><path d="M-70 0C-86-1-89-20-74-25C-66-12-30-12-10-14C20-16 52-10 72-22C80-14 78-1 68 0Z" fill="${v("cloud-d")}" opacity=".55"/></g></g>`;
/** Flat strip of mist. */
export const mist = (x, y, w, h, o, cls = "") => `<g class="mist ${cls}"><ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="${h / 2}" fill="url(#U-mist)" opacity="${o}"/></g>`;
export const stars = (n, x0, x1, y0, y1, r) => {
  let g = "";
  for (let i = 0; i < n; i++) { const s = r(); g += `<circle${s > 0.8 ? ` class="tw" style="animation-delay:-${f(r() * 6)}s"` : ""} cx="${f(lerp(x0, x1, r()))}" cy="${f(y0 + (y1 - y0) * r() ** 1.35)}" r="${f(s > 0.93 ? 2.2 : 0.7 + s * 0.9)}" opacity="${f(0.45 + r() * 0.55)}"/>`; }
  return `<g class="stars" fill="#fff">${g}</g>`;
};

// ---------- Colour: one set of day colours, re-lit for four times of day ----------
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), gam = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
export const lab = (h) => {
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
export const hex = ([L, a, b]) => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return "#" + [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((c) => Math.round(Math.min(1, Math.max(0, gam(Math.max(0, c)))) * 255).toString(16).padStart(2, "0")).join("");
};
const mixL = (a, b, t) => a.map((x, i) => lerp(x, b[i], t));
export const mix = (a, b, t) => hex(mixL(lab(a), lab(b), t));

/** One colour as it looks at time T, `depth` 0 (near) to 1 (far, lost in haze). `keep` 0..1 holds on to the day colour (for the traveller, flags, signs). */
export const relight = (base, depth, T, keep = 0) => {
  let c = lab(base);
  c = [c[0] * T.exp + (T.lift || 0), c[1] * T.sat, c[2] * T.sat];
  c = mixL(c, lab(T.amb), T.ambAmt);
  c = mixL(c, lab(T.haze), Math.min(1, depth * T.hazeAmt));
  c = mixL(c, lab(base), keep);
  return { base: hex(c), lit: hex(mixL(c, lab(T.light), T.litAmt * (1 - depth * 0.5))), dark: hex(mixL(c, lab(T.shade), T.shadeAmt * (1 - depth * 0.45))) };
};
/** Turns a table of materials into CSS variables for one time of day. */
export const palette = (materials, T, extra = {}) => {
  const out = {};
  for (const [k, [base, depth, keep]] of Object.entries(materials)) { const c = relight(base, depth, T, keep); out[k] = c.base; out[k + "-l"] = c.lit; out[k + "-d"] = c.dark; }
  return { ...out, ...T.vars, ...extra };
};
