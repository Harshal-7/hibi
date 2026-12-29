// Preview tool. Renders one scene to PNG so you can look at it.
//   node view.mjs <scene> sheet               -> shots/<scene>-sheet.png   (4 times of day as a wide band, a full laptop window, two phone crops)
//   node view.mjs <scene> wide <time> [k]     -> shots/<scene>-wide-<time>.png  (1440 x 900, whole window)
//   node view.mjs <scene> art <time> [k]      -> shots/<scene>-art-<time>.png   (the whole drawing, edge to edge)
//   node view.mjs <scene> crop <time> x y w h [k] -> shots/<scene>-crop-<time>.png (zoom on part of the drawing, in drawing units)
//   node view.mjs <scene> check               -> counts, missing colours, page errors (run before you finish)
import { mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { palette } from "./lib.mjs";
import { ORDER, TIMES } from "./times.mjs";
const here = dirname(fileURLToPath(import.meta.url)), [id, mode, ...a] = process.argv.slice(2);
const sc = await import(`./scenes/${id}.mjs?${Date.now()}`), N = +(process.env.N || 7);
export const varsFor = (s, t) => palette(s.materials, TIMES[t], s.times?.[t]);
import { chromium } from "playwright-core";

const cells = {
  sheet: [
    ...ORDER.map((t, i) => ({ w: 1100, h: 400, t, k: [1, 3, 4, N][i], safe: { l: 420, t: 50, r: 40, b: 60 } })),
    { w: 1100, h: 690, t: "evening", k: 3, safe: { l: 350, t: 110, r: 30, b: 150 } },
    { w: 390, h: 420, t: "morning", k: 2, safe: { l: 14, t: 130, r: 14, b: 40 }, min: 0.62 },
    { w: 390, h: 690, t: "night", k: 5, safe: { l: 14, t: 150, r: 14, b: 250 }, min: 0.62 },
  ],
  wide: [{ w: 1440, h: 900, t: a[0] || "evening", k: +(a[1] ?? 3), safe: { l: 470, t: 150, r: 40, b: 210 } }],
  art: [{ w: 1600, h: Math.round((1600 * sc.ART.h) / sc.ART.w), t: a[0] || "evening", k: +(a[1] ?? 3), box: [sc.ART.x, sc.ART.y, sc.ART.w, sc.ART.h] }],
  crop: [{ w: 1400, h: Math.round((1400 * +a[4]) / +a[3]) || 800, t: a[0] || "evening", k: +(a[5] ?? 3), box: a.slice(1, 5).map(Number) }],
  check: [{ w: 1440, h: 900, t: "day", k: 0, safe: { l: 0, t: 0, r: 0, b: 0 } }],
}[mode];
const inner = sc.art();
const cell = (c, i) => `<div class="cell t-${c.t}" style="width:${c.w}px;height:${c.h}px;${Object.entries(varsFor(sc, c.t)).map(([k, x]) => `--${k}:${x}`).join(";")}"><svg class="sc sc-${id} ${c.k === N ? "arrived" : ""}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">${inner.replaceAll("U-", `u${i}-`)}</svg></div>`;
const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#888;display:flex;flex-wrap:wrap;gap:8px;width:${mode === "sheet" ? 2208 : cells[0].w}px}.cell{position:relative;overflow:hidden}.sc{position:absolute;inset:0;width:100%;height:100%;display:block}
${readFileSync(`${here}/scene.css`, "utf8")}${sc.css}*{animation-play-state:paused!important;transition:none!important}</style>${cells.map(cell).join("")}
<script>${readFileSync(`${here}/kit.js`, "utf8")}${readFileSync(`${here}/camera.js`, "utf8")}
const mountScene = ${sc.mount.toString()};
const ART=${JSON.stringify(sc.ART)},FOCUS=${JSON.stringify(sc.FOCUS)},CELLS=${JSON.stringify(cells)};
document.querySelectorAll(".cell").forEach((el,i)=>{const c=CELLS[i],svg=el.querySelector("svg"),kit={...SceneKit,add(m,p){return SceneKit.add.call(this,m.replaceAll("U-","u"+i+"-"),p)}};
const s=mountScene(svg,${N},kit);s.done&&s.done(c.k);svg.querySelectorAll("[data-stop]").forEach(e=>e.classList.toggle("done",+e.dataset.stop<=c.k));s.place(s.stops[c.k],false);
const vb=c.box||frameScene({w:c.w,h:c.h},c.safe,ART,FOCUS,s.point(s.stops[c.k]),c.min);svg.setAttribute("viewBox",vb.map(v=>v.toFixed(2)).join(" "));window.S=s;});</script>`;
const b = await chromium.launch({ channel: "chrome" }), p = await b.newPage({ viewport: { width: mode === "sheet" ? 2208 : cells[0].w, height: 900 } }), errs = [];
p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
await p.setContent(html); await p.waitForTimeout(250);
mkdirSync(`${here}/shots`, { recursive: true });
const known = new Set(ORDER.flatMap((t) => Object.keys(varsFor(sc, t)))), used = new Set([...(inner + sc.mount.toString() + sc.css).matchAll(/var\(--([\w-]+)/g)].map((m) => m[1]).filter((x) => x !== "display"));
const missing = [...used].filter((x) => !known.has(x));
if (mode === "check") {
  const info = await p.evaluate((n) => { const svg = document.querySelector("svg"), s = window.S; const pts = s.stops.map((l) => { const q = s.point(l); return [Math.round(q.x), Math.round(q.y)]; }); for (let i = 0; i <= 40; i++) s.place((s.stops[n] - s.stops[0]) * (i / 40) + s.stops[0], true); return { nodes: svg.querySelectorAll("*").length, stops: s.stops.length, rising: s.stops.every((x, i, a) => !i || x > a[i - 1]), pts, nan: /NaN|undefined/.test(svg.outerHTML) }; }, N);
  console.log(JSON.stringify({ ...info, kb: Math.round(inner.length / 1024), missingColours: missing, errors: errs }));
} else {
  const file = `${here}/shots/${id}-${mode}${mode === "sheet" ? "" : "-" + (a[0] || "evening")}.png`;
  await p.screenshot({ path: file, fullPage: true });
  console.log(file, missing.length ? "MISSING COLOURS " + missing.join(",") : "", errs.length ? "ERRORS " + errs.join(" | ") : "ok");
}
await b.close();
