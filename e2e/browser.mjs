// Opens Hibi in Chrome, signed in, for the checks next to this file.
import { readFileSync } from "node:fs";

import { chromium } from "playwright-core";

export const BASE = process.env.HIBI_URL ?? "http://localhost:3011";
const passphrase = readFileSync(".env.example", "utf8").match(/"([^"]+)"/)[1];
export const LAPTOP = { width: 1470, height: 800 }, PHONE = { width: 390, height: 844 };

export async function start() {
  const browser = await chromium.launch({ channel: "chrome" });
  let state;
  const open = async (path, size = LAPTOP, extra = {}) => {
    const context = await browser.newContext({ viewport: size, reducedMotion: "reduce", storageState: state, hasTouch: size.width < 760, ...extra });
    const page = await context.newPage();
    page.setDefaultTimeout(4000);
    page.problems = [];
    page.on("pageerror", (e) => page.problems.push(e.message));
    page.on("console", (m) => m.type() === "error" && page.problems.push(m.text()));
    await page.goto(BASE + path);
    return page;
  };
  const signIn = async () => {
    const page = await open("/");
    await page.fill("#passphrase", passphrase);
    await page.click("button[type=submit]");
    await page.waitForSelector(".rail");
    state = await page.context().storageState();
    await page.context().close();
  };
  return { browser, open, signIn };
}
