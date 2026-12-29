// Uses the page the way a person would. node test.mjs <file> [scene,scene]
import { chromium } from "playwright-core";
const url = "file://" + process.argv[2], scenes = (process.argv[3] || "road,fort,train").split(",");
let ok = 0, bad = 0; const is = (n, c, x = "") => { c ? ok++ : bad++; if (!c) console.log("FAIL", n, x); };
const b = await chromium.launch({ channel: "chrome" });
const open = async (hash, w = 1440, h = 900, calm = false) => { const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: calm ? "reduce" : "no-preference" }), p = await c.newPage(); p.errs = []; p.on("pageerror", (e) => p.errs.push(e.message)); p.on("console", (m) => m.type() === "error" && p.errs.push(m.text())); await p.goto(url + hash); await p.waitForTimeout(250); return p; };
const app = async (scene, layout) => {
  const n = `${scene}/${layout}`, calm = layout !== "top", p = await open(`#solo&scene=${scene}&layout=${layout}&done=0`, 1440, 900, calm); // one layout per scene runs with movement on
  const sub = () => p.locator(".sub .s").innerText(), at = () => p.evaluate(() => { const e = document.querySelector('.pic [data-id="mover"]').firstElementChild; const m = e.getCTM(), v = document.querySelector(".pic svg").getCTM().inverse().multiply(m); return [v.e, v.f]; });
  is(n + " starts at 0", (await sub()).startsWith("0 of 7"), await sub());
  let last = await at(); const far = [];
  const boxes = p.locator(".tick"); is(n + " 7 ticks", (await boxes.count()) === 7, await boxes.count());
  for (const [i, id] of ["jp", "code", "mock", "follow", "gym", "domain"].entries()) {
    await p.locator(`[data-key="tick-${id}"]`).click(); await p.waitForTimeout(40);
    is(`${n} ${id} counted`, (await sub()).startsWith(`${i + 1} of 7`), await sub());
    is(`${n} ${id} checked`, (await p.locator(`[data-key="tick-${id}"]`).getAttribute("aria-checked")) === "true");
  }
  await p.waitForTimeout(calm ? 60 : 2700); let now = await at(); is(n + " traveller moved", Math.hypot(now[0] - last[0], now[1] - last[1]) > 300, [last, now]);
  await p.locator('[data-key="tick-domain"]').click(); is(n + " untick", (await sub()).startsWith("5 of 7"), await sub());
  await p.locator('[data-key="tick-close"]').click(); is(n + " close opens", await p.locator(".sheet").isVisible());
  await p.locator("[data-drop=domain]").click(); is(n + " drop", (await p.locator("[data-drop=domain]").innerText()) === "Dropped");
  await p.locator("[data-mood='4']").click(); await p.locator("[data-ok]").click(); await p.waitForTimeout(300);
  is(n + " arrived", await p.locator(".pic svg").evaluate((e) => e.classList.contains("arrived"))); is(n + " day done words", /done/i.test(await sub()), await sub());
  is(n + " streak 20", (await p.locator("[data-streak]").first().innerText()) === "20"); is(n + " sheet gone", (await p.locator(".sheet").count()) === 0);
  await p.evaluate(() => HIBI.day.reset()); await p.waitForTimeout(60); is(n + " reset", (await sub()).startsWith("0 of 7"), await sub());
  const q = p.locator(".quick:not(.float) input"); await q.fill("call bank tomorrow 4pm"); is(n + " reads date", /Tomorrow, 4:00 pm/.test(await p.locator(".quick:not(.float) output").innerText()));
  await q.press("Enter"); is(n + " saved for tomorrow", /tomorrow, 4:00 pm: Call bank/.test(await p.locator(".toast").innerText()), await p.locator(".toast").innerText()); is(n + " list same", (await p.locator(".tick").count()) === 7);
  await q.fill("buy milk at 6"); await q.press("Enter"); is(n + " added today", (await p.locator(".tick").count()) === 8 && /of 8/.test(await sub()), await sub());
  is(n + " nine marks at most", (await p.locator(".pic [data-stop]").count()) <= 9);
  const wide = await p.evaluate(() => [...document.querySelectorAll(".app *")].filter((e) => !e.closest("svg") && !e.closest(".quick.float,.sr,.toast,.tabbar") && e.offsetParent && e.getBoundingClientRect().right > innerWidth + 1).length); is(n + " nothing off the side", wide === 0, wide);
  is(n + " no errors", !p.errs.length, p.errs.join(" | ")); await p.context().close();
};
const board = async () => {
  const p = await open("", 1440, 1000), subs = () => p.locator(".stage .sub .s").allInnerTexts();
  is("board both start 3", (await subs()).every((t) => t.startsWith("3 of 7")), await subs());
  await p.locator(".frame.pho [data-key=tick-follow]").click(); is("phone tick moves laptop", (await subs()).every((t) => t.startsWith("4 of 7")), await subs());
  await p.locator("[data-again]").click(); is("start again", (await subs()).every((t) => t.startsWith("3 of 7")));
  for (const s of scenes) { await p.locator(`.opt:has([name=scene][value=${s}])`).click(); is("scene " + s, (await p.locator(".stage .app").evaluateAll((x) => x.map((e) => e.dataset.scene))).every((x) => x === s)); }
  await p.locator(".opt:has([name=layout][value=route])").click(); await p.locator(".opt:has([name=letters][value=round])").click(); await p.locator(".opt:has([name=keep][value=one])").click();
  const st = await p.locator(".stage .app").evaluateAll((x) => x.map((e) => [e.dataset.layout, e.dataset.letters].join())); is("mix on both", st.every((x) => x === "route,round"), st);
  await p.locator(".bar2 [data-time-set=night]").click(); is("night on both", (await p.locator(".stage .app").evaluateAll((x) => x.map((e) => e.dataset.time))).every((x) => x === "night"));
  await p.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject() } })); await p.locator("[data-copy]").click(); const t = await p.locator(".send textarea").inputValue(); is("answer text", /my mix: .* picture, day as a route, round letters\. Only this picture\./.test(t), t);
  await p.reload(); await p.waitForTimeout(250); is("remembered", await p.locator("[name=layout][value=route]").isChecked());
  await p.locator(".idea").first().click(); is("idea 1 chosen", await p.locator("[name=idea]").first().isChecked() && await p.locator("[name=layout][value=top]").isChecked());
  await p.locator(".frame.pho [data-act=add]").click(); await p.waitForTimeout(320); await p.locator(".frame.pho .quick.float input").fill("water plants"); await p.locator(".frame.pho .quick.float input").press("Enter"); is("phone add", (await subs()).every((t) => /of 8/.test(t)), await subs());
  await p.locator("[data-full=laptop]").click(); await p.waitForTimeout(500); is("full size", await p.locator(".full .app").isVisible()); await p.locator("[data-back]").click(); await p.waitForTimeout(500); is("back", await p.locator(".ideas").isVisible());
  is("page no sideways scroll", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); is("board no errors", !p.errs.length, p.errs.join(" | ")); await p.context().close();
};
const jobs = [board, ...scenes.flatMap((s) => ["top", "around", "route"].map((l) => () => app(s, l)))];
await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await jobs.shift()().catch((e) => { bad++; console.log("FAIL", e.message.split("\n").slice(0, 3).join(" ")); }); }));
console.log(`${ok} ok, ${bad} failed`); await b.close();
