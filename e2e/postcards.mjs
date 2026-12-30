// Reads postcards the way a person would, on a laptop and a phone.
import { day, end, hands, is, open, phone, signIn } from "./browser.mjs";

await signIn();
const p = await open("/"), { text, saved, planner, change, go, button, middle, drag, fits } = hands(p), card = p.locator(".pc-hang:not([aria-hidden]) article");
const { days } = await planner(), today = day(), written = Object.keys(days).filter((d) => days[d].line.trim());
const line = (date, text, mood = 3) => ({ do: "day", date, closed: true, mood, line: text }), without = (d) => ({ ...days[d], do: "day", date: d, line: "" });
/** The fonts a page has fetched. */
const fonts = () => p.evaluate(() => performance.getEntriesByType("resource").flatMap((r) => r.name.match(/fonts\/(\w+)/)?.[1] ?? []));
const message = () => card.locator("p.priv").innerText(), shown = () => text(".pc-bar b");

// Without a line. Only two things show above the list on Today, so last night is filled in and the birthday goes.
await change(...written.map(without), { do: "night", date: today, bed: -20, up: 420 }, { do: "remove", kind: "event", id: "bday" });
is("Today has no postcard then", (await p.locator(".pc-today").count()) === 0);
is("nor the handwriting", !(await fonts()).includes("playpen"), (await fonts()).join(", "));
await go("Postcards");
is("own address", p.url().endsWith("/postcards"), p.url());
is("the first card says how one comes about", /^Write one line when you close a day/.test(await message()), await message());
is("and there is a first step", (await button("Close the day").count()) === 1 && /^No postcards yet/.test(await text(".nothing")));

// A line from a year ago, one from the days before
const ago = `${today.slice(0, 4) - 1}${today.slice(4)}`.replace("02-29", "02-28"), old = `${today.slice(0, 4) - 1}${today.slice(4) < "03" ? "-05-09" : "-01-09"}`, new1 = day(-2);
await go("Today");
await change(line(ago, "The first mango of the year."), line(old, "New boots, old hills.", 0), line(new1, "Swam before breakfast.", 4));
is("the day it comes back, Today says so", /A postcard from a year ago/.test(await text(".pc-today")), await text(".pc-today"));
await p.locator(".pc-today").click();
is("it opens with that one", (await message()) === "The first mango of the year." && /Came back today, a year later/.test(await text(".pc-bar")), `${await message()} / ${await text(".pc-bar")}`);
is("in handwriting", await p.waitForFunction(() => document.fonts.check('24px "Playpen Sans"')).then(() => true, () => false) && (await fonts()).includes("playpen"));
is("all of them lie beside it", (await p.locator(".pc-mini").count()) === 3 && /^3 postcards/.test(await text(".panel h2")), await text(".panel h2"));

// From one to the next
const order = [new1, ago, old].sort().reverse(), texts = { [new1]: "Swam before breakfast.", [ago]: "The first mango of the year.", [old]: "New boots, old hills." }, i = order.indexOf(ago);
await button("Newer").click();
is("newer", (await message()) === texts[order[i - 1]], await message());
await button("Older").click();
await button("Older").click();
is("older, up to the last one", (await message()) === texts[order[2]] && (await button("Older").isDisabled()), await message());
await button("Newer").focus();
await p.keyboard.press("ArrowLeft");
is("arrow keys do it too", (await message()) === texts[order[1]], await message());
{
  const [x, y] = await middle(card);
  await drag([x, y], [x - 144, y]);
  is(phone ? "a swipe" : "a drag", (await message()) === texts[order[2]], await message());
}
await button("Turn over").click();
is("the other side has a picture and the day", (await card.getAttribute("data-side")) === "front" && (await card.locator(".pc-view svg").count()) === 1 && /\d{4}$/.test(await card.locator(".pc-front p").innerText()), await card.locator(".pc-front p").innerText());
await p.waitForFunction(() => document.querySelectorAll(".pc-view svg").length > 1);
is("no two pictures share their colours", await p.evaluate(() => { const ids = [...document.querySelectorAll(".pc-view [id]")].map((e) => e.id); return ids.length > 10 && new Set(ids).size === ids.length; }));
await card.click({ position: { x: 60, y: 60 } });
is("a tap turns it back", (await card.getAttribute("data-side")) === "back");
if (!phone) {
  const b = await card.boundingBox();
  await p.mouse.move(b.x + 260, b.y + 80);
  is("moving the mouse without a press leaves it where it is", (await p.locator(".pulled").count()) === 0 && (await message()) === texts[order[2]], await message());
}
await p.locator(".pc-mini", { hasText: "Swam before" }).click();
is("one picked from all of them", (await message()) === "Swam before breakfast." && (await p.locator(".pc-mini[aria-current]").count()) === 1, await message());
is("and it is in view", await card.evaluate((e) => { const b = e.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; }));
await p.keyboard.press("h");
is("H blurs what was written", /blur/.test(await card.locator("p.priv").evaluate((e) => getComputedStyle(e).filter)) && /blur/.test(await p.locator(".pc-mini .priv").first().evaluate((e) => getComputedStyle(e).filter)));
await p.keyboard.press("h");

// A new one
await go("Today");
is("once it was read, its line has left Today", (await p.locator(".pc-today").count()) === 0);
await p.locator('[data-id="close"]').first().click();
await p.locator(".sheet").getByRole("button", { name: "Okay" }).click();
await p.locator(".sheet input").fill("Soup, a blanket, and the rain outside.");
await p.locator(".sheet").getByRole("button", { name: "Close the day" }).click();
await saved();
await p.reload();
await go("Postcards");
await p.locator(".pc-mini").first().click();
is("tonight’s line is the newest card, also after a reload", (await message()) === "Soup, a blanket, and the rain outside." && /^Comes back on/.test(await text(".pc-bar span")), `${await message()} / ${await text(".pc-bar span")}`);
is("no sideways scroll", await fits());
is("the bar names the day", (await shown()).includes(`, ${+today.slice(8)} ${new Date(today).toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" })}`), await shown());
await end(p);
