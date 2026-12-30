// Uses the settings page the way a person would, on a laptop and a phone.
import { day, end, hands, is, open, phone, signIn } from "./browser.mjs";

await signIn();
const p = await open("/"), { text, saved, go, button, named, add, pause, middle, drag, fits, change } = hands(p);
/** Settings has four parts. */
const part = async (name) => { await p.locator(".tabs").getByRole("button", { name }).click(); await p.waitForSelector(`.app[data-part=${name.toLowerCase()}]`); };
const settings = async () => { await go("Settings"); await part("Habits"); await p.waitForSelector(".newh"); };
/** Look is in rows. Opens the one called `name`. */
const row = async (page, name) => { const b = page.getByRole("button", { name: new RegExp(`^${name}`) }); if ((await b.getAttribute("aria-expanded")) !== "true") await b.click(); };
/** What scrolls: the card on a laptop, the page on a phone. */
const scroll = () => p.locator(phone ? ".scroll" : ".p-body");
const tabsAt = async () => Math.round((await p.locator(".tabs").boundingBox()).y);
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
const openRows = () => p.locator(".fold [aria-expanded=true]").evaluateAll((all) => all.map((b) => b.querySelector("b").textContent).join());
await p.waitForSelector(".fold .look");
is("Picture is open on arrival", (await openRows()) === "Picture", await openRows());
await row(p, "Letters");
is("one row is open at a time", (await openRows()) === "Letters", await openRows());
is("and keeps the focus", (await p.evaluate(() => document.activeElement.querySelector("b")?.textContent)) === "Letters");
await p.waitForFunction(() => document.querySelectorAll(".looks").length === 1);
is("a closed row holds no choices", (await p.locator("[role=radio],[type=radio]").count()) === 4);
await p.keyboard.press("Enter");
await p.waitForFunction(() => !document.querySelector(".looks"));
is("the open row closes again", (await openRows()) === "", await openRows());
is("a closed row says what is chosen", (await p.getByRole("button", { name: "Picture Hill road" }).count()) === 1, await text(".fold .txt"));
await row(p, "Time of day");
const tiles = await p.locator(".look .see").evaluateAll((all) => all.map((x) => { const b = x.getBoundingClientRect(); return [b.left, b.top, b.right, b.width].map(Math.round); })), [whole, ...four] = tiles;
const lines = phone ? [[four[0], four[1]], [four[2], four[3]]] : [four], near = (a, b) => Math.abs(a - b) <= 1;
is("the times of day stand on one grid", tiles.length === 5 && lines.every((l) => near(l[0][0], whole[0]) && near(l.at(-1)[2], whole[2]) && l.every((x) => near(x[1], l[0][1]) && near(x[3], four[0][3]))), JSON.stringify(tiles));
const bar = await p.locator(".tabs").boundingBox(), edge = await p.locator(".looks").boundingBox();
if (!phone) is("the tabs and what is under them share their edges", near(bar.x, edge.x) && near(bar.x + bar.width, edge.x + edge.width), JSON.stringify([bar, edge]));
for (const name of ["Look", "Habits", "Reminders", "Connected"]) {
  await part(name);
  await p.setViewportSize(phone ? { width: 390, height: 500 } : { width: 1280, height: 420 });
  const before = await tabsAt(), far = await scroll().evaluate((e) => { e.scrollTop = 9999; return e.scrollTop; });
  is(`${name} scrolls under the tabs`, far > 40 && (await tabsAt()) === before && (phone || (await p.locator(".scroll").evaluate((e) => e.scrollTop)) === 0), `${far}, ${before} to ${await tabsAt()}`);
  is(`${name} is not too wide`, (await fits()) && (await p.locator(".p-body").evaluate((e) => e.scrollWidth <= e.clientWidth)));
}
await p.setViewportSize(phone ? { width: 390, height: 844 } : { width: 1470, height: 800 });
await part("Look");
const look = (page) => page.locator(".app").evaluate(({ dataset: d }) => `${d.scene}.${d.layout}.${d.letters}`);
const looks = [["Night train", "train.around.clean"], ["Hill road", "road.around.clean"], ["Fort trek", "fort.around.clean"], ["On top", "fort.top.clean"], ["All around", "fort.around.clean"], ["On top", "fort.top.clean"], ["Milestone", "fort.top.milestone"], ["Round", "fort.top.round"], ["Clean", "fort.top.clean"]];
await row(p, "Layout");
is("a layout that is switched off isn’t offered", (await p.getByRole("radio", { name: "As a route" }).count()) === 0);
await change({ do: "look", layout: "route" });
is("and who had it sees the picture all around", (await look(p)) === "road.around.clean", await look(p));
const rowOf = (name) => (/^(Night train|Hill road|Fort trek)$/.test(name) ? "Picture" : /^(On top|All around)$/.test(name) ? "Layout" : "Letters");
for (const [name, wanted] of looks) {
  await row(p, rowOf(name));
  const radio = p.getByRole("radio", { name, exact: true });
  await p.locator(".look", { has: radio }).click();
  is(`${name} shows at once, and its row stays open`, (await look(p)) === wanted && (await radio.isChecked()), await look(p));
}
await p.keyboard.press("ArrowLeft");
is("arrow keys choose too", (await look(p)) === "fort.top.book", await look(p));
is("its letters are there", await p.waitForFunction(() => document.fonts.check("600 24px Literata")).then(() => true, () => false));
const light = (page) => page.locator(".app").getAttribute("data-time"), hold = async (page, name) => { await row(page, "Time of day"); await page.locator(".look", { has: page.getByRole("radio", { name, exact: true }) }).click(); };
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
