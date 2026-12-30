import { and, eq, isNotNull, lt, notInArray } from "drizzle-orm";

import type { PhotoFile } from "@/lib/planner/backup";

import type { DbOrTx } from "./client";
import { photos, pins } from "./schema";

/** The photos on the vision board. The browser makes them small before it sends them, so they fit in the database. */
export const PHOTO_MAX = 700_000;

export async function savePhoto(db: DbOrTx, photo: { id: string; type: string; data: Buffer }): Promise<void> {
  await db.insert(photos).values(photo).onConflictDoNothing();
}
export async function loadPhoto(db: DbOrTx, id: string): Promise<{ type: string; data: Buffer } | undefined> {
  return (await db.select({ type: photos.type, data: photos.data }).from(photos).where(eq(photos.id, id)))[0];
}
export async function photoFiles(db: DbOrTx): Promise<PhotoFile[]> {
  return (await db.select().from(photos)).map(({ id, type, data }) => ({ id, type, data: data.toString("base64") }));
}
/** Deletes photos that no pin shows. One added in the last week stays: its pin may still be on the way. */
export async function dropLoosePhotos(db: DbOrTx, now = Date.now()): Promise<void> {
  const shown = db.select({ id: pins.picture }).from(pins).where(isNotNull(pins.picture));
  await db.delete(photos).where(and(lt(photos.createdAt, new Date(now - 7 * 864e5)), notInArray(photos.id, shown)));
}
