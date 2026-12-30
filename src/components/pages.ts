import type { AppPage } from "./app-context";

/** Every page has its own address, so back, reload and bookmarks work. */
export const PAGES: Record<AppPage, string> = {
  Today: "/", Calendar: "/calendar", "To-dos": "/todos", Habits: "/habits", Goals: "/goals", More: "/more", Settings: "/settings",
  Work: "/work", Sleep: "/sleep", Walk: "/walk", "Last time": "/last-time", Money: "/money", Board: "/board", Year: "/year", Postcards: "/postcards",
};
/** Pages in parts. The first one has the address of the page, the others one of their own: /money/bills. */
export const PARTS = { Money: ["month", "savings", "bills", "budget"], Settings: ["look", "habits", "reminders", "connected"] } as const;
export type MoneyPart = (typeof PARTS)["Money"][number];
export type SettingsPart = (typeof PARTS)["Settings"][number];
export type Part = MoneyPart | SettingsPart;

export const partsOf = (page: AppPage): readonly Part[] => (PARTS as Partial<Record<AppPage, readonly Part[]>>)[page] ?? [];
export const pathTo = (page: AppPage, part?: Part) => (part && partsOf(page).indexOf(part) > 0 ? `${PAGES[page]}/${part}` : PAGES[page]);
const ALL = new Map((Object.keys(PAGES) as AppPage[]).flatMap((page): [string, { page: AppPage; part: Part | null }][] => [[PAGES[page], { page, part: partsOf(page)[0] ?? null }], ...partsOf(page).slice(1).map((part) => [pathTo(page, part), { page, part }] as [string, { page: AppPage; part: Part }])]));
/** What an address shows, or null. */
export const placeAt = (path: string) => ALL.get(path) ?? null;
export const pageAt = (path: string): AppPage | null => placeAt(path)?.page ?? null;
