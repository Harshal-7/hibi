import { z } from "zod";

import { getDb } from "@/db/client";
import { loadPlanner } from "@/db/planner";
import { addDevice, dropDevice, remindReady, tell } from "@/db/reminders";
import { deviceFromUserAgent } from "@/lib/auth/device";
import { currentSession, unauthorized } from "@/lib/auth/session";
import { REMINDERS } from "@/lib/planner/types";
import { exampleOf } from "@/lib/remind/plan";
import { isPushService, vapid } from "@/lib/remind/push";
import { planSoon } from "@/lib/remind/soon";

const endpoint = z.string().max(1000).refine(isPushService), code = z.string().regex(/^[\w=+/-]{16,200}$/);
const bodySchema = z.discriminatedUnion("do", [
  /** `again`: it was on already, and the server only makes sure that it knows. */
  z.object({ do: z.literal("on"), device: z.object({ endpoint, keys: z.object({ p256dh: code, auth: code }) }), again: z.boolean().default(false) }),
  z.object({ do: z.literal("off"), endpoint }),
  z.object({ do: z.literal("example"), endpoint, kind: z.enum(REMINDERS) }),
]);

/** What a browser needs to ask for reminders, or null while the server isn't set up for them. */
export async function GET() {
  if (!(await currentSession())) return unauthorized();
  return Response.json({ key: remindReady() ? vapid()!.publicKey : null }, { headers: { "cache-control": "no-store" } });
}

/** Turns reminders on or off for one browser, or shows it an example. */
export async function POST(request: Request) {
  if (!(await currentSession())) return unauthorized();
  if (!remindReady()) return Response.json({ error: "Reminders aren’t set up on the server yet." }, { status: 503 });
  const body = bodySchema.safeParse(await request.json().catch(() => null)), db = getDb();
  if (!body.success) return Response.json({ error: "Hibi can’t send reminders to this browser." }, { status: 400 });
  const x = body.data;
  if (x.do === "off") {
    await dropDevice(db, x.endpoint);
    return Response.json({ ok: true });
  }
  const to = x.do === "on" ? x.device.endpoint : x.endpoint;
  if (x.do === "on") {
    await addDevice(db, { endpoint: to, ...x.device.keys, device: deviceFromUserAgent(request.headers.get("user-agent")) });
    planSoon(db);
    if (x.again) return Response.json({ ok: true });
  }
  const { sent } = await tell(db, x.do === "on" ? { title: "Reminders are on", text: "This is how they look.", url: "/settings/reminders" } : exampleOf(await loadPlanner(db), x.kind, Date.now()), 300, to);
  return sent ? Response.json({ ok: true }) : Response.json({ error: "The reminder didn’t get through. Turn the switch off and on again." }, { status: 502 });
}
