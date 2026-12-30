import { z } from "zod";

import { getDb } from "@/db/client";
import { saveChanges } from "@/db/planner";
import { currentSession, unauthorized } from "@/lib/auth/session";
import { changeSchema } from "@/lib/planner/change-schema";
import type { Change } from "@/lib/planner/types";
import { planSoon } from "@/lib/remind/soon";

const bodySchema = z.object({ changes: z.array(z.object({ cid: z.string().max(64), change: z.unknown() })).min(1).max(200) });
/** Postgres says that a value is wrong (22) or breaks a rule of a table (23). Anything else may work the next time. */
const isRefusal = (e: unknown): boolean => e instanceof Error && (/^2[23]/.test(String((e as { code?: unknown }).code)) || isRefusal(e.cause));

/**
 * Saves what the browser queued. A change that makes no sense is named in `refused` and the rest is
 * saved, so one bad change can never hold up the ones behind it.
 */
export async function POST(request: Request) {
  if (!(await currentSession())) return unauthorized();
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Not a list of changes." }, { status: 400 });
  const db = getDb(), good: { cid: string; change: Change }[] = [], refused: string[] = [];
  for (const { cid, change } of body.data.changes) {
    const c = changeSchema.safeParse(change);
    if (c.success) good.push({ cid, change: c.data });
    else refused.push(cid);
  }
  const save = async (some: typeof good): Promise<void> => {
    if (!some.length) return;
    try { await saveChanges(db, some.map((c) => c.change)); } catch (e) {
      if (!isRefusal(e)) throw e;
      // One of them is wrong. Halving finds it, in order.
      if (some.length === 1) refused.push(some[0].cid);
      else for (const half of [some.slice(0, some.length >> 1), some.slice(some.length >> 1)]) await save(half);
    }
  };
  await save(good);
  planSoon(db, good.map((c) => c.change));
  return Response.json({ refused });
}
