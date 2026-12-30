// Database commands. Reads .env.local when it exists (local development); on Vercel the environment
// already has DATABASE_URL.
//
//   pnpm db:migrate   apply new migrations from drizzle/
//   pnpm db:starter   fill an empty planner from data/starter.json (git ignores that file)
//   pnpm db:restore <file>   fill an empty planner from a backup file
//   deploy            migrate, on every Vercel build
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { createDb } from "@/db/client";
import { runMigrations } from "@/db/migrate";
import { isEmpty, loadPlanner, restorePlanner, saveChanges } from "@/db/planner";
import { dayOf } from "@/lib/day";
import { changesFromStarter } from "@/lib/planner/starter";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

function connectionString(command: string): string {
  // Migrations are long-ish sessions: prefer a direct connection over the pooler.
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (url) return url;
  if (command === "deploy" && process.env.VERCEL) {
    // The first Vercel build runs before Neon is connected. Let it finish: the sign-in page says what's missing.
    console.warn("⚠ DATABASE_URL isn't set, so migrations were skipped. Connect Neon in Vercel → Storage.");
    process.exit(0);
  }
  console.error("DATABASE_URL isn't set. Copy .env.example to .env.local and run `pnpm db:up`.");
  process.exit(1);
}

async function main(command = "") {
  if (!["migrate", "starter", "restore", "deploy"].includes(command)) throw new Error("Usage: tsx scripts/db.ts migrate | starter | restore <file> | deploy");
  const db = createDb(connectionString(command), { max: 5 });
  try {
    if (command === "restore") {
      const file = process.argv[3];
      if (!file) throw new Error("Which file? pnpm db:restore <backup file>");
      const beside = (id: string) => { const photo = join(dirname(file), "photos", id); return existsSync(photo) ? readFileSync(photo) : null; };
      return console.log(`Restored ${await restorePlanner(db, JSON.parse(readFileSync(file, "utf8")), beside)} things from ${file}.`);
    }
    if (command !== "starter") {
      await runMigrations(db);
      return console.log("Migrations applied.");
    }
    const now = await loadPlanner(db), file = process.argv[3] ?? "data/starter.json";
    if (!isEmpty(now)) throw new Error("The planner already has things in it. Nothing was changed.");
    const changes = changesFromStarter(JSON.parse(readFileSync(file, "utf8")), dayOf(Date.now()));
    await saveChanges(db, changes);
    console.log(`Filled in from ${file}: ${changes.length} things.`);
  } finally {
    await db.$client.end();
  }
}

main(process.argv[2]).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
