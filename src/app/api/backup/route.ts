import { getDb } from "@/db/client";
import { photoFiles } from "@/db/photos";
import { loadPlanner } from "@/db/planner";
import { currentSession, unauthorized } from "@/lib/auth/session";
import { dayOf } from "@/lib/day";
import { backupOf } from "@/lib/planner/backup";

/** Says whether a download would work, without making the file. */
export async function HEAD() {
  return (await currentSession()) ? new Response() : unauthorized();
}
/** Everything in one file, to keep somewhere else. */
export async function GET() {
  if (!(await currentSession())) return unauthorized();
  const today = dayOf(Date.now());
  const db = getDb(), file = backupOf(await loadPlanner(db), await photoFiles(db));
  // As a stream: with many photos it is larger than Vercel lets a whole answer be (4.5 MB).
  return new Response(new Blob([JSON.stringify(file, null, 2)]).stream(), {
    headers: { "content-type": "application/json", "content-disposition": `attachment; filename="hibi-${today}.json"`, "cache-control": "no-store" },
  });
}
