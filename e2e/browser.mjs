// What every check here stands on: opens Hibi in Chrome, signs in, counts what is right and wrong.
//   node e2e/setup.mjs && node e2e/<check>.mjs laptop|phone [look]    (needs the app on :3011, see README)
//   A look is picture.layout.letters: fort.top.round, or with a light: fort.top.round.night. Without one it is the look the app starts with.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { basename } from "node:path";

import { chromium } from "playwright-core";

const BASE = process.env.HIBI_URL ?? "http://localhost:3011", [, check, size, look] = process.argv;
const passphrase = readFileSync(".env.example", "utf8").match(/"([^"]+)"/)[1], browser = await chromium.launch({ channel: "chrome" });
export const phone = size === "phone";
/** The day in Hibi, or one `n` days from it. A day begins at 4 am in India. */
export const day = (n = 0) => new Date(Date.now() + 1.5 * 36e5 + n * 864e5).toISOString().slice(0, 10);
const send = (p, changes) => p.request.post(`${BASE}/api/changes`, { data: { changes: changes.map((change) => ({ cid: randomUUID(), change })) } });

let ok = 0, bad = 0, state;
/** What it `saw` is printed when it isn't `good`. */
export const is = (name, good, saw = "") => { if (good) ok++; else { bad++; console.log("FAIL", name, "·", saw); } };
process.on("uncaughtException", async (e) => {
  console.log("STOPPED", e.message.split("\n").slice(0, 4).join(" "), e.stack.match(new RegExp(`${basename(check)}:\\d+`))?.[0]);
  await browser.close();
  process.exit(1);
});

/** A page in a browser of its own, signed in once `signIn` is done. */
export async function open(path) {
  const context = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1470, height: 800 }, reducedMotion: "reduce", storageState: state, hasTouch: phone });
  const p = await context.newPage();
  p.setDefaultTimeout(4000);
  p.problems = [];
  p.on("pageerror", (e) => p.problems.push(e.message));
  // Being offline is not the page's mistake.
  p.on("console", (m) => m.type() === "error" && !/ERR_INTERNET_DISCONNECTED|Failed to fetch/.test(m.text()) && p.problems.push(m.text()));
  await p.goto(BASE + path);
  return p;
}
export async function signIn() {
  const p = await open("/"), [scene, layout, letters, light] = look?.split(".") ?? [];
  await p.fill("#passphrase", passphrase);
  await p.click("button[type=submit]");
  await p.waitForSelector(".app:not([data-page=Lock])");
  if (look) await send(p, [{ do: "look", scene, layout, letters, light }]);
  state = await p.context().storageState();
  await p.context().close();
}

/** Only two lines show over Today at a time. These two leave room for the ones after them. */
export const QUIET = [{ do: "remove", kind: "interview", id: "north" }, { do: "remove", kind: "bill", id: "domain" }];

/** What a person does on any page: reads, goes to another page, fills in the add form. */
export function hands(p) {
  const text = (s) => p.locator(s).first().innerText();
  /** Waits until the server has everything. */
  const saved = () => p.waitForFunction(() => !localStorage.getItem("hibi-outbox"));
  /** Everything the server has. */
  const planner = async () => (await p.request.get(`${BASE}/api/planner`)).json();
  /** Changes something from outside, as another device would, and opens the page anew. */
  const change = async (...changes) => { await send(p, changes); await p.reload(); };
  const go = async (name) => {
    const own = p.locator(phone ? ".tabbar" : ".rail").getByRole("button", { name, exact: true });
    if (await own.count()) await own.click();
    // What isn't in the bar is on the More page.
    else { await go("More"); await p.locator(".world,.mlist").getByRole("button", { name: new RegExp(`^${name}`) }).click(); }
    await p.waitForSelector(`.app[data-page="${name}"]`);
  };
  const button = (name) => p.getByRole("button", { name, exact: true }), form = p.locator(".cmp"), named = form.getByRole("textbox", { name: "Name" });
  /** Not faster than a person: a click right after another one counts as a double click. */
  const pause = () => p.waitForTimeout(450);
  const add = async (how = "click") => { await form.locator("[type=submit]")[how](); await pause(); };
  const middle = async (thing) => { const b = await thing.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  /** Drags from one point to another with the mouse, on a phone with a finger. It can rest `hold` ms first, and do something `before` it lets go. */
  const drag = async ([x, y], [toX, toY], { hold = 0, before } = {}) => {
    const cdp = await p.context().newCDPSession(p), touch = (type, ...at) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: at.map(([x, y]) => ({ x, y })) });
    if (phone) await touch("touchStart", [x, y]); else { await p.mouse.move(x, y); await p.mouse.down(); }
    await p.waitForTimeout(hold);
    for (let i = 1; i <= 10; i++) { const at = [x + ((toX - x) * i) / 10, y + ((toY - y) * i) / 10]; await (phone ? touch("touchMove", at) : p.mouse.move(...at)); }
    await before?.();
    await (phone ? touch("touchEnd") : p.mouse.up());
  };
  /** Nothing is wider than the window. The document itself never scrolls, so the page in it is measured. */
  const fits = () => p.evaluate(() => document.querySelector(".scroll").scrollWidth <= innerWidth);
  return { text, saved, planner, change, go, button, form, named, add, pause, middle, drag, fits };
}

/** The last step: nothing may be wrong in the consoles of these pages. */
export async function end(...pages) {
  const problems = pages.flatMap((p) => p.problems);
  is("no errors in the console", !problems.length, problems.slice(0, 3).join(" | "));
  await browser.close();
  console.log(`${phone ? "phone" : "laptop"}: ${ok} ok, ${bad} failed`);
  process.exit(bad ? 1 : 0);
}
