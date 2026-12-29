// Reads every visible word and compares its colour with the real pixels behind it. node contrast.mjs <abs file> [scenes]   or   <round1.html> round1
import { chromium } from "playwright-core";
const file = process.argv[2], scenes = (process.argv[3] || "road,fort,train").split(",");
const jobs = []; for (const s of scenes) for (const l of ["top", "around", "route"]) for (const [w, h] of [[1440, 900], [1470, 734], [390, 844]]) jobs.push({ s, l, w, h });
if (process.argv[3] === "round1") { jobs.length = 0; for (const [page, view] of [["Today"], ["To-dos"], ["Calendar"], ["Calendar", "week"], ["Calendar", "day"], ["Habits"], ["Goals"], ["More"], ["Lock"]]) for (const [w, h] of [[1470, 734], [390, 844]]) jobs.push({ page, view, w, h }); }
const b = await chromium.launch({ channel: "chrome" }), bad = new Map(); let words = 0, low = 99, screens = 0;
const one = async (j) => {
  if (j.page) {
    const c = await b.newContext({ viewport: { width: j.w, height: j.h }, reducedMotion: "reduce" }), p = await c.newPage(); j.s = "road"; j.l = j.page + (j.view || "");
    for (const t of ["morning", "day", "evening", "night"]) { await p.goto("about:blank"); await p.goto(`file://${file}#solo&page=${j.page}&time=${t}${j.view ? "&view=" + j.view : ""}`); await p.waitForTimeout(350); screens++; j.t = t; j.done = 3; await check(p, j, true); }
    return c.close();
  }
  const c = await b.newContext({ viewport: { width: j.w, height: j.h }, reducedMotion: "reduce" }), p = await c.newPage();
  const letters = process.argv[4] || { top: "stone", around: "round", route: "clean" }[j.l];
  await p.goto(`file://${file}#solo&scene=${j.s}&layout=${j.l}&letters=${letters}&time=morning&done=0`); await p.waitForTimeout(300);
  for (const done of [0, 1, 2, 3, 4, 5, 6, 7]) for (const t of ["morning", "day", "evening", "night"]) { const all = done === 3 || (done === 7 && t === "night"); if (!all && (j.w === 1440 || !["evening", "night"].includes(t))) continue; screens++; j.t = t; j.done = done; await state(p, t, done); await check(p, j, all); } // every word at 3 done and at the end; at the other stops only the words over the picture, at the two hardest times
  await c.close();
};
const state = (p, t, done) => p.evaluate(async ([t, done]) => { document.querySelector("style.hide")?.remove(); HIBI.day.items.forEach((x, i) => { if (HIBI.day.done.has(x.id) !== i < done) HIBI.day.toggle(x.id); }); HIBI.set({ time: t }); await new Promise((r) => setTimeout(r, 70)); }, [t, done]);
const check = async (p, j, all) => {
  const list = await p.evaluate((all) => {
    const out = [], w = document.createTreeWalker(document.querySelector(".app"), NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode()); ) {
      const t = n.data.trim(), e = n.parentElement; if (!t || e.closest("svg,.status") || (!all && !e.closest(".hello,.date,.pills,.logo"))) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      const q = r.getClientRects()[0]; if (!q || q.width < 3 || q.top < 0 || q.bottom > innerHeight || q.right > innerWidth) continue;
      const hit = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); if (!hit || !(e === hit || e.contains(hit) || hit.contains(e))) continue;
      const cs = getComputedStyle(e); if (cs.visibility === "hidden") continue;
      let o = 1; for (let a = e; a; a = a.parentElement) o *= +getComputedStyle(a).opacity; if (o < 0.05) continue;
      out.push({ t: t.slice(0, 40), c: cs.color, o, size: parseFloat(cs.fontSize), bold: +cs.fontWeight >= 650, x: q.x, y: q.y, w: q.width, h: q.height, cls: (e.className || e.tagName) + "<" + (e.parentElement.className || e.parentElement.tagName) });
    }
    const s = document.createElement("style"); s.className = "hide"; s.textContent = ".app :not(svg *){color:transparent!important;text-shadow:none!important}"; document.head.append(s);
    return out;
  }, all);
  if (!list.length) return;
  const clip = all ? { x: 0, y: 0, width: j.w, height: j.h } : { x: 0, y: 0, width: j.w, height: Math.min(j.h, Math.ceil(Math.max(...list.map((e) => e.y + e.h))) + 2) };
  const png = (await p.screenshot({ clip })).toString("base64");
  const res = await p.evaluate(async ([png, list]) => {
    const im = await createImageBitmap(await (await fetch("data:image/png;base64," + png)).blob()), cv = new OffscreenCanvas(im.width, im.height), g = cv.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0);
    const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), L = (r, gg, bb) => 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(bb);
    const rgb = (c) => { g.clearRect(0, 0, 1, 1); g.fillStyle = c; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return [...d].map((v, i) => (i < 3 ? v : v / 255)); };
    return list.map((e) => {
      const d = g.getImageData(Math.floor(e.x), Math.floor(e.y + e.h * 0.2), Math.max(1, Math.ceil(e.w)), Math.max(1, Math.floor(e.h * 0.6))).data, [r, gg, bb, a] = rgb(e.c), al = a * e.o, all = [];
      for (let i = 0; i < d.length; i += 4 * 3) { const B = [d[i], d[i + 1], d[i + 2]], T = [r, gg, bb].map((v, k) => v * al + B[k] * (1 - al)), x = L(...T), y = L(...B); all.push((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)); }
      all.sort((m, n) => m - n); return { ...e, k: all[Math.floor(all.length * 0.08)] };
    });
  }, [png, list]);
  for (const e of res) { words++; low = Math.min(low, e.k); const need = e.size >= 24 || (e.size >= 18.66 && e.bold) ? 3 : 4.5; if (e.k < need) { const key = `${e.cls} "${e.t}" ${e.c} ${e.size}px`; const v = bad.get(key) || { k: 99, at: [] }; v.k = Math.min(v.k, e.k); v.at.push(`${j.s}/${j.l}/${j.t}/${j.w}/${j.done}`); bad.set(key, v); } }
};
const q = [...jobs]; await Promise.all([0, 1, 2].map(async () => { while (q.length) await one(q.shift()); })); await b.close();
console.log(`${screens} screens, ${words} texts, lowest ${low.toFixed(2)}, too faint: ${bad.size}`);
for (const [k, v] of [...bad].sort((a, b) => a[1].k - b[1].k).slice(0, 40)) console.log(v.k.toFixed(2), k, "|", v.at.slice(0, 4).join(" "), v.at.length > 4 ? `+${v.at.length - 4}` : "");
