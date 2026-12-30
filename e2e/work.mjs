// Uses the page Work the way a person would: messages, interviews with their checklist, wins; and what of it stands on Today.
import { day, end, hands, is, open, phone, signIn } from "./browser.mjs";

await signIn();
const p = await open("/"), { text, saved, button, pause, fits, planner, change } = hands(p);
const row = (name) => p.locator(".panel li", { hasText: name }).first(), toast = () => text(".toast span"), sheet = p.locator(".iv"), box = p.locator(".cmp textarea");
const reload = async () => { await saved(); await p.reload(); await p.waitForSelector(".kites .m-label"); };

// Today
const list = () => p.locator(phone ? ".panel" : ".app").first().innerText();
is("Today has one row for the messages", (await p.locator(".row[data-kind=follow]").count()) === 1 && /3 follow-ups/.test(await text(".row[data-kind=follow]")), await list());
is("what comes from Google has no circle and says so", (await p.locator(".row[data-kind=invite] [role=checkbox]").count()) === 0 && /from Google/.test(await text(".row[data-kind=invite]")), await text(".row[data-kind=invite]"));
is("the day before an interview is said over the list", /Northwind is tomorrow at 11 am/.test(await text(".heads.soon")), await text(".heads.soon"));
await p.locator(".heads.soon").first().click();
is("and it opens the interview", (await sheet.count()) === 1 && /Northwind/.test(await sheet.innerText()));
await p.keyboard.press("Escape");
await p.locator(".row[data-kind=follow] .nm2").click();
await p.waitForSelector(".app[data-page=Work]");
is("the row opens Work, at its own address", p.url().endsWith("/work"), p.url());

// Messages
is("the title is the next interview", (await text(".hello h1")) === "Kumo Studio", await text(".hello h1"));
is("the numbers of the tracker", /42/.test(await text(".nums")) && /updated/.test(await text(".nums")), await text(".nums"));
await row("Osprey Lane").getByRole("checkbox").click();
is("a message is sent with one tap", (await toast()) === "Sent: Osprey Lane" && (await row("Osprey Lane").getAttribute("class")).includes("done"), await toast());
await p.locator(".toast .undo").click();
await pause();
is("and undo takes it back", !(await row("Osprey Lane").getAttribute("class")).includes("done"));
await row("Tin Kettle").getByRole("button", { name: /^Later/ }).click();
is("later comes back in three days", /Tin Kettle comes back on \w+day/.test(await toast()) && (await row("Tin Kettle").count()) === 0, await toast());
await pause();
for (const who of ["Osprey Lane", "Paper Crane Labs"]) { await row(who).getByRole("checkbox").click(); await pause(); }
is("after the last one it says so", /That’s all for today\./.test(await text(".after")), await text(".after"));

// An interview: its checklist, its link, its time
await p.locator(".kites .m-label", { hasText: "Northwind" }).click();
await sheet.getByRole("checkbox", { name: "One minute about me" }).click();
await sheet.getByLabel("Add to the checklist").fill("water");
await p.keyboard.press("Enter");
is("one more thing on the list", (await sheet.locator("li").count()) === 4 && /Water/.test(await sheet.innerText()), await sheet.innerText());
await sheet.getByRole("button", { name: "Take off the list: Water" }).click();
is("and off again", (await sheet.locator("li").count()) === 3);
await sheet.getByText("Add the link to a prep sheet").click();
await sheet.getByLabel("Link to the prep sheet").fill("not a link");
await p.keyboard.press("Enter");
is("what isn’t a link is refused", /isn’t a link/.test(await sheet.innerText()));
await sheet.getByLabel("Link to the prep sheet").fill("example.com/prep");
await p.keyboard.press("Enter");
is("a link opens in a tab of its own", (await sheet.locator("a").getAttribute("href")) === "https://example.com/prep" && (await sheet.locator("a").getAttribute("target")) === "_blank");
await sheet.getByRole("button", { name: "Change the name, day or time" }).click();
is("its form has what is known", /^Northwind .* 11:00 am$/.test(await box.inputValue()), await box.inputValue());
await box.fill("Northwind tomorrow 5pm");
await p.locator(".cmp [type=submit]").click();
await pause();
is("it moves, and keeps its list", /5:00 pm/.test(await row("Northwind").innerText()) && /2 of 3 ready/.test(await row("Northwind").innerText()), await row("Northwind").innerText());

// Plus
const plus = p.locator(phone ? ".tabbar .plus" : ".rail .plus"), form = p.locator(".cmp");
await plus.click();
await form.getByRole("button", { name: "An interview" }).click();
await box.fill("Red Panda");
await p.keyboard.press("Enter");
is("without a time it asks for one", /day and a time/.test(await text(".cmp [role=alert]")), await text(".cmp [role=alert]"));
await box.fill("Red Panda in 3 days 4pm");
await p.keyboard.press("Enter");
await pause();
is("a new interview", /4:00 pm/.test(await row("Red Panda").innerText()), await text(".panel"));
await plus.click();
await box.fill("made the tests twice as fast");
await form.getByRole("button", { name: "Yesterday" }).click();
await p.locator(".cmp [type=submit]").click();
await pause();
const wins = p.locator(".tail li");
is("a win from yesterday", /^Made the tests twice as fast\s+Yesterday$/.test(await wins.first().innerText()), await wins.first().innerText());
if (!phone) {
  await p.getByRole("textbox", { name: "Add a win" }).fill("tidied my desk");
  await p.keyboard.press("Enter");
  is("a win on its line", /^Tidied my desk\s+Today$/.test(await wins.first().innerText()), await wins.first().innerText());
}
await wins.filter({ hasText: "My talk" }).getByRole("button").click();
await button("Delete").click();
is("a win can go", (await wins.filter({ hasText: "My talk" }).count()) === 0);
await pause();
await p.locator(".toast .undo").click();
is("and come back", (await wins.filter({ hasText: "My talk" }).count()) === 1);

// Done
await p.locator(".kites .m-label", { hasText: "Kumo" }).click();
is("a private name blurs with the others", (await sheet.locator("h2 .priv").count()) === 1);
await button(/It’s done|^Close$/).last().click();
await reload();
const now = await planner(), north = now.interviews.find((x) => x.id === "north");
is("all of it stays", north.min === 1020 && north.sheet === "https://example.com/prep" && north.list.filter((x) => x.k).length === 2 && now.interviews.some((x) => x.who === "Red Panda" && x.date === day(3)) && now.follows.find((x) => x.id === "kettle").on === day(3), JSON.stringify(north));
await fits();

// The first visit
await change(...now.interviews.map((x) => ({ do: "remove", kind: "interview", id: x.id })), ...now.wins.map((x) => ({ do: "remove", kind: "win", id: x.id })), ...now.follows.map((x) => ({ do: "remove", kind: "follow", id: x.id })), { do: "link", name: "tracker", on: false });
await p.waitForSelector(".start");
is("with nothing yet it says what the page is for", /Your job tracker fills this page/.test(await text(".start")) && (await p.locator(".wid.short").count()) === 1);
await fits();
await button("Connect the tracker").click();
is("and leads to the connections", p.url().endsWith("/settings/connected"), p.url());
await end(p);
