// Works out each picture's colours for morning, day, evening and night: pnpm scene
// Writes src/scene/<name>.css. Run it after changing a drawing's materials or times.mjs.
import { readFileSync, writeFileSync } from "node:fs";

import { palette } from "../src/scene/draw.mjs";
import { ORDER, TIMES } from "../src/scene/times.mjs";

for (const name of ["road"]) {
  const s = await import(`../src/scene/${name}.mjs`), colours = new Set();
  const skins = ORDER.map((t) => {
    const v = palette(s.materials, TIMES[t], s.times?.[t]);
    for (const [k, x] of Object.entries(v)) if (/^#/.test(x)) colours.add(k);
    return `.app[data-scene=${name}][data-time=${t}] .pic{--ground:var(--${s.meta.ground});${Object.entries(v).map(([k, x]) => `--${k}:${x}`).join(";")}}`;
  });
  // Registered as colours, so the light can fade from one time of day to the next.
  const props = [...colours].map((k) => `@property --${k}{syntax:"<color>";inherits:true;initial-value:#888}`);
  writeFileSync(`src/scene/${name}.css`, ["/* Made by `pnpm scene`. Don't edit by hand. */", ...props, readFileSync("src/scene/scene.css", "utf8").trim(), s.css.trim(), ...skins, `.pic{transition:${[...colours].map((k) => `--${k} 1s`).join(",")}}`, ""].join("\n"));
  console.log(`src/scene/${name}.css: ${colours.size} colours`);
}
