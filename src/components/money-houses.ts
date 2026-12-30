import type { Mark, Tone } from "@/lib/planner/types";
import { at, f, lerp, line, path, v } from "@/scene/draw.mjs";

/** A place where a branch ends: where its house stands, and how large it is. */
export type House = { x: number; y: number; size: number; icon: Mark; tile: Tone };

// Everything stands on its own foot at 0,0. The light comes from the right.
const box = (x0: number, y0: number, x1: number, y1: number) => `M${x0} ${y0}H${x1}V${y1}H${x0}Z`;
const shade = (r: number, o = 0.17) => `<ellipse cx="-4" cy="1" rx="${r}" ry="${f(r * 0.2)}" fill="${v("shadow")}" opacity="${o}"/>`;
/** Walls, a shade darker where the light doesn't come from. */
const walls = (l: number, top: number, r: number, dark = l + (r - l) * 0.34) => path(box(l, top, r, 1), v("wall")) + path(box(l, top, f(dark), 1), v("wall-d"));
const panes = (list: [number, number][], w = 8, h = 8) => path(list.map(([x, y]) => box(x, y, x + w, y + h)).join(""), v("win"), `stroke="${v("wall-l")}" stroke-width="1.3"`);
const door = (x: number, h = 14, w = 7) => path(`M${x - w / 2} 1V${-h + 2}Q${x} ${-h - 1.5} ${x + w / 2} ${-h + 2}V1Z`, v("door"));
/** A striped awning with a scalloped edge. */
const awning = (l: number, r: number, y: number, c: string, high = 13) => {
  const n = Math.round((r - l) / 8), w = (r - l) / n, at = (i: number, slant: number) => f(lerp(l + slant, r - slant, i / n));
  return path(`M${l + 5} ${y - high}H${r - 5}L${r} ${y}H${l}Z`, v(c)) + path(Array.from({ length: n >> 1 }, (_, i) => `M${at(2 * i + 1, 5)} ${y - high}H${at(2 * i + 2, 5)}L${at(2 * i + 2, 0)} ${y}H${at(2 * i + 1, 0)}Z`).join(""), v("cream"))
    + [0, 1].map((k) => path(Array.from({ length: Math.ceil((n - k) / 2) }, (_, i) => `M${f(l + (2 * i + k) * w)} ${y}a${f(w / 2)} ${f(w / 2)} 0 0 0 ${f(w)} 0Z`).join(""), v(k ? "cream" : c))).join("");
};
const roof = (l: number, r: number, low: number, high: number, slant: number, c: string) => path(`M${l} ${low}L${l + slant} ${high}H${r - slant}L${r} ${low}Z`, v(c), `stroke="${v(c)}" stroke-width="2.4" stroke-linejoin="round"`) + path(`M${l} ${low}L${l + slant} ${high}H${f(lerp(l, r, 0.44))}L${f(lerp(l, r, 0.32))} ${low}Z`, v(`${c}-d`)) + line(`M${f(lerp(l, r, 0.4))} ${f(lerp(low, high, 0.34))}H${r - slant * 0.4}M${f(lerp(l, r, 0.44))} ${f(lerp(low, high, 0.68))}H${r - slant * 0.72}`, v(`${c}-l`), 1.3, 'opacity=".7"');
const fence = (l: number, r: number) => line(Array.from({ length: Math.round((r - l) / 6) + 1 }, (_, i) => `M${l + i * 6} 1V-6`).join("") + `M${l - 2}-3.5H${r + 2}`, v("cream"), 1.9);
const flag = (x: number, y: number, c: string) => line(`M${x} ${y}V${y - 11}`, v("wood"), 1.4) + path(`M${x} ${y - 11}l10 3-10 3.5Z`, v(c));

/** Warm light around a house at night. It has to be in the defs of a drawing. */
export const LAMP = `<radialGradient id="U-warm"><stop offset="0" stop-color="#ffd98a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>`;
/** What stands where a branch ends. Its roof has the colour of the place. */
const BUILDINGS = {
  home: (c: string) => shade(33) + path(box(10, -51, 17, -30), v("stone")) + walls(-22, -22, 22) + roof(-30, 30, -20, -42, 13, c) + door(0) + panes([[9, -15], [-18, -15]]) + fence(-39, -30) + fence(30, 39),
  market: (c: string) => {
    const stall = (x: number, w: number) => line(`M${x} 0V-26M${x + w} 0V-26`, v("wood"), 2.6) + path(box(x, -12, x + w, 1), v("wood")) + path(box(x, -12, x + w, -9), v("cream")) + awning(x - 5, x + w + 5, -24, c);
    return shade(44) + stall(-37, 30) + stall(5, 30) + [["red", -30], ["orange", -22.5], ["leaf", -15]].map(([k, x]) => `<circle cx="${x}" cy="-14.5" r="3.2" fill="${v(String(k))}"/>`).join("") + path("M10-12.5q4-7 8 0ZM20-12.5q4-7 8 0Z", v("field2"));
  },
  station: (c: string) => shade(44) + path(box(-41, -3, 43, 2), v("stone")) + at(0, -3, 1, walls(-26, -23, 25) + roof(-36, 36, -21, -35, 12, c) + path("M-8-31L0-47L8-31Z", v("wall")) + path("M-11-33L0-52L11-33H7L0-45L-7-33Z", v(c)) + `<circle cy="-34.5" r="4.6" fill="${v("cream")}"/>` + line("M0-37.5V-34.5H2.300", v("door"), 1.2) + door(0, 15, 8) + panes([[10, -16], [-21, -16]], 8, 9)),
  fair: (c: string) => {
    const spot = (deg: number) => { const q = (deg * Math.PI) / 180; return [f(Math.cos(q) * 21), f(Math.sin(q) * 21)]; };
    return shade(40) + line("M-6-28L-18 1M-6-28L6 1", v("stone"), 2.6) + at(-6, -28, 1, `<g class="wheel"><circle r="21" fill="none" stroke="${v(c)}" stroke-width="2.6"/>${line([0, 45, 90, 135].map((a) => `M${spot(a).join(" ")}L${spot(a + 180).join(" ")}`).join(""), v("cream"), 1.2)}${Array.from({ length: 8 }, (_, i) => `<circle cx="${spot(i * 45)[0]}" cy="${spot(i * 45)[1]}" r="3.7" fill="${v(["field2", "blue", c, "teal"][i % 4])}"/>`).join("")}</g><circle r="3" fill="${v("cream")}"/>`)
      + path(box(18, -14, 40, 1), v("cream")) + path("M13-13L29-28L45-13Z", v(c)) + path("M29-28L23-13H29ZM29-28L35-13H41Z", v("cream")) + flag(29, -27, "orange");
  },
  mast: (c: string) => shade(30) + line("M-9 0L-5-46H-3L1 0M-7.5-14H-.5M-6.5-28H-1.5M-8-7L-1-14M-.5-14L-6.5-28", v("stone"), 2) + `<circle cx="-4" cy="-49" r="3" fill="${v("red")}"/>` + line("M-12-55a11 11 0 0 1 16 0M-17-60a18 18 0 0 1 26 0", v("cream"), 2) + walls(8, -13, 32) + roof(3, 37, -12, -24, 7, c) + door(20, 10, 6),
  school: (c: string) => shade(46) + walls(-36, -22, 36, -14) + roof(-42, 42, -20, -34, 11, c) + path(box(-9, -47, 9, -22), v("wall")) + path(box(-9, -47, -3, -22), v("wall-d")) + path("M-13-46L0-60L13-46Z", v(c)) + flag(0, -59, "orange") + `<circle cy="-37" r="4.8" fill="${v("cream")}"/>` + line("M0-40V-37H2.400", v("door"), 1.2) + door(0, 15, 9) + panes([[-31, -15], [-20, -15], [13, -15], [24, -15]], 7, 9),
  clinic: (c: string) => shade(36) + walls(-26, -36, 26) + path(box(-29, -41, 29, -36), v(c)) + path(box(-29, -41, -11, -36), v(`${c}-d`)) + `<circle cy="-26" r="7.6" fill="${v("cream")}"/>` + path("M-1.8-31H1.800V-27.8H5V-24.2H1.800V-21H-1.8V-24.2H-5V-27.8H-1.8Z", v("red")) + path(box(-6, -14, 6, 1), v("win")) + line("M0-14V1M-6.5-14.5H6.500", v("wall-l"), 1.6) + panes([[-21, -31], [13, -31], [-21, -15], [13, -15]]),
  shop: (c: string) => shade(34) + walls(-24, -40, 24) + path(box(-27, -45, 27, -40), v(c)) + path(box(-27, -45, -9, -40), v(`${c}-d`)) + panes([[-18, -37], [-4, -37], [10, -37]], 8, 7) + awning(-29, 29, -17, c, 10) + path(box(-20, -14, 3, -2), v("win")) + door(13, 13, 9) + path("M-17-2v-5h5v5ZM-8-2v-7h6v7Z", v(`${c}-l`)),
  bank: (c: string) => shade(38) + path(box(-34, -3, 34, 1), v("stone")) + path(box(-30, -6, 30, -3), v("stone-l")) + path(box(-26, -28, 26, -6), v("wall-d")) + path(box(-4, -19, 4, -6), v("door")) + path([-25, -14, 8, 19].map((x) => box(x, -28, x + 6, -6)).join(""), v("wall")) + path(box(-30, -32, 30, -28), v("wall-l")) + path("M-34-32L0-48L34-32Z", v(c)) + path("M-34-32L0-48L-8-32Z", v(`${c}-d`)) + `<circle cy="-37.5" r="4" fill="${v("field2")}"/>`,
  barn: (c: string) => shade(42) + path(`${box(21, -36, 33, 1)}M21-36a6 6.5 0 0 1 12 0Z`, v("stone")) + path(box(21, -36, 25, 1), v("stone-d")) + path("M-28 1V-21L-20-35L-4-43L12-35L20-21V1Z", v(c)) + path("M-28 1V-21L-20-35L-12-39V1Z", v(`${c}-d`)) + line("M-31-19L-22-36L-4-45L14-36L23-19", v("cream"), 3) + path(box(-13, -17, 5, 1), v("cream")) + line("M-12-16L4 0M4-16L-12 0", v(c), 1.8) + `<circle cx="-4" cy="-28" r="4" fill="${v("win")}"/>` + fence(37, 49),
  village: (c: string) => at(-17, -5, 0.8, walls(-20, -22, 20) + roof(-28, 28, -20, -40, 12, c) + door(3) + panes([[-16, -15]])) + at(16, 0, 0.86, shade(30) + walls(-20, -22, 20) + roof(-28, 28, -20, -40, 12, c) + door(-4) + panes([[7, -15]])),
};
const BUILT: Record<string, Mark[]> = {
  home: ["house", "bed", "key-round", "washing-machine", "wrench"], market: ["shopping-basket", "utensils", "coffee", "cake"], station: ["bus", "bike", "fuel", "plane", "footprints"], fair: ["clapperboard", "music", "video", "smile", "sun"],
  mast: ["wifi", "phone", "zap", "globe", "hard-drive"], school: ["book-open", "graduation-cap", "code-xml", "あ", "briefcase", "glasses"], clinic: ["heart", "pill", "dumbbell"], shop: ["gift", "shirt", "scissors"], bank: ["piggy-bank", "wallet", "banknote"], barn: ["sprout", "paw-print", "droplets"],
};
export const building = ({ x, y, size, icon, tile }: House) => { const kind = Object.keys(BUILT).find((k) => BUILT[k].includes(icon)) ?? "village"; return at(x, y, size, `<circle cy="-12" r="62" fill="url(#U-warm)" style="opacity:calc(var(--lampO)*.34)"/>${BUILDINGS[kind as keyof typeof BUILDINGS](tile)}`); };

export const palm = (x: number, y: number, s: number) => at(x, y, s, shade(16) + path("M-3 1C-1-18 3-31 8-43L12-42C8-29 5-14 3 1Z", v("wood")) + path("M10-43Q-6-58-24-40Q-6-48 10-43ZM10-43Q0-34-10-22Q2-30 10-43Z", v("leaf2")) + path("M10-43Q26-58 42-38Q26-47 10-43ZM10-43Q22-34 28-20Q14-30 10-43ZM10-43Q8-60-8-62Q6-54 10-43ZM10-43Q14-60 30-60Q16-54 10-43Z", v("leaf")));
export const sheep = (x: number, y: number, s: number) => at(x, y, s, line("M-4 0V-4M4 0V-4", v("door"), 1.8) + `<ellipse cy="-7" rx="8" ry="5.4" fill="${v("cream")}"/><ellipse cx="8.5" cy="-9" rx="3" ry="2.6" fill="${v("door")}"/>`);
/** The day of the month is on its sail. Without water it lies on its side. */
export const boat = (x: number, y: number, s: number, day = "", aground = false) => at(x, y, s, `<g class="boat"${aground ? ' transform="rotate(-14)"' : ""}>${aground ? "" : line("M-25 11H27", v("foam"), 2, 'opacity=".55"')}${path("M-19-1H23L15 9H-13Z", v("hull"))}${path("M-19-1H23L21 2H-17Z", v("cream"))}${line("M0-1V-46", v("wood"), 2.2)}${path("M2.500-44Q30-34 28-5H2.500Z", v("sail"))}${path("M-2.5-38Q-15-22-17-5H-2.5Z", v("sail-d"))}${day && `<text x="14.5" y="-13" text-anchor="middle">${day}</text>`}</g>`);
