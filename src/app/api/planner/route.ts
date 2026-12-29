import { getDb } from "@/db/client";
import { loadPlanner } from "@/db/planner";
import { currentSession, unauthorized } from "@/lib/auth/session";

/** The whole planner, for an open tab that wants what another device saved. */
export async function GET() {
  if (!(await currentSession())) return unauthorized();
  return Response.json(await loadPlanner(getDb()), { headers: { "cache-control": "no-store" } });
}
