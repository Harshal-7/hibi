import { dayNo, type Day } from "@/lib/day";

import type { AppPage } from "./app-context";

/** The pages with a place in the side bar. */
export type NavPage = Extract<AppPage, "Today" | "Calendar" | "To-dos" | "Habits" | "Goals" | "More">;

/** Hibi's own icons on a 28 px grid. On the page you are on, .a fills in the accent, .m and .s in the mark, and .n is cut out of them (see frame.css). */
const DRAWINGS: Record<NavPage, (today: Day) => React.ReactNode> = {
  Today: () => <><circle className="m s" cx="14" cy="14" r="5.9" /><path d="M14 2.1V4M14 24v1.9M2.1 14H4M24 14h1.9M5.6 5.6l1.3 1.3M21.1 21.1l1.3 1.3M5.6 22.4l1.3-1.3M21.1 6.9l1.3-1.3" /></>,
  Calendar: (today) => <><rect className="a" x="4.1" y="5.6" width="19.8" height="18.4" rx="5.6" /><path className="s" d="M9.7 3.4v3.8M18.3 3.4v3.8" /><text className="n" x="14" y="19.9" textAnchor="middle">{dayNo(today)}</text></>,
  "To-dos": () => <><circle className="a" cx="14" cy="14" r="9.9" /><path className="n" d="M9.5 14.5l3.2 3.1 6-6.4" /></>,
  Habits: () => <><circle className="m" stroke="none" cx="14" cy="14" r="3.2" /><path d="M4.7 13.2v-.8a5 5 0 0 1 5-5h13.3M19.3 3.5l4 3.9-4 3.9M23.3 14.8v.8a5 5 0 0 1-5 5H5M8.7 24.5l-4-3.9 4-3.9" /></>,
  Goals: () => <><path className="m" d="M6.9 5.6c3.1-1.6 5.8-1.4 8.2-.1s5.3 1.5 7.9.1v9.9c-2.7 1.4-5.5 1.2-7.9-.1s-5.1-1.5-8.2.1z" /><path d="M6.9 4.3v19.9" /></>,
  More: () => <><rect className="a" x="4.1" y="4.1" width="8.1" height="8.1" rx="2.7" /><rect className="m s" x="15.8" y="4.1" width="8.1" height="8.1" rx="2.7" /><rect className="a" x="4.1" y="15.8" width="8.1" height="8.1" rx="2.7" /><rect className="a" x="15.8" y="15.8" width="8.1" height="8.1" rx="2.7" /></>,
};

export const NavIcon = ({ page, today }: { page: NavPage; today: Day }) => <svg className="i ni" viewBox="0 0 28 28" aria-hidden>{DRAWINGS[page](today)}</svg>;
