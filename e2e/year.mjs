// Uses the year in colours the way a person would, on a laptop and a phone.
import { day, end, hands, is, open, phone, signIn } from "./browser.mjs";

await signIn();
const p = await open("/"), { text, saved, planner, change, go, button, pause, drag, fits } = hands(p), title = () => text(".y-day h2").then((x) => x.replace("\u00a0", " ")), mood = () => text(".y-mood b,.nothing b");
const MOODS = ["Rough", "Low", "Okay", "Good", "Great"], later = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const long = (d) => { const at = new Date(d), say = (o) => at.toLocaleDateString("en-GB", { ...o, timeZone: "UTC" }); return `${say({ weekday: "long" })}, ${say({ day: "numeric" })} ${say({ month: "long" })}`; };

// In the first days of January most of what was made up lies in the year before, so the checks go to the fuller one.
const { days, logs } = await planner(), today = day();
const closed = (year) => Object.keys(days).filter((d) => days[d].closed && d.startsWith(year)).sort(), now = today.slice(0, 4), before = String(now - 1);
const year = closed(now).length >= closed(before).length ? now : before, last = closed(year).at(-1), gap = later(last, -2), same = (m) => closed(year).filter((d) => d !== gap && days[d].mood === m).length;
const toYear = async () => { await go("Year"); if (year !== now) await button("Year before").click(); await p.waitForSelector(".y-land use"); };
const kind = (name) => p.locator(".y-kinds button", { hasText: name });

await change({ do: "day", date: gap, closed: false, mood: null, line: "" });
await go("More");
is("the tile says how many days there are", /\d+ days? in colour|No days closed yet/.test(await p.locator(".world").innerText()));
await toYear();
is("own address", p.url().endsWith("/year"), p.url());
is("the year is named", (await text(".y-year h2")) === year, await text(".y-year h2"));
is("it opens with the last closed day", (await title()) === long(last) && (await mood()) === MOODS[days[last].mood], `${await title()} / ${await mood()}`);
for (const m of [0, 3]) is(`as many flowers as ${MOODS[m].toLowerCase()} days`, (await kind(MOODS[m]).innerText()).replace(/\s+/g, " ") === `${same(m)} ${MOODS[m]}`, `${await kind(MOODS[m]).innerText()}, wanted ${same(m)}`);

// A day that was left open
await button("Day before").click();
await button("Day before").click();
is("an open day says so", (await title()) === long(gap) && (await mood()) === "Not filled in yet.", `${await title()} / ${await mood()}`);
await button("Fill in this day").click();
await p.waitForSelector('.app[data-page="Today"]');
is("it opens on Today", /^Fill in/.test(await text("h1")), await text("h1"));
await p.locator('[data-id="close"]').first().click();
await p.locator(".sheet").getByRole("button", { name: "Great" }).click();
await p.locator(".sheet input").fill("Found the letter from Leela.");
await p.locator(".sheet").getByRole("button", { name: "Close the day" }).click();
await saved();
await p.reload();
await toYear();
is("its flower has grown, also after a reload", (await kind("Great").innerText()).startsWith(String(same(4) + 1)), await kind("Great").innerText());

// Finding a day in the field
const at = async (i) => { const b = await p.locator(".y-grow g").nth(i).locator("use").last().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
const rough = await at(0);
await p.mouse.click(...rough);
is("a tap on a flower opens its day", (await mood()) === "Rough", await mood());
// Its day comes into view, so the field is somewhere else after that.
await pause();
const field = await p.locator(".y-aim").boundingBox();
if (phone) {
  const [x, y] = await at(4);
  await drag([field.x + field.width / 2, y], [x, y], { before: async () => is("a finger that slides hears where it is", /great/.test(await text(".y-tip")), await text(".y-tip")) });
  is("and opens the day where it lets go", (await mood()) === "Great", await mood());
} else {
  await p.mouse.move(field.x + field.width / 2, field.y + 200);
  await p.mouse.move(...(await at(4)));
  is("pointing at a flower names it", /great$/.test(await text(".y-tip")), await text(".y-tip"));
}
await p.getByRole("slider", { name: "Day" }).focus();
await p.keyboard.press("End");
await p.keyboard.press("ArrowLeft");
const near = year === now ? later(today, -1) : `${year}-12-30`;
is("arrow keys walk from day to day", (await title()) === long(near), `${await title()}, wanted ${long(near)}`);
is("a screen reader hears the day", new RegExp(` ${+near.slice(8)} `).test(await p.getByRole("slider", { name: "Day" }).getAttribute("aria-valuetext")));

// One kind, one habit
await kind("Good").click();
is("one kind alone keeps its colour", (await kind("Good").getAttribute("aria-pressed")) === "true" && (await p.locator(".y-grow .only use").count()) === same(3), String(await p.locator(".y-grow .only use").count()));
await button("Kanji").click();
const done = Object.entries(logs.kanji).filter(([d, x]) => x.done && d.startsWith(year)).length;
is("the year of one habit", (await kind("Done").innerText()).startsWith(String(done)), `${await kind("Done").innerText()}, wanted ${done}`);
is("with its own sentences", /^Done (on|every)/.test(await text(".y-says p")), await text(".y-says p"));
await button("Coding practice").click();
await p.keyboard.press("h");
is("H blurs the name of a private habit", /blur/.test(await p.locator(".y-switch .priv").evaluate((e) => getComputedStyle(e).filter)));
await p.keyboard.press("h");

// Today, closed from here
if (year !== now) await button("Next year").click();
await p.locator(".y-switch button").first().click();
await p.getByRole("slider", { name: "Day" }).focus();
await p.keyboard.press("End");
is("today is still open", (await title()) === long(today) && (await mood()) === "Today is still open.", `${await title()} / ${await mood()}`);
await p.locator(".y-day").getByRole("button", { name: "Close the day" }).click();
await p.locator(".sheet").getByRole("button", { name: "Good" }).click();
await p.locator(".sheet").getByRole("button", { name: "Close the day" }).click();
is("closing it here grows its flower", (await mood()) === "Good" && (await title()) === long(today), `${await title()} / ${await mood()}`);
await p.locator(".toast button").click();
is("and undo opens it again", (await mood()) === "Today is still open.", await mood());

// Another year
await saved();
await change({ do: "day", date: `${year - 1}-06-15`, closed: true, mood: 4, line: "The mango tree has fruit." });
await toYear();
await button("Year before").click();
is("an earlier year, once there is one", (await text(".y-year h2")) === String(year - 1) && /15 June$/.test(await title()) && /mango tree/.test(await text(".y-mood")), `${await text(".y-year h2")} / ${await title()}`);
is("no sideways scroll", await fits());
await end(p);
