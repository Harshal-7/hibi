// node ui.mjs '[{"name":"x","w":1440,"h":900,"q":"scene=road&layout=top"}]' [file]
import { chromium } from "playwright-core";
const jobs = JSON.parse(process.argv[2]), url = "file://" + (process.argv[3] || `${process.cwd()}/dev.html`);
const b = await chromium.launch({ channel: "chrome" });
const shoot = async (j) => {
  const p = await b.newPage({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: j.dpr || 1 }), errs = [];
  p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  await p.goto(url + (j.q ? "#" + (j.raw ? "" : "solo&") + j.q : "")); await p.waitForTimeout(j.wait ?? 350);
  if (j.js) { const r = await p.evaluate(j.js); if (r !== undefined) console.log(j.name, JSON.stringify(r)); await p.waitForTimeout(j.after ?? 500); }
  await p.screenshot({ path: `shots/${j.name}.png`, fullPage: !!j.full }); console.log(j.name, errs.length ? "ERRORS " + errs.join(" | ") : "ok"); await p.close();
};
const queue = [...jobs]; await Promise.all([0, 1, 2].map(async () => { while (queue.length) await shoot(queue.shift()); }));
await b.close();
