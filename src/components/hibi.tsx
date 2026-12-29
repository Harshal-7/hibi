"use client";

import { usePathname } from "next/navigation";
import { startTransition, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { signOut } from "@/lib/auth/actions";
import { dayOf, minuteOf, type Day } from "@/lib/day";
import { helloAt, lightAt, LOOK, SCENES } from "@/lib/look";
import { todayList } from "@/lib/planner/rules";
import type { Change, Planner } from "@/lib/planner/types";
import { Store } from "@/lib/store";

import { AppContext, type App, type AppPage } from "./app-context";
import { CalendarPage, calendarWords } from "./calendar";
import { CloseDay, WordSheet } from "./close-day";
import { Composer } from "./composer";
import type { FormKind, Prefill } from "./composer-draft";
import { GoalsPage, goalsWords } from "./goals";
import { HabitsPage, habitsWords } from "./habits";
import { Icon, type IconName } from "./icon";
import { Mark } from "./logo";
import { MorePage } from "./more";
import { PAGES, pageAt } from "./pages";
import { Picture } from "./picture";
import { Quick } from "./quick";
import { TodayPage, todayWords } from "./today";
import { TodosPage, todosWords } from "./todos";

const NAV: [IconName, AppPage][] = [["sun", "Today"], ["calendar-days", "Calendar"], ["list-checks", "To-dos"], ["repeat", "Habits"], ["flag", "Goals"], ["ellipsis", "More"]];
type Sheet = { is: "form"; kind: FormKind; id?: string; pre?: Prefill } | { is: "close" } | { is: "word" };
type Message = { text: string; undo?: Change[] };

/** The clock, once a minute and whenever the tab comes back. The server's time is used first, so both draw the same page. */
function useNow(first: number): number {
  const [now, setNow] = useState(first);
  useEffect(() => {
    const tick = () => setNow(Date.now()), t = setInterval(tick, 30_000);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", tick); };
  }, []);
  return now;
}

export function Hibi({ planner, now: first, hidden: startHidden }: { planner: Planner; now: number; hidden: boolean }) {
  const now = useNow(first), today = dayOf(now), minute = minuteOf(now), light = lightAt(minute);
  const page = pageAt(usePathname()) ?? "Today";
  const [picked, setPicked] = useState<Day | null>(null), date = page === "Today" ? (picked ?? today) : today;
  const [sheet, setSheet] = useState<Sheet | null>(null), [message, setMessage] = useState<Message | null>(null), [just, setJust] = useState<string | null>(null);
  const [hidden, setHidden] = useState(startHidden), [adding, setAdding] = useState(false);
  const floating = useRef<HTMLInputElement>(null), scroller = useRef<HTMLDivElement>(null);

  const toast = (text: string, undo?: Change[]) => setMessage({ text, undo });
  useEffect(() => { if (!message) return; const t = setTimeout(() => setMessage(null), message.undo ? 7000 : 3200); return () => clearTimeout(t); }, [message]);
  const [store] = useState(() => new Store(planner, () => toast("One change couldn’t be saved.")));
  useEffect(() => store.start(), [store]);
  const p = useSyncExternalStore(store.subscribe, store.get, store.get), saving = useSyncExternalStore(store.subscribe, store.getSaving, store.getSaving);

  // In a cookie, so the server blurs private things in the very first paint too.
  useEffect(() => { document.cookie = `hibi_hide=${hidden ? 1 : 0}; path=/; max-age=31536000; samesite=lax`; }, [hidden]);
  useEffect(() => { }, [page]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAdding(false);
      if (e.key.toLowerCase() === "h" && !e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat && !(e.target as Element).closest?.("input,textarea")) setHidden((on) => !on);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);

  const app: App = {
    p, today, minute, date, page, just, toast, hidden, setHidden,
    setDate: (d) => { setPicked(d === today ? null : d < p.profile.startedOn ? p.profile.startedOn : d); setJust(null); },
    go: (to) => { setPicked(null); setJust(null); setAdding(false); if (to !== page) window.history.pushState(null, "", PAGES[to]); },
    change: (changes) => { setJust(null); store.change(changes); },
    tick: (id, changes) => { setJust(id); store.change(changes); },
    open: (form) => { setAdding(false); setSheet({ is: "form", ...form }); },
    closeDay: () => setSheet({ is: "close" }),
    openWord: () => setSheet({ is: "word" }),
    lock: async () => { if (await store.flush()) startTransition(() => signOut()); else toast("Some changes aren’t saved yet. Try again when you’re online."); },
  };

  const view = { p, date, today };
  const scene = SCENES[LOOK.scene].meta, items = todayList(p, date, today), trip = { total: items.length, done: items.filter((x) => x.done).length, page, day: date };
  const [title, sub] = page === "Today" ? todayWords(view, helloAt(minute), scene) : page === "To-dos" ? todosWords(view) : page === "Calendar" ? calendarWords(view) : page === "Habits" ? habitsWords(view) : page === "Goals" ? goalsWords(view) : (["More", "Your data, your lock."] as const);
  const hello = <><h1>{title}</h1><p className="sub">{sub}</p></>;
  const Page = { Today: TodayPage, Calendar: CalendarPage, "To-dos": TodosPage, Habits: HabitsPage, Goals: GoalsPage, More: MorePage }[page];
  const link = (name: AppPage, icon: IconName) => <button key={name} type="button" className={name === page ? "on" : ""} aria-current={name === page ? "page" : undefined} onClick={() => app.go(name)}><Icon name={icon} /><span>{name}</span></button>;
  const plus = () => {
    const kind = ({ Calendar: "event", Habits: "habit", Goals: "goal" } as Partial<Record<AppPage, FormKind>>)[page];
    if (kind) return app.open({ kind });
    setAdding(!adding);
    if (!adding) floating.current?.focus({ preventScroll: true });
  };

  return (
    <AppContext value={app}>
      <div className="device">
        <div className={`app ${hidden ? "hidep" : ""} ${adding ? "adding" : ""}`} data-scene={LOOK.scene} data-layout={LOOK.layout} data-letters={LOOK.letters} data-time={light} data-page={page} onPointerDown={(e) => { if (adding && !(e.target as Element).closest(".quick.float,.plus")) setAdding(false); }}>
          <span className="sat" />
          <Picture trip={trip} words={`${light}${sub}${date}`} />
          <nav className="rail" aria-label="Pages"><span className="logo"><Mark /></span>{NAV.map(([icon, name]) => link(name, icon))}</nav>
          <div className="scroll" ref={scroller}><Page key={page} hello={hello} /></div>
          <Quick floating focusRef={floating} onDone={() => setAdding(false)} />
          <nav className="tabbar" aria-label="Pages">
            {link("Today", "sun")}{link("Calendar", "calendar-days")}
            <button type="button" className="plus" aria-label="Add something" aria-expanded={adding} onClick={plus}><Icon name="plus" weight={2.6} /></button>
            {link("Goals", "flag")}{link("More", "ellipsis")}
          </nav>
          {saving === "waiting" && <p className="unsaved" role="status">Not saved yet. Trying again.</p>}
          <div className={`toast ${message ? "on" : ""}`} role="status">{message?.text}{message?.undo && <button type="button" onClick={() => { app.change(message.undo!); setMessage(null); }}>Undo</button>}</div>
          {sheet?.is === "form" && <Composer kind={sheet.kind} id={sheet.id} pre={sheet.pre} onClose={() => setSheet(null)} />}
          {sheet?.is === "close" && <CloseDay onClose={() => setSheet(null)} />}
          {sheet?.is === "word" && <WordSheet onClose={() => setSheet(null)} />}
        </div>
      </div>
    </AppContext>
  );
}
