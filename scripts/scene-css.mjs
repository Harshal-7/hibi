// Works out the colours of every picture for morning, day, evening and night: pnpm scene
// Writes src/scene/skins.css. Run it after changing a drawing's materials or times.mjs.
import { readdirSync, writeFileSync } from "node:fs";

import { palette } from "../src/scene/draw.mjs";
import { ORDER, TIMES } from "../src/scene/times.mjs";
import { walker } from "../src/scene/walker.mjs";

const dir = new URL("../src/scene/", import.meta.url), colours = new Set(), skins = [];
for (const file of readdirSync(dir).filter((f) => f.endsWith(".mjs")).sort()) {
  const s = await import(new URL(file, dir)), name = file.slice(0, -4), own = new Set();
  // The other files here are tools to draw with.
  if (!s.meta) continue;
  const drawing = s.art() + s.css + s.mount + walker, used = ([k, x]) => !/^(#|transparent)/.test(x) || k === s.meta.ground || new RegExp(`(--|")${k}[)"]`).test(drawing);
  skins.push(s.css.trim(), ...ORDER.map((t) => {
    const v = Object.entries(palette(s.materials, TIMES[t], s.times?.[t])).filter(used);
    for (const [k, x] of v) if (/^#/.test(x)) own.add(k);
    return `:is(.pic,.tint)[data-scene=${name}][data-time=${t}]{--ground:var(--${s.meta.ground});${v.map(([k, x]) => `--${k}:${x}`).join(";")}}`;
  }), `.pic[data-scene=${name}]{transition:${[...own].map((k) => `--${k} 1s`).join(",")}}`);
  own.forEach((k) => colours.add(k));
  console.log(`${name}: ${own.size} colours`);
}
// Behind the page is the sky of the light. Phones colour their own bars with it.
const skies = ORDER.map((t, i) => `${i ? `:is(html,body):has(.app[data-time=${t}])` : "html,body"}{background:${TIMES[t].vars.sky1}}`);
// Registered as colours, so the light can fade from one time of day to the next.
const props = [...colours].map((k) => `@property --${k}{syntax:"<color>";inherits:true;initial-value:#888}`);
writeFileSync(new URL("skins.css", dir), ["/* Made by `pnpm scene`. Don't edit by hand. */", ...skies, ...props, ...skins, ""].join("\n"));
