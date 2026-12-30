// Clicks through round2.html as someone would, on a laptop and a phone, and reads every page for faint words, small buttons and
// sideways scrolling. Takes about a minute.
//   node test.mjs [folder for pictures of what opens]
import { mkdirSync } from "node:fs";
import { PAGES, SIZES, start } from "./open.mjs";

const { browser, open, wrong } = await start(), shots = process.argv[2], bad = [];
if (shots) mkdirSync(shots, { recursive: true });
let passed = 0, low = 99, words = 0;
const is = (name, ok, more = "") => { if (ok) passed++; else bad.push(`${name}${more ? `: ${more}` : ""}`); };

/** Every word against the real pixels behind it: at least 4.5 to 1. */
async function faint(p) {
  await p.waitForTimeout(350);
  const list = await p.evaluate(() => {
    const out = [], walk = document.createTreeWalker(document.querySelector(".app"), NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode()); ) {
      const t = n.data.trim(), e = n.parentElement;
      if (!t || e.closest(".sr,select")) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      const q = r.getClientRects()[0];
      if (!q || q.width < 3 || q.top < 0 || q.bottom > innerHeight || q.left < 0 || q.right > innerWidth) continue;
      const hit = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2), svg = e.closest("svg");
      if (svg ? !e.closest(".lamps") : !hit || !(e === hit || e.contains(hit) || hit.contains(e))) continue;
      if (e.closest(":disabled,[aria-disabled=true],.out")) continue;
      // Two things the app of today already has: an icon that fades on a ticked row, and the large sum on the sea (4.47).
      if (e.closest(".done .tile,.m-sum>b")) continue;
      // A word that is just scrolling out of a list fades on purpose.
      let gone = false; for (let a = e.parentElement; a && !a.matches(".app"); a = a.parentElement) if (a.scrollHeight > a.clientHeight + 1 && getComputedStyle(a).overflowY === "auto") { const b = a.getBoundingClientRect(), edge = getComputedStyle(a).maskImage === "none" ? 0 : 26; if (q.top < b.top + edge || q.bottom > b.bottom - edge) gone = true; }
      if (gone && e.closest(".p-body,.hs,.wks,.tail,.habits,.goals,.plain")) continue;
      const bar = document.querySelector(".tabbar"); if (bar.offsetHeight && !bar.contains(e) && q.bottom > bar.getBoundingClientRect().top - 24) continue;
      const css = getComputedStyle(e);
      let o = 1; for (let a = e; a; a = a.parentElement) o *= +getComputedStyle(a).opacity;
      if (css.visibility !== "hidden" && o > 0.05) out.push({ t: t.slice(0, 40), c: svg ? css.fill : css.color, o, size: parseFloat(css.fontSize), bold: +css.fontWeight >= 650, x: q.x, y: q.y, w: q.width, h: q.height });
    }
    const s = document.createElement("style"); s.id = "hide"; s.textContent = ".app.app.app.app :not(svg *){color:transparent!important;transition:none!important}.lamps text{fill:transparent!important}"; document.head.append(s);
    return out;
  });
  const png = (await p.screenshot()).toString("base64");
  const res = await p.evaluate(async ([png, list]) => {
    document.getElementById("hide").remove();
    const im = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob()), g = new OffscreenCanvas(im.width, im.height).getContext("2d", { willReadFrequently: true });
    g.drawImage(im, 0, 0);
    const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), L = (x) => 0.2126 * lin(x[0]) + 0.7152 * lin(x[1]) + 0.0722 * lin(x[2]), one = new OffscreenCanvas(1, 1).getContext("2d");
    const rgb = (c) => { one.clearRect(0, 0, 1, 1); one.fillStyle = c; one.fillRect(0, 0, 1, 1); return one.getImageData(0, 0, 1, 1).data; };
    return list.map((e) => {
      const d = g.getImageData(Math.floor(e.x), Math.floor(e.y + e.h * 0.2), Math.max(1, Math.ceil(e.w)), Math.max(1, Math.floor(e.h * 0.6))).data, c = rgb(e.c), al = (c[3] / 255) * e.o, all = [];
      for (let i = 0; i < d.length; i += 12) { const B = [d[i], d[i + 1], d[i + 2]], x = L(B.map((v, k) => c[k] * al + v * (1 - al))), y = L(B); all.push((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)); }
      return { ...e, k: all.sort((m, n) => m - n)[Math.floor(all.length * 0.08)] };
    });
  }, [png, list]);
  words += res.length;
  for (const e of res) low = Math.min(low, e.k);
  return res.filter((e) => e.k < 4.5).map((e) => `“${e.t}” ${e.k.toFixed(2)}`);
}
/** Buttons a finger can miss: less than 44 px that answer, in either direction. */
const tiny = (p) => p.evaluate(() => [...document.querySelectorAll(".app :is(button,a,input,[role=switch])")].flatMap((e) => {
  if (e.matches(":disabled,.sr") || e.closest("[hidden]")) return [];
  if (!e.checkVisibility({ visibilityProperty: true })) return [];
  e.scrollIntoView({ block: "center", inline: "center" });
  const q = e.getBoundingClientRect(), x = q.x + q.width / 2, y = q.y + q.height / 2, mine = (a, b) => { const hit = document.elementFromPoint(a, b); return !!hit && (e.contains(hit) || (e.matches("input") && !!hit.closest("label,.quick,.c-step,.c-card"))); };
  if (q.width < 2 || !mine(x, y)) return [];
  const reach = (dx, dy) => { let n = 0; while (n < 30 && mine(x + dx * (n + 1), y + dy * (n + 1))) n++; return n; }, h = reach(0, -1) + reach(0, 1) + 1, w = reach(-1, 0) + reach(1, 0) + 1;
  return h < 43 || w < 43 ? [`${(e.getAttribute("aria-label") || e.textContent).trim().slice(0, 30)} ${w}×${h}`] : [];
}));
const sideways = (p) => p.evaluate(() => { const s = document.querySelector(".scroll"), over = [s, ...s.querySelectorAll(".panel,.p-body,.wid,.glass"), ...document.querySelectorAll(".sheet,.cmp")].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== "visible"); return over.map((e) => `${e.className} ${e.scrollWidth}>${e.clientWidth}`); });
/** `known`: its small buttons are the app of today, a day of the calendar with short events. */
async function look(p, name, size, known = /^calendar (show|day)/.test(name)) {
  if (shots) { await p.waitForTimeout(350); await p.screenshot({ path: `${shots}/${name.replaceAll(" ", "-")}-${size}.png` }); }
  // A phone page goes on below, so it is read again as one long page.
  const long = size === "phone" && !(await p.locator(".veil,.show-l,.hh").count()) ? await p.evaluate(() => document.querySelector(".scroll").scrollHeight) : 0, pale = await faint(p);
  if (long > 812) { await p.setViewportSize({ width: 375, height: long }); await p.waitForTimeout(400); pale.push(...(await faint(p))); await p.setViewportSize(SIZES.phone); await p.waitForTimeout(200); }
  is(`${name} ${size}: every word is easy to read`, !pale.length, pale.join(", "));
  const over = await sideways(p); is(`${name} ${size}: nothing scrolls sideways`, !over.length, over.join(", "));
  if (size === "phone" && !known) { const small = await tiny(p); is(`${name} phone: every button is large enough`, !small.length, small.join(", ")); }
}
const h1 = (p) => p.locator(".app h1").innerText(), button = (p, name) => p.getByRole("button", { name, exact: typeof name === "string" }).filter({ visible: true }).first(), field = (p, name) => p.getByRole("textbox", { name, exact: true }).filter({ visible: true }).first(), row = (p, text) => p.locator("li.row", { hasText: text }).first();

/** One part. When it breaks, the others still run. */
async function part(name, run) {
  const pages = [], opened = async (...a) => { const p = await open(...a); pages.push(p); return p; };
  try { await run(opened); } catch (e) { is(name, false, `stopped at ${e.message.split("\n").slice(0, 3).join(" ")} ${/test\.mjs:\d+/.exec(e.stack)?.[0] ?? ""}`); }
  for (const p of pages) await p.context().close().catch(() => {});
}

for (const size of Object.keys(SIZES).filter((x) => !process.env.ONLY || x === process.env.ONLY)) {
  for (const name of PAGES) for (const first of [false, true]) { const p = await open(name, size, { first }); await look(p, `${name.toLowerCase()}${first ? " first" : ""}`, size); await p.context().close(); }
  const phone = size === "phone", on = (what) => `${size}, ${what}`;

  // Work: follow-ups, an interview with its checklist, a win.
  await part(`${size}, Work`, async (open) => {
    const p = await open("Work", size);
    is(on("three follow-ups"), (await p.locator("li.row", { has: button(p, /^Later/) }).count()) === 3);
    await button(p, "Later: Osprey Lane").click();
    is(on("later puts it off"), (await row(p, "Osprey Lane").count()) === 0 && /Osprey Lane/.test(await p.locator("#message").innerText()));
    await p.locator(".toast button").click();
    is(on("undo brings it back"), (await row(p, "Osprey Lane").count()) === 1);
    await p.getByRole("checkbox", { name: "Wrote to Paper Crane Labs" }).click();
    is(on("a follow-up is ticked"), (await row(p, "Paper Crane Labs").getAttribute("class")).includes("done"));
    await p.locator(".kites button", { hasText: "Kumo Studio" }).click();
    await p.locator(".sheet").waitFor(); await look(p, "interview", size);
    is(on("the interview says when"), /Today, 4:00 pm/.test(await p.locator(".sheet").innerText()) && /design team/.test(await p.locator(".sheet").innerText()));
    await p.locator(".sheet").getByRole("checkbox", { name: "Water and a pen" }).click();
    await field(p.locator(".sheet"), "Add to the checklist").fill("charge the laptop"); await p.keyboard.press("Enter");
    is(on("the checklist is ticked and grows"), (await p.locator(".sheet").locator("li").count()) === 6 && (await p.locator(".sheet").locator("li.done").count()) === 4);
    await p.locator(".sheet").getByRole("link", { name: "Prep sheet" }).click();
    is(on("the prep sheet opens"), /prep sheet/.test(await p.locator("#message").innerText()));
    await p.keyboard.press("Escape"); await p.locator(".sheet").waitFor({ state: "detached" });
    is(on("the list knows"), /4 of 6 ready/.test(await row(p, "Kumo Studio").innerText()));
    if (phone) { await button(p, "What went well?").click(); await p.waitForTimeout(350); await look(p, "win form", size); await field(p, "What went well").fill("helped a new colleague"); await p.locator(".c-go").click(); }
    else { await field(p, "Add a win").fill("helped a new colleague"); await p.keyboard.press("Enter"); }
    is(on("a win is added"), /Helped a new colleague/.test(await p.locator(".tail li").first().innerText()) && /Today/.test(await p.locator(".tail li").first().innerText()));
    // A second tap right after one that closed a form is ignored, as in the app.
    await p.waitForTimeout(700); await p.locator(".plus").filter({ visible: true }).click(); await button(p, "An interview").click(); await field(p, "Company, day and time").fill("Juniper Works friday 4pm"); await p.waitForTimeout(300); await look(p, "interview form", size); await p.locator(".c-go").click();
    is(on("an interview is added in one line"), /Fri, 22 Jan, 4:00 pm/.test(await row(p, "Juniper Works").innerText()));
   
  });
  // Savings: the months follow the amount, and what counts as normal.
  await part(`${size}, Savings`, async (open) => {
    let p = await open("Savings", size);
    const before = await h1(p), lit = () => p.locator(".lamps").getAttribute("aria-label");
    is(on("savings say how long"), /months/.test(before) && /7 are lit/.test(await lit()), `${before} ${await lit()}`);
    await field(p, "What you have saved, in rupees").fill("1.2 lakh"); await p.waitForTimeout(200);
    is(on("less money, fewer lanterns"), /3/.test(await h1(p)) && /3 are lit/.test(await lit()), `${await h1(p)} ${await lit()}`);
    await p.getByRole("switch", { name: /Laptop repair/ }).click(); await p.waitForTimeout(200);
    is(on("a repair can be left out"), /33,200/.test(await p.locator(".each").innerText()), await p.locator(".each").innerText());
    await button(p, "Change").click(); await field(p, "What a normal month costs, in rupees").fill("60000"); await p.waitForTimeout(200);
    is(on("a normal month can be typed"), /^2/.test(await h1(p)), await h1(p));
   
    p = await open("Savings", size, { first: true });
    await field(p, "What you have saved, in rupees").fill("200000"); await field(p, "What a normal month costs, in rupees").fill("40000"); await p.waitForTimeout(200);
    is(on("two answers light the road"), /^5 months/.test(await h1(p)) && /5 are lit/.test(await lit()));
  });
  // Bills: paid, added, and the first one.
  await part(`${size}, Bills`, async (open) => {
    let p = await open("Bills", size);
    const due = await h1(p);
    await p.getByRole("checkbox", { name: "Electricity, paid" }).click();
    is(on("a paid bill moves to its next date"), /Paid\. Next: 20 Feb/.test(await row(p, "Electricity").innerText()) && (await h1(p)) !== due);
    if (phone) { await p.locator(".tabbar .plus").click(); await field(p, "Name").fill("Library"); await field(p, "Amount in rupees").fill("250"); await p.waitForTimeout(300); await look(p, "bill form", size); await p.locator(".c-go").click(); }
    else { await field(p, "Add a bill").fill("Library 250 on the 28th"); is(on("the line is understood"), /₹250 on 28 Jan, every month/.test(await p.locator(".quick output").innerText()), await p.locator(".quick output").innerText()); await p.keyboard.press("Enter"); }
    is(on("a bill is added"), /₹250/.test(await row(p, "Library").innerText()));
    await button(p, "Month").click(); await p.waitForTimeout(500);
    is(on("the paid bill is on the river"), /₹2,859/.test(await p.locator(".river li", { hasText: "Bills" }).innerText()), await p.locator(".river li", { hasText: "Bills" }).innerText());
   
    p = await open("Bills", size, { first: true });
    await button(p, "Internet").click(); await field(p, "Amount in rupees").fill("900"); await p.waitForTimeout(300); await look(p, "first bill", size); await p.locator(".c-go").click();
    is(on("the first bill takes one tap and an amount"), /₹900/.test(await row(p, "Internet").innerText()));
  });
  // Budget: a limit, and money for something.
  await part(`${size}, Budget`, async (open) => {
    const p = await open("Budget", size);
    await button(p, "Fun").click(); await field(p, "Limit for Fun in rupees").fill("3000"); await p.waitForTimeout(300); await look(p, "limit form", size); await p.locator(".c-go").click();
    is(on("a new limit"), /₹910\s*left/.test(await row(p, "Fun").innerText()), await row(p, "Fun").innerText());
    await button(p, "Put money in A new laptop").click(); await button(p, "₹5,000").click(); await p.waitForTimeout(300); await look(p, "put form", size); await p.locator(".c-go").click();
    is(on("money put aside"), /₹27,000/.test(await row(p, "A new laptop").innerText()));
    await button(p, "Save for something").click(); await field(p, "Name").fill("Bicycle"); await field(p, "What it costs, in rupees").fill("12000"); await button(p, "By a month").click(); await p.waitForTimeout(300); await look(p, "target form", size); await p.locator(".c-go").click();
    is(on("a new target"), (await row(p, "Bicycle").count()) === 1);
  });
  // Today: at most two lines, a bill that is paid, an invite without a tick.
  await part(`${size}, Today`, async (open) => {
    const p = await open("Today", size);
    const lines = p.locator(".heads").filter({ visible: true });
    is(on("two lines over the list"), (await lines.count()) === 2); is(on("the bill in a week is one"), /Website, ₹1,099, is due in a week/.test((await lines.allInnerTexts()).join().replace(/\s+/g, " ")));
    is(on("an invite has no tick"), (await row(p, "Design review").getByRole("checkbox").count()) === 0);
    const ring = () => p.locator(".ring").first().innerText(), was = await ring();
    await p.getByRole("checkbox", { name: "Electricity, paid" }).click(); is(on("a bill counts"), (await ring()) !== was);
    await button(p, /^Prep for Kumo/).click(); is(on("prep opens the interview"), await p.locator(".sheet").isVisible()); await p.keyboard.press("Escape"); await p.locator(".sheet").waitFor({ state: "detached" });
    await button(p, "Design review").click(); await p.waitForTimeout(300); await look(p, "invite", size); is(on("an invite is only read"), /only reads/.test(await p.locator(".sheet").innerText())); await p.keyboard.press("Escape"); await p.locator(".sheet").waitFor({ state: "detached" });
    await button(p, "3 follow-ups").click(); is(on("follow-ups lead to Work"), (await p.locator(".kites").count()) === 1);
  });
  // Calendar: what is shown.
  await part(`${size}, Calendar`, async (open) => {
    const p = await open("Calendar", size);
    const marks = () => p.locator(".calm .gc").count(), had = await marks();
    await button(p, "Show").click(); await p.waitForTimeout(250); await look(p, "calendar show", size);
    await p.getByRole("switch", { name: "Google Calendar" }).click(); is(on("Google can be hidden"), had > 0 && (await marks()) === 0, `${had} ${await marks()}`);
    await p.keyboard.press("Escape"); is(on("the list closes"), (await p.locator("#show-list").count()) === 0);
    for (const view of ["Week", "Day"]) { await button(p, view).click(); await p.waitForTimeout(300); await look(p, `calendar ${view.toLowerCase()}`, size); }
   
  });
  // Settings: reminders and connections.
  await part(`${size}, Settings`, async (open) => {
    let p = await open("Reminders", size);
    await button(p, "The plan for today, time, more").click(); is(on("a time can be moved"), (await field(p, "The plan for today, time").inputValue()) === "8:15 am");
    await button(p, "See an example: The plan for today").click(); is(on("an example comes"), /Kumo Studio at 4:00 pm/.test(await p.locator(".bell").innerText())); await look(p, "bell", size); await p.locator(".bell").click();
    await p.getByRole("switch", { name: /Close the day/ }).click(); is(on("a reminder can be off"), (await p.getByRole("switch", { name: /Close the day/ }).getAttribute("aria-checked")) === "false");
    await button(p, "Connected").click(); await p.getByRole("switch", { name: /Google Calendar/ }).click(); await p.getByRole("switch", { name: /Google Calendar/ }).click(); await p.waitForTimeout(250); await look(p, "google setup", size);
    await button(p, "Connect").click(); is(on("no address, no connection"), await p.getByRole("alert").isVisible());
    await field(p, "Secret address of your Google Calendar").fill("https://example.com/made-up.ics"); await button(p, "Connect").click();
    is(on("Google is on again"), /Updated just now/.test(await p.locator(".links li").first().innerText()));
    await p.getByRole("switch", { name: /Claude on this Mac/ }).click(); await p.waitForTimeout(250); await look(p, "claude setup", size); await button(p, "Done").click(); is(on("Claude is on"), /Updated just now/.test(await p.locator(".links li").last().innerText()));
   
    p = await open("Work", size, { first: true });
    await button(p, "Connect the tracker").click(); await p.getByRole("switch", { name: /Job tracker/ }).click(); await button(p, "Done").click(); await button(p, "More").click(); await p.locator(".world button", { hasText: "Work" }).click();
    is(on("the tracker fills Work"), /42/.test(await p.locator(".nums").innerText()));
  });
}

// The keyboard, and the bar around the app.
{
  const p = await open("Work", "laptop"), seen = [];
  for (let i = 0; i < 24; i++) { await p.keyboard.press("Tab"); seen.push(await p.evaluate(() => { const e = document.activeElement, css = getComputedStyle(e), row = e.closest("li"), before = row && getComputedStyle(row, "::before"), quick = e.closest(".quick"), ok = [css, before, quick && getComputedStyle(quick)].some((x) => x && x.outlineStyle !== "none" && parseFloat(x.outlineWidth) >= 2); return ok ? "" : e.outerHTML.slice(0, 80); })); }
  is("the keyboard always shows where it is", seen.every((x) => !x), seen.filter(Boolean).join(" "));
  const q = await open("Today", "laptop", { bar: true });
  for (const name of PAGES) { await q.locator(".review > header select").selectOption({ label: name }).catch(() => q.locator(".review > header nav button").nth(PAGES.indexOf(name)).click()); await q.waitForTimeout(150); is(`the bar opens ${name}`, (await q.locator(".app h1").count()) === 1); }
  await q.locator(".review > header .size button", { hasText: "Phone" }).click(); await q.waitForTimeout(400);
  is("the bar shows a phone", (await q.locator(".device").evaluate((e) => e.clientWidth)) === 375 && (await q.locator(".tabbar").isVisible())); if (shots) await q.screenshot({ path: `${shots}/bar-phone.png` });
  await q.locator(".review > header button", { hasText: "First visit" }).click(); await q.waitForTimeout(200); await q.locator(".review > header button", { hasText: "Laptop" }).click(); await q.waitForTimeout(400); if (shots) await q.screenshot({ path: `${shots}/bar-laptop.png` });
  await q.context().close();
}
is("no errors, and nothing from the internet", !wrong.length, wrong.join("\n"));
await browser.close();
console.log(`${passed} passed, ${bad.length} failed. ${words} words read, the faintest ${low.toFixed(2)} to 1.`);
for (const x of bad) console.log(`  ✗ ${x}`);
process.exitCode = bad.length ? 1 : 0;
