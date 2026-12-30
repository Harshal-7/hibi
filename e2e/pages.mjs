// Uses every page the way a person would, on a laptop and a phone.
import { day, end, hands, is, open, phone, QUIET, signIn } from "./browser.mjs";

// The lock
{
  const p = await open("/habits");
  is("locked page asks for the passphrase", p.url().includes("/sign-in"), p.url());
  is("nothing leaks before signing in", !/Kanji|Tokyo/.test(await p.content()));
  is("data is locked too", (await p.request.get(new URL("/api/planner", p.url()).href)).status() === 401);
  await p.fill("#passphrase", "wrong one");
  await p.click("button[type=submit]");
  await p.waitForFunction(() => /isn’t right/.test(document.querySelector("#problem")?.textContent));
  is("wrong passphrase", true);
  await p.context().close();
}
await signIn();

const p = await open("/"), { text, saved, change, go, form, named, add, fits } = hands(p), sub = () => text(".hello .sub"), toast = () => text(".toast");
const row = (title) => p.locator(".row,.main-thing", { hasText: title }), name = (title) => row(title).getByRole("button", { name: title });
const count = (s) => p.locator(s).count();
// The add form: a name, round buttons for its parts, and one open tray.
const field = (name) => form.getByRole("textbox", { name, exact: true }), line = () => text(".cmp .c-line");
const part = (name) => form.getByRole("tab", { name: new RegExp(`^${name}`) }).click(), pick = (name) => form.getByRole("tabpanel").getByRole("button", { name, exact: true }).click();
/** On a phone, plus adds what the page is about. */
const fresh = (name) => (phone ? p.locator(".tabbar .plus") : p.getByRole("button", { name })).click();
const counts = async () => (await form.locator("mark").allInnerTexts()).join(", ");
const reload = async () => { await saved(); await p.reload(); await p.waitForSelector(".tick,.row,.md,.gc,.hl,.mlist"); };

// Today
is("thirteen things", /^0 of 13/.test(await sub()), await sub());
await row("Call the bank").locator(".tick").click();
is("one tick counts", /^1 of 13/.test(await sub()), await sub());
await reload();
is("a tick stays after reload", /^1 of 13/.test(await sub()), await sub());
await row("Coding practice").locator(".tick").click();
is("habit ticks here too", /^2 of 13/.test(await sub()), await sub());
// Only the circle ticks. The name opens the form, also of the main thing.
for (const [title, word] of [["Call the bank", "to-do"], ["Coding practice", "habit"], ["Dinner with Meera", "event"], ["Send the two applications", "to-do"]]) {
  await name(title).click();
  is(`a tap on the name changes the ${word}: ${title}`, (await named.inputValue()) === title && (await form.getAttribute("aria-label")) === `Change ${word}` && /^2 of 13/.test(await sub()), `${await form.getAttribute("aria-label")} ${await sub()}`);
  await p.keyboard.press("Escape");
}
await name("Call the bank").focus();
await p.keyboard.press("Enter");
is("Enter on the name opens it too", (await named.inputValue()) === "Call the bank");
await p.keyboard.press("Escape");
await p.keyboard.press("Tab");
await p.keyboard.press("Space");
is("and the next stop of Tab is its circle", /^1 of 13/.test(await sub()), await sub());
await p.keyboard.press("Space");
/** The circle answers 22 px around its middle. */
const roomy = (title) => row(title).locator(".tick").evaluate((e) => { e.scrollIntoView({ block: "center" }); const b = e.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2; return [[-21.5, 0], [21.5, 0], [0, -21.5], [0, 21.5]].every(([dx, dy]) => e.contains(document.elementFromPoint(x + dx, y + dy))); });
is("a finger has room on the circles", (await roomy("Call the bank")) && (await roomy("Send the two applications")));
await p.getByRole("button", { name: "Next day" }).click();
is("tomorrow is a plan", /^Plan/.test(await text("h1")) && (await count('[data-id="close"]')) === 0);
await row("Kanji").locator(".tick").click();
is("no habits ahead of time", /isn’t here yet/.test(await toast()) && /planned/.test(await sub()));
await p.getByRole("button", { name: "Day before" }).click();
await p.getByRole("button", { name: "Day before" }).click();
is("yesterday can be filled in", /^Fill in/.test(await text("h1")), await text("h1"));
await name("Kanji").click();
is("and its names open too", (await named.inputValue()) === "Kanji");
await p.keyboard.press("Escape");
await p.locator(".date .back").click();
await change(...QUIET);
await p.locator(".heads.pink").click();
is("a gift starts filled in", (await named.inputValue()) === "Gift for Rohan");
await add();
is("gift added", /of 14/.test(await sub()), await sub());
if (phone) {
  await p.locator(".tabbar .plus").click();
  is("plus is ready to type in", await named.evaluate((e) => e === document.activeElement));
  await p.keyboard.type("send photos tomorrow 4pm");
  is("what you type counts at once", (await counts()) === "tomorrow, 4pm" && /Tomorrow\s*4:00 pm/.test(await line()), `${await counts()} / ${await line()}`);
  await p.keyboard.press("Enter");
  is("and it says where it went", /^Saved for tomorrow, 4 pm: Send photos/.test(await toast()), await toast());
} else {
  await p.locator(".rail .plus").click();
  await p.keyboard.type("water the ferns");
  await p.keyboard.press("Enter");
  is("plus in the side bar adds for this day", (await toast()) === "Added: Water the ferns" && (await row("Water the ferns").count()) === 1, await toast());
  const quick = p.locator(".panel .quick input");
  await quick.fill("send photos tomorrow 4pm");
  is("quick add reads as you type", /Tomorrow, 4:00 pm/.test(await text(".panel .quick output")));
  await quick.press("Enter");
  is("quick add says where it went", /^Saved for tomorrow, 4 pm: Send photos/.test(await toast()), await toast());
}

// Close the day
await row("Close the day").click();
is("close lists what is left", (await count(".sheet li")) >= 5);
await p.locator(".sheet li", { hasText: "Pay the electricity" }).getByRole("button").click();
await p.locator(".sheet fieldset").getByRole("button", { name: "Good" }).click();
await p.locator(".sheet input").fill("A calm day");
await p.locator(".sheet .go").click();
is("day closed, the rest moved", /Day closed\. \d+ to-dos moved to tomorrow/.test(await toast()), await toast());
is("streak grew", /30 days/.test(await text(".pills")), await text(".pills"));
await reload();
is("closed day stays closed", (await p.locator('[data-id="close"] .tick').getAttribute("aria-checked")) === "true");

// To-dos
await go("To-dos");
is("own address", p.url().endsWith("/todos"), p.url());
await row("Buy a warm cap").getByRole("button", { name: "Today", exact: true }).click();
is("inbox to today, with undo", (await count(".row")) === 1);
await p.locator(".toast .undo").click();
is("undone", (await count(".row")) === 2);
await p.locator(".lists button").nth(2).click();
is("upcoming by day", (await count(".part h3")) >= 2);
await p.getByText("Water the plants").first().click();
await part("Repeat");
await pick("Every month");
await add();
is("repeat changed", /Every month/.test(await text(".wid")), await text(".wid"));
await p.goBack();
await p.waitForSelector(`.app[data-page="${phone ? "More" : "Today"}"]`);
is("back works", true);

// Habits
await go("Habits");
const less = p.getByRole("button", { name: "Less Kanji" }), more = p.getByRole("button", { name: "More Kanji" });
const met = () => p.locator(".hl li", { hasText: "Kanji" }).locator(".met").count();
for (let i = 0; i < 12 && !(await met()); i++) await more.click();
is("counting up to the target", (await met()) === 1);
await less.click();
is("and down again", (await met()) === 0);
await fresh("New habit");
await named.fill("Stretch");
await pick("Sunday");
await part("Count");
await pick("A number");
await field("How many").fill("15");
await field("Of what").fill("minutes");
await part("Goal");
await pick("Japanese N4");
is("the card says it all", /Every day but Sunday\s*15 minutes\s*Japanese N4/.test(await line()), await line());
await form.getByRole("button", { name: "Icon and colour" }).click();
await pick("Pink");
await add();
is("habit added", (await count(".hl li")) === 5 && /Every day but Sunday/.test(await text(".hl li:last-child .txt")), await text(".hl li:last-child .txt"));
await p.locator(".hl li").last().click();
await p.getByRole("button", { name: "Change Stretch" }).click();
await form.getByRole("button", { name: "Delete" }).click();
is("habit deleted", (await count(".hl li")) === 4);
await p.locator(".toast .undo").click();
is("habit back", (await count(".hl li")) === 5);

// Calendar
await go("Calendar");
is("month grid", [28, 35, 42].includes(await count(".md")));
if (!phone) {
  await p.locator(".cside .new").focus();
  for (const key of ["Enter", "Tab", "ArrowRight"]) await p.keyboard.press(key);
  is("arrow keys open the parts", (await text(".cmp [role=tab][aria-selected=true]")) === "Time");
  await p.keyboard.press("Escape");
  is("Escape gives the focus back", (await count(".cmp")) === 0 && (await p.locator(".cside .new").evaluate((e) => e === document.activeElement)));
}
await fresh("New event");
is("plus adds an event here", /^Add event$/.test(await text(".cmp [type=submit]")), await text(".cmp [type=submit]"));
await named.fill("Dentist friday 11:15am");
is("words fill in the day and the time", (await counts()) === "friday, 11:15am" && /11:15 am to 12:15 pm/.test(await line()), `${await counts()} / ${await line()}`);
await named.press("Backspace");
is("Backspace keeps them as words", (await named.inputValue()) === "Dentist friday 11:15am" && (await counts()) === "friday" && /All day/.test(await line()), `${await counts()} / ${await line()}`);
await form.locator("mark").click({ force: true });
is("so does a tap", (await named.inputValue()) === "Dentist friday 11:15am" && (await counts()) === "" && /^Today/.test(await line()), `${await counts()} / ${await line()}`);
await named.fill("Dentist");
await named.fill("Dentist friday 11:15am");
await part("Time");
await field("Starts").fill("5pm");
is("what is set by hand wins", (await named.inputValue()) === "Dentist friday" && /5:00 pm to 6:00 pm/.test(await line()), `${await named.inputValue()} / ${await line()}`);
await add("dblclick");
is("a double tap on the button presses nothing behind it", (await count(".cmp")) === 0 && (await count('.app[data-page="Calendar"]')) === 1);
is("the words that counted are gone", /^(Added|Saved for .*5 pm): Dentist$/.test(await text(".toast span")), await text(".toast span"));
await saved();
// Put away half written, and another day tapped
await fresh("New event");
await named.fill("Piano every week");
await p.keyboard.press("Escape");
const nth = await p.locator(".md").evaluateAll((all) => all.findIndex((e, i) => i > 7 && !e.matches(".sel,.out")));
await p.locator(".md").nth(nth).click({ position: { x: 5, y: 5 } });
await fresh("New event");
is("what was typed is still there, and goes to the day tapped since", (await named.inputValue()) === "Piano every week" && (await line()).startsWith(`Every ${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][nth % 7]}`), `${await named.inputValue()} / ${nth} ${await line()}`);
await form.getByRole("button", { name: "Close" }).click();
await p.locator(".md.t").first().click({ position: { x: 5, y: 5 } });
await p.locator(".vs").getByRole("button", { name: "Week" }).click();
is("week view", (await p.locator(phone ? ".wk:visible" : ".hc:visible").count()) === 7);
// Two things at one o'clock, one late in the evening, and one after midnight that is on the same date.
const plan = { tile: "blue", icon: "phone", date: day(), len: 60, repeat: "", days: [], birthday: false, goalId: null };
await saved();
await change(...[["Lunch with Rohan", 780], ["Call the plumber", 780], ["Night bus home", 1320], ["Late snack", 60]].map(([title, min], i) => ({ do: "event", row: { ...plan, id: `hour-${i}`, title, min } })));
/** The view that is chosen, once the page has read which one it was. */
const viewIs = (view) => p.waitForFunction((v) => document.querySelector(".vs [aria-pressed=true]")?.textContent === v, view).then(() => true, () => false);
is("the calendar opens in the view it was left in", await viewIs("Week"), await text(".vs [aria-pressed=true]"));
const box = (title) => p.locator(".hc:visible .ev", { hasText: title });
/** The whole name can be read: it isn't cut, and nothing lies on it. */
const clear = (title) => box(title).locator("b").evaluate((e) => { e.scrollIntoView({ block: "center" }); const b = e.getBoundingClientRect(); return e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth + 1 && [2, b.height - 2].every((y) => e.closest(".ev").contains(document.elementFromPoint(b.x + 4, b.y + y))); });
const alone = (title) => box(title).evaluate((e) => e.offsetWidth > e.parentElement.clientWidth * 0.9);
if (!phone) {
  is("names at the same hour can be read in a week", (await clear("Lunch with Rohan")) && (await clear("Call the plumber")));
  is("10 pm and 1 am don't share the width of a week's day", (await alone("Night bus home")) && (await alone("Late snack")));
}
await p.locator(".vs").getByRole("button", { name: "Day" }).click();
is("day view", (await p.locator(".hc:visible").count()) === 1);
is("names at the same hour can be read in a day", (await clear("Lunch with Rohan")) && (await clear("Call the plumber")));
is("10 pm and 1 am don't share the width of a day", (await alone("Night bus home")) && (await alone("Late snack")));
await p.locator(".show-b").click();
await p.locator(".show-l").getByRole("switch", { name: "My events" }).click();
await p.keyboard.press("Escape");
is("filter hides events", (await p.locator(".ev", { hasText: "Dinner" }).count()) === 0);
await go("Today");
await go("Calendar");
is("still the day after another page", await viewIs("Day"), await text(".vs [aria-pressed=true]"));
// A browser that keeps nothing
const q = await open("/calendar");
await q.addInitScript(() => Object.defineProperty(window, "localStorage", { get() { throw new DOMException("Blocked", "SecurityError"); } }));
await q.reload();
await q.locator(".vs").getByRole("button", { name: "Day" }).click();
is("the calendar works without a place to remember it", (await q.locator(".hc:visible").count()) === 1);

// Goals
await go("Goals");
await p.locator(".gc", { hasText: "Japanese N4" }).getByText("Book the exam").click();
is("step ticked", (await p.locator(".gc", { hasText: "Japanese N4" }).locator(".steps .done").count()) === 3);
await fresh("New goal");
await named.fill("Run 10 km");
await part("Steps");
await field("Step 1").fill("Run 2 km");
await field("Step 1").press("Enter");
await p.keyboard.type("Run 5 km");
await form.getByRole("button", { name: "Private" }).click();
await add();
is("goal with steps", (await p.locator(".gc", { hasText: "Run 10 km" }).locator(".steps li").count()) === 2);
await p.locator(".wrow button").click();
await p.locator(".sheet input").fill("Kaizen");
await p.locator(".sheet .go").click();
is("word changed", /Kaizen/.test(await text(".wrow")));
await p.keyboard.press("h");
const blur = () => p.locator(".gc h2", { hasText: "A job in Tokyo" }).evaluate((e) => getComputedStyle(e).filter);
is("H blurs private goals", /blur/.test(await blur()), await blur());
await p.locator(".gc", { hasText: "Run 10 km" }).getByRole("button", { name: "Change something private" }).click();
await form.getByRole("button", { name: "Delete" }).click();
is("then messages leave private names out", (await text(".toast span")) === "Deleted", await text(".toast span"));
await p.locator(".toast .undo").click();
await reload();
is("still blurred after reload", /blur/.test(await blur()));
// A screen reader can't see the blur, so it isn't told the names: not in the words, and not in the labels.
for (const page of ["Today", "Habits", "Calendar"]) {
  await go(page);
  if (page === "Calendar") { await p.locator(".show-b").click(); await p.locator(".show-l").getByRole("switch", { name: "Habits" }).click(); await p.keyboard.press("Escape"); }
  const said = await p.locator(".scroll").ariaSnapshot();
  is(`a private name isn't said on ${page}`, /private/i.test(said) && !/Coding practice|applications|Tokyo/.test(said), said.match(/.*(?:Coding practice|applications|Tokyo).*/)?.[0]);
}
await go("Goals");
await p.keyboard.press("h");

// Offline: ticks wait and are sent later
await p.context().setOffline(true);
await p.locator(".gc", { hasText: "Run 10 km" }).getByText("Run 2 km").click();
await p.waitForSelector(".unsaved");
is("offline says so", (await p.locator(".gc", { hasText: "Run 10 km" }).locator(".done").count()) === 1);
await p.context().setOffline(false);
await p.waitForSelector(".unsaved", { state: "detached" });
await reload();
is("sent once online", (await p.locator(".gc", { hasText: "Run 10 km" }).locator(".done").count()) === 1);
const plain = { tile: "slate", icon: "square-check-big", date: null, list: "inbox", min: null, repeat: "", anchor: null, main: false, movedFrom: null, goalId: null, doneOn: null, nextId: null };
await change(...["One", "Two", "Three", "Four"].map((title, i) => ({ do: "todo", row: { ...plain, id: `together-${9 - i}`, title } })));
await go("To-dos");
is("things saved together keep their order", (await p.locator(".row b").allInnerTexts()).filter((x) => /^(One|Two|Three|Four)$/.test(x)).join() === "One,Two,Three,Four", (await p.locator(".row b").allInnerTexts()).join());

// More
await go("More");
const [file] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: "Download everything" }).click()]);
is("download", /^hibi-\d{4}-\d\d-\d\d\.json$/.test(file.suggestedFilename()), file.suggestedFilename());
is("no sideways scroll", await fits());
await saved();
await p.getByRole("button", { name: "Lock Hibi" }).click();
await p.waitForSelector("#passphrase");
await p.goBack().catch(() => {});
await p.waitForTimeout(600);
is("back after locking shows nothing", !/Kanji|Kaizen/.test(await p.locator("body").innerText()));

await end(p, q);
