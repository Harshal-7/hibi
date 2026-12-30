"use client";

import { createContext, use, type ReactNode } from "react";

import type { Day } from "@/lib/day";
import type { Light } from "@/lib/look";
import type { Change, Planner } from "@/lib/planner/types";
import type { PageName } from "@/scene/covers";

import type { FormKind, Prefill } from "./composer-draft";
import type { Part } from "./pages";

export type AppPage = Exclude<PageName, "Lock">;
export type App = {
  p: Planner;
  today: Day;
  /** Minutes since midnight in India. */
  minute: number;
  /** The light on this page: the one of the hour, or the one that was chosen. */
  light: Light;
  /** The day the Today page shows. */
  date: Day;
  setDate(d: Day): void;
  /** The day that is open in the Calendar. */
  at: Day;
  setAt(d: Day): void;
  page: AppPage;
  /** Which part of a page in parts (pages.ts), such as the bills on Money. */
  part: Part | null;
  go(page: AppPage, part?: Part): void;
  /** What to change, or how to work it out from what is there by now: for something that took a while. */
  change(changes: Change[] | ((now: Planner) => Change[])): void;
  /** Ticks something and lets its row celebrate. */
  tick(id: string, changes: Change[]): void;
  just: string | null;
  toast(text: string, undo?: Change[]): void;
  open(form: { kind: FormKind; id?: string; pre?: Prefill }): void;
  /** Opens any other sheet. It gets a way to close itself. */
  show(sheet: (close: () => void) => ReactNode): void;
  closeDay(): void;
  openWord(): void;
  hidden: boolean;
  setHidden(on: boolean): void;
  lock(): void;
  /** Gets what the server alone writes, such as events from Google, right now. */
  refresh(): Promise<void>;
};
/** What the words of a page are made from. `demo`: the planner is the made-up one. */
export type View = Pick<App, "p" | "date" | "today"> & { demo?: boolean; minute?: number; part?: Part | null };
/** The big and the small line at the top of a page. */
export type Words = readonly [title: ReactNode, sub: string];
export const AppContext = createContext<App | null>(null);
export function useApp(): App {
  const app = use(AppContext);
  if (!app) throw new Error("useApp outside Hibi");
  return app;
}
/** "Deleted: Walk". While private things are hidden, a message about one leaves out its name. */
export const sayOf = ({ hidden }: Pick<App, "hidden">, what: string, name: string, priv: boolean) => (hidden && priv ? what : `${what}: ${name}`);
/** The name of something in the label of a button. The label is all a screen reader has, so it can’t blur. */
export const spoken = ({ hidden }: Pick<App, "hidden">, name: string, priv: boolean) => (hidden && priv ? "something private" : name);
export const newId = () => crypto.randomUUID();
