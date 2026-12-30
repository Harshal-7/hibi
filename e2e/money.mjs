// Uses the Money page the way a person would, on a laptop and a phone.
import { end, hands, is, open, phone, signIn } from "./browser.mjs";

await signIn();
const p = await open("/"), { text, saved, go, button, form, named, pause, fits } = hands(p);
const num = (s) => Number(s.replace(/[^\d]/g, "")), label = (name) => p.locator(".m-label").filter({ hasText: new RegExp(`^${name}`) });
/** What stands at a place on the river, and what reaches the sea. */
const at = async (name) => num((await label(name).innerText()).slice(name.length)), left = async () => num(await text(".m-sum>b"));
const rows = (s = "") => p.locator(".panel .row").filter({ hasText: s }), toast = () => text(".toast span");
const amount = form.getByRole("textbox", { name: "Amount in rupees" }), note = form.getByRole("textbox", { name: "What it was" });
const place = (name) => p.locator(".m-places").getByRole("button", { name, exact: true });
// Not faster than a person: a tap in the same place right after it would count as the second half of a double tap.
const send = async () => { await form.locator("[type=submit]").click(); await pause(); }, undo = async () => { await p.locator(".toast button").click(); await pause(); };
const months = async (name) => { await p.locator(".date:visible").first().getByRole("button", { name }).click(); await p.waitForTimeout(200); };

// The river
await go("Money");
await p.waitForSelector(".m-label");
is("own address", p.url().endsWith("/money"), p.url());
is("every place is on the river", (await p.locator(".m-label").count()) === 7, await p.locator(".m-label").allInnerTexts().then((x) => x.join()));
const gone = async () => (await Promise.all(["Rent", "Internet", "Food", "Travel", "Fun"].map(at))).reduce((a, b) => a + b), came = async () => (await at("Salary")) + (await at("Extra"));
is("what is left is what came in, less what went out", (await left()) === (await came()) - (await gone()), `${await left()} / ${await came()} - ${await gone()}`);
const days = Number((await text(".sub")).match(/\d+/)?.[0]), title = await text("h1");
is("the title shares it between the days left", title === "The last day" || num(title) === Math.floor((await left()) / days), `${title} ${await text(".sub")}`);

// Adding: a tap on a place, a number, Enter
const food = await at("Food"), sea = await left();
await label("Food").click();
await send();
is("it asks for the amount", (await text(".cmp [role=alert]")) === "How much is it?", await text(".cmp [role=alert]"));
await amount.fill("1,240");
await p.keyboard.press("Enter");
await pause();
is("a tap, a number and Enter", (await at("Food")) === food + 1240 && (await left()) === sea - 1240, `${await at("Food")} ${await left()}`);
is("the message says what was saved", (await toast()) === "Food: ₹1,240", await toast());
is("and it is in the list", (await rows(/₹1,240$/).count()) === 1);
await undo();
is("undo takes it back", (await at("Food")) === food && (await left()) === sea && !(await rows(/₹1,240$/).count()), `${await at("Food")} ${await left()}`);

// "Coffee 120": asks once, then knows
const plus = p.locator(phone ? ".tabbar .plus" : ".rail .plus");
if (phone) {
  await plus.click();
  await amount.fill("120");
  await note.fill("Coffee");
  is("something new has no place yet", (await text(".cmp .c-line")) === "Where does it go?", await text(".cmp .c-line"));
  await send();
  is("so it asks for one", (await text(".cmp [role=alert]")) === "Pick a place for it.", await text(".cmp [role=alert]"));
  await place("Food").click();
  await send();
  await plus.click();
  await amount.fill("90");
  await note.fill("coffee");
  is("the next time it goes where it went before", (await text(".cmp .c-line")) === "Food, today", await text(".cmp .c-line"));
  await send();
} else {
  const line = p.locator(".quick input"), hint = () => text(".quick output");
  await line.fill("coffee 120");
  await line.press("Enter");
  is("something new asks where it goes", (await text(".m-ask p")) === "Where does “Coffee” go?", await text(".m-ask p"));
  await place("Food").click();
  await pause();
  await line.fill("coffee 90");
  is("the next time it goes where it went before", (await hint()) === "₹90 for Food, today", await hint());
  await line.press("Enter");
  await line.fill("train 1.2k yesterday");
  is("a line can say another day", (await hint()) === "₹1,200 for Travel, yesterday", await hint());
  await line.fill("");
}
is("both are in the list, under Coffee", (await rows("Coffee").count()) === 2 && (await at("Food")) === food + 210, `${await rows("Coffee").count()} ${await at("Food")}`);

// Changing and deleting one
await rows(/₹90$/).getByRole("button").click();
await amount.fill("95");
await send();
is("an amount changes", (await at("Food")) === food + 215 && (await rows(/₹95$/).count()) === 1, String(await at("Food")));
await rows(/₹95$/).getByRole("button").click();
await form.getByRole("button", { name: "Delete" }).click();
await pause();
is("and is deleted", (await at("Food")) === food + 120 && (await toast()) === "Deleted: Food, ₹95", await toast());
await undo();
is("undo brings it back", (await at("Food")) === food + 215, String(await at("Food")));

// Places
const before = await left();
// On a phone it is the last thing on the page: above the bar once that is scrolled down, and free when the message has gone.
await p.locator(".scroll").evaluate((e) => e.scrollTo(0, e.scrollHeight));
await p.waitForSelector(".toast:not(.on)", { state: "attached", timeout: 6000 });
await button("New place").click();
await named.fill("Gym");
await form.getByRole("button", { name: "Same every month" }).click();
await form.getByRole("textbox", { name: "Every month" }).fill("1500");
await send();
is("a new place with its monthly amount", (await at("Gym")) === 1500 && (await left()) === before - 1500, `${await at("Gym")} ${await left()}`);
const order = async () => (await p.locator(".m-label b:first-child").allInnerTexts()), stood = (await order()).indexOf("Food"), after = (await order())[stood + 1];
await label("Food").click();
await button("Change Food").click();
await button("One place later").click();
await send();
is("a place can stand further down the river", (await order())[stood] === after && (await order())[stood + 1] === "Food", (await order()).join());
await label("Rent").click();
await button("Change Rent").click();
await form.getByRole("textbox", { name: "Every month" }).fill("20,000");
is("it says from when on", /^From \w+ on\. The months before keep ₹18,000\.$/.test(await text(".m-then")), await text(".m-then"));
await send();
is("a new rent counts from this month", (await at("Rent")) === 20_000, String(await at("Rent")));
await months("Month before");
is("the month before keeps the old one", (await at("Rent")) === 18_000 && (await label("Gym").count()) === 0, `${await at("Rent")} ${await label("Gym").count()}`);
is("and says how it went", /went out\.$/.test(await text(".sub")) && /^was left in \w+/.test(await text(".m-sum>span")), `${await text(".sub")} ${await text(".m-sum>span")}`);
await months("Next month");
is("and forward again", (await at("Gym")) === 1500);
await saved();
await p.reload();
await p.waitForSelector(".m-label");
is("all of it stays after a reload", (await at("Food")) === food + 215 && (await at("Rent")) === 20_000 && (await at("Gym")) === 1500, `${await at("Food")} ${await at("Rent")} ${await at("Gym")}`);

const had = await rows().count();
await label("Food").click();
await button("Change Food").click();
await form.getByRole("button", { name: "Delete" }).click();
await pause();
is("a place goes with everything in it", (await label("Food").count()) === 0 && !(await rows("Coffee").count()), await toast());
await undo();
is("and comes back with everything in it", (await at("Food")) === food + 215 && (await rows().count()) === had, `${await at("Food")} ${await rows().count()} of ${had}`);

// Private
const blurred = (s) => p.locator(s).first().evaluate((e) => getComputedStyle(e).filter.includes("blur"));
await p.keyboard.press("h");
is("H blurs every amount", (await Promise.all(["h1 .priv", ".m-label .priv", ".m-sum .priv", ".panel .row .priv"].map(blurred))).every(Boolean));
await rows("Coffee").first().getByRole("button").click();
is("also in an open form", await blurred(".cmp .m-amount input"));
await amount.click();
is("until you tap it", !(await blurred(".cmp .m-amount input")));
await p.keyboard.press("Escape");
await label("Rent").click();
await button("Change Rent").click();
is("and what repeats every month", (await blurred(".cmp .c-line .priv")) && (await blurred(".cmp .c-step input")));
await p.keyboard.press("Escape");
await label("Fun").click();
await note.focus();
await button("Another day").click();
await p.keyboard.press("Escape");
is("Escape closes a form whose field is gone", (await p.locator(".cmp").count()) === 0);
await label("Rent").click();
await button("Change Rent").click();
await p.keyboard.press("Escape");
await label("Fun").click();
await amount.fill("77");
await send();
is("and the message leaves it out", (await toast()) === "Saved: Fun", await toast());
await undo();
await go("More");
is("so does the small picture", (await blurred(".m-tile b")) && (await blurred(".world .priv")));
await p.keyboard.press("h");
await go("Money");

// More out than in, and the first visit
await label("Fun").click();
await amount.fill("5 lakh");
await send();
is("more out than in is said plainly", /over$/.test(await text("h1")) && (await text(".m-sum>span")) === "more went out than came in", `${await text("h1")} ${await text(".m-sum>span")}`);
await undo();
is("no sideways scroll", await fits());
for (let n = await p.locator(".m-label").count(); n; n--) {
  await p.locator(".m-label").first().click();
  await p.locator(".m-edit").click();
  await form.getByRole("button", { name: "Delete" }).click();
  await pause();
}
await p.waitForSelector(".m-start");
const pay = p.getByRole("textbox", { name: "What comes in every month" });
is("without places it asks what comes in", await pay.isVisible());
await pay.fill("50k");
await p.getByRole("textbox", { name: "Rent every month" }).fill("15000");
await p.getByRole("switch", { name: "Fun" }).click();
await label("Fun").waitFor({ state: "detached" });
is("the river fills while you type", (await left()) === 35_000 && (await label("Fun").count()) === 0 && /a day$|^₹/.test(await text("h1")), `${await left()} ${await text("h1")}`);
await button("Start with ₹50,000").click();
await p.waitForSelector(".m-start", { state: "detached" });
await saved();
await p.reload();
await p.waitForSelector(".m-label");
is("and stays", (await at("Salary")) === 50_000 && (await at("Rent")) === 15_000 && (await left()) === 35_000 && (await p.locator(".m-label").count()) === 4, await p.locator(".m-label").allInnerTexts().then((x) => x.join()));

await end(p);
