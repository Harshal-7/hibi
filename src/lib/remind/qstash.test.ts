import { createHash, createHmac } from "node:crypto";

import { afterAll, beforeAll, expect, it, vi } from "vitest";

import { isPushService } from "./push";
import { clockReady, isFromQstash, remindUrl, siteUrl } from "./qstash";

const URL_ = "https://hibi.test/api/remind", BODY = '{"key":"morning@2027-01-20T02:30"}', NOW = 1_800_000_000_000, s = NOW / 1000;
beforeAll(() => { for (const [k, v] of Object.entries({ QSTASH_TOKEN: "t", QSTASH_CURRENT_SIGNING_KEY: "now", QSTASH_NEXT_SIGNING_KEY: "next", HIBI_URL: "https://hibi.test/" })) vi.stubEnv(k, v); });
afterAll(() => { vi.unstubAllEnvs(); });

const part = (x: object) => Buffer.from(JSON.stringify(x)).toString("base64url"), hash = (x: string) => `${createHash("sha256").update(x).digest("base64url")}=`;
const signed = (claims: object = {}, key = "now", head: object = { alg: "HS256", typ: "JWT" }) => {
  const text = `${part(head)}.${part({ iss: "Upstash", sub: URL_, exp: s + 300, nbf: s, iat: s, jti: "x", body: hash(BODY), ...claims })}`;
  return `${text}.${createHmac("sha256", key).update(text).digest("base64url")}`;
};
const good = (signature: string | null, body = BODY, now = NOW) => isFromQstash(signature, body, remindUrl(), now);

it("believes QStash, with the key of now and the next one", () => expect([good(signed()), good(signed({}, "next")), good(signed({ body: hash(BODY).replace("=", "") }))]).toEqual([true, true, true]));
it("believes nobody else", () => {
  for (const bad of [null, "a.b", signed({}, "other"), signed({}, ""), `${signed()}x`, signed({}, "now", { alg: "none" }), signed({ iss: "Someone" })]) expect(good(bad), String(bad)).toBe(false);
});
it("nor something too old, too early, for another address or with another body", () => {
  expect(good(signed(), BODY, NOW + 300_000)).toBe(false);
  expect(good(signed({ exp: undefined }))).toBe(false);
  expect(good(signed(), BODY, NOW - 60_000)).toBe(false);
  expect(good(signed({ sub: "https://hibi.test/api/other" }))).toBe(false);
  expect(good(signed(), BODY.replace("morning", "evening"))).toBe(false);
});
it("isn’t ready while something is missing, and finds the site by itself on Vercel", () => {
  expect(clockReady()).toBe(true);
  vi.stubEnv("QSTASH_NEXT_SIGNING_KEY", "");
  expect([clockReady(), good(signed({}, "next")), good(signed({}, ""))]).toEqual([false, false, false]);
  vi.stubEnv("HIBI_URL", "");
  vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
  expect(siteUrl()).toBeNull();
  vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "hibi.example.com");
  expect(siteUrl()).toBe("https://hibi.example.com");
});
it("calls only the push services of browsers", () => {
  for (const url of ["https://fcm.googleapis.com/fcm/send/a:b", "https://web.push.apple.com/abc", "https://updates.push.services.mozilla.com/wpush/v2/a", "https://wns2-sg2p.notify.windows.com/w/?token=a"]) expect(isPushService(url), url).toBe(true);
  for (const url of ["http://fcm.googleapis.com/a", "https://localhost/a", "https://fcm.googleapis.com.evil.example/a", "https://evilpush.apple.com/a", "https://fcm.googleapis.com:99/a", "x"]) expect(isPushService(url), url).toBe(false);
});
