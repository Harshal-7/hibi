import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes, timingSafeEqual } from "node:crypto";

/** What a key looks like: 32 random bytes, made in the browser (components/settings-links.tsx). Only its hash is kept. */
export const isKey = (key: unknown): key is string => typeof key === "string" && /^hibi_[\w-]{43}$/.test(key);
const digest = (s: string) => createHash("sha256").update(s).digest();
export const hashKey = (key: string) => digest(key).toString("base64url");
/** Takes the same time whatever they are, so an answer says nothing about how close a guess was. */
export const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

const keyFrom = (secret: string) => Buffer.from(hkdfSync("sha256", secret, "", "hibi-link-address", 32));
/** Encrypts an address for the database. */
export function seal(text: string, secret: string): string {
  const iv = randomBytes(12), box = createCipheriv("aes-256-gcm", keyFrom(secret), iv), sealed = Buffer.concat([box.update(text, "utf8"), box.final()]);
  return Buffer.concat([iv, box.getAuthTag(), sealed]).toString("base64url");
}
/** null when it was sealed with another SESSION_SECRET, or changed since. */
export function unseal(sealed: string, secret: string): string | null {
  const all = Buffer.from(sealed, "base64url");
  if (all.length < 28) return null;
  try {
    const box = createDecipheriv("aes-256-gcm", keyFrom(secret), all.subarray(0, 12), { authTagLength: 16 }).setAuthTag(all.subarray(12, 28));
    return Buffer.concat([box.update(all.subarray(28)), box.final()]).toString("utf8");
  } catch { return null; }
}
