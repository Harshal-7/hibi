import { z } from "zod";

import { getDb } from "@/db/client";
import { deliver } from "@/db/reminders";
import { textUpTo } from "@/lib/links/trouble";
import { clockReady, isFromQstash, remindUrl } from "@/lib/remind/qstash";

const bodySchema = z.object({ key: z.string().min(1).max(200) });

/** QStash calls this when it is time for a reminder. Any other answer than a good one makes it try again. */
export async function POST(request: Request) {
  const text = await textUpTo(request, 2000);
  if (!clockReady() || text === null || !isFromQstash(request.headers.get("upstash-signature"), text, remindUrl())) return Response.json({ error: "Not allowed." }, { status: 401 });
  const { key } = bodySchema.parse(JSON.parse(text));
  return (await deliver(getDb(), key)) ? Response.json({ ok: true }) : Response.json({ error: "No device could be reached." }, { status: 503 });
}
