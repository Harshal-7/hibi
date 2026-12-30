#!/usr/bin/env node
// Sends something to Hibi: the job tracker's numbers, a day of study, or what Claude should add.
//
//   node scripts/hibi-send.mjs tracker update.json      a file
//   echo '{"add":[{"todo":"Call the bank"}]}' | node scripts/hibi-send.mjs claude
//
// It needs nothing but Node, so it can be copied to where it is used. The key comes from Hibi, Settings, Connected,
// and waits in the Keychain of this Mac. This asks for it, so it never stands in a command:
//   security add-generic-password -U -a hibi -s hibi-claude -w
// HIBI_KEY takes its place where there is no Keychain. HIBI_URL is another address than the live one.
//
// What each one takes ("?": can be left out, a time is like "16:30"):
//   tracker  {"sent":42,"replied":9,"follow":[{"who","why"?,"on":"2027-01-31"}],
//             "interviews":[{"who","round"?,"date","time","minutes"?,"sheet"?}]}    all that is open, each time
//   michi    {"date":"2027-01-31"}
//   claude   {"add":[{"todo","date"?,"time"?,"id"?}, {"event","date","time"?,"minutes"?,"id"?}, {"win","date"?,"id"?}]}
//            With an id of your own, sending it again adds nothing twice.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const NAMES = ["tracker", "michi", "claude"], [name, file] = process.argv.slice(2);
const stop = (text) => { console.error(text); process.exit(1); };
if (!NAMES.includes(name)) stop("Usage: node hibi-send.mjs tracker|michi|claude [file.json]\nWithout a file it reads what is piped in. What to send stands at the top of this script.");
if (!file && process.stdin.isTTY) stop("Give a JSON file, or pipe JSON into it.");

function keyOf() {
  if (process.env.HIBI_KEY) return process.env.HIBI_KEY.trim();
  try { return execFileSync("security", ["find-generic-password", "-s", `hibi-${name}`, "-w"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch {
    return stop(`There is no key for ${name} on this Mac. Make one in Hibi (Settings, Connected), then run this and paste it:\n  security add-generic-password -U -a hibi -s hibi-${name} -w`);
  }
}

let body;
try { body = JSON.stringify(JSON.parse(readFileSync(file ?? 0, "utf8"))); } catch (e) { stop(e.code === "ENOENT" ? `There is no file ${file}.` : "This isn’t JSON."); }
const site = new URL(process.env.HIBI_URL || "https://hibi.huhharshal.com");
// The key must never travel in the open.
if (site.protocol !== "https:" && site.hostname !== "localhost") stop("HIBI_URL has to start with https.");
try {
  // Nor to another address.
  const res = await fetch(new URL(`/api/in/${name}`, site), { method: "POST", redirect: "error", signal: AbortSignal.timeout(30_000), headers: { "content-type": "application/json", authorization: `Bearer ${keyOf()}` }, body });
  if (!res.ok) stop(`Not sent. ${(await res.json().catch(() => null))?.error ?? `Hibi answered ${res.status}.`}`);
  console.log("Sent to Hibi.");
} catch { stop("Not sent. Hibi can’t be reached."); }
