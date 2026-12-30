// A planner to try things on, in a database of its own: never the one with your data.
//   node e2e/setup.mjs         hibi_e2e, for the checks here: empties it and fills it with made-up things around today
//   node e2e/setup.mjs demo    hibi_demo, for `pnpm demo`: the same, with a year behind it
import { execFileSync } from "node:child_process";

import pg from "pg";

const name = process.argv[2] === "demo" ? "hibi_demo" : "hibi_e2e", url = `postgres://hibi:hibi@localhost:54330/${name}`;

const admin = new pg.Client(url.replace(name, "hibi"));
await admin.connect();
await admin.query(`drop database if exists ${name} with (force)`);
await admin.query(`create database ${name}`);
await admin.end();
const env = { ...process.env, DATABASE_URL: url, DATABASE_URL_UNPOOLED: url };
execFileSync("pnpm", ["exec", "tsx", "scripts/db.ts", "migrate"], { env, stdio: "inherit" });
execFileSync("pnpm", ["exec", "tsx", "e2e/fill.mts"], { env, stdio: "inherit" });
