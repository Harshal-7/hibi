import type { Size } from "./camera";

/** Words right on the picture. Everything steps aside for these, also mills and flags far away. */
const OPEN = ".hello h1,.hello .sub,.top .date,.calbar h2";
/** Clouds, birds and the sun step aside for these too, and where there is room also for the signs. */
const WORDS = `${OPEN},.hello .year,.calbar button,.gnew,.addb`, SIGNS = ".pills .streak,.app:not([data-layout=around]) .rail :is(.logo,button)", CARDS = ".glass,[data-layout=around] .rail";
/** How the sun gets out of the way: in which directions, how far, how far down, and how much it keeps from words (in times the width) and from the edges (in times its own radius). */
type Search = { ways: number[][]; far: number; down: number; gap: number; side: number; top: number };
const NEAR: Search = { ways: [[1, 0], [-1, 0], [0.8, 0.6], [-0.8, 0.6], [0.8, -0.6], [-0.8, -0.6], [0, 1]], far: 260, down: 80, gap: 0, side: 0.5, top: 0.6 };
/** All around, but rather to the side than up or down. */
const WIDE: Search = { ways: Array.from({ length: 48 }, (_, i) => [Math.cos((i * Math.PI) / 24), Math.sin((i * Math.PI) / 24) / 3]), far: 340, down: 120, gap: 1 / 80, side: 1.2, top: 1.2 };

/** The sky of a drawing: its clouds, birds and sun keep clear of the words on the picture. */
export class Sky {
  /** The words and signs on the picture, each as left, top, right, bottom. */
  taken: number[][] = [];
  private open: number[][] = [];
  private words: number[][] = [];
  private cards: number[][] = [];
  private readonly air: { e: SVGGElement; at: number[]; kind: string }[];

  constructor(private readonly app: HTMLElement, private readonly pic: HTMLElement, private readonly svg: SVGSVGElement) {
    /** What can step aside, each with the place it takes up in the drawing. A cloud drifts, so it gets a little more. */
    this.air = [...svg.querySelectorAll<SVGGElement>(".cloud,.birds,.fine")].flatMap((e) => {
      const kind = e.classList[0];
      if (kind !== "cloud") { const b = e.getBBox(); return [{ e, kind, at: [b.x, b.y, b.x + b.width, b.y + b.height] }]; }
      const m = /translate\(([-\d.]+)[ ,]+([-\d.]+)\)(?:\s*scale\(([-\d.]+)\))?/.exec(e.firstElementChild?.getAttribute("transform") ?? "");
      if (!m) return [];
      const x = +m[1], y = +m[2], s = +(m[3] ?? 1);
      return [{ e, kind, at: [x - 92 * s - 30, y - 64 * s, x + 92 * s + 44, y] }];
    });
  }

  measure() {
    const p = this.pic.getBoundingClientRect();
    /** Words by their letters, buttons, signs and cards by their whole box. */
    const boxes = (sel: string) => [...this.app.querySelectorAll(sel)].map((e) => {
      const r = document.createRange();
      r.selectNodeContents(e);
      const b = (e.matches("button,.streak,.logo,.glass,.rail") ? e : r).getBoundingClientRect();
      return [b.left - p.left, b.top - p.top, b.right - p.left, b.bottom - p.top];
    }).filter((b) => b[2] > b[0]);
    this.open = boxes(OPEN);
    this.words = boxes(WORDS);
    this.taken = [...this.words, ...boxes(SIGNS)];
    this.cards = boxes(CARDS).filter((b) => b[0] < p.width && b[1] < p.height);
  }
  partClouds(vb: number[], box: Size) {
    const k = box.w / vb[2], meets = (b: number[], words: number[][], room: number) => words.some((w) => b[0] < w[2] + room && b[2] > w[0] - room && b[1] < w[3] + room && b[3] > w[1] - room);
    for (const { e, kind, at: [x0, y0, x1, y1] } of this.air) {
      const b = [(x0 - vb[0]) * k, (y0 - vb[1]) * k, (x1 - vb[0]) * k, (y1 - vb[1]) * k], x = (b[0] + b[2]) / 2, y = (b[1] + b[3]) / 2, part = (b[2] - b[0]) / 5;
      /** Far mills and flags keep clear of words, and don't show as a stump beside a button. A cloud shows whole at the top, and never as a scrap between two cards. */
      e.classList.toggle("away", kind === "fine" ? meets(b, this.open, 2) || meets([x, b[1] + (b[3] - b[1]) * 0.6, x, b[3]], this.taken, 0) : meets(b, this.taken, 8) || (kind === "cloud" && (b[1] < 0 || meets([x - part, y, x + part, y], this.cards, 0))));
    }
  }
  /** The sun and moon move over when they would sit behind a word. */
  moveSun(vb: number[], box: Size) {
    const base = getComputedStyle(this.pic), k = box.w / vb[2], r = 44 * k + 3;
    /** All around on a phone, the top of Fort trek is in haze. From here on you see through it. */
    const haze = box.w < 760 && this.app.dataset.layout === "around" ? (parseFloat(getComputedStyle(this.pic, "::after").height) || 0) * 0.85 : 0;
    const a = (parseFloat(base.getPropertyValue("--sunx")) - vb[0]) * k, b = (parseFloat(base.getPropertyValue("--suny")) - vb[1]) * k;
    const free = (words: number[][], { gap, side, top }: Search, [p, q]: number[]) => {
      const m = r + gap * box.w;
      return p > r * side && p < box.w - r * side && q > Math.max(r * top, haze && haze + r) && !words.some((w) => p + m > w[0] && p - m < w[2] && q + m > w[1] && q - m < w[3]);
    };
    /** The nearest place that is clear of these words and of the haze. */
    const find = (words: number[][], how: Search) => {
      if (free(words, how, [a, b])) return [a, b];
      for (let d = 6; d < how.far; d += 6) for (const [u, v] of how.ways) if (v * d < how.down && free(words, how, [a + u * d, b + v * d])) return [a + u * d, b + v * d];
    };
    const seen = a > -r && a < box.w + r && b > -r, to = (seen && (find(this.taken, WIDE) || find(this.words, NEAR))) || [a, b];
    /** Behind a card its glow is fine, but no slice of it beside the card. */
    const behind = (x: number, y: number) => this.cards.some((c) => x > c[0] && x < c[2] && y > c[1] && y < c[3]), [x, y] = to;
    this.svg.querySelector(".sun")!.classList.toggle("away", behind(x, y) && !(behind(x - r, y) && behind(x + r, y) && behind(x, y - r) && behind(x, y + r)));
    this.svg.style.setProperty("--sunx", `${(vb[0] + to[0] / k).toFixed(1)}px`);
    this.svg.style.setProperty("--suny", `${(vb[1] + to[1] / k).toFixed(1)}px`);
  }
}
