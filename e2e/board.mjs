// Uses the vision board the way a person would, on a laptop and a phone.
import { end, hands, is, open, phone, signIn } from "./browser.mjs";

await signIn();
const p = await open("/"), { text, saved, go, middle, drag, fits } = hands(p), pin = (id) => p.locator(`[data-pin="${id}"]`), named = (name) => p.locator(".b-pin", { has: p.getByRole("button", { name }) });
const board = () => p.waitForSelector(".b-view"), count = () => p.locator(".b-pin").count(), settled = () => p.waitForTimeout(400);
/** Where something hangs, in thousandths of the board. */
const place = async (id) => pin(id).evaluate((e) => ["--x", "--y", "--s", "--t"].map((k) => parseFloat(e.style.getPropertyValue(k))));
const again = async () => { await saved(); await p.reload(); await board(); };
const plus = async () => { await p.locator(phone ? ".tabbar .plus" : ".rail .plus").click(); await p.waitForSelector(".b-add"); };
/** Something behind the edge of a phone comes into view first. */
const near = async (id) => { await pin(id).evaluate((e) => e.scrollIntoView({ block: "center", inline: "center" })); await p.waitForTimeout(100); };
const close = async (id) => { await near(id); await pin(id).getByRole("button").click(); await p.waitForSelector(".b-close"); };
/** Drags it by its middle: with the mouse, on a phone with a finger that rests on it first. */
const move = async (id, dx, dy) => {
  await near(id);
  const [x, y] = await middle(pin(id));
  await drag([x, y], [x + dx, y + dy], { hold: phone ? 450 : 0 });
  await settled();
};

// What is there
await go("Board");
await board();
is("own address", p.url().endsWith("/board"), p.url());
is("everything hangs", (await count()) === 6, await count());
is("the title names the next step of a goal that isn’t private", (await text(".hello .sub")) === "Next for Japanese N4: book the exam.", await text(".hello .sub"));
is("nothing scrolls sideways but the board", await fits());

// Close, with the next step
await close("p-kanji");
is("a tap brings it close, with its goal", (await text(".b-card h2")) === "Japanese N4" && (await text(".b-card .steps")) === "Book the exam", await text(".b-card"));
await p.getByRole("checkbox", { name: "Book the exam" }).click();
is("a ticked step stays, and the next one comes", (await p.locator(".b-card .steps li").allInnerTexts()).join(", ") === "Book the exam, Two mock tests", await text(".b-card .steps"));
await p.keyboard.press("Escape");
await settled();
is("Escape puts it back, with the focus on it", (await p.locator(".b-close").count()) === 0 && (await p.evaluate(() => document.activeElement.closest("[data-pin]")?.dataset.pin)) === "p-kanji");
await close("p-guitar");
await p.locator(".b-card").getByRole("button", { name: "Six months of savings" }).click();
is("tied to a goal where it hangs", (await text(".b-card .steps")) === "First month in", await text(".b-card"));
await p.keyboard.press("Escape");
await settled();

// By hand
const was = await place("p-steady");
await move("p-steady", phone ? 30 : 60, phone ? 70 : 170);
const now = await place("p-steady");
is(phone ? "a finger moves it" : "the mouse moves it", now[0] > was[0] + 20 && now[1] > was[1] + 60 && !(await p.locator(".b-close").count()), `${was} / ${now}`);
await p.getByRole("button", { name: "Larger" }).click();
await p.getByRole("button", { name: "Turn right" }).click();
await p.getByRole("button", { name: "Done" }).click();
await settled();
const large = await place("p-steady");
is("and its tools make it larger and turn it", large[2] === Math.round(now[2] * 1.1) && large[3] === now[3] + 3 && !(await p.locator(".b-tools").count()), `${now} / ${large}`);
const shoes = await place("p-shoes");
await pin("p-shoes").getByRole("button").focus();
for (const key of ["Space", "ArrowRight", "ArrowRight", "Shift+ArrowUp", "-", ".", "Space"]) await p.keyboard.press(key);
await settled();
const moved = await place("p-shoes");
is("the keyboard does the same", moved[0] > shoes[0] + 20 && moved[1] < shoes[1] - 30 && moved[2] < shoes[2] && moved[3] === shoes[3] + 3, `${shoes} / ${moved}`);
await again();
is("all of it stays after a reload", `${await place("p-steady")} / ${await place("p-shoes")}` === `${large} / ${moved}`, `${await place("p-steady")} / ${await place("p-shoes")}`);

// New things
await plus();
await p.getByRole("button", { name: "A cat" }).click();
await p.getByRole("button", { name: "The sea" }).click();
await p.getByRole("button", { name: "Pin 2" }).click();
is("two drawings hang", (await count()) === 8, await count());
await plus();
await p.getByRole("button", { name: /^Words/ }).click();
await p.getByRole("textbox", { name: "A few words" }).fill("Walk home");
await p.getByRole("button", { name: "Pin it" }).click();
await p.waitForTimeout(350);
is("words on paper hang", (await count()) === 9 && (await named(/^Walk home/).count()) === 1, await count());
// A picture made here: a field under the sky, lying on its side as a phone writes it.
const photo = Buffer.from(await p.evaluate(async () => {
  const c = document.createElement("canvas"), g = c.getContext("2d");
  [c.width, c.height] = [2400, 1600];
  for (const [i, colour] of ["#8fc7ee", "#d8eefb", "#6fae5f"].entries()) { g.fillStyle = colour; g.fillRect(0, i * 540, 2400, 540); }
  return c.toDataURL("image/jpeg").split(",")[1];
}), "base64");
await plus();
const sent = p.waitForResponse((r) => r.url().includes("/api/photos/") && r.request().method() === "PUT" && r.ok());
await p.locator(".b-add input[type=file]").setInputFiles([{ name: "field.jpg", mimeType: "image/jpeg", buffer: photo }, { name: "list.txt", mimeType: "text/plain", buffer: Buffer.from("milk") }]);
await p.waitForFunction(() => document.querySelectorAll(".b-pin").length === 10);
// The photo hangs before the other file is tried.
is("a photo hangs, and what isn’t one is named", await p.waitForFunction(() => document.querySelector(".toast span").textContent.startsWith("1 of 2 files can’t be read")).then(() => true, () => false), await text(".toast"));
await sent;
await p.waitForTimeout(200);
await again();
await named(/^Photo/).evaluate((e) => e.scrollIntoView());
const shown = await p.waitForFunction(() => { const e = document.querySelector(".b-pin img"); return e?.naturalWidth && `${new URL(e.src).pathname.startsWith("/api/photos/")} ${e.naturalWidth}x${e.naturalHeight}`; }).then((x) => x.jsonValue(), () => "none");
is("after a reload it comes from the server, made small", shown === "true 1200x800", shown);
const bad = await p.request.put(`${new URL(p.url()).origin}/api/photos/nothing`, { headers: { "content-type": "image/png" }, data: "<svg></svg>" });
is("the server takes nothing but photos", bad.status() === 400, bad.status());

// Private, gone, and back
await p.keyboard.press("h");
is("H blurs a picture of a private goal, and no other", (await p.locator(".b-pic").evaluateAll((all) => all.filter((e) => /blur/.test(getComputedStyle(e.firstElementChild).filter)).length)) === 1);
is("and a screen reader doesn’t say its name", (await pin("p-tokyo").getByRole("button").getAttribute("aria-label")) === "Something private", await pin("p-tokyo").getByRole("button").getAttribute("aria-label"));
await near("p-tokyo");
await pin("p-tokyo").getByRole("button").focus();
await p.keyboard.press("Delete");
is("deleted, and the message leaves the name out", (await count()) === 9 && (await text(".toast span")) === "Deleted", await text(".toast"));
await p.keyboard.press("Control+z");
is("Ctrl and Z hangs it back in its place", (await count()) === 10 && `${await place("p-tokyo")}` === "40,50,380,-3", `${await place("p-tokyo")}`);
await p.keyboard.press("h");
await go("More");
is("More shows it in small, and how much there is", (await p.locator(".b-small .b-pin").count()) > 5 && (await p.locator(".world button", { hasText: "Board" }).innerText()).includes("10 things you want"), await p.locator(".world button", { hasText: "Board" }).innerText());

// The first visit
await go("Board");
await board();
for (let n = await count(); n; n--) { await p.locator(".b-pin button").first().focus(); await p.keyboard.press("Delete"); await p.waitForTimeout(60); }
is("an empty wall asks what you want", /^What do you want/.test(await text(".b-first h2")), await text(".b-view"));
await p.getByRole("button", { name: "A guitar" }).click();
await p.getByRole("button", { name: "Pin it" }).click();
await again();
is("and one tap starts it", (await count()) === 1 && (await named(/^A guitar/).count()) === 1, await count());

await end(p);
