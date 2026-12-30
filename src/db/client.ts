/**
 * The database connection: node-postgres (`pg`) through Drizzle. One driver everywhere: Neon
 * on Vercel (its pooled connection string) and Postgres in OrbStack locally and in tests.
 * It speaks plain TCP, so transactions work (/api/changes saves a batch together).
 */
import { attachDatabasePool } from "@vercel/functions";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

export type Db = NodePgDatabase<typeof schema> & { $client: Pool };
/** A transaction or the database itself: anything queries run on. */
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
export type DbOrTx = Db | Tx;

export function createDb(connectionString: string, options: { max?: number } = {}): Db {
  const pool = new Pool({
    connectionString,
    max: options.max ?? 5,
    // Close idle connections quickly; Neon's pooler keeps the server side warm.
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  });
  return drizzle(pool, { schema, casing: "snake_case" });
}

/** The made-up planner of `pnpm demo`: a database of its own, on this computer only. */
const DEMO_URL = "postgres://hibi:hibi@localhost:54330/hibi_demo";
/** The one switch between made-up and real data: HIBI_DATA=demo shows the made-up planner. On Vercel it is always the real one. */
export const isDemo = () => process.env.HIBI_DATA === "demo" && !process.env.VERCEL;

export function databaseUrl(): string {
  const url = isDemo() ? DEMO_URL : process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL isn't set. See .env.example.");
  return url;
}

// One pool per server instance (and one across dev hot reloads).
const cache = globalThis as { __hibiDb?: Db };

/** The app's database. Server code only. */
export function getDb(): Db {
  if (!cache.__hibiDb) {
    cache.__hibiDb = createDb(databaseUrl());
    // On Vercel, lets idle connections close before the function is suspended.
    attachDatabasePool(cache.__hibiDb.$client);
  }
  return cache.__hibiDb;
}
