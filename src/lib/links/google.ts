import { Trouble, textUpTo } from "./trouble";

const LARGEST = 10_000_000, PATIENCE = 15_000;
/** Only this place, and nothing after it. The first part of the name is whose calendar it is. */
const SECRET = /^https:\/\/calendar\.google\.com\/calendar\/ical\/([\w.%@+-]+)\/[\w-]+\/basic\.ics$/;

/** The address, if it is one of a Google calendar. */
export const addressOf = (text: unknown): string | null => (typeof text === "string" && text.length < 500 && SECRET.test(text.trim()) ? text.trim() : null);
/** "asha@example.com" */
export function ownerOf(address: string): string {
  try { return decodeURIComponent(SECRET.exec(address)?.[1] ?? "").toLowerCase(); } catch { return ""; }
}

/** The calendar file behind the address. What goes wrong is said without the address in it. */
export async function fetchCalendar(address: string): Promise<string> {
  let res: Response, text: string | null;
  try {
    // An address that sends you somewhere else isn't a calendar any more.
    res = await fetch(address, { redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(PATIENCE), headers: { accept: "text/calendar" } });
    text = res.ok ? await textUpTo(res, LARGEST) : "";
  } catch { throw new Trouble("Google didn’t answer. Hibi tries again the next time you open it."); }
  if (res.status >= 500 || res.status === 429) throw new Trouble("Google has a problem right now. Hibi tries again the next time you open it.");
  if (!res.ok) throw new Trouble("Google doesn’t know this address any more. Copy the secret address again and paste it here.");
  if (text === null) throw new Trouble("This calendar is too large for Hibi.");
  return text;
}
