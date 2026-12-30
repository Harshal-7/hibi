import { createHash, timingSafeEqual } from "node:crypto";

import { del, get, list, put } from "@vercel/blob";

import { getDb } from "@/db/client";
import { dropLoosePhotos, loadPhoto, photoIds } from "@/db/photos";
import { loadPlanner, noteCopy } from "@/db/planner";
import { dayOf } from "@/lib/day";
import { backupOf, oldCopies, oldPhotos, type Backup } from "@/lib/planner/backup";
import { photoType } from "@/lib/planner/board";

const COPIES = "backups/hibi-", PHOTOS = "backups/photos/", SAVE = { access: "private", addRandomSuffix: false, allowOverwrite: true } as const;
const digest = (s: string) => createHash("sha256").update(s).digest();

async function named(prefix: string): Promise<string[]> {
  const names: string[] = [];
  for (let cursor: string | undefined, more = true; more; ) {
    const page = await list({ prefix, cursor });
    names.push(...page.blobs.map((b) => b.pathname));
    ({ cursor, hasMore: more } = page);
  }
  return names;
}
async function readCopy(name: string): Promise<Backup> {
  const copy = await get(name, { access: "private" });
  if (copy?.statusCode !== 200) throw new Error(`${name} can't be read.`);
  return new Response(copy.stream).json() as Promise<Backup>;
}

/** Every Sunday, early morning in India (vercel.json): one private copy of everything. The last 26 weeks are kept, and each photo once for all of them. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !timingSafeEqual(digest(request.headers.get("authorization") ?? ""), digest(`Bearer ${secret}`))) return Response.json({ error: "Not allowed." }, { status: 401 });
  const today = dayOf(Date.now()), file = `${COPIES}${today}.json`, db = getDb();
  await dropLoosePhotos(db);
  // The photos first: a copy never names one that isn't there.
  const planner = await loadPlanner(db), onBoard = await photoIds(db), kept = (await named(PHOTOS)).map((x) => x.slice(PHOTOS.length));
  for (const id of onBoard.filter((x) => !kept.includes(x))) {
    const photo = await loadPhoto(db, id);
    if (photo) await put(PHOTOS + id, photo.data, { ...SAVE, contentType: photoType(photo.data) ?? undefined });
  }
  await put(file, JSON.stringify({ ...backupOf(planner), apart: onBoard }), { ...SAVE, contentType: "application/json" });
  await noteCopy(db, today);

  const copies = await named(COPIES), old = oldCopies(copies);
  if (old.length) await del(old);
  // Rarely any. A copy that can't be read stops this, so nothing it needs is deleted.
  let gone = kept.filter((id) => !onBoard.includes(id));
  if (gone.length) gone = oldPhotos(gone, onBoard, await Promise.all(copies.filter((x) => !old.includes(x)).map(readCopy)));
  if (gone.length) await del(gone.map((id) => PHOTOS + id));
  return Response.json({ saved: file, removed: old.length + gone.length });
}
