import { createHash, createHmac } from "node:crypto";

import { same } from "@/lib/links/keys";

import type { Due } from "./plan";

/**
 * Upstash QStash keeps a message and calls /api/remind at its time. So nothing here has to look at the clock every
 * few minutes, and the database can sleep. https://upstash.com/docs/qstash
 */
const env = (name: string) => process.env[name] || null;
/** Where Hibi lives. Vercel knows it by itself. */
export function siteUrl(): string | null {
  const vercel = env("VERCEL_PROJECT_PRODUCTION_URL"), url = env("HIBI_URL") ?? (vercel && `https://${vercel}`);
  return url && url.replace(/\/+$/, "");
}
export const clockReady = () => !!(env("QSTASH_TOKEN") && env("QSTASH_CURRENT_SIGNING_KEY") && env("QSTASH_NEXT_SIGNING_KEY") && siteUrl());
export const remindUrl = () => `${siteUrl()}/api/remind`;

/** Hands over all of them in one call, or throws. Only the key goes there: what a reminder says is worked out when it is time. */
export async function publish(dues: Pick<Due, "key" | "at">[]): Promise<void> {
  // An account in the American region has an address of its own.
  const res = await fetch(`${env("QSTASH_URL")?.replace(/\/+$/, "") ?? "https://qstash.upstash.io"}/v2/batch`, {
    method: "POST", signal: AbortSignal.timeout(10_000), headers: { authorization: `Bearer ${env("QSTASH_TOKEN")}`, "content-type": "application/json" },
    body: JSON.stringify(dues.map(({ key, at }) => ({
      destination: remindUrl(), body: JSON.stringify({ key }),
      headers: { "Content-Type": "application/json", "Upstash-Not-Before": String(Math.floor(at / 1000)), "Upstash-Deduplication-Id": createHash("sha256").update(key).digest("hex"), "Upstash-Retries": "2" },
    }))),
  });
  if (!res.ok) throw new Error(`QStash answered ${res.status}.`);
}

/** Whether a call really comes from QStash, for this address, with this body, and now. The signature is a JWT. */
export function isFromQstash(signature: string | null, body: string, url: string, now = Date.now()): boolean {
  const parts = signature?.split(".") ?? [], [head, claims, sign] = parts;
  if (parts.length !== 3 || !["QSTASH_CURRENT_SIGNING_KEY", "QSTASH_NEXT_SIGNING_KEY"].some((x) => { const key = env(x); return key && same(sign, createHmac("sha256", key).update(`${head}.${claims}`).digest("base64url")); })) return false;
  const read = (part: string) => JSON.parse(Buffer.from(part, "base64url").toString("utf8")) as Record<string, unknown>;
  try {
    const { alg } = read(head), c = read(claims), seconds = now / 1000;
    return alg === "HS256" && c.iss === "Upstash" && c.sub === url && typeof c.exp === "number" && seconds < c.exp && typeof c.nbf === "number" && seconds >= c.nbf - 5
      && typeof c.body === "string" && c.body.replace(/=+$/, "") === createHash("sha256").update(body).digest("base64url");
  } catch { return false; }
}
