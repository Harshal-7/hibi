import { and, eq, isNotNull, lt, notInArray, sql } from "drizzle-orm";

import type { PhotoFile } from "@/lib/planner/backup";

import type { DbOrTx } from "./client";
import { photos, pins } from "./schema";

/** The photos on the vision board. The browser makes them small before it sends them, so they fit in the database. */
export const PHOTO_MAX = 700_000, SMALL_MAX = 60_000;

export async function savePhoto(db: DbOrTx, photo: { id: string; type: string; data: Buffer }): Promise<void> {
  await db.insert(photos).values(photo).onConflictDoNothing();
}
/** The small copy of a photo that is there already. */
export async function saveSmall(db: DbOrTx, id: string, small: Buffer): Promise<void> {
  await db.update(photos).set({ small }).where(eq(photos.id, id));
}
/** `small`: the small copy, or the photo itself when it has none. */
export async function loadPhoto(db: DbOrTx, id: string, small = false): Promise<{ data: Buffer } | undefined> {
  return (await db.select({ data: small ? sql<Buffer>`coalesce(${photos.small}, ${photos.data})` : photos.data }).from(photos).where(eq(photos.id, id)))[0];
}
export const photoIds = async (db: DbOrTx): Promise<string[]> => (await db.select({ id: photos.id }).from(photos)).map((x) => x.id);
export async function photoFiles(db: DbOrTx): Promise<PhotoFile[]> {
  return (await db.select({ id: photos.id, type: photos.type, data: photos.data }).from(photos)).map(({ id, type, data }) => ({ id, type, data: data.toString("base64") }));
}
/** Deletes photos that no pin shows. One added in the last week stays: its pin may still be on the way. */
export async function dropLoosePhotos(db: DbOrTx, now = Date.now()): Promise<void> {
  const shown = db.select({ id: pins.picture }).from(pins).where(isNotNull(pins.picture));
  await db.delete(photos).where(and(lt(photos.createdAt, new Date(now - 7 * 864e5)), notInArray(photos.id, shown)));
}
