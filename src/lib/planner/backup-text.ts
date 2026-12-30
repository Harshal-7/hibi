import { daysBetween, shortDay, type Day } from "@/lib/day";

/** The weekly copy in a few words. A week can start a day late, so after nine days one was missed. `since`: the first day of the planner. */
export function copyText(last: Day | undefined, today: Day, since: Day): { text: string; missed: boolean } {
  const missed = daysBetween(last ?? since, today) > 8;
  if (!last) return { missed, text: missed ? "None was made yet. One was missed." : "Made every Sunday. The first one will show here." };
  return { missed, text: missed ? `The last one is from ${shortDay(last, today)}. One was missed.` : `Made ${last === today ? "today" : `on ${shortDay(last, today)}`}. The next one is on Sunday.` };
}
