import { createHash, timingSafeEqual } from "node:crypto";

import { del, list, put } from "@vercel/blob";

import { getDb } from "@/db/client";
import { dropLoosePhotos, photoFiles } from "@/db/photos";
import { loadPlanner } from "@/db/planner";
import { dayOf } from "@/lib/day";
import { backupOf, oldCopies } from "@/lib/planner/backup";

const FOLDER = "backups/";
const digest = (s: string) => createHash("sha256").update(s).digest();

/** Every Sunday, early morning in India (vercel.json): one private copy of everything. The last 26 weeks are kept. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !timingSafeEqual(digest(request.headers.get("authorization") ?? ""), digest(`Bearer ${secret}`))) return Response.json({ error: "Not allowed." }, { status: 401 });
  const file = `${FOLDER}hibi-${dayOf(Date.now())}.json`, db = getDb();
  await dropLoosePhotos(db);
  await put(file, JSON.stringify(backupOf(await loadPlanner(db), await photoFiles(db))), { access: "private", contentType: "application/json", addRandomSuffix: false, allowOverwrite: true });
  const { blobs } = await list({ prefix: FOLDER }), old = oldCopies(blobs.map((b) => b.pathname));
  if (old.length) await del(old);
  return Response.json({ saved: file, removed: old.length });
}
