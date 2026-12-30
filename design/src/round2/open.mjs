// Opens round2.html in the installed Chrome, without internet. For test.mjs, and to take pictures:
//   node open.mjs <folder> [page …]     every page as laptop and phone, filled in and on the first visit
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

export const PAGES = ["Today", "Calendar", "Work", "Money", "Savings", "Bills", "Budget", "Settings", "Reminders", "Connected", "More"];
export const SIZES = { laptop: { width: 1280, height: 800 }, phone: { width: 375, height: 812 } };
const file = pathToFileURL(resolve(dirname(fileURLToPath(import.meta.url)), "../../round2.html")).href;
export async function start() {
  const browser = await chromium.launch({ channel: "chrome" }), wrong = [];
  /** A page of the app alone (`bar` for the page with its bar), and what went wrong on it. */
  const open = async (name, size, { first = false, bar = false } = {}) => {
    const context = await browser.newContext({ viewport: SIZES[size], deviceScaleFactor: 1, hasTouch: size === "phone", offline: true }), page = await context.newPage();
    page.on("pageerror", (e) => wrong.push(`${name} ${size}: ${e.message}`));
    page.on("console", (m) => { if (m.type() === "error") wrong.push(`${name} ${size}: ${m.text()}`); });
    page.on("request", (r) => { if (!/^(file|data|blob):/.test(r.url())) wrong.push(`${name} ${size} asked for ${r.url()}`); });
    page.setDefaultTimeout(4000);
    await page.goto(`${file}#${bar ? "" : "bare&"}page=${name}${first ? "&first" : ""}`);
    await page.waitForSelector(".app h1", { state: "attached" });
    await page.waitForTimeout(700);
    return page;
  };
  return { browser, open, wrong };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [folder, ...only] = process.argv.slice(2), { browser, open, wrong } = await start();
  mkdirSync(folder, { recursive: true });
  for (const name of only.length ? only : PAGES) for (const size of Object.keys(SIZES)) for (const first of [false, true]) {
    const page = await open(name, size, { first }), to = `${folder}/${name.toLowerCase()}-${size}${first ? "-first" : ""}`;
    await page.screenshot({ path: `${to}.png` });
    // A phone page goes on below. The whole of it in one picture.
    if (size === "phone") { const long = await page.evaluate(() => document.querySelector(".scroll").scrollHeight); if (long > 830) { await page.setViewportSize({ width: 375, height: long }); await page.waitForTimeout(400); await page.screenshot({ path: `${to}-whole.png` }); } }
    await page.context().close();
  }
  console.log(wrong.length ? wrong.join("\n") : "no errors");
  await browser.close();
}
