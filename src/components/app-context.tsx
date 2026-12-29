"use client";

import { createContext, use } from "react";

import type { Day } from "@/lib/day";
import type { Change, Planner } from "@/lib/planner/types";
import type { PageName } from "@/scene/stage";

import type { FormKind, Prefill } from "./composer-draft";

export type AppPage = Exclude<PageName, "Lock">;
export type App = {
  p: Planner;
  today: Day;
  /** Minutes since midnight in India. */
  minute: number;
  /** The day the Today page shows. */
  date: Day;
  setDate(d: Day): void;
  page: AppPage;
  go(page: AppPage): void;
  change(changes: Change[]): void;
  /** Ticks something and lets its row celebrate. */
  tick(id: string, changes: Change[]): void;
  just: string | null;
  toast(text: string, undo?: Change[]): void;
  open(form: { kind: FormKind; id?: string; pre?: Prefill }): void;
  closeDay(): void;
  openWord(): void;
  hidden: boolean;
  setHidden(on: boolean): void;
  lock(): void;
};
export const AppContext = createContext<App | null>(null);
export function useApp(): App {
  const app = use(AppContext);
  if (!app) throw new Error("useApp outside Hibi");
  return app;
}
export const newId = () => crypto.randomUUID();
