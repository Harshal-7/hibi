import { createECDH, createHash, createHmac, randomBytes } from "node:crypto";

import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { generateVAPIDKeys } from "web-push";

import { POST } from "@/app/api/remind/route";
import { event, TODAY } from "@/lib/planner/testing";

import type { Db } from "./client";
import { loadPlanner, saveChanges } from "./planner";
import { addDevice, deliver, planReminders } from "./reminders";
import { pushDevices, reminders } from "./schema";
import { createTestDb } from "./test/test-db";

const { here } = vi.hoisted(() => ({ here: { db: null as unknown } }));
vi.mock("@/db/client", async (real) => ({ ...(await real<object>()), getDb: () => here.db }));

const at = (time: string) => Date.parse(`${TODAY}T${time}:00+05:30`), FCM = "https://fcm.googleapis.com/fcm/send/", KEY = `before:e@${TODAY}T05:15`;
/** Stands in for QStash and the push services. Nobody outside is called. */
const outside = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
const published = () => outside.mock.calls.filter(([url]) => url.includes("qstash")).flatMap(([, x]) => JSON.parse(String(x.body)) as { destination: string; body: string; headers: Record<string, string> }[]);
const pushed = () => outside.mock.calls.map(([url]) => url).filter((url) => url.startsWith(FCM)).map((url) => url.slice(FCM.length));
const answers = (how: Record<string, number> = {}) => outside.mockImplementation(async (url) => new Response(null, { status: how[url.includes("qstash") ? "qstash" : url.replace(FCM, "")] ?? 201 }));

let db: Db, drop: () => Promise<void>;
beforeAll(async () => {
  ({ db, drop } = await createTestDb());
  here.db = db;
  const { publicKey, privateKey } = generateVAPIDKeys();
  for (const [k, v] of Object.entries({ QSTASH_TOKEN: "t", QSTASH_CURRENT_SIGNING_KEY: "now", QSTASH_NEXT_SIGNING_KEY: "next", HIBI_URL: "https://hibi.test", VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey })) vi.stubEnv(k, v);
  vi.stubGlobal("fetch", outside);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterAll(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); return drop(); });
beforeEach(() => { outside.mockReset(); answers(); });
const device = (name: string) => addDevice(db, { endpoint: FCM + name, p256dh: createECDH("prime256v1").generateKeys("base64url"), auth: randomBytes(16).toString("base64url"), device: "laptop" });

it("plans nothing while no device wants reminders", async () => {
  await saveChanges(db, [{ do: "event", row: event({ title: "Class", min: 660 }) }]);
  expect([await planReminders(db, at("09:00")), outside.mock.calls.length]).toEqual([0, 0]);
});
it("tries again when QStash doesn’t take them, and hands over each one once", async () => {
  await device("a");
  answers({ qstash: 500 });
  await expect(planReminders(db, at("09:00"))).rejects.toThrow("QStash answered 500.");
  expect(await db.$count(reminders)).toBe(0);
  answers();
  outside.mockClear();
  const [one, two] = await Promise.all([planReminders(db, at("09:00")), planReminders(db, at("09:00"))]);
  expect(one + two).toBe(3);
  const all = published();
  expect(all.map((x) => JSON.parse(x.body).key)).toEqual([KEY, `evening@${TODAY}T17:00`, "morning@2027-01-21T02:30"]);
  expect(all[0]).toMatchObject({ destination: "https://hibi.test/api/remind", headers: { "Upstash-Not-Before": String(at("10:45") / 1000), "Upstash-Deduplication-Id": createHash("sha256").update(KEY).digest("hex") } });
  expect(JSON.stringify(all)).not.toContain("Class");
  expect(await planReminders(db, at("09:30"))).toBe(0);
});
it("sends it to every device, once, and forgets one that is gone", async () => {
  await device("gone");
  answers({ gone: 410 });
  expect(await deliver(db, KEY, at("10:45"))).toBe(true);
  expect(pushed().sort()).toEqual(["a", "gone"]);
  const headers = outside.mock.calls[0][1].headers as Record<string, string>;
  expect([headers["Content-Encoding"], /^vapid t=/.test(headers.Authorization), Number(headers.TTL) > 0]).toEqual(["aes128gcm", true, true]);
  expect((await db.select().from(pushDevices)).map((d) => d.endpoint)).toEqual([`${FCM}a`]);
  await deliver(db, KEY, at("10:46"));
  expect(pushed()).toHaveLength(2);
});
it("stays quiet when the plan has changed, or when it is too late", async () => {
  const evening = `evening@${TODAY}T17:00`;
  await deliver(db, evening, at("22:30") + 5 * 36e5);
  await saveChanges(db, [{ do: "event", row: event({ id: "moved", min: 780 }) }]);
  await deliver(db, `before:moved@${TODAY}T06:15`, at("11:45"));
  await saveChanges(db, [{ do: "day", date: TODAY, closed: true, mood: null, line: "" }]);
  await deliver(db, evening, at("22:30"));
  const { remind } = (await loadPlanner(db)).profile;
  await saveChanges(db, [{ do: "remind", before: { ...remind.before, on: false } }]);
  await deliver(db, `before:moved@${TODAY}T07:15`, at("12:45"));
  expect(pushed()).toEqual([]);
  await saveChanges(db, [{ do: "remind", before: remind.before }]);
});
it("asks QStash to come back when no device can be reached", async () => {
  await saveChanges(db, [{ do: "event", row: event({ id: "far", min: 840 }) }]);
  const key = `before:far@${TODAY}T08:15`;
  answers({ a: 503 });
  expect(await deliver(db, key, at("13:45"))).toBe(false);
  answers();
  expect(await deliver(db, key, at("13:46"))).toBe(true);
  expect(pushed()).toEqual(["a", "a"]);
});
it("is only called by QStash", async () => {
  vi.useFakeTimers({ now: at("08:00") + 864e5, toFake: ["Date"] });
  const body = JSON.stringify({ key: "morning@2027-01-21T02:30" }), s = Date.now() / 1000, part = (x: object) => Buffer.from(JSON.stringify(x)).toString("base64url");
  const text = `${part({ alg: "HS256" })}.${part({ iss: "Upstash", sub: "https://hibi.test/api/remind", nbf: s, exp: s + 300, body: createHash("sha256").update(body).digest("base64url") })}`;
  const call = (signature: string, b = body) => POST(new Request("https://hibi.test/api/remind", { method: "POST", body: b, headers: { "upstash-signature": signature } })), good = `${text}.${createHmac("sha256", "now").update(text).digest("base64url")}`;
  expect([(await call("no")).status, (await call(good, `${body} `)).status, pushed().length]).toEqual([401, 401, 0]);
  expect([(await call(good)).status, pushed().length]).toEqual([200, 1]);
});
