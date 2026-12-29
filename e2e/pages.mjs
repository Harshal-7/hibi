// Uses every page the way a person would, on a laptop and a phone.
//   node e2e/setup.mjs && node e2e/pages.mjs laptop|phone       (needs the app on :3011, see README)
import { LAPTOP, PHONE, start } from "./browser.mjs";

const phone = process.argv[2] === "phone", { browser, open, signIn } = await start();
let ok = 0, bad = 0;
const is = (name, good, saw = "") => { if (good) ok++; else { bad++; console.log("FAIL", name, "·", saw); } };

process.on("uncaughtException", async (e) => {
  console.log("STOPPED", e.message.split("\n").slice(0, 4).join(" "), e.stack.match(/pages\.mjs:\d+/)?.[0]);
  await browser.close();
  process.exit(1);
});

// The lock
{
  const p = await open("/habits");
  is("locked page asks for the passphrase", p.url().includes("/sign-in"), p.url());
  is("nothing leaks before signing in", !/Kanji|Tokyo/.test(await p.content()));
  is("data is locked too", (await p.request.get("/api/planner".replace(/^/, new URL(p.url()).origin))).status() === 401);
  await p.fill("#passphrase", "wrong one");
  await p.click("button[type=submit]");
  await p.waitForFunction(() => /isn't right/.test(document.querySelector("#problem")?.textContent));
  is("wrong passphrase", true);
  await p.context().close();
}
await signIn();

const p = await open("/", phone ? PHONE : LAPTOP);
const text = (s) => p.locator(s).first().innerText(), sub = () => text(".hello .sub"), toast = () => text(".toast");
const saved = async () => { await p.waitForFunction(() => !localStorage.getItem("hibi-outbox")); };
const go = async (name) => {
  const nav = p.locator(phone ? ".tabbar" : ".rail");
  if (phone && (name === "To-dos" || name === "Habits")) { await nav.getByRole("button", { name: "More" }).click(); await p.locator(".mlist").getByRole("button", { name }).click(); }
  else await nav.getByRole("button", { name, exact: true }).click();
  await p.waitForSelector(`.app[data-page="${name}"]`);
};
const row = (title) => p.locator(".row,.main-thing", { hasText: title });
const count = (s) => p.locator(s).count();
const add = () => p.locator(".cmp .go2").click();
const chip = (group, name) => p.locator(".cmp .ln", { has: p.locator(".lb", { hasText: group }) }).getByRole("button", { name, exact: true }).click();
const reload = async () => { await saved(); await p.reload(); await p.waitForSelector(".tick,.row,.md,.gc,.hl,.mlist"); };

// Today
is("ten things", /^0 of 10/.test(await sub()), await sub());
await row("Call the bank").locator(".tick").click();
is("one tick counts", /^1 of 10/.test(await sub()), await sub());
await reload();
is("a tick stays after reload", /^1 of 10/.test(await sub()), await sub());
await row("Coding practice").locator(".tick").click();
is("habit ticks here too", /^2 of 10/.test(await sub()), await sub());
await p.getByRole("button", { name: "Next day" }).click();
is("tomorrow is a plan", /^Plan/.test(await text("h1")) && (await count('[data-id="close"]')) === 0);
await row("Kanji").locator(".tick").click();
is("no habits ahead of time", /isn’t here yet/.test(await toast()) && /planned/.test(await sub()));
await p.getByRole("button", { name: "Day before" }).click();
await p.getByRole("button", { name: "Day before" }).click();
is("yesterday can be filled in", /^Fill in/.test(await text("h1")), await text("h1"));
await p.locator(".date .back").click();
await p.locator(".heads").click();
is("a gift starts filled in", (await p.locator(".cmp .tt").inputValue()) === "Gift for Rohan");
await add();
is("gift added", /of 11/.test(await sub()), await sub());
if (phone) await p.locator(".plus").click();
const quick = p.locator(phone ? ".quick.float input" : ".panel .quick input");
await quick.fill("send photos tomorrow 4pm");
is("quick add reads as you type", /Tomorrow, 4:00 pm/.test(await text(phone ? ".quick.float output" : ".panel .quick output")));
await quick.press("Enter");
is("quick add says where it went", /Saved for tomorrow, 4:00 pm: Send photos/.test(await toast()), await toast());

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
await p.locator(".toast button").click();
is("undone", (await count(".row")) === 2);
await p.locator(".lists button").nth(2).click();
is("upcoming by day", (await count(".part h3")) >= 2);
await p.getByText("Water the plants").first().click();
await chip("Repeat", "Every month");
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
await p.getByRole("button", { name: "New habit" }).click();
await p.locator(".cmp .tt").fill("Stretch");
await p.locator(".cmp .svn button").nth(6).click();
await chip("Count", "A number");
await p.locator(".cmp [aria-label=Target]").fill("15");
await p.locator(".cmp .unit").fill("minutes");
await chip("Goal", "Japanese N4");
is("story says it all", /15 minutes/.test(await text(".cmp .story")), await text(".cmp .story"));
await p.locator(".cmp .tb").click();
await p.locator(".cmp .tns .pink").click();
await add();
is("habit added", (await count(".hl li")) === 5 && /Mon|days|to/.test(await text(".hl li:last-child .txt")), await text(".hl li:last-child .txt"));
await p.locator(".hl li").last().click();
await p.getByRole("button", { name: "Change Stretch" }).click();
await p.locator(".cmp .del2").click();
is("habit deleted", (await count(".hl li")) === 4);
await p.locator(".toast button").click();
is("habit back", (await count(".hl li")) === 5);

// Calendar
await go("Calendar");
is("month grid", [28, 35, 42].includes(await count(".md")));
await p.locator(phone ? ".plus" : ".cside .new").click();
await p.locator(".cmp .tt").fill("Dentist friday 11:15am");
await p.locator(".cmp .sug").click();
is("suggestion fills day and time", (await p.locator(".cmp .tt").inputValue()) === "Dentist" && /11:15 am to 12:15 pm/.test(await text(".cmp .story")), await text(".cmp .story"));
await p.locator(".cmp [aria-label=Time]").fill("5pm");
await add();
await saved();
await p.locator(".vs").getByRole("button", { name: "Week" }).click();
is("week view", (await p.locator(phone ? ".wk:visible" : ".hc:visible").count()) === 7);
await p.locator(".vs").getByRole("button", { name: "Day" }).click();
is("day view", (await p.locator(".hc:visible").count()) === 1);
await p.locator(".fl").getByRole("button", { name: "Events" }).click();
is("filter hides events", (await p.locator(".ev", { hasText: "Dinner" }).count()) === 0);

// Goals
await go("Goals");
await p.locator(".gc", { hasText: "Japanese N4" }).getByText("Book the exam").click();
is("step ticked", (await p.locator(".gc", { hasText: "Japanese N4" }).locator(".steps .done").count()) === 3);
await p.getByRole("button", { name: "New goal" }).click();
await p.locator(".cmp .tt").fill("Run 10 km");
await p.locator(".cmp .stl input").first().fill("Run 2 km");
await p.locator(".cmp .stl input").first().press("Enter");
await p.keyboard.type("Run 5 km");
await p.locator(".cmp").getByRole("switch").click();
await add();
is("goal with steps", (await p.locator(".gc", { hasText: "Run 10 km" }).locator(".steps li").count()) === 2);
await p.locator(".wrow button").click();
await p.locator(".sheet input").fill("Kaizen");
await p.locator(".sheet .go").click();
is("word changed", /Kaizen/.test(await text(".wrow")));
await p.keyboard.press("h");
const blur = () => p.locator(".gc h2", { hasText: "A job in Tokyo" }).evaluate((e) => getComputedStyle(e).filter);
is("H blurs private goals", /blur/.test(await blur()), await blur());
await reload();
is("still blurred after reload", /blur/.test(await blur()));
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

// More
await go("More");
const [file] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: "Download everything" }).click()]);
is("download", /^hibi-\d{4}-\d\d-\d\d\.json$/.test(file.suggestedFilename()), file.suggestedFilename());
is("no sideways scroll", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
await saved();
await p.getByRole("button", { name: "Lock Hibi" }).click();
await p.waitForSelector("#passphrase");
await p.goBack().catch(() => {});
await p.waitForTimeout(600);
is("back after locking shows nothing", !/Kanji|Kaizen/.test(await p.locator("body").innerText()));

const problems = p.problems.filter((x) => !/ERR_INTERNET_DISCONNECTED|Failed to fetch/.test(x));
is("no errors in the console", !problems.length, problems.slice(0, 3).join(" | "));
await browser.close();
console.log(`${phone ? "phone" : "laptop"}: ${ok} ok, ${bad} failed`);
process.exit(bad ? 1 : 0);
