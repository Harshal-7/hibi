// Uses Savings, Bills and Budget on the Money page the way a person would, on a laptop and a phone. It can run twice on the same planner.
import { day, end, hands, is, open, phone, signIn } from "./browser.mjs";

await signIn();
const p = await open("/money"), { text, saved, planner, change, go, button, form, named, pause, fits } = hands(p);
const num = (s) => Number(s.replace(/[^\d]/g, "")), toast = () => text(".toast span"), title = () => text("h1"), sub = () => text(".sub");
const rows = (s = "") => p.locator(".panel .row").filter({ hasText: s }), amount = form.getByRole("textbox", { name: "Amount in rupees" }), tabs = p.locator(".tabs:visible");
const send = async () => { await form.locator("[type=submit]").click(); await pause(); }, undo = async () => { await p.locator(".toast .undo").click(); await pause(); }, remove = async () => { await button("Delete").click(); await pause(); };
const tab = async (name) => { await tabs.getByText(name, { exact: true }).click(); await p.waitForSelector(`.app[data-part="${name.toLowerCase()}"]`); }, plus = () => p.locator(phone ? ".tabbar .plus" : ".rail .plus").click();
const mast = p.locator(".save [role=switch]").filter({ hasText: "New mast" });

// The same start each time, whatever an earlier run left.
const before = await planner(), names = /^(Water|Rowing club|A tent)$/, inLast = new Date(Date.parse(`${day().slice(0, 8)}01`) - 9 * 864e5).toISOString().slice(0, 10), boatId = "e2e-boat";
const leftovers = ({ bills, targets }) => [...bills.filter((b) => names.test(b.name)).map((b) => ({ do: "remove", kind: "bill", id: b.id })), ...targets.filter((t) => names.test(t.name)).map((t) => ({ do: "remove", kind: "target", id: t.id })), { do: "limit", flowId: boatId, amount: null }, { do: "remove", kind: "flow", id: boatId }, ...["e2e-mast", "e2e-sail"].map((id) => ({ do: "remove", kind: "payment", id }))];
const boat = (monthly) => ({ do: "flow", row: { id: boatId, name: "Boat", tile: "teal", icon: "gift", way: "out", sort: 90, monthly } }), spent = (id, date, n, note) => ({ do: "payment", row: { id, flowId: boatId, date, amount: n, note } });
await change(...leftovers(before), boat([]), spent("e2e-mast", inLast, 90000, "New mast"), { do: "money", savings: null, normal: null, leftOut: [] });

// Tabs and addresses
for (const [name, path] of [["Savings", "/money/savings"], ["Bills", "/money/bills"], ["Month", "/money"], ["Budget", "/money/budget"]]) {
  await tab(name);
  is(`${name} has its own address`, new URL(p.url()).pathname === path, p.url());
  is(`${name} fits`, await fits());
}
is(phone ? "a phone leaves the river out" : "the river stands beside it", (await p.locator(".river").isVisible()) === !phone);
await p.goBack();
await p.waitForSelector(".app[data-part=month]");
is("back goes to the tab before", new URL(p.url()).pathname === "/money");

// Savings: typed, worked out, and something of once left out
await tab("Savings");
const field = p.getByRole("textbox", { name: "What you have saved, in rupees" }), each = async () => num(await text(".each b"));
await field.fill("abc");
is("what isn’t an amount changes nothing", (await title()) === "Savings", await title());
const withIt = await each();
await field.fill(String(withIt * 5));
await field.press("Enter");
is("savings in months", (await title()) === "5 months", await title());
is("and until when", /^Your savings last until the \w+ of /.test(await sub()), await sub());
await mast.click();
await pause();
const without = await each();
is("left out, a month costs less", without < withIt, `${without} ${withIt}`);
is("and the savings last longer", (await title()) !== "5 months", await title());
await p.getByRole("button", { name: "Change what a normal month costs" }).click();
const normal = p.getByRole("textbox", { name: "What a normal month costs, in rupees" });
is("the field to type it has the focus", await normal.evaluate((x) => x === document.activeElement));
await normal.fill("");
is("an empty field stays", await normal.isVisible());
await normal.fill(String(withIt));
is("a month of your own", (await title()) === "5 months", await title());
await button("Let Hibi work it out").click();
await pause();
is("and back to what Hibi worked out", (await each()) === without, String(await each()));
await saved();
await p.reload();
is("a reload keeps the savings", num(await field.inputValue()) === withIt * 5, await field.inputValue());
is("and what was left out", (await mast.getAttribute("aria-checked")) === "false");

// A bill: by one line on a laptop, by the form on a phone
await tab("Bills");
const due = async () => ((await title()).startsWith("₹") ? num(await title()) : 0), start = await due(), in3 = day(3), d3 = Number(in3.slice(8));
if (phone) {
  await plus();
  await named.fill("Water");
  await send();
  is("it asks how much", (await text(".cmp [role=alert]")) === "How much is it?", await text(".cmp [role=alert]"));
  await amount.fill("450");
  const on = form.getByRole("textbox", { name: "Next on" });
  await on.fill(String(d3));
  await on.press("Tab");
  await send();
} else {
  const line = p.getByRole("textbox", { name: "Add a bill" });
  await line.fill("water 450");
  is("it asks for the day", (await text(".quick output")) === "₹450. On which day?", await text(".quick output"));
  await line.press("Enter");
  is("and adds nothing yet", !(await rows("Water").count()));
  await line.fill(`water 450 on the ${d3}`);
  await line.press("Enter");
  await pause();
  is("the line is empty again", (await line.inputValue()) === "");
}
await saved();
const water = (await planner()).bills.find((b) => b.name === "Water");
is("a new bill, on its day", water?.next === in3 && water.amount === 450 && water.every === "month", JSON.stringify(water));
is("it stands in the next 7 days", (await p.locator(".part").filter({ hasText: "In the next 7 days" }).locator(".row").filter({ hasText: "Water" }).count()) === 1);
is("and counts to what is left to pay this month", (await due()) === start + (in3.slice(0, 7) === day().slice(0, 7) ? 450 : 0), `${await due()} ${start}`);

// Paying, and taking it back
const booked = async () => { await saved(); return (await planner()).payments.filter((x) => x.note === "Water").length; }, had = await booked(), tick = rows("Water").getByRole("checkbox", { name: "Water, paid" });
await tick.click();
await pause();
is("the message says it is on the river", (await toast()) === "Paid: Water, ₹450. It’s on the river too.", await toast());
is("the row says when it is next", /Paid\. Next: /.test(await rows("Water").innerText()), await rows("Water").innerText());
is("it is on the river once", (await booked()) === had + 1);
await undo();
is("undo takes it off", (await booked()) === had && (await tick.count()) === 1);

// One that pays itself, and one that a place counts already
await plus();
await named.fill("Rowing club");
await amount.fill("2,400");
await button("Every year").click();
await button("It pays itself").click();
is("the card sums it up", /₹2,400, .*, every year/.test(await form.innerText()), (await form.innerText()).slice(0, 80));
await send();
is("it pays itself, once a year", /yearly[\s\S]*pays itself/.test(await rows("Rowing club").innerText()), await rows("Rowing club").innerText());
is("so there is nothing to tick", !(await rows("Rowing club").getByRole("checkbox").count()));
await button("Rowing club").click();
await remove();
is("deleted", !(await rows("Rowing club").count()) && (await toast()) === "Deleted: Rowing club", await toast());
await undo();
is("and back", (await rows("Rowing club").count()) === 1);
await saved();
await change(boat([{ from: day().slice(0, 7), amount: 700 }]));
await plus();
await named.fill("boat");
is("a place with the same name isn’t counted twice", /isn’t counted twice/.test(await form.innerText()));
await p.keyboard.press("Escape");
await change(boat([]));

// A limit, and going over it
await tab("Budget");
await button("Set a limit for Boat").click();
await form.getByRole("textbox", { name: "Limit for Boat in rupees" }).fill("1,000");
await send();
is("a limit with all of it left", /₹0 of ₹1,000[\s\S]*₹1,000\s*left/.test(await rows("Boat").innerText()), await rows("Boat").innerText());
await saved();
await change(spent("e2e-sail", day(), 61000, ""));
is("over it says by how much", /₹60,000\s*over/.test(await rows("Boat").innerText()), await rows("Boat").innerText());
is("and the title too", (await title()) === "Boat is ₹60,000 over", await title());
await button("Boat").click();
await remove();
is("without the limit it can be picked again", (await button("Set a limit for Boat").count()) === 1);
await undo();
is("undo puts the limit back", /₹60,000\s*over/.test(await rows("Boat").innerText()));

// Something to save for
const tent = () => rows("A tent").innerText(), put = async (n) => { await button("Put money in A tent").click(); await amount.fill(String(n)); await send(); };
await plus();
await named.fill("A tent");
await form.getByRole("textbox", { name: "What it costs, in rupees" }).fill("8000");
await send();
is("something to save for", /₹8,000 to go/.test(await tent()), await tent());
await put(3000);
is("put in, less is to go", /₹5,000 to go/.test(await tent()) && (await toast()) === "₹3,000 for A tent", `${await tent()} ${await toast()}`);
await undo();
is("undo takes it out", /₹8,000 to go/.test(await tent()), await tent());
await put(3000);
await put(99999);
is("more than it needs fills it", /You have it all/.test(await tent()), await tent());

await saved();
await p.reload();
is("a reload keeps the target", /You have it all/.test(await tent()));
is("and the limit", /₹60,000\s*over/.test(await rows("Boat").innerText()));
await tab("Bills");
is("and the bills", (await rows("Water").count()) === 1 && (await rows("Rowing club").count()) === 1);
is("everything fits", await fits());

// Leaves the planner as it was
await go("Today");
await saved();
await change(...leftovers(await planner()), { do: "money", ...before.profile.money });
await end(p);
