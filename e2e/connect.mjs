// The two new parts of Settings, on a laptop and a phone: Connected, with the keys really used, and Reminders. Nothing outside is called.
import { readFileSync } from "node:fs";

import { day, end, hands, is, open, phone, signIn } from "./browser.mjs";

await signIn();
const p = await open("/settings/connected"), { text, saved, planner, change, button, fits } = hands(p), site = new URL(p.url()).origin;
const part = async (name, id) => { await p.locator(".s-tabs").getByRole("button", { name }).click(); await p.waitForSelector(`.app[data-part=${id}]`); };
const row = (name) => p.locator(".links li", { hasText: name }).filter({ has: p.getByRole("switch", { name: new RegExp(`^${name}`) }) }), flip = (name) => row(name).getByRole("switch").click(), on = async (name) => (await row(name).getByRole("switch").getAttribute("aria-checked")) === "true";
/** Waits until the last message says it. */
const says = async (what) => { await p.locator(".toast", { hasText: what }).first().waitFor(); return true; };
/** What a script on the Mac does: only the key, no cookie. Each run has an address of its own, as ten wrong keys from one are enough. */
const from = `test-${Date.now()}`;
const send = async (name, key, body) => { const res = await fetch(`${site}/api/in/${name}`, { method: "POST", headers: { "x-real-ip": from, ...(key && { authorization: `Bearer ${key}` }) }, body: JSON.stringify(body) }), { error = "" } = await res.json(); return { status: res.status, error }; };
/** What was copied last. */
const copied = () => p.evaluate(() => navigator.clipboard.readText());
/** The first step of a tracker in a Google sheet, and the way from this Mac. */
const sheet = async () => {
  await p.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  is("the sheet has three steps", (await row("Job tracker").locator("ol li").count()) === 3);
  await row("Job tracker").getByRole("button", { name: "Copy the script" }).click();
  await says("Script copied");
  is("the script is the one for the sheet", (await copied()) === readFileSync("public/hibi-sheet.txt", "utf8"));
  await button("From this Mac instead").click();
  is("a file on this Mac goes through Terminal", /security add-generic-password .*hibi-tracker/.test(await row("Job tracker").innerText()));
  is("and it fits", await fits());
  await button("From the sheet instead").click();
};
/** The second: the key works as soon as it is copied, and the last step stays. */
const keep = async (key) => {
  await row("Job tracker").getByRole("button", { name: "Done" }).click();
  is("Done waits for the key", /Copy the key first/.test(await row("Job tracker").locator("[role=alert]").innerText()) && (await send("tracker", key, {})).status === 401);
  await button("Copy the key").click();
  await says("Key copied");
  is("the key is copied and works", (await copied()) === key && (await send("tracker", key, { sent: 1, replied: 0 })).status === 200);
  is("the last step is still there", /pick Connect/.test(await row("Job tracker").innerText()) && !(await button("From this Mac instead").count()));
  is("the three steps fit", await fits());
};
/** Makes a new key, whether there was one or not, and gives it back. */
const makeKey = async (name) => {
  if (await row(name).getByRole("button", { name: /^Change the link/ }).count()) { await row(name).getByRole("button", { name: /^Change the link/ }).click(); await row(name).getByRole("button", { name: "Use a new key" }).click(); } else await flip(name);
  if (name === "Job tracker") await sheet();
  // Of the tracker, the script comes before the key.
  const key = await row(name).locator("code", { hasText: /^hibi_/ }).innerText();
  if (name === "Job tracker") await keep(key);
  await row(name).getByRole("button", { name: "Done" }).click();
  await says(`${name} is on`);
  return key;
};

// The four parts and their addresses
for (const [name, id, path] of [["Look", "look", "/settings"], ["Habits", "habits", "/settings/habits"], ["Reminders", "reminders", "/settings/reminders"], ["Connected", "connected", "/settings/connected"]]) {
  await part(name, id);
  is(`${name} has its address`, new URL(p.url()).pathname === path, p.url());
  is(`${name} fits`, await fits());
}
await p.goBack();
is("back goes to the part before", await p.waitForSelector(".app[data-part=reminders]").then(() => true));
await part("Connected", "connected");
const before = await planner();

// Google
if (before.links.google) { await row("Google Calendar").getByRole("button", { name: /^Change the link/ }).click(); await button("Use a new address").click(); } else await flip("Google Calendar");
const field = p.getByRole("textbox", { name: "Secret address of your Google Calendar" }), alert = async () => { const x = p.locator(".setup [role=alert]"); await x.waitFor(); return x.innerText(); };
await button("Connect").click();
is("an empty address says what to do", /Paste the address/.test(await alert()), await alert());
await field.fill("https://calendar.example.com/calendar/ical/asha/private-abc/basic.ics");
await button("Connect").click();
const wrong = await alert();
is("a wrong address says so, and doesn’t repeat it", /address/.test(wrong) && !/private-abc/.test(wrong), wrong);
// The browser notes the refusal that was asked for.
p.problems = p.problems.filter((x) => !/status of 400/.test(x));
if (before.links.google) {
  await button("Cancel").click();
  is("cancel leaves it as it was", await on("Google Calendar"));
  await flip("Google Calendar");
  is("turning it off pauses it", !(await on("Google Calendar")) && /Paused/.test(await row("Google Calendar").innerText()) && (await says("Google Calendar is off")));
  await p.locator(".toast .undo").click();
  is("undo turns it on again", await on("Google Calendar"));
} else await flip("Google Calendar");

// The job tracker
const tracker = await makeKey("Job tracker"), numbers = before.links.tracker?.numbers ?? { sent: 40, replied: 8 };
const update = { ...numbers, follow: [{ who: "Zinc Harbour", why: "Sent last week", on: day(2) }], interviews: [{ who: "Zinc Harbour", round: "First call", date: day(3), time: "16:00", minutes: 30 }] };
const mine = async () => { const { follows, interviews } = await planner(); return [follows, interviews].map((x) => x.filter((y) => y.who === "Zinc Harbour")); };
is("a key is long, and shown once", tracker.length === 48 && !(await p.content()).includes(tracker));
is("the server doesn’t give a key away", !JSON.stringify(await planner()).includes(tracker));
is("nobody gets in without it", (await send("tracker", "", update)).status === 401);
is("the tracker sends", (await send("tracker", tracker, update)).status === 200);
await saved();
const [[f], [talk]] = await mine();
await change({ do: "follow", row: { ...f, done: day() } }, { do: "interview", row: { ...talk, list: [{ t: "Water", k: true }] } });
is("and again", (await send("tracker", tracker, update)).status === 200);
const [fs, talks] = await mine();
is("twice is once, and what was done here stays", fs.length === 1 && fs[0].done === day() && talks.length === 1 && talks[0].list.length === 1, JSON.stringify([fs, talks]));
const mistake = await send("tracker", tracker, { ...update, interviews: [{ who: "Zinc Harbour", date: day(3), time: "noonish" }] });
is("a mistake is named", mistake.status === 422 && /interviews\.0\.time/.test(mistake.error), JSON.stringify(mistake));
await p.reload();
await row("Job tracker").locator(".wrong").waitFor();
is("and shown here, with what to do", /Needs a look/.test(await row("Job tracker").innerText()) && (await row("Job tracker").getByRole("button", { name: "Use a new key" }).count()) === 1);
is("a paused one says so", await (async () => { await flip("Job tracker"); await saved(); const { status, error } = await send("tracker", tracker, update); return status === 409 && /paused/.test(error); })());
await flip("Job tracker");
await saved();
is("on again, it works with the same key", (await send("tracker", tracker, update)).status === 200);

// Claude and Michi
const claude = await makeKey("Claude on this Mac");
for (const todo of ["Zinc one", "Zinc two"]) await send("claude", claude, { add: [{ todo, id: "zinc" }] });
const added = (await planner()).todos.filter((t) => /^Zinc /.test(t.title));
is("Claude adds once", added.length === 1 && added[0].title === "Zinc one", JSON.stringify(added));
is("and can do nothing else", (await send("claude", claude, { add: [{ do: "remove", kind: "todo", id: added[0].id }] })).status === 422);
is("a key opens only its own door", (await send("michi", claude, { date: day() })).status === 401);
const michi = await makeKey("Michi"), kanji = before.habits.find((h) => h.name === "Kanji"), log = before.logs[kanji.id]?.[day()];
is("Michi ticks", (await send("michi", michi, { date: day() })).status === 200 && (await planner()).logs[kanji.id][day()].done);
await p.reload();
is("Connected says when", /Updated today at/.test(await row("Michi").innerText()), await row("Michi").innerText());
for (const name of ["Michi", "Claude on this Mac"]) {
  await row(name).getByRole("button", { name: /^Change the link/ }).click();
  await row(name).getByRole("button", { name: "Forget it" }).click();
  await says(`${name} is forgotten`);
}
is("a forgotten key is no key", (await send("claude", claude, { add: [{ win: "Zinc" }] })).status === 401 && !(await on("Claude on this Mac")));
is("what it added stays", (await planner()).todos.some((t) => t.title === "Zinc one"));
// As it was, for the next time
await change({ do: "remove", kind: "todo", id: added[0].id }, { do: "remove", kind: "follow", id: f.id }, { do: "remove", kind: "interview", id: talk.id }, { do: "log", habitId: kanji.id, date: day(), amount: log?.amount ?? 0, done: log?.done ?? false });

// Reminders, on a server without keys
await part("Reminders", "reminders");
const device = (page) => page.getByRole("switch", { name: /^Reminders on this device/ });
await p.locator(".conf .first", { hasText: "aren’t set up on the server yet" }).waitFor();
is("without keys the page says so, and nothing can be turned on", await device(p).isDisabled());

// And on one with keys, in a browser that allows them. Both are only played here.
const q = await open("/"), said = [];
await q.context().addInitScript(() => {
  let has = null, may = "default";
  const one = { endpoint: "https://fcm.googleapis.com/fcm/send/x", toJSON: () => ({ endpoint: "x" }), unsubscribe: async () => { has = null; } }, reg = { pushManager: { getSubscription: async () => has, subscribe: async () => (has = one) } };
  Object.defineProperty(Notification, "permission", { get: () => may });
  Notification.requestPermission = async () => (may = window.refuse ? "denied" : "granted");
  Object.defineProperty(navigator, "serviceWorker", { value: { register: async () => reg, ready: Promise.resolve(reg), getRegistration: async () => reg } });
});
await q.route("**/api/push", (r) => { const body = r.request().postDataJSON(); if (body) said.push(body.do); return r.fulfill({ json: { key: "made-up" } }); });
await q.goto(`${site}/settings/reminders`);
await q.locator(".conf .first", { hasText: "asks once" }).waitFor();
is("off until this device says yes", (await device(q).getAttribute("aria-checked")) === "false" && (await q.locator(".conf .set").count()) === 0);
await device(q).click();
await q.locator(".conf .set").first().waitFor();
const reminder = (name) => q.locator(".conf li", { hasText: name }), at = () => reminder("The plan for today").locator("input").inputValue(), was = await at();
await reminder("The plan for today").getByRole("button", { name: /later|more/i }).click();
is("a time is moved by 15 minutes", (await at()) !== was, await at());
await reminder("The plan for today").getByRole("button", { name: /earlier|less/i }).click();
await reminder("The plan for today").getByRole("button", { name: /example/ }).click();
await q.locator(".toast", { hasText: "Sent." }).waitFor();
await reminder("A bill is due").getByRole("switch").click();
is("one kind alone goes off", (await reminder("A bill is due").locator(".set").count()) === 0 && (await q.locator(".conf .set").count()) > 0);
await reminder("A bill is due").getByRole("switch").click();
is("it fits", await q.evaluate(() => document.querySelector(".scroll").scrollWidth <= innerWidth));
if (phone) is("everything is big enough for a finger", await q.evaluate(() => [...document.querySelectorAll(".s-tabs button,.conf button")].every((x) => x.offsetHeight >= 44 && x.offsetWidth >= 44)));
await device(q).click();
await q.locator(".toast", { hasText: "off on this device" }).waitFor();
is("the server hears of each step", said.join() === "on,example,off", said.join());
await q.evaluate(() => { window.refuse = true; });
await device(q).click();
await q.locator(".conf .first", { hasText: "blocked here" }).waitFor();
is("a no is explained", (await device(q).getAttribute("aria-checked")) === "false");
await hands(q).saved();
is("the tab says where one is", /Reminders/.test(await text(".s-tabs [aria-pressed=true]")));

await end(p, q);
