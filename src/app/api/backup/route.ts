import { getDb } from "@/db/client";
import { loadPlanner } from "@/db/planner";
import { currentSession, unauthorized } from "@/lib/auth/session";
import { dayOf } from "@/lib/day";
import { backupOf } from "@/lib/planner/backup";

/** Everything in one file, to keep somewhere else. */
export async function GET() {
  if (!(await currentSession())) return unauthorized();
  const today = dayOf(Date.now());
  const file = backupOf(await loadPlanner(getDb()));
  return new Response(JSON.stringify(file, null, 2), {
    headers: { "content-type": "application/json", "content-disposition": `attachment; filename="hibi-${today}.json"`, "cache-control": "no-store" },
  });
}
