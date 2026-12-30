import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { backupOf } from "@/lib/planner/backup";
import { habit, TODAY, todo } from "@/lib/planner/testing";

import type { Db } from "./client";
import { connectGoogle, forgetLink, readGoogle, receive, saveKey, type Sender } from "./links";
import { loadPlanner, saveChanges } from "./planner";
import { links } from "./schema";
import { createTestDb } from "./test/test-db";

const NOW = Date.parse(`${TODAY}T12:00:00+05:30`), MINUTE = 6e4, key = (c: string) => `hibi_${c.repeat(43)}`;
const ADDRESS = "https://calendar.google.com/calendar/ical/asha%40example.com/private-0123456789abcdef/basic.ics";
let db: Db, drop: () => Promise<void>;
beforeAll(async () => { ({ db, drop } = await createTestDb()); });
afterAll(() => drop());

describe("Google Calendar", () => {
  /** What Google answers. It is never really asked. */
  const google = vi.fn<(url: string) => Promise<Response>>();
  const calendar = (...days: string[]) => async () => new Response(`BEGIN:VCALENDAR\r\nVERSION:2.0\r\n${days.map((d) => `BEGIN:VEVENT\r\nUID:${d}\r\nSUMMARY:On ${d}\r\nDTSTART:${d}T093000Z\r\nDTEND:${d}T100000Z\r\nEND:VEVENT\r\n`).join("")}END:VCALENDAR\r\n`);
  const titles = async () => (await loadPlanner(db)).invites.map((x) => x.title).sort(), state = async () => (await loadPlanner(db)).links.google;
  beforeEach(() => { vi.stubEnv("SESSION_SECRET", "s".repeat(32)); vi.stubGlobal("fetch", google); google.mockReset(); });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it("isn’t connected with an address that doesn’t work", async () => {
    google.mockImplementation(async () => new Response(null, { status: 404 }));
    await expect(connectGoogle(db, ADDRESS, NOW)).rejects.toThrow(/doesn’t know this address/);
    expect((await loadPlanner(db)).links).toEqual({});
  });
  it("is read once when it is connected, and its address stays on the server", async () => {
    google.mockImplementation(calendar("20270120", "20270121"));
    await connectGoogle(db, ADDRESS, NOW);
    expect(await titles()).toEqual(["On 20270120", "On 20270121"]);
    expect(await state()).toEqual({ on: true, at: new Date(NOW).toISOString(), problem: "", numbers: null });
    const [row] = await db.select().from(links);
    expect(JSON.stringify([row, await loadPlanner(db), backupOf(await loadPlanner(db))])).not.toMatch(/private-|asha/);
  });
  it("is read again after 15 minutes, by one device, and all events are new then", async () => {
    google.mockImplementation(calendar("20270122"));
    expect(await readGoogle(db, { now: NOW + 14 * MINUTE })).toBe(false);
    expect((await Promise.all([1, 2, 3].map(() => readGoogle(db, { now: NOW + 16 * MINUTE })))).filter(Boolean)).toHaveLength(1);
    expect(google).toHaveBeenCalledTimes(1);
    expect(google.mock.calls[0][0]).toBe(ADDRESS);
    expect(await titles()).toEqual(["On 20270122"]);
  });
  it("keeps the old events when it can’t be read, and says why", async () => {
    google.mockImplementation(async () => new Response(null, { status: 404 }));
    expect(await readGoogle(db, { now: NOW + 40 * MINUTE })).toBe(true);
    expect(await titles()).toEqual(["On 20270122"]);
    expect(await state()).toMatchObject({ at: new Date(NOW + 16 * MINUTE).toISOString(), problem: expect.stringMatching(/doesn’t know this address any more/) });
    // Not again and again, but when someone asks for it.
    expect(await readGoogle(db, { now: NOW + 50 * MINUTE })).toBe(false);
    google.mockImplementation(calendar("20270122"));
    expect(await readGoogle(db, { now: NOW + 50 * MINUTE, force: true })).toBe(true);
    expect((await state())?.problem).toBe("");
  });
  it("asks to connect again when the secret of the server is another one", async () => {
    vi.stubEnv("SESSION_SECRET", "t".repeat(32));
    await readGoogle(db, { now: NOW + 80 * MINUTE });
    expect((await state())?.problem).toMatch(/connect/i);
    expect(google).not.toHaveBeenCalled();
  });
  it("isn’t read while it is paused, or when it is forgotten in the middle of it", async () => {
    await saveChanges(db, [{ do: "link", name: "google", on: false }]);
    expect(await readGoogle(db, { now: NOW + 200 * MINUTE, force: true })).toBe(false);
    await saveChanges(db, [{ do: "link", name: "google", on: true }]);
    google.mockImplementation(async () => { await forgetLink(db, "google"); return calendar("20270123")(); });
    await readGoogle(db, { now: NOW + 300 * MINUTE, force: true });
    const { links: left, invites } = await loadPlanner(db);
    expect([left, invites]).toEqual([{}, []]);
  });
});

describe("what sends", () => {
  const send = (name: Sender, body: unknown, k = key(name[0])) => receive(db, name, k, body, NOW), state = async (name: Sender) => (await loadPlanner(db)).links[name];
  beforeAll(async () => { for (const name of ["michi", "tracker", "claude"] as const) await saveKey(db, name, key(name[0])); });

  it("needs its own key", async () => {
    for (const k of ["", key("x"), key("t")]) expect((await receive(db, "claude", k, { add: [{ win: "x" }] }, NOW)).status).toBe(401);
    const rows = await db.select().from(links);
    for (const row of rows) expect(JSON.stringify(row)).not.toContain(key(row.name[0]));
  });
  it("takes the tracker’s update, twice as once", async () => {
    const update = { sent: 42, replied: 9, follow: [{ who: "Tin Kettle", on: TODAY }], interviews: [{ who: "Kumo Studio", date: "2027-01-22", time: "16:00" }] };
    // The second at the same moment, as from a script that ran twice.
    expect((await Promise.all([send("tracker", update), send("tracker", update)])).map((x) => x.status)).toEqual([200, 200]);
    const first = await loadPlanner(db);
    expect([first.follows.length, first.interviews.length]).toEqual([1, 1]);
    expect(first.links.tracker).toEqual({ on: true, at: new Date(NOW).toISOString(), problem: "", numbers: { sent: 42, replied: 9 } });
    await saveChanges(db, [{ do: "follow", row: { ...first.follows[0], done: TODAY } }]);
    await send("tracker", { ...update, sent: 43 });
    const then = await loadPlanner(db);
    expect([then.follows[0].done, then.links.tracker?.numbers?.sent]).toEqual([TODAY, 43]);
  });
  it("ticks for Michi, and says when there is no habit", async () => {
    expect(await send("michi", { date: TODAY })).toMatchObject({ status: 422, error: expect.stringMatching(/habit/) });
    expect((await state("michi"))?.problem).toMatch(/habit/);
    await saveChanges(db, [{ do: "habit", row: habit({ name: "Kanji", type: "count", target: 10 }) }, { do: "log", habitId: "h", date: TODAY, amount: 5, done: false }]);
    for (let i = 0; i < 2; i++) expect((await send("michi", { date: TODAY })).status).toBe(200);
    expect([(await loadPlanner(db)).logs.h, (await state("michi"))?.problem]).toEqual([{ [TODAY]: { amount: 10, done: true } }, ""]);
  });
  it("lets Claude add, and never change", async () => {
    await saveChanges(db, [{ do: "todo", row: todo({ id: "main", title: "Mine" }) }]);
    await send("claude", { add: [{ todo: "Call the bank", id: "main" }, { win: "Shipped it" }] });
    await send("claude", { add: [{ todo: "Something else", id: "main" }] });
    const { todos, wins } = await loadPlanner(db);
    expect([todos.map((t) => t.title).sort(), wins.map((w) => w.text)]).toEqual([["Call the bank", "Mine"], ["Shipped it"]]);
  });
  it("takes all of it or nothing, and shows what was wrong until it works again", async () => {
    const before = await loadPlanner(db);
    expect(await send("claude", { add: [{ todo: "Good" }, { todo: "Bad", date: "soon" }] })).toEqual({ status: 422, error: "add.1.date: Write a day like 2027-01-31." });
    expect((await loadPlanner(db)).todos).toEqual(before.todos);
    expect((await state("claude"))?.problem).toMatch(/^What came last couldn’t be used/);
    expect((await send("claude", undefined)).status).toBe(422);
    await send("claude", { add: [{ win: "Again" }] });
    expect((await state("claude"))?.problem).toBe("");
  });
  it("is told when it is paused, and a new key ends the old one", async () => {
    await saveChanges(db, [{ do: "link", name: "claude", on: false }]);
    expect(await send("claude", { add: [{ win: "No" }] })).toMatchObject({ status: 409, error: expect.stringMatching(/paused/) });
    await saveKey(db, "claude", key("n"));
    expect((await send("claude", { add: [{ win: "No" }] })).status).toBe(401);
    expect((await send("claude", { add: [{ win: "Yes" }] }, key("n"))).status).toBe(200);
    await forgetLink(db, "claude");
    expect((await send("claude", { add: [{ win: "No" }] }, key("n"))).status).toBe(401);
  });
});
