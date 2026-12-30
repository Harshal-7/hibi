"use client";

import { useApp, type View, type Words } from "./app-context";
import type { SettingsPart } from "./pages";
import { Tabs } from "./parts";
import { SettingsPage } from "./settings";
import { HabitSettings } from "./settings-habits";
import { LinkSettings } from "./settings-links";
import { ReminderSettings } from "./settings-reminders";

const TABS = [["look", "Look"], ["habits", "Habits"], ["reminders", "Reminders"], ["connected", "Connected"]] as const satisfies [SettingsPart, string][];
const SUBS: Record<SettingsPart, string> = { look: "How Hibi looks.", habits: "Your habits, and their order.", reminders: "When Hibi speaks up.", connected: "What fills Hibi in for you." };
export const settingsPageWords = ({ part }: View): Words => ["Settings", SUBS[part as SettingsPart]];

const PARTS: Record<SettingsPart, React.ComponentType> = { look: SettingsPage, habits: HabitSettings, reminders: ReminderSettings, connected: LinkSettings };
/** Settings in four parts, all in the same card. The tabs stay while a part scrolls. */
export function SettingsPages({ hello }: { hello: React.ReactNode }) {
  const { part, go } = useApp(), now = part as SettingsPart, Part = PARTS[now];
  return (
    <>
      <div className="s-tabs"><Tabs label="Settings" all={TABS} now={now} pick={(x) => go("Settings", x)} /></div>
      <div className="top"><div className="hello">{hello}</div></div>
      <section className="panel glass"><div className="p-body" key={now}><Part /></div></section>
    </>
  );
}
