import { generateRequestDetails } from "web-push";

import type { Note } from "./plan";
import { siteUrl } from "./qstash";

/** The keys that say to a push service that a message is from Hibi (`pnpm push:keys`). */
export function vapid(): { publicKey: string; privateKey: string; subject: string } | null {
  const { VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey, VAPID_SUBJECT } = process.env, subject = VAPID_SUBJECT || siteUrl();
  return publicKey && privateKey && subject ? { publicKey, privateKey, subject } : null;
}

export type Device = { endpoint: string; p256dh: string; auth: string };
/** The push services of Chrome, Safari, Firefox and Edge. The server calls no other address. */
export function isPushService(endpoint: string): boolean {
  try {
    const { protocol, hostname, port } = new URL(endpoint);
    return protocol === "https:" && !port && (hostname === "fcm.googleapis.com" || [".push.apple.com", ".push.services.mozilla.com", ".notify.windows.com"].some((x) => hostname.endsWith(x)));
  } catch { return false; }
}

/** "gone": the browser doesn't want it any more, so the device can be forgotten. */
export async function send({ endpoint, p256dh, auth }: Device, note: Note, seconds: number): Promise<"sent" | "gone" | "failed"> {
  const details = vapid();
  if (!details) return "failed";
  try {
    const { headers, body } = generateRequestDetails({ endpoint, keys: { p256dh, auth } }, JSON.stringify(note), { vapidDetails: details, TTL: Math.max(60, Math.round(seconds)), urgency: "high" });
    // fetch counts the length itself.
    const { "Content-Length": _, ...rest } = headers as Record<string, string | number>;
    const res = await fetch(endpoint, { method: "POST", headers: Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, String(v)])), body: new Uint8Array(body), redirect: "manual", signal: AbortSignal.timeout(10_000) });
    if (!res.ok && res.status !== 404 && res.status !== 410) console.error(`A push service answered ${res.status}.`);
    return res.ok ? "sent" : res.status === 404 || res.status === 410 ? "gone" : "failed";
  } catch (e) {
    console.error("A reminder couldn’t be sent.", e instanceof Error ? e.name : "");
    return "failed";
  }
}
