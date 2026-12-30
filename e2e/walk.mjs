// Uses the page Walk the way a person would, on a laptop and a phone.
import { end, hands, is, open, phone, signIn } from "./browser.mjs";

await signIn();
const p = await open("/"), { text, saved, go, button, named, add, fits } = hands(p);
const tick = p.locator(".w-now").getByRole("checkbox"), stamp = (name) => p.locator(".w-stamps").getByRole("button", { name: new RegExp(`^${name}`) });
const number = async (s) => parseFloat(await text(s)), far = () => number(".hello .sub"), left = () => number(".w-next span"), each = () => number(".w-set .step b");
const hiker = () => p.locator('.isle [data-id="mover"]>g').last().getAttribute("transform"), view = () => p.locator(".isle svg").getAttribute("viewBox");
/** The names that stand on the island. */
const names = async () => (await p.locator(".signs .on:not(.off) b").allInnerTexts()).join(", ");
/** Whether the island turns to somewhere else. */
const turns = (from) => p.waitForFunction((v) => document.querySelector(".isle svg").getAttribute("viewBox") !== v, from).then(() => true, () => false);

await go("Walk");
is("own address", p.url().endsWith("/walk"), p.url());
is("the island names the stop that comes next", (await names()).includes(await text(".w-next b")), await names());

// A walk
if (await tick.isChecked()) await tick.click();
const before = await far(), from = await hiker();
await tick.click();
is("a walk adds 3 km", (await far()) === before + 3, `${before} > ${await far()}`);
is("and moves the hiker", (await hiker()) !== from, await hiker());
await tick.click();
is("taking it back brings both back", (await far()) === before && (await hiker()) === from, `${await far()}, ${await hiker()}`);
await button("Longer walk").click();
for (let n = 0; n < 24 && (await left()) > (await each()); n++) await button("Longer walk").click();
is("a longer walk leaves the ones before it as they were", (await far()) === before && (await each()) > 3, `${before} > ${await far()}, ${await each()}`);
const goal = await text(".w-next b");
is("a stop ahead has no stamp yet", !/reached/.test(await stamp(goal).getAttribute("aria-label")), goal);
await tick.click();
is("a walk that reaches a stop says so", /^You (reached|walked)/.test(await text(".toast")), await text(".toast"));
is("and its stamp is there", /reached today/i.test(await stamp(goal).getAttribute("aria-label")), await stamp(goal).getAttribute("aria-label"));
const all = await far(), length = await each();
await saved();
await p.reload();
is("all of it stays after a reload", (await far()) === all && (await each()) === length, `${await far()}, ${await each()}`);

// Looking around
const here = await view();
await stamp("Lighthouse").click();
is("a stamp shows its place", (await turns(here)) && /Lighthouse/.test(await names()), await names());
const there = await view();
await button("Back to where you are").click();
is("and back", (await turns(there)) && (await view()) === here, await view());
const other = (await button("Look around you").count()) ? ["Look around you", "Look at the whole island"] : ["Look at the whole island", "Look around you"];
await button(other[0]).click();
const wide = await turns(here), second = await view();
await button(other[1]).click();
is("near and far", wide && (await turns(second)) && (await view()) === here, other[0]);
if (await button("Look at the whole island").count()) await button("Look at the whole island").click();
const flag = await p.locator(".signs p", { hasText: "Star hill" }).evaluate((e) => { const b = e.parentElement.getBoundingClientRect(), k = +e.parentElement.style.getPropertyValue("--mk"); return [b.left + e.offsetLeft - 8 * k, b.top + e.offsetTop - 26 * k]; });
await (phone ? p.touchscreen.tap(...flag) : p.mouse.click(...flag));
is("a tap on a flag goes there", (await button("Back to where you are").count()) === 1 && (await names()) === "Star hill", await names());
await button("Back to where you are").click();
// Else a stamp slides under the mouse when the page scrolls to the one with the focus.
await p.mouse.move(0, 0);
await stamp("Windmills").focus();
is("the keyboard shows a name too", /^Windmills, [\d.]+ km$/.test(await text(".w-all-stamps .hd span")), await text(".w-all-stamps .hd span"));
await p.keyboard.press("Enter");
is("and goes there", await turns(here));
await p.keyboard.press("Enter");
is("no sideways scroll", await fits());

// Another habit
const habit = p.getByRole("combobox", { name: "Habit" });
await habit.selectOption({ label: "Coding practice" });
is("a habit in minutes needs no length", /An hour counts as 5 km/.test(await text(".w-set")) && !(await button("Longer walk").count()), await text(".w-set"));
await habit.blur();
await p.keyboard.press("h");
is("H blurs a private name here too", /blur/.test(await p.locator(".w-now b").first().evaluate((e) => getComputedStyle(e).filter)) && !/Coding/.test(await habit.innerText()), await habit.innerText());
await p.keyboard.press("h");
await habit.selectOption({ label: "Walk" });
is("and back to walking", (await far()) === all, `${await far()}`);

// Without a habit, and the first one
await go("Settings");
await p.locator(".tabs").getByRole("button", { name: "Habits" }).click();
await button("Delete Walk").click();
await go("Walk");
is("no walking habit yet", /^No walking habit yet/.test(await text(".nothing")), await text(".panel"));
await button("New walking habit").click();
is("the form is filled in", (await named.inputValue()) === "Walk", await named.inputValue());
await add();
is("the walk starts at home", /stone bridge/.test(await text(".hello h1")) && (await left()) === 5, await text(".hello"));
await go("More");
const tile = p.locator(".world,.mlist").getByRole("button", { name: /^Walk/ });
is("and when the last weekly backup was made", /^Made on Sun, \d+ \w+\. The next one is on Sunday\.$/.test(await text(".mlist .copy span:last-child")), await text(".mlist .copy"));
is("More says how far it is", /5 km to the stone bridge/.test(await tile.innerText()), await tile.innerText());

await end(p);
