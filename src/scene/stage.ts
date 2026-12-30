import type { Look } from "@/lib/look";

import { frameScene } from "./camera";
import { COVERS, type PageName } from "./covers";
import { ease, put } from "./kit";
import { SCENES, type Route, type Scene } from "./scenes";
import { Sky } from "./sky";

export type Trip = { total: number; done: number; page: PageName; /** A new day starts its own trip. */ day: string };

/** Puts one of the three pictures into `pic`. */
export function draw(pic: HTMLElement, name: Look["scene"]) {
  const scene = SCENES[name], { id, svg, kit } = put(pic, name, scene.art());
  return {
    id, svg, mount: (stops: number) => scene.mount(svg, stops, kit),
    /** Lights the stops up to this one. */
    reach: (stop: number) => svg.querySelectorAll<SVGElement>("[data-stop]").forEach((e) => e.classList.toggle("done", Number(e.dataset.stop) <= stop)),
  };
}
/** What can lie on the lower edge of the picture. In a small window some of it follows the page instead. */
const EDGE = ".pills,.wid,.cside,.gnew";
/** The living picture behind the pages: draws it, moves the traveller, and keeps both clear of the words. */
export class Stage {
  private readonly scene: Scene;
  private readonly svg: SVGSVGElement;
  private readonly mount: (stops: number) => Route;
  private readonly reach: (stop: number) => void;
  private readonly still = matchMedia("(prefers-reduced-motion: reduce)");
  private readonly watch: ResizeObserver;
  private route: Route | null = null;
  private trip: Trip | null = null;
  private stops = 0;
  private at = 0;
  private run = 0;
  private room: ReturnType<Stage["sizes"]> = null;
  private readonly sky: Sky;

  constructor(private readonly app: HTMLElement, private readonly pic: HTMLElement, name: Look["scene"]) {
    this.scene = SCENES[name];
    ({ svg: this.svg, mount: this.mount, reach: this.reach } = draw(pic, name));
    this.sky = new Sky(app, pic, this.svg);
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
    this.sky.measure();
    if (!this.route || n !== this.stops || old?.day !== trip.day) {
      const from = this.at;
      this.stops = n;
      this.route = this.mount(n);
      this.put(old ? Math.min(from, this.route.stops[n]) : this.route.stops[this.stopOf(trip)]);
    }
    this.svg.classList.toggle("arrived", trip.done >= trip.total && trip.total > 0);
    const at = this.stopOf(trip), to = this.route.stops[at];
    this.reach(at);
    if (Math.abs(to - this.at) > 0.5) this.travel(to);
    else this.look();
  }
  refresh() {
    this.sky.measure();
    this.look();
  }

  /** One stop per finished thing. A very full day shares the stops out, and only a finished day reaches the end. */
  private stopOf({ done, total }: Trip) {
    return total > 0 && done >= total ? this.stops : total > this.stops ? Math.floor((done / total) * this.stops) : done;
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
      const t = Math.min((now - t0) / ms, 1), e = ease(t);
      this.put(from + (to - from) * e, t < 1);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  private look(len = this.at, moving = false, plan = false) {
    if (!this.route || !this.trip) return;
    /** Reading sizes is slow, so on the way they stay what they were at the start. */
    if (!moving) this.room = this.sizes(this.trip.page);
    if (!this.room) return;
    const { box, cover, land, min, max } = this.room, vb = frameScene(box, cover, land, this.scene.FOCUS, this.route.point(len), min, max);
    if (!moving) this.sky.moveSun(vb, box);
    if (plan) return;
    this.svg.setAttribute("viewBox", vb.map((x) => x.toFixed(2)).join(" "));
    this.sky.partClouds(vb, box);
  }
  /** The room the picture has on this page. Nothing while it is not on screen. */
  private sizes(page: Trip["page"]) {
    const box = { w: this.pic.clientWidth, h: this.pic.clientHeight }, { ART, meta: { more } } = this.scene, all = (sel: string) => [...this.app.querySelectorAll<HTMLElement>(sel)];
    if (!box.w || !box.h) return null;
    const layout = this.app.dataset.layout as Look["layout"], [sub] = all(".hello .sub"), land = { x: ART.x - more.left, y: ART.y - more.up, w: ART.w + more.left, h: ART.h + more.up + more.down };
    const { min, max, far, ...cover } = COVERS[layout]({
      page, scene: this.scene, small: this.app.clientWidth < 760, box, height: this.app.clientHeight, sat: all(".sat")[0].offsetHeight, words: sub ? sub.offsetTop + sub.offsetHeight : 0,
      cards: Math.max(0, ...all(EDGE).map((e) => (e.offsetLeft < box.w ? e.offsetHeight : 0))), taken: this.sky.taken, land,
    });
    return { box, cover, min, max, land: far || layout === "around" ? land : ART };
  }
}
