// Uses every round 1 page the way a person would. node test-round1.mjs <abs file>
import { chromium } from "playwright-core";
const url = "file://" + process.argv[2]; let ok = 0, bad = 0; const is = (n, c, x = "") => { c ? ok++ : bad++; if (!c) console.log("FAIL", n, x); };
const b = await chromium.launch({ channel: "chrome" });
const open = async (hash, w = 1470, h = 734) => { const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce" }), p = await c.newPage(); p.setDefaultTimeout(4000); p.errs = []; p.on("pageerror", (e) => p.errs.push(e.message)); p.on("console", (m) => m.type() === "error" && p.errs.push(m.text())); await p.goto(url + hash); await p.waitForTimeout(200); return p; };
const D = (p, f) => p.evaluate(f), T = (p, s) => p.locator(s).first().innerText();
const run = async (phone) => {
  const n = phone ? "phone " : "laptop ", p = await open("#solo&page=Today", phone ? 390 : 1470, phone ? 844 : 734), nav = phone ? ".tabbar" : ".rail";
  const to = async (x) => { if (phone && ["To-dos", "Habits"].includes(x)) { await p.locator(`${nav} [data-name=More]`).click(); await p.locator(`.mlist [data-name="${x}"]`).click(); } else await p.locator(`${nav} [data-name="${x}"]`).click(); await p.waitForTimeout(60); };
  const save = async () => { await p.locator(".cmp .go2, .form .go").click(); await p.waitForTimeout(320); };
  // streak rules
  is(n + "runs", (await D(p, () => HIBI_DAY.habits.map((h) => HIBI_DAY.run(h)).join())) === "20,13,2,17", await D(p, () => HIBI_DAY.habits.map((h) => HIBI_DAY.run(h)).join()));
  is(n + "free then miss", await D(p, () => { const d = HIBI_DAY, h = { days: "every", target: 1, log: {} }; for (let i = 1; i < 20; i++) if (![12, 14].includes(i)) h.log["2027-01-" + String(i).padStart(2, "0")] = 1; return d.state(h, "2027-01-12") === "free" && d.state(h, "2027-01-14") === "miss" && d.run(h) === 5; }));
  is(n + "days to go", await D(p, () => gap(NOW, "2027-07-04") === 165 && gap(NOW, "2027-12-05") === 319));
  // today
  is(n + "8 ticks", (await p.locator(".tick").count()) === 8); is(n + "3 of 8", /^3 of 8/.test(await T(p, ".sub")));
  await p.locator('[data-key="tick-follow"]').click(); is(n + "4 of 8", /^4 of 8/.test(await T(p, ".sub")));
  await p.locator('[data-act=day][data-n="-1"]').click(); is(n + "past day", /Fill in Tuesday/.test(await T(p, "h1")) && /^3 of 5/.test(await T(p, ".sub")), await T(p, ".sub"));
  await p.locator('[data-key="tick-code"]').click(); is(n + "past tick counts", (await D(p, () => HIBI_DAY.run(HIBI_DAY.habits[1]))) === 14 && /^4 of 5/.test(await T(p, ".sub")));
  await p.locator('[data-act=day][data-n="1"]').click(); await p.locator('[data-act=day][data-n="1"]').click(); is(n + "next day", /Plan Thursday/.test(await T(p, "h1"))); await p.locator(".back").click(); is(n + "back", /Good/.test(await T(p, "h1")));
  await p.locator(".heads").click(); is(n + "gift form", (await p.locator(".cmp .tt").inputValue()) === "Gift for Rohan"); await save(); is(n + "gift added", (await p.locator(".tick").count()) === 9);
  if (phone) await p.locator(".plus").click(); const q = p.locator(phone ? ".quick.float input" : ".quick:not(.float) input"); await q.fill("call bank tomorrow 4pm"); await q.press("Enter"); is(n + "quick tomorrow", /Saved for tomorrow, 4:00 pm: Call bank/.test(await T(p, ".toast")), await T(p, ".toast"));
  // close the day
  await p.locator('[data-key="tick-close"]').click(); is(n + "close: only to-dos move", (await p.locator("[data-drop]").count()) === 2 && (await p.locator(".sheet li").count()) === 4, await p.locator(".sheet li").count()); await p.locator("[data-ok]").click(); await p.waitForTimeout(350);
  is(n + "arrived", /at the sea/.test(await T(p, ".sub"))); is(n + "streak 20", (await T(p, "[data-streak]")) === "20"); is(n + "carried over", await D(p, () => HIBI_DAY.todos.find((t) => t.id === "domain").date === "2027-01-21"));
  await D(p, () => HIBI_DAY.reset());
  // to-dos
  await to("To-dos"); is(n + "inbox 3", (await p.locator(".list .row").count()) === 3); await p.locator(".mini").first().click(); is(n + "moved to today", (await p.locator(".list .row").count()) === 2);
  for (const [k, c] of [["today", 3], ["soon", 4], ["someday", 3]]) { await p.locator(`[data-key="list-${k}"]`).click(); is(`${n}list ${k}`, (await p.locator(".list .row").count()) === c, await p.locator(".list .row").count()); }
  await p.locator('[data-key="list-soon"]').click(); const shop = p.locator(".list .row", { hasText: "Weekly shopping" }); await shop.locator(".tick").click(); is(n + "repeat makes the next", await D(p, () => HIBI_DAY.todos.some((t) => t.title === "Weekly shopping" && t.date === "2027-01-31" && !t.done)));
  await p.locator(".list .row", { hasText: "Thank-you" }).locator(".txt").click(); await p.locator(".cmp .tt").fill("Thank them"); await p.locator('[data-key="c-date-2027-01-20"]').click(); await save(); is(n + "to-do changed", await D(p, () => HIBI_DAY.todos.some((t) => t.title === "Thank them" && t.date === NOW)));
  await p.locator('[data-key="list-someday"]').click(); await p.locator(".list .row .txt").first().click(); await p.locator(".cmp [data-del]").click(); await p.waitForTimeout(320); is(n + "to-do deleted", (await p.locator(".list .row").count()) === 2);
  await p.locator(".list .row .txt").first().click(); await p.locator(".tt").fill("Pay rent friday 6pm"); await p.locator(".cmp .cx").click(); await p.waitForTimeout(320); is(n + "close keeps nothing", !(await D(p, () => HIBI_DAY.todos.some((t) => /Pay rent/.test(t.title)))));
  if (phone) await p.locator(".plus").click(); await q.fill("learn chess <b>"); await q.press("Enter"); is(n + "goes to inbox", await D(p, () => HIBI_DAY.todos.some((t) => t.title === "Learn chess <b>" && t.list === "inbox")));
  await p.locator('[data-key="list-inbox"]').click(); is(n + "text stays text", /<b>/.test(await p.locator(".list").innerText()));
  // habits
  await to("Habits"); await p.locator('[data-key="up-read"]').click(); await p.locator('[data-key="up-read"]').click(); is(n + "reading done", /^3 of 4/.test(await T(p, ".sub")) && (await D(p, () => HIBI_DAY.run(HIBI_DAY.habits[3]))) === 18, await T(p, ".sub"));
  await p.locator('[data-key="hb-code"]').click(); is(n + "month grid", /Coding in January/.test(await T(p, "[data-p=hmonth] h2")) && (await p.locator(".mg .free").count()) === 1);
  await p.locator("[data-act=new]").first().click(); await save(); is(n + "needs a name", /name/.test(await T(p, ".err"))); await p.locator(".cmp .tt").fill("Walk"); await p.locator('[data-key="c-type-count"]').click(); await p.locator('[data-n="target"]').fill("6000"); await p.locator('[data-n="unit"]').fill("steps"); is(n + "live line", /Every day · 6000 steps/.test(await T(p, ".story")), await T(p, ".story")); await p.locator('[data-key="c-hday-6"]').click(); await p.locator('[data-key="c-tile-blue"]').count(); is(n + "days picked", /Sat/.test(await T(p, ".story"))); await save(); is(n + "habit added", (await p.locator(".hl li").count()) === 5 && /6000 steps/.test(await T(p, ".hl")));
  // goals
  await to("Goals"); await p.locator('[data-key="g-job-2"]').click(); is(n + "goal step", /3\/5/.test(await T(p, ".gc .big"))); await p.locator("[data-act=word]").click(); await p.locator("[name=word]").fill("Brave"); await save(); is(n + "word", /Brave/.test(await T(p, ".year")));
  await p.locator(".gnew").click(); await p.locator(".cmp .tt").fill("Run 10 km"); await p.locator('[data-key="c-n-step-0"]').fill("Run 2 km"); await p.keyboard.press("Enter"); await p.keyboard.type("Run 5 km"); await p.keyboard.press("Enter"); await save(); is(n + "goal added", (await p.locator(".gc").count()) === 4 && (await D(p, () => HIBI_DAY.goals[3].steps.length)) === 2);
  is(n + "goal card in view", await D(p, () => { const r = [...document.querySelectorAll(".gc")].map((x) => x.getBoundingClientRect()); return r.every((x) => x.right <= innerWidth + 1 && x.width > 200); }));
  // calendar
  await to("Calendar"); is(n + "month", (await p.locator(".md").count()) === 35 && /January 2027/.test(await T(p, ".c-t"))); await p.locator('[data-key="d-2027-01-22"]').click(); is(n + "day list", /Call with the designer/.test(await T(p, "[data-p=calday]")));
  await p.locator("[data-p=calday] .new").click(); is(n + "form day", /Fri, 22 Jan/.test(await T(p, ".story"))); await p.locator(".cmp .tt").fill("Dentist"); await p.locator('[data-key="c-time-set"]').click(); await p.locator('[data-n="min"]').fill("17:00"); await p.locator('[data-key="c-more-len"]').click(); is(n + "time read", /5:00 pm to 6:15 pm/.test(await T(p, ".story")), await T(p, ".story")); await p.locator('[data-n="len"]').fill("30 min"); await save(); is(n + "half an hour", await D(p, () => HIBI_DAY.events.at(-1).len === 30 && HIBI_DAY.events.at(-1).min === 1020)); is(n + "event added", /Dentist/.test(await T(p, "[data-p=calday]")));
  await p.locator('[data-key="c+"]').click(); is(n + "February", /February 2027/.test(await T(p, ".c-t")) && (await p.locator(".md").count()) === 28); for (let i = 0; i < 6; i++) await p.locator('[data-key="c+"]').click(); is(n + "August has 6 rows", (await p.locator(".md").count()) === 42); await p.locator(".tdy").click();
  await p.locator('[data-key="v-week"]').click(); is(n + "week", /18 to 24/.test(await T(p, ".c-t"))); await p.locator('[data-key="v-day"]').click(); is(n + "day view", (await p.locator(".ev:visible").count()) === 3); await p.locator('[data-key="s-todo"]').click(); is(n + "filter", (await p.locator(".ev:visible").count()) === 1);
  is(n + "nothing sticks out", await D(p, () => document.querySelector(".scroll").scrollWidth <= innerWidth));
  // private, lock
  await to("More"); await p.locator("[data-key=hide]").click(); await to("Goals"); is(n + "hidden", /blur/.test(await p.locator(".gc h2").first().evaluate((e) => getComputedStyle(e).filter))); await p.keyboard.press("h"); is(n + "key H", !(await D(p, () => HIBI_DAY.hide)));
  await to("More"); await p.locator('[data-name="Lock"]').click(); await p.waitForTimeout(80); is(n + "lock hides pages", (await p.locator(".rail,.panel,.wid").count()) === 0 && !(await p.locator(".tabbar").isVisible())); await p.locator(".lock input").fill("x"); await p.locator(".lock button").click(); is(n + "opens", (await p.locator(".tick").count()) > 5);
  is(n + "no errors", !p.errs.length, p.errs.join(" | ")); await p.context().close();
};
await run(false); await run(true);
{ // the page around it
  const p = await open("", 1440, 900); await p.locator('[data-pg="Habits"]').click(); is("both devices follow", (await p.locator(".hl").count()) === 2); await p.locator(".frame.lap .rail [data-name=Goals]").click(); is("bar follows", (await p.locator('[data-pg="Goals"]').getAttribute("aria-pressed")) === "true"); await p.locator('.frame.lap [data-key="g-n4-0"]').click(); is("phone follows", (await p.locator('.frame.pho [data-key="g-n4-0"]').getAttribute("aria-checked")) === "true");
  await p.locator('[data-ok="Today"]').click(); await p.locator('[data-note="Goals"]').fill("Bigger cards"); await p.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: (t) => ((window.T = t), Promise.resolve()) } })); await p.locator("[data-copy]").click(); is("answer", /Good: Today\.\nChange Goals: Bigger cards\nNot checked:/.test(await p.evaluate(() => window.T)), await p.evaluate(() => window.T)); await p.reload(); is("answer kept", (await p.locator('[data-note="Goals"]').inputValue()) === "Bigger cards"); is("board no errors", !p.errs.length, p.errs.join());
  for (const w of [390, 569, 900]) { await p.setViewportSize({ width: w, height: 800 }); await p.waitForTimeout(80); is("board fits " + w, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); }
}
await b.close(); console.log(`${ok} ok, ${bad} failed`);
