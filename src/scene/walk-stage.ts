import { ROUND, STOPS } from "@/lib/planner/walk";

import { lerp } from "./draw.mjs";
import * as island from "./island.mjs";
import { ease, put } from "./kit";
import { Sky } from "./sky";

/** What the map shows. `km`: how far someone went in all. `stop`: one they look at. `whole`: all of the island, or only the part around them. null: whatever fits the layout. */
export type Walk = { km: number; stop: number | null; whole: boolean | null };
/** The point of the drawing in the middle of the free room, and how many px a unit is. */
type Cam = { x: number; y: number; k: number };
/** The part of the picture that no card and no words cover, as its size and four margins. `words`: where the words end. `top`: how far up a sign may stand. `card`: where the card beside them ends. `near`: how close to look at the part around someone. `from`: from which scale on the whole island is large enough to enjoy. */
type Room = { w: number; h: number; l: number; t: number; r: number; b: number; words: number; top: number; card: number; near: number; from: number };

/** Puts the island into `box`. */
export function drawIsland(box: HTMLElement) {
  const { svg, kit } = put(box, "island", island.art()), way = island.mount(svg, kit), { ends, length } = way;
  /** The way between two stops is drawn longer or shorter than it is, so every leg is shared out by itself. */
  const lengthAt = (km: number) => { const rounds = Math.floor(km / ROUND), at = km - rounds * ROUND, i = STOPS.findLastIndex((s) => s.km <= at), a = STOPS[i].km, b = STOPS[i + 1]?.km ?? ROUND; return rounds * length + lerp(ends[i], ends[i + 1], (at - a) / (b - a)); };
  return { svg, way, lengthAt };
}
/** On screen the hiker is about 46 px high on the whole island, and larger from close by. */
const sizeAt = (k: number) => Math.max(1.55, 0.98 / k);
const viewBox = (x: number, y: number, k: number, w: number, h: number) => [x, y, w / k, h / k];

/** The island behind the page Walk: moves the hiker, draws the way behind, and looks where someone wants to look. */
export class WalkStage {
  private readonly svg: SVGSVGElement;
  private readonly way: ReturnType<typeof drawIsland>["way"];
  private readonly lengthAt: (km: number) => number;
  private readonly sky: Sky;
  private readonly watch: ResizeObserver;
  private readonly still = matchMedia("(prefers-reduced-motion: reduce)");
  private walk: Walk | null = null;
  /** How far along the way the hiker is, all rounds together. */
  private at = 0;
  private cam: Cam | null = null;
  private view = [0, 0, 1, 1];
  /** How wide each sign is. */
  private wide: number[] = [];
  /** Where the button lies on the picture. */
  private button: number[][] = [];
  private room: Room = { w: 1, h: 1, l: 0, t: 0, r: 0, b: 0, words: 0, top: 0, card: 0, near: 1, from: 0 };
  private run = 0;

  constructor(private readonly app: HTMLElement, private readonly pic: HTMLElement, private readonly signs: HTMLElement, art: HTMLElement) {
    ({ svg: this.svg, way: this.way, lengthAt: this.lengthAt } = drawIsland(art));
    this.sky = new Sky(app, pic, this.svg);
    this.watch = new ResizeObserver(() => this.refresh());
    this.watch.observe(pic);
    document.fonts?.ready.then(() => this.refresh());
  }
  destroy() {
    this.watch.disconnect();
    this.run++;
    delete this.app.dataset.view;
  }

  update(walk: Walk) {
    const first = !this.walk, to = this.lengthAt(walk.km);
    this.walk = walk;
    this.measure();
    if (first || this.still.matches || document.hidden) { this.run++; this.at = to; this.cam = this.aim(); this.show(); } else this.go(to);
  }
  refresh() {
    if (!this.walk || !this.pic.clientWidth) return;
    this.measure();
    this.cam = this.aim();
    this.show();
  }

  /** Puts the signs in their places again, when someone points at another stop. */
  point() {
    if (!this.cam) return;
    this.wide = [...this.signs.children].map((e) => (e as HTMLElement).offsetWidth);
    this.placeSigns(this.view, this.cam.k);
  }
  private measure() {
    const p = this.pic.getBoundingClientRect();
    this.room = this.free();
    this.pic.style.setProperty("--words", `${this.room.words}px`);
    this.button = [...this.app.querySelectorAll(".w-look")].map((e) => e.getBoundingClientRect()).filter((q) => q.width).map((q) => [q.left - p.left, q.top - p.top, q.right - p.left, q.bottom - p.top]);
    this.sky.measure();
    this.wide = [...this.signs.children].map((e) => (e as HTMLElement).offsetWidth);
  }

  /** The hiker walks to `to` while the view turns to where it has to be. */
  private go(to: number) {
    const id = ++this.run, from = this.at, start = this.cam ?? this.aim(), far = Math.abs(to - from), t0 = performance.now(), ms = far < 0.5 ? 750 : Math.min(900 + far * 3, 3600);
    const step = (now: number) => {
      if (id !== this.run) return;
      const t = Math.min((now - t0) / ms, 1), c = ease(Math.min((now - t0) / 750, 1));
      this.at = lerp(from, to, ease(t));
      const aim = this.aim();
      this.cam = { x: lerp(start.x, aim.x, c), y: lerp(start.y, aim.y, c), k: start.k * (aim.k / start.k) ** c };
      this.show(t < 1 && far >= 0.5, t < 1);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  private free(): Room {
    const { pic, app } = this, { clientWidth: w, clientHeight: h } = pic, layout = app.dataset.layout, small = app.clientWidth < 760, el = (sel: string) => app.querySelector<HTMLElement>(sel), card = el(".panel"), sub = el(".hello .sub");
    const top = pic.offsetTop, words = sub ? sub.offsetTop + sub.offsetHeight + sub.closest<HTMLElement>(".top")!.offsetTop - top : 0;
    if (layout === "around" && !small) { const side = card ? card.offsetLeft + card.offsetWidth : 0; return { w, h, l: side + 24, t: words - 6, r: 24, b: 24, words, top: 8, card: side, near: 1, from: 0.32 }; }
    if (layout === "route" && !small) return { w, h, l: 14, t: words + 10, r: 14, b: 14, words, top: 8, card: 0, near: 0.72, from: 0.32 };
    // On top the words stand on the left, so the island lies to the right of them.
    return { w, h, l: small ? 12 : w * 0.27, t: small ? words + 4 : 86, r: 12, b: Math.max(12, h + top - (card?.offsetTop ?? h) + 10), words, top: small ? words + 6 : 8, card: 0, near: small ? 0.86 : 0.8, from: small ? 1 : 0.25 };
  }
  /** How large the island gets when all of it is in view. */
  private get fit() { const { w, h, l, t, r, b } = this.room, { ISLAND } = island; return Math.min((w - l - r) / ISLAND.w, (h - t - b) / ISLAND.h); }
  private get all() { const { stop, whole } = this.walk!; return stop === null && (whole ?? this.fit >= this.room.from); }
  private aim(): Cam {
    const { stop } = this.walk!, { ISLAND, SPOTS } = island, { near } = this.room;
    if (this.all) return { x: ISLAND.x + ISLAND.w / 2, y: ISLAND.y + ISLAND.h / 2, k: this.fit };
    const p = stop === null ? this.way.point(this.at) : { x: SPOTS[stop][0], y: SPOTS[stop][1] };
    return { x: p.x, y: p.y - 34, k: near };
  }
  /** A sign stands above its flag, a little to the side when that keeps it off the hiker, the words, the buttons and other signs, or else below. The next stop's sign stays in view even when its flag is not. The last stop's is left out rather than away from its flag. */
  private placeSigns(vb: number[], k: number) {
    const { w, h, b, top: high, card } = this.room, me = this.way.point(this.at), big = sizeAt(k) * k, x0 = (me.x - vb[0]) * k, y0 = (me.y - vb[1]) * k, clamp = (n: number, a: number, z: number) => Math.max(a, Math.min(z, n));
    const taken = [[x0 - 20 * big, y0 - 47 * big, x0 + 20 * big, y0], ...this.button, ...this.sky.taken], all = [...this.signs.children] as HTMLElement[], rank = (e: HTMLElement) => ["next", "asked", "last"].findIndex((c) => e.classList.contains(c));
    for (const [e, i] of all.map((e, i): [HTMLElement, number] => [e, i]).filter(([e]) => rank(e) >= 0).sort(([a], [z]) => rank(a) - rank(z))) {
      const [sx, sy] = island.SPOTS[i], x = (sx - vb[0]) * k, y = (sy - vb[1]) * k, half = this.wide[i] / 2, seen = x > 0 && x < w && y > 0 && y < h, fit = (mid: number) => clamp(mid, card + half + 8, w - half - 8);
      const up = y - 56 * k - 34, down = y + 14 * k + 8, aside = [0, -0.7, 0.7, -1.4, 1.4], around = [[0, y0 - 47 * big - 40], [0, y0 + 8]];
      const tries = rank(e) === 2 ? [[0, down], [0, up]] : seen ? [...aside.map((s) => [s, up]), ...aside.map((s) => [s, down]), ...around] : [[0, up], [0, down], ...around, ...aside.map((s) => [s, up])];
      const places = tries.map(([s, to]) => { const mid = fit(fit(x) + s * half), top = clamp(to, high, h - b - 28); return [mid - half, top, mid + half, top + 34]; });
      const free = places.find((p) => !taken.some((q) => p[0] < q[2] + 4 && p[2] > q[0] - 4 && p[1] < q[3] + 4 && p[3] > q[1] - 4)), at = free ?? places[0];
      e.style.translate = `${(at[0] - x).toFixed(1)}px ${(at[1] - y).toFixed(1)}px`;
      e.classList.toggle("off", rank(e) > 0 && (!free || !seen));
      if (e.classList.contains("on")) taken.push(at);
    }
  }
  private show(walking = false, moving = walking) {
    const { w, h, l, t, r, b } = this.room, { x, y, k } = this.cam!, vb = viewBox(x - (l + (w - l - r) / 2) / k, y - (t + (h - t - b) / 2) / k, k, w, h);
    this.view = vb;
    this.svg.setAttribute("viewBox", vb.map((n) => n.toFixed(2)).join(" "));
    this.way.place(this.at, walking, sizeAt(k));
    // The signs go by the same view, and the page shows the button for the other one.
    [vb[0].toFixed(1), vb[1].toFixed(1), k.toFixed(4)].forEach((v, i) => this.signs.style.setProperty(["--mx", "--my", "--mk"][i], v));
    this.app.dataset.view = this.all ? "all" : "near";
    this.placeSigns(vb, k);
    if (!moving) this.sky.moveSun(vb, { w, h });
    this.sky.partClouds(vb, { w, h });
  }
}
