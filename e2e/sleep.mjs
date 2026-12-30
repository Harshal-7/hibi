// Uses the Sleep page, its line on Today and closing the day the way a person would, on a laptop and a phone.
import { day, end, hands, is, open, phone, signIn } from "./browser.mjs";

await signIn();
const p = await open("/"), { saved, go, button, form, middle, drag, fits } = hands(p);
/** Times and lengths never break in the middle, so their spaces are of another kind. */
const text = async (s) => (await p.locator(s).first().innerText()).replace(/\s+/g, " ").trim();
const value = (name) => form.getByRole("textbox", { name, exact: true }).inputValue().then((v) => v.replace(/\s+/g, " "));
const count = (s) => p.locator(s).count();
const moon = (n) => p.locator(`.moons [data-day="${day(n)}"]`), dark = (n) => moon(n).locator("[data-dark=true]").count().then((x) => x === 1);
const reload = async () => { await saved(); await p.reload(); await p.waitForSelector(".tonight"); };
// Not faster than a person: a tap in the same place right after it would count as the second half of a double tap.
const save = async () => { await form.locator("[type=submit]").click(); await p.waitForTimeout(400); }, yes = async () => { await button("Yes").click(); await p.waitForTimeout(400); };
/** It is so late in India, `n` days from now. The app reads its clock when the tab comes back. */
const at = async (n, hour, minute) => { await p.clock.setFixedTime(new Date(Date.parse(`${day(n)}T00:00:00Z`) + (hour * 60 + minute - 330) * 6e4)); await p.evaluate(() => { localStorage.removeItem("hibi-opened"); document.dispatchEvent(new Event("visibilitychange")); }); await p.waitForTimeout(150); };

// Last night
await go("Sleep");
is("own address", p.url().endsWith("/sleep"), p.url());
is("it asks, and the moon is dark", (await text("h1")) === "How was last night?" && (await count(".orb[data-dark=true]")) === 1 && (await dark(0)), await text("h1"));
await yes();
is("one tap and it is filled in", /^\d+ h( \d+)? last night$/.test(await text("h1")) && (await count(".orb[data-dark=false]")) === 1 && !(await dark(0)), await text("h1"));
is("the message says how long", /^Saved: \d+ h/.test(await text(".toast")), await text(".toast"));
await p.locator(".toast button").click();
is("undo asks again", (await text("h1")) === "How was last night?", await text("h1"));
await yes();
await reload();
is("saved", /last night$/.test(await text("h1")), await text("h1"));

if (phone) {
  await p.setViewportSize({ width: 375, height: 812 });
  const [wide, inside] = await p.locator(".beams").evaluate((e) => [Math.min(...[...e.querySelectorAll("button")].map((b) => b.getBoundingClientRect().width)), e.getBoundingClientRect().right <= e.closest(".panel").getBoundingClientRect().right]);
  is("a finger has room on each of the seven nights", wide >= 44 && inside && (await fits()), `${wide} px ${inside}`);
  await p.setViewportSize({ width: 390, height: 844 });
}

// Changing it
await p.getByRole("button", { name: /^Change last night/ }).click();
await form.getByRole("textbox", { name: "To bed" }).fill("11:30");
await form.getByRole("textbox", { name: "Up", exact: true }).fill("7");
is("both times can be typed, and 11:30 is the evening", (await text(".cmp .n-len")) === "7 h 30", await text(".cmp .n-len"));
await form.getByRole("button", { name: "Up, more" }).click();
await form.getByRole("button", { name: "To bed, less" }).click();
is("and go by quarters of an hour", (await text(".cmp .n-len")) === "8 h" && (await value("To bed")) === "11:15 pm" && (await value("Up")) === "7:15 am", `${await value("To bed")} / ${await value("Up")}`);
/** From the end of the night on the ring down to 9 am, which is on the right. */
const ring = await p.locator(".ring24").boundingBox();
await drag(await middle(p.locator(".r-end.up")), [ring.x + ring.width * 0.9, ring.y + ring.height / 2]);
is(phone ? "a finger moves an end of the ring" : "the mouse moves an end of the ring", (await value("Up")) === "9:00 am" && (await text(".cmp .n-len")) === "9 h 45", `${await value("Up")} / ${await text(".cmp .n-len")}`);
await p.keyboard.press("Escape");
is("Escape changes nothing", (await count(".cmp")) === 0 && !/9 h 45/.test(await text("h1")), await text("h1"));
await p.getByRole("button", { name: /^Change last night/ }).click();
await form.getByRole("textbox", { name: "To bed" }).fill("11pm");
await form.getByRole("textbox", { name: "Up", exact: true }).fill("7am");
await save();
is("eight hours are a full moon", (await text("h1")) === "8 h last night" && /^A full moon/.test(await text(".hello .sub")) && (await count(".tonight .m-shade")) === 0, `${await text("h1")} ${await text(".hello .sub")}`);

// The nights before
is("a night nobody filled in is dark", await dark(-12));
await moon(-12).click();
is("a night says which one it is", /^\w+day to \w+day, \d+ \w+$/.test(await text(".cmp .c-line")), await text(".cmp .c-line"));
await save();
is("and lights up", !(await dark(-12)));
await reload();
is("that stays after a reload", !(await dark(-12)) && (await text("h1")) === "8 h last night", await text("h1"));
await moon(-12).click();
await form.getByRole("button", { name: "Delete" }).click();
is("a night deleted", (await dark(-12)) && /^Deleted: [A-Z]\w+day to/.test(await text(".toast")), await text(".toast"));
await p.locator(".toast button").click();
is("undo brings it back", !(await dark(-12)));
await moon(0).focus();
await p.keyboard.press("ArrowUp");
await p.keyboard.press("ArrowLeft");
is("arrow keys go from night to night", (await p.evaluate(() => document.activeElement.dataset.day)) === day(-8), await p.evaluate(() => document.activeElement.dataset.day));
// On a Sunday the five weeks hold all the made-up nights, so there is nothing before them.
if (await button("Five weeks before").count()) await button("Five weeks before").click();
is("older weeks", new Date(day(0)).getUTCDay() === 0 || (/ to /.test(await text(".mhead h2")) && (await count(".moons [aria-current]")) === 0), await text(".mhead h2"));
is("no sideways scroll", await fits());
await go("More");
is("More says how last night was", /8 h last night/.test((await p.locator(".world button", { hasText: "Sleep" }).innerText()).replace(/\s+/g, " ")));

// It fills itself in: closed at 11:41 pm, opened at 7:09 am
await go("Today");
await at(0, 23, 41);
await p.locator('.row[data-id="close"],.main-thing[data-id="close"]').click();
await p.locator(".sheet .go").click();
is("closing the day late says good night", /Sleep well\.$/.test(await text(".toast span")), await text(".toast span"));
await at(1, 7, 9);
is("the next morning Today asks", (await text(".slept span + span")) === "11:40 pm to 7:10 am, 7 h 30. Right?", (await count(".slept")) ? await text(".slept span + span") : "no line");
await at(1, 12, 5);
is("not after noon", (await count(".slept")) === 0);
await at(1, 7, 9);
await p.locator(".slept").getByRole("button", { name: "Yes" }).click();
is("one tap on Today is enough", (await count(".slept")) === 0 && /^Saved: 7 h 30/.test(await text(".toast")), await text(".toast"));
await go("Sleep");
is("and the moon is there", (await text("h1")) === "7 h 30 last night", await text("h1"));

await end(p);
