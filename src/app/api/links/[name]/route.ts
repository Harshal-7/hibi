import { z } from "zod";

import { getDb } from "@/db/client";
import { connectGoogle, forgetLink, readGoogle, saveKey } from "@/db/links";
import { currentSession, unauthorized } from "@/lib/auth/session";
import { addressOf } from "@/lib/links/google";
import { isKey } from "@/lib/links/keys";
import { Trouble } from "@/lib/links/trouble";
import { LINKS, type LinkName } from "@/lib/planner/types";
import { planSoon } from "@/lib/remind/soon";

type Context = RouteContext<"/api/links/[name]">;
const bodySchema = z.object({ address: z.string().max(2000), key: z.string().max(200), read: z.boolean(), force: z.boolean() }).partial();
const nameOf = async ({ params }: Context): Promise<LinkName | undefined> => { const { name } = await params; return LINKS.find((x) => x === name); };
const wrong = (error: string, status = 400) => Response.json({ error }, { status });

/** Connects something, gives it a new key or address, or reads Google again. A key or address goes in here and never comes out. */
export async function POST(request: Request, context: Context) {
  if (!(await currentSession())) return unauthorized();
  const name = await nameOf(context), body = bodySchema.safeParse(await request.json().catch(() => null)), db = getDb();
  if (!name) return wrong("There is no such link.", 404);
  if (!body.success) return wrong("That can’t be read.");
  const { address, key, read, force } = body.data;
  if (name !== "google") {
    if (!isKey(key)) return wrong("That isn’t a key of Hibi.");
    await saveKey(db, name, key);
    return Response.json({ ok: true });
  }
  if (read) {
    const done = await readGoogle(db, { force });
    if (done) planSoon(db);
    return Response.json({ read: done });
  }
  const good = addressOf(address);
  if (!good) return wrong("That isn’t the secret address. It starts with https://calendar.google.com and ends with basic.ics.");
  try { await connectGoogle(db, good); } catch (e) {
    if (e instanceof Trouble) return wrong(e.message);
    throw e;
  }
  planSoon(db);
  return Response.json({ ok: true });
}

/** Forgets the key or address. */
export async function DELETE(_request: Request, context: Context) {
  if (!(await currentSession())) return unauthorized();
  const name = await nameOf(context);
  if (!name) return wrong("There is no such link.", 404);
  await forgetLink(getDb(), name);
  return Response.json({ ok: true });
}
