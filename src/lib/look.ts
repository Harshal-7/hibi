import * as road from "@/scene/road.mjs";

/**
 * How Hibi looks. Everything that depends on the picture, the layout or the letters reads it from here,
 * so a settings page can swap them later (plan: `design-settings`). A new picture is one more entry in
 * SCENES plus its colours from `pnpm scene`.
 */
export const SCENES = { road };
export type Look = { scene: keyof typeof SCENES; layout: "around"; letters: "clean" };
export const LOOK: Look = { scene: "road", layout: "around", letters: "clean" };

export type Light = "morning" | "day" | "evening" | "night";
/** The sky follows the clock in India. */
export const lightAt = (minute: number): Light => (minute < 300 ? "night" : minute < 660 ? "morning" : minute < 990 ? "day" : minute < 1140 ? "evening" : "night");
export const helloAt = (minute: number) => (minute < 240 ? "Good evening" : minute < 720 ? "Good morning" : minute < 1020 ? "Good afternoon" : "Good evening");
