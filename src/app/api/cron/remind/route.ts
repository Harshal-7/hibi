import { getDb } from "@/db/client";
import { planReminders } from "@/db/reminders";
import { same } from "@/lib/links/keys";

/** Every night in India (vercel.json): hands the reminders of the new day to QStash. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !same(request.headers.get("authorization") ?? "", `Bearer ${secret}`)) return Response.json({ error: "Not allowed." }, { status: 401 });
  return Response.json({ planned: await planReminders(getDb()) });
}
