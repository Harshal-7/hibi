// node join.mjs out.png height a.png b.png ...   (puts pictures side by side at one height)
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";
const [out, h, ...files] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }), p = await b.newPage({ viewport: { width: 2400, height: 1200 } });
await p.setContent(`<style>body{margin:0;background:#777}div{display:inline-flex;gap:14px}img{height:${h}px;display:block}</style><div>${files.map((f) => `<img src="data:image/png;base64,${readFileSync(f).toString("base64")}">`).join("")}</div>`);
await p.waitForTimeout(300); await (await p.$("div")).screenshot({ path: out }); await b.close();
