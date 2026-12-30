import { getDb } from "@/db/client";
import { loadPhoto, PHOTO_MAX, savePhoto } from "@/db/photos";
import { currentSession, unauthorized } from "@/lib/auth/session";
import { photoType } from "@/lib/planner/board";

/** A photo of the vision board. It never changes, so the browser may keep it. */
export async function GET(_: Request, { params }: RouteContext<"/api/photos/[id]">) {
  if (!(await currentSession())) return unauthorized();
  const photo = await loadPhoto(getDb(), (await params).id);
  if (!photo) return Response.json({ error: "No such photo." }, { status: 404 });
  return new Response(new Uint8Array(photo.data), { headers: { "content-type": photo.type, "cache-control": "private, max-age=31536000, immutable", "x-content-type-options": "nosniff" } });
}

/** Keeps a new photo under an id the browser made. Sending it twice keeps it once. */
export async function PUT(request: Request, { params }: RouteContext<"/api/photos/[id]">) {
  if (!(await currentSession())) return unauthorized();
  const { id } = await params, tooLarge = Number(request.headers.get("content-length")) > PHOTO_MAX, data = tooLarge ? Buffer.alloc(0) : Buffer.from(await request.arrayBuffer()), type = photoType(data);
  if (!type || data.length > PHOTO_MAX || id.length > 64) return Response.json({ error: "Not a photo, or too large." }, { status: 400 });
  await savePhoto(getDb(), { id, type, data });
  return Response.json({ ok: true });
}
