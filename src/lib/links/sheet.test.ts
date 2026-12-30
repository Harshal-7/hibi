import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fromTracker } from "./inbox";
import { isKey } from "./keys";

/** The script for a Google sheet, run with everything of Google played here. */
const SCRIPT = readFileSync("public/hibi-sheet.txt", "utf8"), KEY = `hibi_${"aB3-_".repeat(9).slice(0, 43)}`, HEADS = ["Company", "Status", "Applied", "Next step", "Follow-up on"];
type Cell = string | number | Date;
type Options = { method: string; headers: Record<string, string>; payload: string; followRedirects: boolean; muteHttpExceptions: boolean };
type Name = "onOpen" | "hibiConnect" | "hibiSendNow" | "hibiStop" | "hibiEverySixHours";

function google({ rows = [] as Cell[][], heads = HEADS, zone = "Asia/Kolkata", tab = "Applications", key = "", typed = KEY as string | null, status = 200, body = '{"ok":true}', broken = "" } = {}) {
  const now = { rows, status, body, broken, typed }, told: string[] = [], logged: string[] = [], menu: string[] = [], asked: { url: string; options: Options }[] = [], read: string[] = [];
  const kept = new Map(key ? [["key", key]] : []);
  let triggers = [{ fn: "another", hours: 1 }], ui = true;
  const all = () => [heads as Cell[], ...now.rows];
  const sheet = {
    getLastRow: () => all().findLastIndex((r) => r.some((x) => x !== "")) + 1, getLastColumn: () => heads.length,
    getRange: (row: number, col: number, high: number, wide: number) => { if (row > 1) read.push(heads[col - 1]); return { getValues: () => all().slice(row - 1, row - 1 + high).map((r) => Array.from({ length: wide }, (_, i) => r[col - 1 + i] ?? "")) }; },
  };
  const builder = { createMenu: (x: string) => { menu.push(x); return builder; }, addItem: (x: string, fn: string) => { menu.push(`${x}: ${fn}`); return builder; }, addToUi: () => {} };
  const ask = { ...builder, ButtonSet: { OK: "ok", OK_CANCEL: "both" }, Button: { OK: "OK" }, alert: (_: string, text: string) => told.push(text), prompt: () => ({ getSelectedButton: () => (now.typed === null ? "CANCEL" : "OK"), getResponseText: () => now.typed }) };
  const context = createContext({
    Date,
    SpreadsheetApp: { getUi: () => { if (!ui) throw new Error("Cannot call SpreadsheetApp.getUi() from this context."); return ask; }, getActiveSpreadsheet: () => ({ getSpreadsheetTimeZone: () => zone, getSheetByName: (x: string) => (x === tab ? sheet : null) }) },
    PropertiesService: { getDocumentProperties: () => ({ getProperty: (k: string) => kept.get(k) ?? null, setProperty: (k: string, v: string) => kept.set(k, v), deleteProperty: (k: string) => kept.delete(k) }) },
    ScriptApp: {
      AuthMode: { FULL: "FULL" }, requireAllScopes: () => {},
      getProjectTriggers: () => triggers.map((t) => ({ ...t, getHandlerFunction: () => t.fn })), deleteTrigger: ({ fn }: { fn: string }) => { triggers = triggers.filter((t) => t.fn !== fn); },
      newTrigger: (fn: string) => ({ timeBased: () => ({ everyHours: (hours: number) => ({ create: () => triggers.push({ fn, hours }) }) }) }),
    },
    UrlFetchApp: { fetch: (url: string, options: Options) => { asked.push({ url, options }); if (now.broken) throw new Error(now.broken); return { getResponseCode: () => now.status, getContentText: () => now.body }; } },
    Utilities: { formatDate: (d: Date, timeZone: string) => new Intl.DateTimeFormat("en-CA", { timeZone, dateStyle: "short" }).format(d) },
    Logger: { log: (x: string) => logged.push(x) },
  });
  runInContext(SCRIPT, context);
  const run = (name: Name) => { ui = name !== "hibiEverySixHours"; (context[name] as () => void)(); };
  return { now, told, logged, menu, asked, read, kept, run, triggers: () => triggers, sent: () => JSON.parse(asked.at(-1)!.options.payload) as { sent: number; replied: number; follow: { who: string; why: string; on: string }[] } };
}
/** What is sent for these rows. */
const sentFor = (rows: Cell[][], more = {}) => { const g = google({ rows, key: KEY, ...more }); g.run("hibiSendNow"); if (!g.asked.length) throw new Error(g.told[0]); return g.sent(); };
const one: Cell[] = ["Paper Crane Labs", "Applied", "2027-01-11", "", "2027-01-20"];

beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime("2027-01-20T06:00:00Z"); });
afterEach(() => { vi.useRealTimers(); });

describe("what the sheet sends", () => {
  it("counts what was sent, and what came back", () => {
    const row = (status: string, applied = "") => ["Kumo Studio", status, applied, "", ""];
    const x = sentFor([...["Applied", "Replied", "Interview", "Offer", "Rejected", "No response", "To apply", "Drafted", "Skipped"].map((s) => row(s)), row("Withdrawn", "2027-01-02"), row("To apply", "2027-01-02")]);
    expect([x.sent, x.replied, x.follow]).toEqual([8, 4, []]);
  });
  it("brings follow-ups from a week ago to two weeks ahead, the oldest first", () => {
    const at = (on: string, status = "Applied"): Cell[] => ["Tin Kettle", status, "", "Write", on];
    expect(sentFor(["2027-02-03", "2027-02-04", "2027-01-13", "2027-01-12", "2027-01-20"].map((d) => at(d))).follow.map((f) => f.on)).toEqual(["2027-01-13", "2027-01-20", "2027-02-03"]);
    expect(sentFor(["Applied", "Replied", "Interview", "No response", "To apply"].map((s) => at("2027-01-20", s))).follow).toHaveLength(2);
    expect(sentFor([["", ...at("2027-01-20").slice(1)], at("")]).follow).toEqual([]);
  });
  it("says why, and cuts what is too long", () => {
    expect(sentFor([one]).follow).toEqual([{ who: "Paper Crane Labs", why: "Sent on 11 Jan, no answer yet", on: "2027-01-20" }]);
    expect(sentFor([["Tin Kettle", "Replied", "", "", "2027-01-20"]]).follow[0].why).toBe("");
    const [long] = sentFor([["🏮".repeat(90), "Applied", "", "x".repeat(200), "2027-01-20"]]).follow;
    expect([long.who, long.why.length]).toEqual(["🏮".repeat(80), 160]);
    expect(sentFor(Array.from({ length: 70 }, () => one)).follow).toHaveLength(60);
  });
  it("finds the columns by name, and reads no others", () => {
    const g = google({ key: KEY, heads: ["Follow-up on", "Pay", " status ", "Next step", "Notes", "COMPANY", "Applied"], rows: [["2027-01-21", "a secret", "Applied", "Ask Asha", "a secret", "Tin Kettle", ""]] });
    g.run("hibiSendNow");
    expect(g.sent()).toEqual({ sent: 1, replied: 0, follow: [{ who: "Tin Kettle", why: "Ask Asha", on: "2027-01-21" }] });
    expect(g.read.map((x) => x.trim().toLowerCase()).sort()).toEqual(["applied", "company", "follow-up on", "next step", "status"]);
  });
  it("takes real dates in the time zone of the sheet", () => {
    // Midnight in India is still the day before in London.
    const rows: Cell[][] = [["Tin Kettle", "Applied", new Date("2027-01-10T18:30:00Z"), "", new Date("2027-01-19T18:30:00Z")]];
    expect(sentFor(rows).follow).toEqual([{ who: "Tin Kettle", why: "Sent on 11 Jan, no answer yet", on: "2027-01-20" }]);
    expect(sentFor(rows, { zone: "Europe/London" }).follow[0].on).toBe("2027-01-19");
    // It is already the 21st in India.
    vi.setSystemTime("2027-01-20T19:00:00Z");
    const edge: Cell[][] = [["Tin Kettle", "Applied", "", "", "2027-02-04"]];
    expect([sentFor(edge).follow.length, sentFor(edge, { zone: "Europe/London" }).follow.length]).toEqual([1, 0]);
  });
  it("skips empty rows, and doesn’t send a sheet without any", () => {
    const none = ["", "", "", "", ""];
    expect(sentFor([none, one, none, none])).toMatchObject({ sent: 1, follow: [{ who: "Paper Crane Labs" }] });
    expect(() => sentFor([])).toThrow(/has no rows yet/);
    expect(() => sentFor([none])).toThrow(/has no rows yet/);
  });
  it("says what is wrong with the sheet", () => {
    for (const wrong of ["soon", "2027-02-30", "20/01/2027", 46042]) expect(() => sentFor([one, ["Tin Kettle", "Applied", "", "", wrong]])).toThrow("Row 3, “Follow-up on” isn’t a date. Write it like 2027-01-31.");
    expect(() => sentFor([one], { tab: "Sheet1" })).toThrow("no tab “Applications”");
    expect(() => sentFor([one], { heads: ["Company", "Status", "Applied", "Next", "Follow-up"] })).toThrow("no column “Next step”, “Follow-up on”");
  });
  it("is something Hibi takes, and leaves what was typed there", () => {
    const sent = sentFor([one, ["Tin Kettle", "Replied", "", "Send the task", "2027-01-22"]]), { numbers, changes } = fromTracker({ follows: [], interviews: [] }, sent);
    expect(numbers).toEqual({ sent: 2, replied: 1 });
    expect(changes.map((c) => c.do)).toEqual(["follow", "follow"]);
    const mine = { id: "tracker-i-x", tile: "red" as const, icon: "briefcase" as const, who: "Kumo Studio", round: "", date: "2027-01-22", min: 960, len: 45, sheet: "", list: [], done: false }, own = { id: "own", who: "Asha", why: "", on: "2027-01-20", done: null };
    expect(fromTracker({ follows: [own], interviews: [mine, { ...mine, id: "typed" }] }, sent).changes).toEqual(changes);
  });
});

describe("the menu of the sheet", () => {
  it("has three things, and each is there", () => {
    const g = google();
    g.run("onOpen");
    expect(g.menu).toEqual(["Hibi", "Connect: hibiConnect", "Send now: hibiSendNow", "Stop sending: hibiStop"]);
    expect(SCRIPT).toMatch(/^ \* @OnlyCurrentDoc$/m);
  });
  it("connects: sends, keeps the key and sets one trigger, however often", () => {
    const g = google({ rows: [one], typed: ` ${KEY}\n` });
    g.run("hibiConnect");
    g.run("hibiConnect");
    expect(isKey(KEY)).toBe(true);
    expect(g.kept.get("key")).toBe(KEY);
    expect(g.triggers()).toEqual([{ fn: "another", hours: 1 }, { fn: "hibiEverySixHours", hours: 6 }]);
    expect(g.told[1]).toMatch(/^Connected\. Sent to Hibi: 1 sent, 0 replied, 1 to write to\./);
    const [{ url, options }] = g.asked;
    expect(url).toBe("https://hibi.huhharshal.com/api/in/tracker");
    expect(options).toMatchObject({ method: "post", contentType: "application/json", headers: { Authorization: `Bearer ${KEY}` }, followRedirects: false, muteHttpExceptions: true });
    expect([...g.told, ...g.logged].join()).not.toContain(KEY);
  });
  it("doesn’t take what isn’t a key", () => {
    for (const typed of [null, "", "hello", KEY.slice(0, -1), `${KEY}x`]) {
      const g = google({ rows: [one], typed });
      g.run("hibiConnect");
      expect([g.asked.length, g.kept.size, g.triggers().length, g.told.length]).toEqual([0, 0, 1, typed === null ? 0 : 1]);
    }
  });
  it("doesn’t keep a key that Hibi doesn’t know, nor lose the old one for it", () => {
    const old = KEY.replace("aB3", "xyz"), g = google({ rows: [one], key: old, status: 401, body: '{"error":"This key isn’t right."}' });
    g.run("hibiConnect");
    expect(g.told).toEqual(["Not connected. This key isn’t right. Then pick Hibi, Connect in the sheet."]);
    expect([g.kept.get("key"), g.triggers().length]).toEqual([old, 1]);
  });
  it("keeps the key after any other trouble, and says it", () => {
    for (const x of [{ status: 503, body: "<html>" }, { broken: "DNS error" }, { rows: [] }]) {
      const g = google({ rows: [one], ...x });
      g.run("hibiConnect");
      expect(g.told[0]).toMatch(/^The key is saved, but nothing was sent yet\. (Hibi answered 503\.|Hibi can’t be reached\. Google says: DNS error|The tab “Applications” has no rows yet\.)/);
      expect([g.kept.get("key"), g.triggers().length]).toEqual([KEY, 2]);
    }
  });
  it("sends only with a key", () => {
    const g = google({ rows: [one] });
    g.run("hibiSendNow");
    expect([g.told[0], g.asked.length]).toEqual(["Not sent. There is no key yet. Pick Hibi, Connect in the sheet.", 0]);
  });
  it("stops: no key, no trigger, and others stay", () => {
    const g = google({ rows: [one] });
    g.run("hibiConnect");
    g.run("hibiStop");
    expect([g.kept.size, g.triggers()]).toEqual([0, [{ fn: "another", hours: 1 }]]);
  });
});

describe("the run every six hours", () => {
  const later = (more: Parameters<typeof google>[0]) => google({ rows: [one], key: KEY, ...more });
  it("sends without a box", () => {
    const g = later({});
    g.run("hibiEverySixHours");
    expect([g.asked.length, g.told, g.logged]).toEqual([1, [], ["Sent to Hibi: 1 sent, 0 replied, 1 to write to."]]);
  });
  it("throws what a person has to look at, in Hibi’s own words", () => {
    const say = (error: string) => JSON.stringify({ error });
    expect(() => later({ status: 401, body: say("This key isn’t right.") }).run("hibiEverySixHours")).toThrow("This key isn’t right. Then pick Hibi, Connect in the sheet.");
    expect(() => later({ status: 409, body: say("This link is paused in Hibi.") }).run("hibiEverySixHours")).toThrow("This link is paused in Hibi. Or pick Hibi, Stop sending in the sheet.");
    expect(() => later({ status: 422, body: say("sent: Too big") }).run("hibiEverySixHours")).toThrow("sent: Too big");
    expect(() => later({ status: 307, body: "" }).run("hibiEverySixHours")).toThrow("Hibi answered 307.");
    expect(() => later({ broken: "You do not have permission to call UrlFetchApp.fetch." }).run("hibiEverySixHours")).toThrow(/permission/);
    expect(() => later({ rows: [["Tin Kettle", "Applied", "", "", "soon"]] }).run("hibiEverySixHours")).toThrow(/Row 2/);
    expect(() => google({ rows: [one] }).run("hibiEverySixHours")).toThrow(/no key yet/);
  });
  it("only notes what passes by itself, and never the key", () => {
    for (const x of [{ status: 500 }, { status: 503, body: "<html>" }, { status: 429, body: '{"error":"Too many wrong keys."}' }, { broken: `Timeout: Bearer ${KEY}` }]) {
      const g = later(x);
      g.run("hibiEverySixHours");
      expect(g.logged).toHaveLength(1);
      expect(g.logged[0]).toMatch(/^Not sent, and tried again next time\./);
      expect(g.logged[0]).not.toContain(KEY);
    }
    expect(() => later({ broken: "x" }).run("hibiSendNow")).not.toThrow();
  });
});
