import type { ReactNode } from "react";

/**
 * Five meadow flowers, one for each mood. They differ in shape as well as in colour, so nobody has to tell red from
 * green, and a hard day grows a flower as fine as a good one. Drawn around 0 0, about 10 in radius.
 */
type At = (x: number, y: number) => string;
/** The same shape `n` times around the heart, as one path. */
const around = (n: number, by: number, shape: (at: At, deg: number) => string) =>
  Array.from({ length: n }, (_, i) => {
    const deg = (i * 360) / n + by, t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
    return shape((x, y) => `${(x * c - y * s).toFixed(2)} ${(x * s + y * c).toFixed(2)}`, Math.round(deg));
  }).join("");
/** Oval petals: how far out their middle is, and half their width and length. */
const petals = (n: number, by: number, out: number, rx: number, ry = rx) => around(n, by, (at, deg) => `M${at(0, -out - ry)}A${rx} ${ry} ${deg} 1 1 ${at(0, ry - out)}A${rx} ${ry} ${deg} 1 1 ${at(0, -out - ry)}Z`);
const sharp = (n: number, by: number, points: [number, number][]) => around(n, by, (at) => `M${points.map(([x, y]) => at(x, y)).join("L")}Z`);

const HEADS: Record<0 | 1 | 2 | 3 | 4, ReactNode> = {
  // A cornflower: ragged rays around a darker heart.
  0: <><path d={sharp(9, 0, [[-0.8, -2], [-2.8, -8.7], [-1.2, -7.9], [0, -10.5], [1.2, -7.9], [2.8, -8.7], [0.8, -2]])} fill="var(--m0)" /><path d={sharp(7, 14, [[-0.8, 0], [-1.8, -5], [0, -6.3], [1.8, -5], [0.8, 0]])} fill="var(--m0d)" /><circle r="1.8" fill="var(--m0i)" /></>,
  // Flax
  1: <><path d={petals(5, 0, 5.2, 4.4, 5)} fill="var(--m1)" /><path d={around(5, 0, (at) => `M${at(0, -3)}L${at(0, -5.4)}`)} stroke="var(--m1s)" strokeWidth="0.9" strokeLinecap="round" /><circle r="2.5" fill="var(--m1d)" /></>,
  // A daisy
  2: <><path d={petals(12, 0, 6.2, 1.75, 4.2)} fill="var(--m2)" /><circle r="3.7" fill="var(--m2d)" /><circle cx="-0.7" cy="-0.8" r="2.3" fill="var(--m3)" /></>,
  // A marigold
  3: <><path d={`${petals(9, 0, 6.6, 3.5)}M7 0A7 7 0 1 1-7 0A7 7 0 1 1 7 0Z`} fill="var(--m3)" /><path d={`${petals(8, 22, 4.3, 2.3)}M4.500 0A4.500 4.5 0 1 1-4.5 0A4.500 4.5 0 1 1 4.5 0Z`} fill="var(--m3d)" /><path d={`${petals(6, 0, 1.9, 1.5)}M2 0A2 2 0 1 1-2 0A2 2 0 1 1 2 0Z`} fill="var(--m3)" /></>,
  // A poppy
  4: <><path d={petals(2, 90, 4.4, 6.6, 5.9)} fill="var(--m4d)" /><path d={petals(2, 0, 4, 7.1, 6.2)} fill="var(--m4)" /><circle r="2.7" fill="var(--m4i)" /><path d={petals(8, 22, 4.3, 0.55)} fill="var(--m4i)" /></>,
};
/** A bud, and the green it sits in. */
const BUD = "M0-8C5.5-4 5.5 3 0 6C-5.5 3-5.5-4 0-8Z", CUP = "M0 7.5C-4.5 6.5-5.5 3-4.6.5C-3 2.5-1.5 3.5 0 3.5C1.5 3.5 3 2.5 4.6.5C5.5 3 4.5 6.5 0 7.5Z", SIX = petals(6, 0, 5.4, 3.8, 4.8);

export type HeadName = 0 | 1 | 2 | 3 | 4 | "bud" | "on" | "free" | "miss";
/** What a day looks like: the flower of its mood, a bud when it has none, or three states of a habit in its own colour. */
export function head(name: HeadName): ReactNode {
  if (typeof name === "number") return HEADS[name];
  if (name === "bud") return <><path d={BUD} fill="var(--m2)" /><path d={CUP} fill="var(--y-leaf)" /></>;
  if (name === "on") return <><path d={SIX} fill="var(--hc)" /><circle r="3" fill="var(--m1d)" /></>;
  if (name === "free") return <><path d={BUD} fill="var(--hc)" /><path d={CUP} fill="var(--y-leaf)" /></>;
  return <circle r="4" fill="none" stroke="var(--y-leaf)" strokeWidth="2" />;
}

/** One flower by itself. */
export const Flower = ({ name }: { name: HeadName }) => <svg className="y-fl" viewBox="-11 -11 22 22" aria-hidden>{head(name)}</svg>;
