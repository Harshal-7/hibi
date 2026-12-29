import type { AppPage } from "./app-context";

/** Every page has its own address, so back, reload and bookmarks work. */
export const PAGES: Record<AppPage, string> = { Today: "/", Calendar: "/calendar", "To-dos": "/todos", Habits: "/habits", Goals: "/goals", More: "/more" };
export const pageAt = (path: string): AppPage | null => (Object.keys(PAGES) as AppPage[]).find((k) => PAGES[k] === path) ?? null;
