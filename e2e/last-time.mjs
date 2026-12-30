// Uses the Last time page and its line on Today the way a person would, on a laptop and a phone.
import { day, end, hands, is, open, phone, QUIET, signIn } from "./browser.mjs";

await signIn();
const p = await open("/"), { text, saved, change, go, button, form, named, add, pause, fits } = hands(p);
const plant = (name) => p.locator(".shelf li", { hasText: name }), look = (name) => plant(name).locator(".r-see").click(), says = (name) => plant(name).locator(".r-see>span:last-child").innerText();
const sheet = p.locator(".closer"), thirsty = () => p.locator(".shelf .due").count(), toast = () => text(".toast span");
const focused = () => p.evaluate(() => document.activeElement.innerText || document.activeElement.ariaLabel || "");
const reload = async () => { await saved(); await p.reload(); await p.waitForSelector(".shelf"); };

// The line on Today. Only two show at a time and this one comes last, so last night is filled in and the birthday goes.
await change({ do: "night", date: day(), bed: -20, up: 420 }, { do: "remove", kind: "event", id: "bday" }, ...QUIET);
is("Today says once what its time went by for", (await p.locator(".heads.rare").isVisible()) && /Water the big plant, 8 days ago/.test(await text(".heads.rare")), await text(".heads.rare"));
await p.locator(".heads.rare").click();
is("one tap and it is done", (await p.locator(".heads.rare").count()) === 0 && (await toast()) === "Done today: Water the big plant", await toast());
await go("More");
is("the tile says how many are thirsty", /3 are thirsty/.test(await p.locator(".world button", { hasText: "Last time" }).innerText()));

// Water for a plant
await go("Last time");
is("own address", p.url().endsWith("/last-time"), p.url());
is("it names what it is time for", (await text(".hello .sub")) === "It’s about time: water filter, dentist and 1 more.", await text(".hello .sub"));
is("done from Today shows here", (await says("Water the big plant")) === "Today", await says("Water the big plant"));
await plant("Dentist").getByRole("checkbox").click();
is("one tap on the drop: done today", (await says("Dentist")) === "Today" && (await thirsty()) === 2 && (await toast()) === "Done today: Dentist", `${await says("Dentist")} / ${await thirsty()} / ${await toast()}`);
await p.locator(".toast .undo").click();
is("undo takes it back", /^8 months ago/.test(await says("Dentist")) && (await thirsty()) === 3, await says("Dentist"));
await pause();
await plant("Haircut").getByRole("checkbox").focus();
await p.keyboard.press("Shift+Tab");
await p.keyboard.press("Shift+Tab");
await p.keyboard.press("Space");
is("the keyboard waters one that isn’t thirsty", (await says("Change the sheets")) === "Today", await says("Change the sheets"));

// A closer look
await look("Haircut");
is("it says when, and what is usual", /5 weeks ago/.test(await sheet.innerText()) && /Usually every 5 weeks\./.test(await sheet.innerText()), await sheet.innerText());
await p.keyboard.press("Escape");
is("Escape closes it, and the plant has the focus", (await sheet.count()) === 0 && /^Haircut/.test(await focused()), await focused());
await look("Haircut");
await button("Did it today").click();
is("did it today", (await says("Haircut")) === "Today" && (await sheet.count()) === 0, await says("Haircut"));
await pause();
await look("Haircut");
await button("It was yesterday").click();
is("it was yesterday", (await says("Haircut")) === "Yesterday", await says("Haircut"));
await pause();
/** The day `n` days ago, as the month in the sheet calls it. */
const ago = new Date(day(-40)), part = (x) => ago.toLocaleDateString("en-GB", { ...x, timeZone: "UTC" }), month = `${part({ month: "long" })} ${ago.getUTCFullYear()}`;
await look("Bike service");
await button("Another day").click();
while ((await text(".mon .arr b")) !== month) await button("Month before").click();
await p.locator(".mon-d").getByRole("button", { name: `${part({ weekday: "long" })}, ${ago.getUTCDate()} ${part({ month: "long" })}` }).click();
await button("Done").click();
is("another day", (await says("Bike service")) === "6 weeks ago", await says("Bike service"));
await reload();
is("all of it stays after a reload", (await says("Haircut")) === "Yesterday" && (await says("Bike service")) === "6 weeks ago" && /^8 months ago/.test(await says("Dentist")), `${await says("Haircut")} / ${await says("Bike service")} / ${await says("Dentist")}`);

// Adding, changing, deleting
await button("Add a thing").last().click();
await named.fill("Clean the kettle");
await p.keyboard.press("Enter");
is("a name and Enter add one, with the look of its kind", (await says("Clean the kettle")) === "Not yet" && (await plant("Clean the kettle").locator(".potted.teal").count()) === 1, await says("Clean the kettle"));
await pause();
await p.locator(phone ? ".tabbar .plus" : ".rail .plus").click();
await named.fill("Wash the car");
await form.getByRole("button", { name: "A week ago" }).click();
await form.getByRole("button", { name: "I set it" }).click();
await form.getByRole("textbox", { name: "Days between" }).fill("1 week");
await add();
is("plus adds one here too, with its last time and its rhythm", (await says("Wash the car")).startsWith("A week ago") && (await plant("Wash the car").and(p.locator(".due")).count()) === 1, await says("Wash the car"));
await look("Wash the car");
await button("Change").click();
await named.fill("Wash the bike");
await add();
is("changed, and the shelf has the focus again", (await plant("Wash the bike").count()) === 1 && (await sheet.count()) === 0 && /^Wash the bike/.test(await focused()), await focused());
await look("Call Aunt Leela");
await button("Change").click();
await form.getByRole("button", { name: "Delete" }).click();
is("deleted", (await plant("Call Aunt Leela").count()) === 0 && (await toast()) === "Deleted: Call Aunt Leela", await toast());
await p.locator(".toast .undo").click();
is("undo brings it back with its days", (await says("Call Aunt Leela")) === "9 days ago", await says("Call Aunt Leela"));
is("no sideways scroll", await fits());
await reload();
is("and that stays too", (await says("Call Aunt Leela")) === "9 days ago" && (await plant("Wash the bike").count()) === 1, await says("Call Aunt Leela"));

// Another place on the shelf
const shelf = async () => (await p.locator(".shelf [data-id] .r-see b").allInnerTexts()), pots = () => p.locator(".shelf [data-id] .potted").evaluateAll((all) => all.map((e) => e.innerHTML.length)), [names, looks] = [await shelf(), await pots()];
await look(names[0]);
await button("Change").click();
await button("One place later").click();
await add();
const [names2, looks2] = [await shelf(), await pots()];
is("a thing can be moved, and takes its plant along", names2[0] === names[1] && names2[1] === names[0] && looks2[0] === looks[1] && looks2[1] === looks[0], `${names} > ${names2} / ${looks} > ${looks2}`);

// An empty shelf
while (await p.locator(".r-did").count()) { await p.locator(".r-see").first().click(); await button("Change").click(); await form.getByRole("button", { name: "Delete" }).click(); await pause(); }
is("an empty shelf has something to start with", (await p.locator(".ghost").count()) === 6, String(await p.locator(".ghost").count()));
await look("Haircut");
is("a tap on one fills in its name", (await named.inputValue()) === "Haircut", await named.inputValue());
await form.getByRole("button", { name: "A month ago" }).click();
await add();
is("it stands on the shelf, and the others can still be picked", (await says("Haircut")) === "A month ago" && (await p.locator(".ghost").count()) === 5, `${await says("Haircut")} / ${await p.locator(".ghost").count()}`);
await reload();
is("the next time only what is yours is there", (await says("Haircut")) === "A month ago" && (await p.locator(".ghost").count()) === 0, String(await p.locator(".ghost").count()));
await end(p);
