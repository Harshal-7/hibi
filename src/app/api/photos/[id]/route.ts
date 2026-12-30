import { getDb } from "@/db/client";
import { loadPhoto, PHOTO_MAX, savePhoto, saveSmall, SMALL_MAX } from "@/db/photos";
import { currentSession, unauthorized } from "@/lib/auth/session";
import { photoType } from "@/lib/planner/board";

const isSmall = (request: Request) => new URL(request.url).searchParams.has("small");

/** A photo of the vision board, or with `?small` a small copy of it. It never changes, so the browser may keep it. */
export async function GET(request: Request, { params }: RouteContext<"/api/photos/[id]">) {
  if (!(await currentSession())) return unauthorized();
  const photo = await loadPhoto(getDb(), (await params).id, isSmall(request)), type = photo && photoType(photo.data);
  if (!photo || !type) return Response.json({ error: "No such photo." }, { status: 404 });
  return new Response(new Uint8Array(photo.data), { headers: { "content-type": type, "cache-control": "private, max-age=31536000, immutable", "x-content-type-options": "nosniff" } });
}

/** Keeps a new photo under an id the browser made, and then its small copy. Sending one twice keeps it once. */
export async function PUT(request: Request, { params }: RouteContext<"/api/photos/[id]">) {
  if (!(await currentSession())) return unauthorized();
  const { id } = await params, small = isSmall(request), most = small ? SMALL_MAX : PHOTO_MAX;
  const tooLarge = Number(request.headers.get("content-length")) > most, data = tooLarge ? Buffer.alloc(0) : Buffer.from(await request.arrayBuffer()), type = photoType(data);
  if (!type || data.length > most || id.length > 64) return Response.json({ error: "Not a photo, or too large." }, { status: 400 });
  await (small ? saveSmall(getDb(), id, data) : savePhoto(getDb(), { id, type, data }));
  return Response.json({ ok: true });
}
