import { SCENES, LOOK } from "@/lib/look";

import { frameScene, type Cover, type Size } from "./camera";
import { kit } from "./kit";

export type PageName = "Today" | "Calendar" | "To-dos" | "Habits" | "Goals" | "More" | "Lock";
export type Trip = { total: number; done: number; page: PageName; /** A new day starts its own trip. */ day: string };
type Route = { stops: number[]; place(len: number, moving?: boolean): void; point(len: number): { x: number; y: number }; done?(n: number): void };

/** How much of the picture each page covers. On a phone the numbers are measured from under the status bar. */
function coverOf(page: PageName, small: boolean, box: Size, sat: number, cards: number): Cover {
  if (small) {
    const phone: Partial<Record<PageName, [number, number]>> = { Today: [256, 348], Calendar: [116, 238], Goals: [196, 298], Lock: [456, 0] };
    const [t, card] = phone[page] ?? [172, 280];
    return { l: 12, t: t + sat, r: 12, b: page === "Lock" ? 30 : box.h - card - sat };
  }
  switch (page) {
    case "Today": return { l: 560, t: 240, r: 30, b: cards + 56 };
    case "To-dos": return { l: 670, t: 190, r: 30, b: 330 };
    case "Calendar": return { l: 130, t: 60, r: 20, b: 60 };
    case "Habits": return { l: 640, t: 190, r: 30, b: 380 };
    case "Goals": return { l: 480, t: 60, r: 30, b: cards + 34 };
    case "More": return { l: 600, t: 190, r: 30, b: 40 };
    case "Lock": return { l: Math.max(500, box.w * 0.4), t: 230, r: 40, b: 60 };
  }
}
/** Clouds, birds and the sun step aside for these. */
const WORDS = ".hello h1,.hello .sub,.hello .year,.top .date,.calbar button,.calbar h2,.gnew,.addb";

/** The living picture behind the pages: draws it, moves the traveller, and keeps both clear of the words. */
export class Stage {
  private readonly scene = SCENES[LOOK.scene];
  private readonly svg: SVGSVGElement;
  private readonly still = matchMedia("(prefers-reduced-motion: reduce)");
  private readonly watch: ResizeObserver;
  private route: Route | null = null;
  private trip: Trip | null = null;
  private stops = 0;
  private at = 0;
  private run = 0;
  private words: number[][] = [];

  constructor(private readonly app: HTMLElement, private readonly pic: HTMLElement) {
    pic.innerHTML = `<svg class="sc sc-${LOOK.scene}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${this.scene.art()}</svg>`;
    this.svg = pic.firstElementChild as SVGSVGElement;
    this.watch = new ResizeObserver(() => this.refresh());
    this.watch.observe(pic);
    document.fonts?.ready.then(() => this.refresh());
  }
  destroy() {
    this.watch.disconnect();
    this.run++;
    this.pic.replaceChildren();
  }

  update(trip: Trip) {
    const old = this.trip, n = Math.max(3, Math.min(12, trip.total));
    this.trip = trip;
    this.measure();
    if (!this.route || n !== this.stops || old?.day !== trip.day) {
      const from = this.at;
      this.stops = n;
      this.route = this.scene.mount(this.svg, n, kit) as Route;
      this.put(old ? Math.min(from, this.route.stops[n]) : this.goalOf(trip));
    }
    this.svg.classList.toggle("arrived", trip.done >= trip.total && trip.total > 0);
    this.route.done?.(trip.done);
    const to = this.goalOf(trip);
    if (Math.abs(to - this.at) > 0.5) this.travel(to);
    else this.look();
  }
  refresh() {
    this.measure();
    this.look();
  }

  /** One stop per finished thing. A very full day shares the stops out, and only a finished day reaches the end. */
  private goalOf({ done, total }: Trip) {
    const k = total > 0 && done >= total ? this.stops : total > this.stops ? Math.floor((done / total) * this.stops) : done;
    return this.route!.stops[k];
  }
  private put(len: number, moving = false) {
    this.at = len;
    this.route!.place(len, moving);
    this.look(len, moving);
  }
  private travel(to: number) {
    const id = ++this.run, from = this.at, t0 = performance.now(), ms = Math.min(1000 + Math.abs(to - from) * 2.2, 2600);
    if (this.still.matches || document.hidden) return this.put(to);
    this.look(to, false, true); // the sun starts moving to where it will be free at the end of the trip
    const step = (now: number) => {
      if (id !== this.run) return;
      const t = Math.min((now - t0) / ms, 1), e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      this.put(from + (to - from) * e, t < 1);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  private look(len = this.at, moving = false, plan = false) {
    if (!this.route || !this.trip) return;
    const box = { w: this.pic.clientWidth, h: this.pic.clientHeight }, sc = this.scene, small = this.app.clientWidth < 760;
    if (!box.w || !box.h) return;
    const cards = this.app.querySelector<HTMLElement>(".wid")?.offsetHeight ?? 300, sat = this.app.querySelector<HTMLElement>(".sat")?.offsetHeight ?? 18;
    // The ground goes on below the drawing, so cards at the bottom never hide the route.
    const vb = frameScene(box, coverOf(this.trip.page, small, box, sat, cards), { ...sc.ART, h: sc.ART.h + 760 }, sc.FOCUS, this.route.point(len), small ? 0.57 : 0.5);
    if (!moving) this.moveSun(vb, box);
    if (plan) return;
    this.svg.setAttribute("viewBox", vb.map((x) => x.toFixed(2)).join(" "));
    this.partClouds(vb, box);
  }
  private measure() {
    const p = this.pic.getBoundingClientRect();
    this.words = [...this.app.querySelectorAll(WORDS)].map((e) => {
      const r = document.createRange();
      r.selectNodeContents(e);
      const b = r.getBoundingClientRect();
      return [b.left - p.left, b.top - p.top, b.right - p.left, b.bottom - p.top];
    }).filter((b) => b[2] > b[0]);
  }
  private meets(b: number[]) { return this.words.some((w) => b[0] < w[2] + 10 && b[2] > w[0] - 10 && b[1] < w[3] + 8 && b[3] > w[1] - 6); }
  private partClouds(vb: number[], box: Size) {
    const k = box.w / vb[2], px = (x0: number, y0: number, x1: number, y1: number) => [(x0 - vb[0]) * k, (y0 - vb[1]) * k, (x1 - vb[0]) * k, (y1 - vb[1]) * k];
    this.svg.querySelectorAll<SVGGElement>(".cloud,.birds").forEach((c) => {
      if (c.matches(".birds")) { const b = c.getBBox(); return c.classList.toggle("away", this.meets(px(b.x, b.y, b.x + b.width, b.y + b.height))); }
      const m = /translate\(([-\d.]+)[ ,]+([-\d.]+)\)(?:\s*scale\(([-\d.]+)\))?/.exec(c.firstElementChild?.getAttribute("transform") ?? "");
      if (!m) return;
      const s = +(m[3] ?? 1), x = +m[1], y = +m[2];
      c.classList.toggle("away", this.meets(px(x - 92 * s - 30, y - 64 * s, x + 92 * s + 44, y)));
    });
  }
  /** The sun and moon move over when they would sit behind a word. */
  private moveSun(vb: number[], box: Size) {
    const base = getComputedStyle(this.pic), k = box.w / vb[2], r = 44 * k + 3;
    const a = (parseFloat(base.getPropertyValue("--sunx")) - vb[0]) * k, b = (parseFloat(base.getPropertyValue("--suny")) - vb[1]) * k;
    const free = (p: number, q: number) => p > r * 0.5 && p < box.w - r * 0.5 && q > r * 0.6 && !this.words.some((w) => p + r > w[0] && p - r < w[2] && q + r > w[1] && q - r < w[3]);
    let to = [a, b];
    if (a > -r && a < box.w + r && b > -r && !free(a, b)) {
      const ways = [[1, 0], [-1, 0], [0.8, 0.6], [-0.8, 0.6], [0.8, -0.6], [-0.8, -0.6], [0, 1]];
      find: for (let d = 6; d < 260; d += 6) for (const [u, v] of ways) if (v * d < 80 && free(a + u * d, b + v * d)) { to = [a + u * d, b + v * d]; break find; }
    }
    this.svg.style.setProperty("--sunx", `${(vb[0] + to[0] / k).toFixed(1)}px`);
    this.svg.style.setProperty("--suny", `${(vb[1] + to[1] / k).toFixed(1)}px`);
  }
}
