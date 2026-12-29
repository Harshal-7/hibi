// A planner to try things on, in its own database (hibi_e2e): never the one with your data.
//   node e2e/setup.mjs     empties it, fills it with made-up things around today
import { execFileSync } from "node:child_process";

import pg from "pg";

export const E2E_DB = "postgres://hibi:hibi@localhost:54330/hibi_e2e";

const admin = new pg.Client(E2E_DB.replace("hibi_e2e", "hibi"));
await admin.connect();
await admin.query("drop database if exists hibi_e2e with (force)");
await admin.query("create database hibi_e2e");
await admin.end();
const env = { ...process.env, DATABASE_URL: E2E_DB, DATABASE_URL_UNPOOLED: E2E_DB };
execFileSync("pnpm", ["exec", "tsx", "scripts/db.ts", "migrate"], { env, stdio: "inherit" });
execFileSync("pnpm", ["exec", "tsx", "e2e/fill.mts"], { env, stdio: "inherit" });
