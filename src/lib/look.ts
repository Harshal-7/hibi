import { afterMidnight } from "./day";

/**
 * How Hibi looks: a picture, the light on it, a layout and letters. The first of each is what a new planner starts with.
 * A new one is one more name here, and then what the types ask for. They can't ask for styles: a picture has some in
 * pictures.css and route.css (its other colours come from `pnpm scene`), a layout has its own stylesheet, letters are in
 * letters.css.
 */
export const SCENE_IDS = ["road", "fort", "train"] as const;
/** `clock` goes with the time of day by itself. The others hold one light. */
export const LIGHTS = ["clock", "morning", "day", "evening", "night"] as const;
export const LAYOUTS = ["around", "top", "route"] as const;
export const LETTERS = ["clean", "milestone", "round", "book"] as const;
export type Look = { scene: (typeof SCENE_IDS)[number]; light: (typeof LIGHTS)[number]; layout: (typeof LAYOUTS)[number]; letters: (typeof LETTERS)[number] };
export type Light = Exclude<Look["light"], "clock">;

/**
 * The switch for each layout. One that is off isn't in Settings, and a planner that had it shows the first one instead.
 * "As a route" is off since 30 December 2026: everything new is drawn for "All around" only. To bring it back, set it to
 * true and draw what was added since, beginning with Work and the parts of Money and Settings.
 */
const LAYOUT_ON: Record<Look["layout"], boolean> = { around: true, top: true, route: false };
export const OFFERED_LAYOUTS = LAYOUTS.filter((l) => LAYOUT_ON[l]);

/** The font files of each style of letters, in public/fonts. Only the chosen ones are fetched. */
export const FONT_FILES: Record<Look["letters"], string[]> = { clean: ["bricolage", "geist"], milestone: ["besley", "geist"], round: ["baloo", "nunito"], book: ["literata"] };

const oneOf = <T extends string>(all: readonly T[], x: unknown): T => all.find((a) => a === x) ?? all[0];
/** A saved look. What is missing, switched off, or no longer exists, falls back to the first of its kind. */
export function readLook(saved: unknown): Look {
  const { scene, light, layout, letters } = (saved ?? {}) as Record<string, unknown>;
  return { scene: oneOf(SCENE_IDS, scene), light: oneOf(LIGHTS, light), layout: oneOf(OFFERED_LAYOUTS, layout), letters: oneOf(LETTERS, letters) };
}

/** The lock page is drawn before anyone is signed in, so this device also keeps the look in a cookie. */
export const LOOK_COOKIE = "hibi_look";
export const lookToCookie = (l: Look) => [l.scene, l.layout, l.letters, l.light].join(".");
export function lookFromCookie(value = ""): Look {
  const [scene, layout, letters, light] = value.split(".");
  return readLook({ scene, light, layout, letters });
}

/** The light of an hour in India. */
const lightAt = (minute: number): Light => (minute < 300 ? "night" : minute < 660 ? "morning" : minute < 990 ? "day" : minute < 1140 ? "evening" : "night");
export const lightOf = ({ light }: Look, minute: number): Light => (light === "clock" ? lightAt(minute) : light);
export const helloAt = (minute: number) => (afterMidnight(minute) ? "Good evening" : minute < 720 ? "Good morning" : minute < 1020 ? "Good afternoon" : "Good evening");
