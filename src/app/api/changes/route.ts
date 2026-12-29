import { z } from "zod";

import { getDb } from "@/db/client";
import { saveChanges } from "@/db/planner";
import { currentSession, unauthorized } from "@/lib/auth/session";
import { changeSchema } from "@/lib/planner/changes";
import type { Change } from "@/lib/planner/types";

const bodySchema = z.object({ changes: z.array(z.object({ cid: z.string().max(64), change: z.unknown() })).min(1).max(200) });

/**
 * Saves what the browser queued. A change that makes no sense is named in `refused` and the rest is
 * saved, so one bad change can never hold up the ones behind it.
 */
export async function POST(request: Request) {
  if (!(await currentSession())) return unauthorized();
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Not a list of changes." }, { status: 400 });
  const good: Change[] = [], refused: string[] = [];
  for (const { cid, change } of body.data.changes) {
    const c = changeSchema.safeParse(change);
    if (c.success) good.push(c.data);
    else refused.push(cid);
  }
  if (good.length) await saveChanges(getDb(), good);
  return Response.json({ refused });
}
