import { expect, it, vi } from "vitest";

import { addressOf, fetchCalendar, ownerOf } from "./google";
import { hashKey, isKey, same, seal, unseal } from "./keys";
import { mayTry, noteWrong } from "./tries";

const GOOD = "https://calendar.google.com/calendar/ical/asha%40example.com/private-0123456789abcdef/basic.ics";

it("keeps an address so that only the same secret opens it", () => {
  const secret = "a".repeat(32), sealed = seal(GOOD, secret), bent = `${sealed.slice(0, -2)}${sealed.endsWith("AA") ? "BB" : "AA"}`;
  expect(unseal(sealed, secret)).toBe(GOOD);
  expect([unseal(sealed, "b".repeat(32)), unseal(bent, secret), unseal("", secret), unseal("abc", secret)]).toEqual([null, null, null, null]);
  expect(seal(GOOD, secret)).not.toBe(sealed);
  expect(Buffer.from(sealed, "base64url").toString("latin1")).not.toContain("private");
});
it("knows a key", () => {
  const key = `hibi_${"x".repeat(43)}`;
  expect([key, `${key}x`, "hibi_short", null, 4].map(isKey)).toEqual([true, false, false, false, false]);
  expect([same(hashKey(key), hashKey(key)), same("a", "b"), same("", "longer")]).toEqual([true, false, false]);
});
it("takes only the address of a Google calendar", () => {
  expect(addressOf(`  ${GOOD}\n`)).toBe(GOOD);
  expect(ownerOf(GOOD)).toBe("asha@example.com");
  for (const bad of ["", null, GOOD.replace("https", "http"), GOOD.replace(".com/", ".com.evil.example/"), GOOD.replace("https://", "https://evil.example@"), `${GOOD}?x=1`, GOOD.replace("basic.ics", "../../x/basic.ics"), GOOD.replace(".com/", ".com:8080/"), "https://calendar.google.com/calendar/u/0/r", `https://evil.example/#${GOOD}`]) expect(addressOf(bad), String(bad)).toBeNull();
});
it("says in plain words what went wrong, and never the address", async () => {
  const says = async (answer: () => Promise<Response>) => { vi.stubGlobal("fetch", vi.fn(answer)); const e = await fetchCalendar(GOOD).catch((x: Error) => x); return e instanceof Error ? e.message : e; };
  const answer = (status: number, body: BodyInit | null = null) => async () => new Response(body, { status, headers: { location: "https://evil.example" } });
  expect(await says(answer(200, "BEGIN"))).toBe("BEGIN");
  expect(await says(answer(404))).toMatch(/doesn’t know this address any more/);
  expect(await says(answer(302))).toMatch(/doesn’t know this address any more/);
  expect(await says(answer(503))).toMatch(/has a problem right now/);
  expect(await says(async () => { throw new TypeError(`fetch failed ${GOOD}`); })).toBe("Google didn’t answer. Hibi tries again the next time you open it.");
  let pulled = 0;
  expect(await says(async () => new Response(new ReadableStream({ pull(c) { pulled++; c.enqueue(new Uint8Array(1_000_000)); } })))).toMatch(/too large/);
  // It stopped reading, and didn’t wait for the end.
  expect(pulled).toBeLessThan(15);
  vi.unstubAllGlobals();
});
it("stops listening to someone who tries keys, for a while", () => {
  for (let i = 0; i < 9; i++) noteWrong("a", 0);
  expect(mayTry("a", 0)).toBe(true);
  noteWrong("a", 1000);
  expect([mayTry("a", 1000), mayTry("b", 1000), mayTry("a", 16 * 60_000)]).toEqual([false, true, true]);
});
