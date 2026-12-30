// Uses the settings page the way a person would, on a laptop and a phone.
import { day, end, hands, is, open, phone, signIn } from "./browser.mjs";

await signIn();
const p = await open("/"), { text, saved, go, button, named, add, pause, middle, drag, fits, change } = hands(p);
/** Settings has four parts. */
const part = (name) => p.locator(".tabs").getByRole("button", { name }).click();
const settings = async () => { await go("Settings"); await part("Habits"); await p.waitForSelector(".newh"); };
const focused = () => p.evaluate(() => document.activeElement.ariaLabel ?? document.activeElement.textContent);

// The habits
const names = async (page, s) => (await page.locator(s).allInnerTexts()).join(", ");
const list = () => names(p, ".order .txt b"), onCard = () => names(p, ".order li:has([aria-checked=true]) .txt b");
/** What the card on Today shows. */
const card = async () => { await go("Today"); const shown = await names(p, ".habit .txt b"); await settings(); return shown; };
/** Drags a habit by its grip, `n` places down. */
const move = async (name, n) => {
  await p.locator(".order").evaluate((e) => e.scrollIntoView({ block: "center" }));
  const [x, y] = await middle(button(`Move ${name}`)), way = n * (await p.locator(".order li").first().evaluate((e) => e.offsetHeight));
  await drag([x, y], [x, y + way], { before: () => p.waitForTimeout(100) });
};

await settings();
is("own address", p.url().endsWith("/settings/habits"), p.url());
is("every habit is there", (await list()) === "Coding practice, Kanji, Walk, Read before bed", await list());
is("the first three are on the card", (await onCard()) === "Coding practice, Kanji, Walk", await onCard());
await p.getByRole("switch", { name: /^Kanji/ }).click();
await p.getByRole("switch", { name: /^Read before bed/ }).click();
is("chosen for Today", (await card()) === "Coding practice, Walk, Read before bed", await onCard());

await button("Move Walk").focus();
await p.keyboard.press("ArrowUp");
await p.keyboard.press("ArrowUp");
is("arrow keys move a habit", (await list()) === "Walk, Coding practice, Kanji, Read before bed", await list());
is("a screen reader hears where it is", (await text(".habs [role=status]")) === "Walk is now 1 of 4.", await text(".habs [role=status]"));
is("the moved habit keeps the focus", (await focused()) === "Move Walk", await focused());
await move("Coding practice", 2);
is(phone ? "a finger moves a habit" : "the mouse moves a habit", (await list()) === "Walk, Kanji, Read before bed, Coding practice", await list());
await move("Kanji", -1);
is("and up again", (await list()) === "Kanji, Walk, Read before bed, Coding practice", await list());
is("Today has the same order and the same habits", (await card()) === "Walk, Read before bed, Coding practice", await onCard());

await p.getByRole("button", { name: /^Change Walk/ }).click();
await named.fill("Evening walk");
await add();
is("a habit changed", (await list()) === "Kanji, Evening walk, Read before bed, Coding practice", await list());
await button("New habit").click();
await named.fill("Stretch");
await add();
const full = "Kanji, Evening walk, Read before bed, Coding practice, Stretch", chosen = "Evening walk, Read before bed, Coding practice";
is("a new habit comes last, not on the card yet", (await list()) === full && (await onCard()) === chosen, `${await list()} / ${await onCard()}`);
await button("Delete Evening walk").click();
is("a habit deleted", !/Evening walk/.test(await list()) && /^Deleted: Evening walk/.test(await text(".toast")), await text(".toast"));
await p.locator(".toast .undo").click();
is("undo brings it back, in its place and on the card", (await list()) === full && (await onCard()) === chosen, `${await list()} / ${await onCard()}`);
await p.keyboard.press("h");
is("H blurs private names here too", /blur/.test(await p.locator(".order b", { hasText: "Coding practice" }).evaluate((e) => getComputedStyle(e).filter)));
await pause();
await p.locator(".order li", { hasText: "Coding practice" }).getByRole("button", { name: "Delete something private" }).click();
is("and the message leaves the name out", (await text(".toast span")) === "Deleted", await text(".toast span"));
await p.locator(".toast .undo").click();
await p.keyboard.press("h");
await saved();
await p.reload();
is("all of it stays after a reload", (await list()) === full && (await onCard()) === chosen, `${await list()} / ${await onCard()}`);

// The look
await part("Look");
is("the look has the short address", p.url().endsWith("/settings"), p.url());
const look = (page) => page.locator(".app").evaluate(({ dataset: d }) => `${d.scene}.${d.layout}.${d.letters}`);
const looks = [["Night train", "train.around.clean"], ["Hill road", "road.around.clean"], ["Fort trek", "fort.around.clean"], ["On top", "fort.top.clean"], ["All around", "fort.around.clean"], ["On top", "fort.top.clean"], ["Milestone", "fort.top.milestone"], ["Round", "fort.top.round"], ["Clean", "fort.top.clean"]];
is("a layout that is switched off isn’t offered", (await p.getByRole("radio", { name: "As a route" }).count()) === 0);
await change({ do: "look", layout: "route" });
is("and who had it sees the picture all around", (await look(p)) === "road.around.clean", await look(p));
for (const [name, wanted] of looks) {
  const radio = p.getByRole("radio", { name, exact: true });
  await p.locator(".look", { has: radio }).click();
  is(`${name} shows at once`, (await look(p)) === wanted && (await radio.isChecked()), await look(p));
}
await p.keyboard.press("ArrowLeft");
is("arrow keys choose too", (await look(p)) === "fort.top.book", await look(p));
is("its letters are there", await p.waitForFunction(() => document.fonts.check("600 24px Literata")).then(() => true, () => false));
const light = (page) => page.locator(".app").getAttribute("data-time"), hold = (page, name) => page.locator(".look", { has: page.getByRole("radio", { name, exact: true }) }).click();
for (const [name, wanted] of [["Morning", "morning"], ["Afternoon", "day"], ["Evening", "evening"], ["Night", "night"]]) { await hold(p, name); is(`${name} shows at once`, (await light(p)) === wanted, await light(p)); }
is("no sideways scroll", await fits());
await saved();
await p.reload();
is("the look stays after a reload", (await look(p)) === "fort.top.book" && (await light(p)) === "night", `${await look(p)}, ${await light(p)}`);

const other = await open("/");
is("a second browser has the look", (await look(other)) === "fort.top.book" && (await light(other)) === "night", `${await look(other)}, ${await light(other)}`);
is("and the habits", (await names(other, ".habit .txt b")) === chosen, await names(other, ".habit .txt b"));
await other.evaluate(() => document.fonts.ready);
const fonts = await other.evaluate(() => [...new Set(performance.getEntriesByType("resource").flatMap((r) => r.name.match(/fonts\/(\w+)/)?.[1] ?? []))].join(", "));
is("only the letters in use are fetched", fonts === "literata", fonts);

// The light goes with the clock in India. It is read again when the tab comes back.
const clocked = await open("/settings"), seen = [];
await hold(clocked, "Follows the clock");
for (const time of ["04:59", "05:00", "10:59", "11:00", "16:29", "16:30", "18:59", "19:00"]) {
  await clocked.clock.setFixedTime(new Date(`${day()}T${time}:00+05:30`));
  await clocked.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await clocked.waitForTimeout(80);
  seen.push(await light(clocked));
}
is("the light changes at 5, 11, half past 4 and 7", seen.join() === "night,morning,morning,day,day,evening,evening,night", seen.join());
// With motion the page fades from one light to the next. A tap meanwhile counts too.
await clocked.emulateMedia({ reducedMotion: "no-preference" });
await hold(clocked, "Morning");
await clocked.waitForTimeout(200);
await clocked.mouse.click(...(await middle(clocked.locator(".look", { hasText: "Evening" }))));
is("a tap while the light turns counts", await clocked.waitForFunction(() => document.querySelector(".app").dataset.time === "evening").then(() => true, () => false), await light(clocked));
await hold(clocked, "Night");
await hands(clocked).saved();
await clocked.context().close();

// The last habit, and the lock
await part("Habits");
await p.waitForSelector(".order li");
for (let n = await p.locator(".order li").count(); n; n--) { await p.locator(".order .ed").first().click(); await p.waitForTimeout(450); }
is("an empty list says so", /^No habits yet/.test(await text(".habs .nothing")), await text(".habs .nothing"));
is("and the next step has the focus", (await focused()) === "New habit", await focused());
await go("More");
await saved();
await p.getByRole("button", { name: "Lock Hibi" }).click();
await p.waitForSelector("#passphrase");
is("the lock page has the picture, the light and the letters", (await look(p)) === "fort.around.book" && (await light(p)) === "night", `${await look(p)}, ${await light(p)}`);

await end(p, other, clocked);
