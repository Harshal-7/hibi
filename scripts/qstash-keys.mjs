#!/usr/bin/env node
// Takes the keys of QStash from the clipboard to Vercel (Production, as Secrets). They are never printed or saved.
//
//   1. pnpm qstash:keys
//   2. While it waits, open QStash in the Upstash console, your region, Quickstart, and copy the box ".env".

import { execFileSync } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";

import { sendToVercel } from "./auth-hash.mjs";

const NEEDED = ["QSTASH_TOKEN", "QSTASH_CURRENT_SIGNING_KEY", "QSTASH_NEXT_SIGNING_KEY"], SITE = "https://hibi.huhharshal.com", PATIENCE_S = 180;
const clipboard = () => execFileSync("pbpaste", { encoding: "utf8" });

/** The lines of the box, as they are in Upstash. Throws in words when something is missing or still hidden. */
export function readBox(text) {
  const all = Object.fromEntries([...text.matchAll(/^\s*(?:export\s+)?(QSTASH_[A-Z_]+)\s*=\s*["']?([^"'\s]*)["']?\s*$/gm)].map(([, name, value]) => [name, value]));
  const missing = NEEDED.filter((name) => !all[name]);
  if (missing.length) throw new Error(`The clipboard doesn't hold ${missing.length === NEEDED.length ? "the box from Upstash" : missing.join(" and ")}. Copy the box ".env" on the QStash page, then run this again.`);
  if (NEEDED.some((name) => /\*{3}/.test(all[name]))) throw new Error("The keys are hidden with stars. Tap the eye in Upstash, copy the box, then run this again.");
  if (all.QSTASH_URL && !/^https:\/\/[\w.-]+\.upstash\.io$/.test(all.QSTASH_URL)) throw new Error("QSTASH_URL isn't an address of Upstash.");
  return Object.entries(all).filter(([name]) => name === "QSTASH_URL" || NEEDED.includes(name));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    let text = clipboard();
    if (!/QSTASH_/.test(text)) {
      console.log('Waiting for you to copy the box ".env" on the QStash page in Upstash (3 minutes)…');
      for (let n = 0; n < PATIENCE_S && !/QSTASH_/.test(text); n++) { await sleep(1000); text = clipboard(); }
    }
    const box = readBox(text);
    for (const [name, value] of [...box, ["HIBI_URL", SITE]]) sendToVercel(name, value);
    console.log(`\nDone: ${box.map(([name]) => name).join(", ")} and HIBI_URL are in Vercel. They count from the next deployment on.`);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
