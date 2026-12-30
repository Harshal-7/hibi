import { ipAddress } from "@vercel/functions";

import { getDb } from "@/db/client";
import { receive, type Sender } from "@/db/links";
import { textUpTo } from "@/lib/links/trouble";
import { mayTry, noteWrong } from "@/lib/links/tries";
import { planSoon } from "@/lib/remind/soon";

const SENDERS: Sender[] = ["michi", "tracker", "claude"], LARGEST = 64_000;

/**
 * Where Michi, the job tracker and Claude send things, each with a key of its own (scripts/hibi-send.mjs). There is no
 * way to read here: the answer is only that it worked, or what was wrong with it.
 */
export async function POST(request: Request, { params }: RouteContext<"/api/in/[name]">) {
  const { name } = await params, sender = SENDERS.find((x) => x === name), from = ipAddress(request) ?? "unknown";
  if (!sender) return Response.json({ error: "There is no such link." }, { status: 404 });
  if (!mayTry(from)) return Response.json({ error: "Too many wrong keys. Wait 15 minutes, then try again." }, { status: 429 });
  const text = await textUpTo(request, LARGEST);
  if (text === null) return Response.json({ error: "That is too much at once." }, { status: 413 });
  let body: unknown;
  try { body = JSON.parse(text); } catch { /* undefined, and said once the key is right */ }
  const db = getDb(), { status, error, changes = [] } = await receive(db, sender, request.headers.get("authorization")?.replace(/^Bearer /, ""), body);
  if (status === 401) noteWrong(from);
  planSoon(db, changes);
  return Response.json(error ? { error } : { ok: true }, { status });
}
