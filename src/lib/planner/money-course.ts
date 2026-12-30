/** The way of the water, worked out from the amounts. Every band is exactly as wide as its share of the money. */
export type Point = [x: number, y: number];
export type Water = { id: string; amount: number };
/** The ground a river finds its way over, in pixels. It runs down the page. */
export type Ground = {
  /** Where all that comes in has met, and where the sea begins. */
  from: number; to: number;
  /** The middle of the river, and how wide it is at its widest. */
  mid: number; thick: number;
  /** Where each branch leaves, how much further down it ends, and how far from the middle that is. */
  leaves: number[]; drops: number[]; reach: number;
  /** How far a bend goes to the side, and how long two of them are. */
  sway: number; wave: number;
  /** Where the streams come from. When there are more of them, two share a spring. */
  springs: Point[];
};
/** How many pixels an amount is wide. The larger side of the month fills the river. */
export const scaleOf = (ins: Water[], outs: Water[], thick: number) => { const most = Math.max(...[ins, outs].map((xs) => sum(xs.map((x) => x.amount)))); return most ? thick / most : 0; };
export type Lane = {
  id: string;
  /** -1 leaves to the left, 1 to the right, 0 goes on to the sea. */
  side: -1 | 0 | 1;
  /** `wet` is the part of the width there is water for. */
  w: number; wet: number;
  /** The middle of the bed, and of the water in it, downstream. At point `cut` it has left the river. From point `rim` on its outer side is the bank. */
  bed: Point[]; water: Point[]; cut: number; rim: number;
};
/** `far` is how large it looks at each point, 1 where it is near. */
export type Stream = { id: string; w: number; points: Point[]; far: number[] };
/** `bed` is the dry bed all of it would need, when less comes in than goes out. `young`: nothing came in yet, so what goes out is from before. */
export type Course = { young: boolean; lanes: Lane[]; sea: Lane; streams: Stream[]; bed: Stream | null; at: (s: number) => Point };

const STEP = 11, SETTLE = 120;
/** 0 to 1 with a soft start and a soft end. */
export const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export function course(ins: Water[], outs: Water[], g: Ground): Course {
  const paid = sum(ins.map((x) => x.amount)), gone = sum(outs.map((x) => x.amount)), young = !paid, got = paid || gone, per = scaleOf(ins, outs, g.thick);
  // The first ones get their water first. When it is used up, the rest stay dry.
  let water = got;
  const shares = outs.map((o, i) => {
    const wet = Math.min(o.amount, water);
    water -= wet;
    return { id: o.id, side: i % 2 ? 1 : (-1 as Lane["side"]), w: o.amount * per, wet: wet * per, leaves: g.leaves[i], drop: g.drops[i] };
  });
  const sea = { id: "sea", side: 0 as Lane["side"], w: water * per, wet: water * per, leaves: g.to, drop: 0 }, all = [...shares, sea];
  const inside = (s: number) => all.filter((l) => l.leaves >= s), wide = (xs: { w: number }[]) => sum(xs.map((x) => x.w));
  /** A branch that leaves pushes the river to its other side. It swings back slowly. */
  const middle = (s: number) => g.mid + g.sway * Math.cos(((s - g.from) / g.wave) * Math.PI * 2) - sum(shares.filter((l) => l.leaves < s).map((l) => ((l.side * l.w) / 2) * (1 - ease((s - l.leaves) / SETTLE))));
  /** The middle of a lane in the river. Who leaves first is on the outside, so no two cross. */
  const place = (l: (typeof all)[number], s: number) => {
    const here = inside(s), full = wide(here), outside = wide(here.filter((x) => (l.side ? x.side === l.side && x.leaves < l.leaves : x.side < 0)));
    return middle(s) + (l.side > 0 ? full / 2 - outside - l.w / 2 : outside + l.w / 2 - full / 2);
  };

  // The streams go on below the meeting a little, so there is no seam, but not to where the river first bends.
  const tail = Math.min(24, ((g.leaves[0] ?? g.to) - g.from) * 0.9);
  // When there isn't enough for every lane, the water comes in together and spreads to the lanes it fills, once the streams have ended.
  const start = [...all].sort((a, b) => place(a, g.from) - place(b, g.from)), settle = Math.min(SETTLE, (shares[0]?.leaves ?? g.to) - g.from);
  let edge = middle(g.from) - (got * per) / 2;
  const together = new Map(start.map((l) => { const x = edge + l.wet / 2; edge += l.wet; return [l.id, x - place(l, g.from)]; }));

  const lanes = all.map((l): Lane => {
    const n = Math.max(2, Math.ceil((l.leaves - g.from) / STEP)), bed = Array.from({ length: n + 1 }, (_, i): Point => { const s = g.from + ((l.leaves - g.from) * i) / n; return [place(l, s), s]; });
    const flows = bed.map(([x, s]): Point => [x + (together.get(l.id) ?? 0) * (1 - ease((s - g.from - tail) / Math.max(1, settle - tail))), s]), before = l.side ? shares.filter((x) => x.side === l.side && x.leaves < l.leaves).at(-1)?.leaves ?? g.from : g.from;
    const lane = { id: l.id, side: l.side, w: l.w, wet: l.wet, cut: n, rim: bed.findIndex((p) => p[1] >= before) };
    if (!l.side) return { ...lane, bed, water: flows };
    // Out with the current, round to the side, and over a small wave to the place it goes to.
    const [x0, y0] = bed[n], slope = (x0 - bed[n - 1][0]) / (y0 - bed[n - 1][1]), across = g.mid + l.side * g.reach - x0, down = l.drop, m = Math.max(8, Math.ceil((Math.abs(across) + down) / STEP));
    const out = Array.from({ length: m }, (_, i): Point => {
      const t = (i + 1) / m, u = 1 - t;
      return [x0 + across * t * t * (1.9 - 0.9 * t) + slope * down * 2.4 * t * u * u, y0 + down * (1 - u ** 2.4) + Math.abs(across) * 0.055 * Math.sin(t * Math.PI * 2) * Math.sin(t * Math.PI)];
    });
    return { ...lane, bed: [...bed, ...out], water: [...flows, ...out] };
  });

  // Far away they wind more, and everything is smaller.
  const stream = (id: string, w: number, [sx, sy]: Point, to: number): Stream => {
    const down = g.from - sy, m = Math.max(12, Math.ceil(down / 6)), way = Array.from({ length: m + 1 }, (_, i) => i / m);
    return { id, w, points: [...way.map((t): Point => [to + (sx - to) * (1 - ease(t)) + down * 0.2 * Math.sin(t * Math.PI * 2.4) * (1 - t) ** 1.4, sy + down * t ** 1.5]), ...[tail / 3, (tail * 2) / 3, tail].map((d): Point => [to + middle(g.from + d) - middle(g.from), g.from + d])], far: way.map((t) => ease(t) ** 1.2) };
  };
  // Side by side, in the order they come from.
  let x = middle(g.from) - (got * per) / 2;
  const streams = [...ins, ...(young && gone ? [{ id: "before", amount: gone }] : [])].map((o, i) => ({ id: o.id, w: o.amount * per, spring: g.springs[(i < ins.length ? i : 0) % g.springs.length] })).sort((a, b) => a.spring[0] - b.spring[0]).map(({ id, w, spring }) => { x += w; return stream(id, w, spring, x - w / 2); });
  return { young, lanes: lanes.slice(0, -1), sea: lanes.at(-1)!, streams, bed: gone > got ? stream("bed", gone * per, g.springs[0], middle(g.from)) : null, at: (s) => [place(sea, s), s] };
}

/** The line beside a line, `off` to its left as you look downstream. */
export const beside = (line: Point[], off: number | ((t: number) => number)): Point[] => line.map(([x, y], i) => {
  const [ax, ay] = line[Math.max(0, i - 1)], [bx, by] = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(bx - ax, by - ay) || 1, d = typeof off === "number" ? off : off(i / (line.length - 1));
  return [x + ((by - ay) / l) * d, y - ((bx - ax) / l) * d];
});
/** The outline of a band of water along a line. */
export const band = (line: Point[], wide: number | ((t: number) => number)): Point[] => {
  const half = (t: number) => (typeof wide === "number" ? wide : wide(t)) / 2;
  return [...beside(line, half), ...beside(line, (t) => -half(t)).reverse()];
};
