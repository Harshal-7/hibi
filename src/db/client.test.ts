import { afterEach, expect, it, vi } from "vitest";

import { databaseUrl, isDemo } from "./client";

const REAL = "postgres://someone@somewhere/planner";
const env = (data?: string, vercel?: string) => { vi.stubEnv("DATABASE_URL", REAL); vi.stubEnv("HIBI_DATA", data); vi.stubEnv("VERCEL", vercel); };
afterEach(() => vi.unstubAllEnvs());

it("shows your own planner, unless this computer asks for the made-up one", () => {
  for (const data of [undefined, "", "real", "Demo"]) { env(data); expect([isDemo(), databaseUrl()]).toEqual([false, REAL]); }
  env("demo");
  expect([isDemo(), databaseUrl()]).toEqual([true, "postgres://hibi:hibi@localhost:54330/hibi_demo"]);
});
it("never shows made-up data on the live site", () => {
  env("demo", "1");
  expect([isDemo(), databaseUrl()]).toEqual([false, REAL]);
});
