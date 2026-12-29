// Bundles scenes, styles and script into one local page.
//   node build.mjs <out.html> [scene,scene...]          the Today page picker
//   node build.mjs <out.html> road round1               all round 1 pages, in the chosen look
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { palette } from "./lib.mjs";
import { ORDER, TIMES } from "./times.mjs";
const here = dirname(fileURLToPath(import.meta.url)), out = process.argv[2];
const round1 = process.argv[4] === "round1";
const want = (process.argv[3] || "road,fort,train").split(",").filter((s) => existsSync(`${here}/scenes/${s}.mjs`));
const file = (p) => readFileSync(`${here}/${p}`, "utf8");

// Icons: Lucide (ISC licence), from the app's own packages.
const lucide = `${here}/../../node_modules/lucide-react/dist/esm/icons/`;
const NAMES = ["sun", "calendar-days", "list-checks", "repeat", "flag", "ellipsis", "plus", "chevron-left", "chevron-right", "check", "flame", "send", "code-xml", "video", "dumbbell", "globe", "moon-star", "square-check-big", "car", "footprints", "train-front", "sunrise", "sunset", "moon", "maximize", "arrow-left", "laptop", "smartphone", "copy", "rotate-ccw", "mountain", "sparkles", ...(round1 ? ["cake", "lock", "eye-off", "download", "pencil", "minus", "x", "book-open", "zap", "shopping-basket", "trash-2", "graduation-cap", "clock", "hourglass", "target", "phone", "heart", "coffee", "music", "plane", "wallet"]  : [])];
const ICONS = Object.fromEntries(await Promise.all(NAMES.map(async (n) => {
  let src = readFileSync(`${lucide}${n}.mjs`, "utf8"); const other = !src.includes("__iconData =") && src.match(/from '\.\/(.+?)\.mjs'/); // some names only point to a newer one
  if (other) src = readFileSync(`${lucide}${other[1]}.mjs`, "utf8");
  const { node } = Function(`return ${src.match(/__iconData = (\{[\s\S]*?\n\});/)[1]}`)();
  return [n, node.map(([t, a]) => `<${t} ${Object.entries(a).filter(([k]) => k !== "key").map(([k, x]) => `${k}="${x}"`).join(" ")}/>`).join("")];
})));

const scenes = {}; let skins = "", sceneCss = "", names = new Set();
for (const id of want) {
  const s = await import(`./scenes/${id}.mjs`);
  scenes[id] = s;
  for (const t of ORDER) {
    const v = palette(s.materials, TIMES[t], s.times?.[t]);
    for (const [k, x] of Object.entries(v)) if (/^#/.test(x)) names.add(k);
    // --mark belongs to the page as well, so the drawing's colours stay inside the picture.
    skins += `.app[data-scene=${id}][data-time=${t}] .pic{--ground:var(--${s.meta.ground || "land3b"});${Object.entries(v).map(([k, x]) => `--${k}:${x}`).join(";")}}\n`;
  }
  sceneCss += s.css;
}
const props = [...names].map((n) => `@property --${n}{syntax:"<color>";inherits:true;initial-value:#888}`).join("");
// Only colours the page itself doesn't use may be registered globally.
const b64 = (p) => readFileSync(`${here}/fonts/${p}`).toString("base64");
const face = (n, f, w) => `@font-face{font-family:"${n}";src:url(data:font/woff2;base64,${b64(f)}) format("woff2");font-weight:${w};font-display:block}`;
const fonts = face("Geist", "geist.woff2", "100 900") + face("Baloo 2", "baloo.woff2", "400 800") + face("Nunito", "nunito.woff2", "200 1000") + face("Bricolage Grotesque", "bricolage.woff2", "200 800");
const js = `const ICONS=${JSON.stringify(ICONS)};\n${file("kit.js")}\n${file("camera.js")}\nconst SCENES={${want.map((id) => `${id}:{meta:${JSON.stringify(scenes[id].meta)},ART:${JSON.stringify(scenes[id].ART)},FOCUS:${JSON.stringify(scenes[id].FOCUS)},art:${JSON.stringify(scenes[id].art())},mount:${scenes[id].mount.toString()}}`).join(",\n")}};\n${file("app.js")}\n${round1 ? file("pages.js") + "\n" + file("composer.js") + "\n" + file("review.js") : file("board.js")}`.replace(/<\/script/gi, "<\\/script");
const html = file("board.html").replace("/*CSS*/", () => `${fonts}${props}\n${file("scene.css")}${sceneCss}\n${file("app.css")}\n${skins}\n.pic{transition:${[...names].map((n) => `--${n} 1s`).join(",")}}\n${file("board.css")}${round1 ? file("pages.css") + file("composer.css") : ""}`).replace("Hibi: pick your Today page", round1 ? "Hibi: round 1 pages" : "Hibi: pick your Today page").replace("/*JS*/", () => js);
mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, html);
console.log(`${out}: ${(html.length / 1024).toFixed(0)} KB, scenes ${want.join(", ")}, ${names.size} colours`);
