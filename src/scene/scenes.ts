import type { Light, Look } from "@/lib/look";

import type { Box } from "./camera";
import * as fort from "./fort.mjs";
import type { Kit } from "./kit";
import * as road from "./road.mjs";
import { TIMES } from "./times.mjs";
import * as train from "./train.mjs";

/** Where the traveller can stand, in lengths along the path. `stops[0]` is the start, the last one the end. */
export type Route = { stops: number[]; place(len: number, moving?: boolean): void; point(len: number): { x: number; y: number } };
export type Scene = {
  meta: {
    name: string;
    /** For "4 stops to the sea.", and the line of a finished day. */
    unit: string; goal: string; end: string;
    /** Which colour the ground has below the drawing. */
    ground: string;
    /** How far sky and land go on beyond ART. With the picture all around, the route then has room beside the cards. */
    more: { left: number; up: number; down: number };
    /** What its small still shows: this part of the drawing, with so many of seven stops done. */
    still: { view: string; done: number };
    /** The open sky is on the right, so the greeting goes there on a laptop. */
    sky?: string;
    /** The smallest size on a phone, when the usual one cuts something off. */
    phone?: number;
  };
  /** The whole drawing, and the part the route is in. */
  ART: Box; FOCUS: Box;
  art(): string;
  mount(svg: SVGSVGElement, stops: number, kit: Kit): Route;
};
/** Every picture. Its colours come from `pnpm scene`. */
export const SCENES: Record<Look["scene"], Scene> = { road, fort, train };

/** The top of the sky, for the bars a phone draws around the page. */
export const skyAt = (light: Light) => TIMES[light].vars.sky1;
/** What the stylesheets go by. */
export const dress = ({ scene, layout, letters }: Look, light: Light) => ({ "data-scene": scene, "data-layout": layout, "data-letters": letters, "data-time": light, "data-sky": SCENES[scene].meta.sky });
