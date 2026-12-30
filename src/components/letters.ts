import { preload } from "react-dom";

import { FONT_FILES, type Look } from "@/lib/look";

/** Fetches the fonts with the page, so the words don't change shape after the first paint. */
export function preloadLetters(letters: Look["letters"]) {
  for (const name of FONT_FILES[letters]) preload(`/fonts/${name}.woff2`, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
}
