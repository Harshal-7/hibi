"use client";

import type { View, Words } from "./app-context";
import { SettingsPage, settingsWords } from "./settings";

export const settingsPageWords = (_: View): Words => settingsWords();
export const SettingsPages = SettingsPage;
