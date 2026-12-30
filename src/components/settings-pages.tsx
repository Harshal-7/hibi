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

/** Settings in four parts. Each one alone fits a screen. */
export function SettingsPages({ hello }: { hello: React.ReactNode }) {
  const { part, go } = useApp();
  return (
    <>
      <div className="s-tabs"><Tabs label="Settings" all={TABS} now={part as SettingsPart} pick={(x) => go("Settings", x)} /></div>
      <div className="top"><div className="hello">{hello}</div></div>
      {part === "habits" ? <div className="wid"><HabitSettings /></div> : <section className="panel glass"><div className="p-body">{part === "reminders" ? <ReminderSettings /> : part === "connected" ? <LinkSettings /> : <SettingsPage />}</div></section>}
    </>
  );
}
