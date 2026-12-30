import { afterAll, beforeAll, expect, it, vi } from "vitest";

import type { Db } from "@/db/client";
import { loadPhoto, savePhoto } from "@/db/photos";
import { loadPlanner, restorePlanner, saveChanges } from "@/db/planner";
import { createTestDb } from "@/db/test/test-db";
import { dayOf } from "@/lib/day";
import { pin, todo } from "@/lib/planner/testing";

import { GET } from "./route";

/** The store, as a list of files. */
const { files, here } = vi.hoisted(() => ({ files: new Map<string, string | Buffer>(), here: { db: null as unknown, broken: "" } }));
vi.mock("@/db/client", async (real) => ({ ...(await real<object>()), getDb: () => here.db }));
vi.mock("@vercel/blob", () => ({
  put: async (name: string, data: string | Buffer) => void files.set(name, data),
  del: async (names: string[]) => names.forEach((x) => files.delete(x)),
  get: async (name: string) => (name === here.broken ? null : { statusCode: 200, stream: new Blob([files.get(name) as string]).stream() }),
  // Two to a page, as a long list comes in parts.
  list: async ({ prefix, cursor = "0" }: { prefix: string; cursor?: string }) => {
    const all = [...files.keys()].filter((x) => x.startsWith(prefix)).sort(), to = +cursor + 2;
    return { blobs: all.slice(+cursor, to).map((pathname) => ({ pathname })), hasMore: all.length > to, cursor: String(to) };
  },
}));

let db: Db, drop: () => Promise<void>;
beforeAll(async () => { ({ db, drop } = await createTestDb()); here.db = db; vi.stubEnv("CRON_SECRET", "for the test"); });
afterAll(() => { vi.unstubAllEnvs(); vi.useRealTimers(); return drop(); });
const run = (key = "for the test") => GET(new Request("http://hibi.test/api/cron/backup", { headers: { authorization: `Bearer ${key}` } }));
const photos = () => [...files.keys()].filter((x) => x.startsWith("backups/photos/")).map((x) => x.slice(15)).sort();
const photo = Buffer.from("RIFF0000WEBPVP8 ");
const hang = async (id: string) => { await savePhoto(db, { id, type: "image/webp", data: photo }); await saveChanges(db, [{ do: "pin", row: pin({ id: `pin-${id}`, kind: "photo", picture: id }) }]); };

it("is only for Vercel", async () => {
  expect((await run("wrong")).status).toBe(401);
  expect(files.size).toBe(0);
});
it("keeps each photo once, for all copies, and writes down the day", async () => {
  for (const id of ["a-1x1", "b-1x1", "c-1x1"]) await hang(id);
  await saveChanges(db, [{ do: "todo", row: todo({ title: "Buy a cap" }) }]);
  expect((await run()).status).toBe(200);
  await run();
  const today = dayOf(Date.now()), copy = JSON.parse(files.get(`backups/hibi-${today}.json`) as string);
  expect([photos(), copy.photos, copy.apart.sort()]).toEqual([["a-1x1", "b-1x1", "c-1x1"], [], ["a-1x1", "b-1x1", "c-1x1"]]);
  expect((await loadPlanner(db)).profile.lastBackup).toBe(today);
});
it("can be brought back", async () => {
  const other = await createTestDb();
  try {
    const [name] = [...files.keys()].filter((x) => x.startsWith("backups/hibi-"));
    await restorePlanner(other.db, JSON.parse(files.get(name) as string), (id) => (files.get(`backups/photos/${id}`) as Buffer) ?? null);
    const [back, now] = [await loadPlanner(other.db), await loadPlanner(db)];
    expect([back.todos, back.pins.map((x) => x.id).sort()]).toEqual([now.todos, now.pins.map((x) => x.id).sort()]);
    expect((await loadPhoto(other.db, "b-1x1"))?.data).toEqual(photo);
  } finally {
    await other.drop();
  }
});
it("deletes a photo only when no copy needs it any more, and never when a copy can’t be read", async () => {
  const [first] = [...files.keys()].filter((x) => x.startsWith("backups/hibi-"));
  await saveChanges(db, [{ do: "remove", kind: "pin", id: "pin-c-1x1" }]);
  // Two weeks later the photo is gone from the board. The first copy still needs it.
  vi.useFakeTimers({ now: Date.now() + 14 * 864e5, toFake: ["Date"] });
  await run();
  expect((await loadPlanner(db)).profile.lastBackup).toBe(dayOf(Date.now()));
  expect(await loadPhoto(db, "c-1x1")).toBeUndefined();
  expect(photos()).toContain("c-1x1");
  here.broken = first;
  await expect(run()).rejects.toThrow(/can't be read/);
  expect(photos()).toContain("c-1x1");
  here.broken = "";
  files.delete(first);
  await run();
  expect(photos()).toEqual(["a-1x1", "b-1x1"]);
});
