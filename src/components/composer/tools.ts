import { shortClock } from "@/lib/day";
import { applyAll } from "@/lib/planner/changes";
import { thingsOn } from "@/lib/planner/rules";
import type { Change, Planner } from "@/lib/planner/types";

import type { View } from "../app-context";
import { partsOf, type Draft, type FormKind, type Part } from "../composer-draft";
import type { IconName } from "../icon";

export type TrayName = Part | "goal" | "look";
export type TrayProps = { d: Draft; set: (x: Partial<Draft>) => void };

/** The round buttons of each kind, in order. */
export const TRAYS: Record<FormKind, [TrayName, string][]> = {
  todo: [["day", "Day"], ["time", "Time"], ["repeat", "Repeat"], ["goal", "Goal"]],
  event: [["day", "Day"], ["time", "Time"], ["repeat", "Repeat"], ["goal", "Goal"]],
  habit: [["often", "Days"], ["count", "Count"], ["time", "Time"], ["goal", "Goal"]],
  goal: [["by", "By"], ["steps", "Steps"]],
};
/** The last round button only switches something on. What that does, `says`, is on the card while it is on. */
export const SWITCHES: Partial<Record<FormKind, { key: "main" | "birthday" | "priv"; name: string; icon: IconName; says: string }>> = {
  todo: { key: "main", name: "Main", icon: "star", says: "Main thing of the day" },
  event: { key: "birthday", name: "Birthday", icon: "cake", says: "Heads-up a week before" },
  goal: { key: "priv", name: "Private", icon: "eye-off", says: "Blurs with private things" },
};
/** A to-do without a day has no time, and a birthday is only a day. */
export const isOff = (d: Draft, tray: TrayName | "main") => (d.kind === "todo" ? d.when !== "date" && tray !== "day" && tray !== "goal" : d.kind === "event" && d.birthday && tray !== "day");

/** What to say of a new thing: where it went, when that isn't the day on the screen. */
export function wentTo(d: Draft, changes: Change[], { p, date, today }: View, id: string): string {
  if (d.kind === "habit" || d.kind === "goal" || thingsOn(applyAll(p, changes), date, today).some((x) => x.id === id)) return "Added";
  if (d.kind === "todo" && d.when !== "date") return d.when === "inbox" ? "In your inbox" : "Saved for someday";
  const day = partsOf(d, today)[0].text.replace(/^Every (?=\d)/, "").replace(/^(?:Today|Tomorrow|Yesterday|Every)/, (x) => x.toLowerCase());
  return `Saved for ${day}${d.min == null || d.birthday ? "" : `, ${shortClock(d.min)}`}`;
}

/** The times this person uses most, topped up with common ones, early to late. */
export function usualTimes(p: Planner): number[] {
  const seen = new Map<number, number>();
  for (const x of [...p.events, ...p.habits, ...p.todos]) if (x.min != null) seen.set(x.min, (seen.get(x.min) ?? 0) + 1);
  const own = [...seen].sort((a, b) => b[1] - a[1]).map(([min]) => min);
  return [...new Set([...own.slice(0, 2), 540, 960, 1140, 780, 1080])].slice(0, 4).sort((a, b) => a - b);
}
