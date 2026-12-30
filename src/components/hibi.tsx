"use client";

import { unstable_rethrow, usePathname } from "next/navigation";
import { startTransition, useEffect, useEffectEvent, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

import { signOut } from "@/lib/auth/actions";
import { dayOf, minuteOf, type Day } from "@/lib/day";
import { fadeTo, smooth } from "@/lib/dom";
import { helloAt, lightOf, LOOK_COOKIE, lookToCookie, type Light, type Look } from "@/lib/look";
import { applyAll } from "@/lib/planner/changes";
import { todayList } from "@/lib/planner/rules";
import type { Change, Planner } from "@/lib/planner/types";
import { walkNews } from "@/lib/planner/walk";
import { Store } from "@/lib/store";
import { dress, SCENES, skyAt } from "@/scene/scenes";

import { AppContext, type App, type AppPage, type View, type Words } from "./app-context";
import { BoardAdd, BoardPage, boardWords } from "./board";
import { photosLeft, sendPhotos } from "./board-photos";
import { CalendarPage, calendarWords } from "./calendar";
import { CloseDay, WordSheet } from "./close-day";
import { Composer } from "./composer";
import type { FormKind, Prefill } from "./composer-draft";
import { GoalsPage, goalsWords } from "./goals";
import { HabitsPage, habitsWords } from "./habits";
import { Icon } from "./icon";
import { preloadLetters } from "./letters";
import { Mark } from "./logo";
import { LastTimeAdd, LastTimePage, lastTimeWords } from "./last-time";
import { MoneyAdd, MoneyPage, moneyWords } from "./money";
import { MorePage, moreWords } from "./more";
import { NavIcon, type NavPage } from "./nav-icons";
import { PAGES, pageAt } from "./pages";
import { Picture } from "./picture";
import { PostcardsPage, postcardsWords } from "./postcards";
import { SettingsPage, settingsWords } from "./settings";
import { useKeyboard } from "./sheet";
import { SleepPage, sleepWords } from "./sleep";
import { TodayPage } from "./today";
import { todayWords } from "./today-parts";
import { TodayRoute } from "./today-route";
import { TodayTop } from "./today-top";
import { Toast, type Message } from "./toast";
import { TodosPage, todosWords } from "./todos";
import { WalkPage, walkWords } from "./walk";
import { YearPage, yearWords } from "./year";

const RAIL: NavPage[] = ["Today", "Calendar", "To-dos", "Habits", "Goals", "More"];
const TABS = RAIL.filter((name) => name !== "To-dos" && name !== "Habits");
/** What plus adds on a page about one kind. Everywhere else it is a to-do. */
const ADDS: Partial<Record<AppPage, FormKind>> = { Calendar: "event", Habits: "habit", Goals: "goal" };
type Page = (props: { hello: React.ReactNode }) => React.ReactNode;
/** Pages whose plus adds something of their own: what it is called, and the sheet it opens. */
const OWN: Partial<Record<AppPage, [string, (props: { onClose: () => void }) => React.ReactNode]>> = {
  "Last time": ["Add a thing", LastTimeAdd],
  Board: ["Add to the board", BoardAdd],
  Money: ["Add an amount", MoneyAdd],
};
/** Today is laid out anew for each layout. The other pages only change their frame. */
const TODAY: Record<Look["layout"], Page> = { around: TodayPage, top: TodayTop, route: TodayRoute };
/** Every other page, and the words at its top. */
const REST: Record<Exclude<AppPage, "Today">, [Page, (view: View) => Words]> = {
  Calendar: [CalendarPage, calendarWords], "To-dos": [TodosPage, todosWords], Habits: [HabitsPage, habitsWords], Goals: [GoalsPage, goalsWords], More: [MorePage, moreWords], Settings: [SettingsPage, settingsWords],
  Sleep: [SleepPage, sleepWords], Walk: [WalkPage, walkWords], "Last time": [LastTimePage, lastTimeWords], Money: [MoneyPage, moneyWords], Board: [BoardPage, boardWords], Year: [YearPage, yearWords], Postcards: [PostcardsPage, postcardsWords],
};
type Sheet = { is: "form"; kind: FormKind; id?: string; pre?: Prefill } | { is: "close" } | { is: "word" } | { is: "own" };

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

/** One light turns into the next softly, on the whole page together. */
function useTurning(light: Light): Light {
  const [shown, setShown] = useState(light);
  useLayoutEffect(() => { if (light !== shown) fadeTo(() => setShown(light)); }, [light, shown]);
  return shown;
}

export function Hibi({ planner, now: first, hidden: startHidden, demo }: { planner: Planner; now: number; hidden: boolean; demo: boolean }) {
  const now = useNow(first), today = dayOf(now), minute = minuteOf(now), page = pageAt(usePathname()) ?? "Today";
  const [picked, setPicked] = useState<Day | null>(null), date = page === "Today" ? (picked ?? today) : today;
  const [opened, setAt] = useState<Day | null>(null), at = opened ?? today;
  const [sheet, setSheet] = useState<Sheet | null>(null), [message, setMessage] = useState<Message | null>(null), [just, setJust] = useState<string | null>(null);
  const [hidden, setHidden] = useState(startHidden);
  const root = useRef<HTMLDivElement>(null), scroller = useRef<HTMLDivElement>(null), dock = useRef<HTMLDivElement>(null);
  useKeyboard(root);

  const tell = (m: Omit<Message, "n">) => setMessage((was) => ({ ...m, n: (was?.n ?? 0) + 1 })), toast = (text: string, undo?: Change[]) => tell({ text, undo });
  const [store] = useState(() => new Store(planner, () => toast("One change couldn’t be saved.")));
  useEffect(() => store.start(), [store]);
  useEffect(() => sendPhotos(), []);
  const p = useSyncExternalStore(store.subscribe, store.get, store.get), saving = useSyncExternalStore(store.subscribe, store.getSaving, store.getSaving);

  const { look } = p.profile, lookCookie = lookToCookie(look);
  const turning = useTurning(lightOf(look, minute));
  // Sleep is a page of the night.
  const light = page === "Sleep" ? "night" : turning;
  preloadLetters(look.letters);
  // In cookies: the server blurs private things in the very first paint, and the lock page is drawn before anyone is signed in.
  useEffect(() => { document.cookie = `hibi_hide=${hidden ? 1 : 0}; path=/; max-age=31536000; samesite=lax`; }, [hidden]);
  useEffect(() => { document.cookie = `${LOOK_COOKIE}=${lookCookie}; path=/; max-age=31536000; samesite=lax`; }, [lookCookie]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "h" && !e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat && !(e.target as Element).closest?.("input:not([type=radio],[type=range]),textarea")) setHidden((on) => !on);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  // Back closes a sheet that is open, as the page behind it changes.
  useEffect(() => { const back = () => setSheet(null); addEventListener("popstate", back); return () => removeEventListener("popstate", back); }, []);
  // Every page starts at its top, under its own name.
  useLayoutEffect(() => {
    scroller.current!.scrollTop = 0;
    if (pageAt(window.location.pathname)) document.title = `${page} · Hibi`;
  }, [page]);

  // The sum on the sea is what an amount changes, so on Money the message stays off it.
  useLayoutEffect(() => {
    const el = dock.current!, sum = message && !message.gone ? root.current!.querySelector(".m-sum")?.getBoundingClientRect() : null;
    el.style.marginBottom = "";
    if (!sum) return;
    const at = el.getBoundingClientRect();
    if (sum.top < at.bottom && sum.bottom > at.top && sum.left < at.right && sum.right > at.left) el.style.marginBottom = `${at.bottom - sum.top + 12}px`;
  }, [message]);

  /** Every change goes this way. A walk that reaches the next stop on the island says so. */
  const act = (changes: Change[]) => {
    const walks = changes.some((c) => c.do === "log"), news = walks ? walkNews(p, applyAll(p, changes)) : null;
    store.change(changes);
    if (news) tell({ text: news, walk: true });
    // Taken back, it isn't true any more.
    else if (walks && message?.walk) setMessage(null);
  };

  const app: App = {
    p, today, minute, light, date, at, setAt, page, just, toast, hidden, setHidden,
    setDate: (d) => { setPicked(d === today ? null : d < p.profile.startedOn ? p.profile.startedOn : d); setJust(null); },
    go: (to) => { setPicked(null); setAt(null); setJust(null); if (to !== page) window.history.pushState(null, "", PAGES[to]); },
    change: (changes) => { setJust(null); act(typeof changes === "function" ? changes(store.get()) : changes); },
    tick: (id, changes) => { setJust(id); act(changes); },
    open: (form) => setSheet({ is: "form", ...form }),
    closeDay: () => setSheet({ is: "close" }),
    openWord: () => setSheet({ is: "word" }),
    lock: async () => {
      toast("Locking…");
      if (!(await store.flush()) || photosLeft(p.pins)) return toast("Not locked: some changes aren’t saved yet. Try again when you’re online.");
      startTransition(async () => {
        try { await signOut(); } catch (e) {
          unstable_rethrow(e);
          toast("Not locked: Hibi can’t be reached. Check your connection and try again.");
        }
      });
    },
  };

  // Ctrl or Cmd and Z takes back what the message offers. In a field it is the field's own.
  const undo = () => { if (!message?.undo || message.gone) return false; app.change(message.undo); toast("Undone"); return true; };
  const undoKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.key.toLowerCase() === "z" && (e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && !sheet && !(e.target as Element).closest?.("input,textarea") && undo()) e.preventDefault();
  });
  useEffect(() => { const key = (e: KeyboardEvent) => undoKey(e); addEventListener("keydown", key); return () => removeEventListener("keydown", key); }, []);

  const view = { p, date, today, demo };
  const scene = SCENES[look.scene].meta, items = todayList(p, date, today), trip = { total: items.length, done: items.filter((x) => x.done).length, page, day: date };
  const [title, sub] = page === "Today" ? todayWords(view, helloAt(minute), scene) : REST[page][1](view);
  const hello = <><h1>{title}</h1><p className="sub">{sub}</p></>;
  const Page = page === "Today" ? TODAY[look.layout] : REST[page][0];
  // A page without a tab of its own is opened from More, so More is marked for it.
  const links = (names: NavPage[]) => names.map((name) => {
    const here = name === page, on = here || (name === "More" && !names.some((x) => x === page));
    return <button key={name} type="button" className={on ? "on" : ""} aria-current={here ? "page" : on || undefined} onClick={() => app.go(name)}><NavIcon page={name} today={today} /><span>{name}</span></button>;
  });
  const toTop = (e: React.MouseEvent) => { if ((e.target as Element).closest("[aria-current=page]")) scroller.current!.scrollTo({ top: 0, behavior: smooth() }); };
  // Safari doesn't focus a button that is tapped, so a sheet couldn't give the focus back to it.
  const focusTapped = (e: React.MouseEvent) => {
    // Enter in a field presses the button of its form too. The cursor has to stay in the field.
    if (!e.detail) return;
    const button = (e.target as Element).closest<HTMLElement>("button:not(.veil *)");
    if (button && button !== document.activeElement) button.focus({ preventScroll: true, focusVisible: false });
  };
  const kind = ADDS[page] ?? "todo", [ownName, OwnAdd] = OWN[page] ?? [];
  // It goes to the day you are looking at, or from the To-dos page to the inbox.
  const add = () => (OwnAdd ? setSheet({ is: "own" }) : app.open({ kind, pre: page === "To-dos" ? { when: "inbox" } : { date: page === "Calendar" ? at : date } }));
  const plus = <button key="plus" type="button" className="plus" aria-label={ownName ?? `Add ${kind === "todo" ? "to-do" : kind}`} aria-haspopup="dialog" onClick={add}><Icon name="plus" weight={2.6} /></button>;

  const around = look.layout === "around";
  const frame = <><Picture look={look} light={light} trip={trip} words={`${light}${sub}${date}`} /><nav className="rail" aria-label="Pages" onClick={toTop}><span className="logo"><Mark /><b>Hibi</b></span>{links(RAIL)}{plus}</nav></>;

  return (
    <AppContext value={app}>
      <meta name="theme-color" content={skyAt(light)} />
      <div className="device">
        <div ref={root} className={`app ${hidden ? "hidep" : ""}`} {...dress(look, light)} data-page={page} onClickCapture={focusTapped}>
          <span className="sat" />
          {/* All around, the picture stays behind the page. In the other layouts it is a part of it. */}
          {around && frame}
          <div ref={scroller} className="scroll" tabIndex={-1}>{!around && frame}<Page key={page} hello={hello} /></div>
          <div className="dock">
            <div role="status" ref={dock}><Toast message={message} wait={!!sheet} undo={() => { undo(); scroller.current!.focus({ preventScroll: true }); }} close={() => setMessage((m) => m && { ...m, gone: true })} /></div>
            <div role="status">{saving === "waiting" && <div className="unsaved">Not saved yet. Trying again.</div>}</div>
          </div>
          <nav className="tabbar" aria-label="Pages" onClick={toTop}>
            {links(TABS).toSpliced(2, 0, plus)}
          </nav>
          {sheet?.is === "form" && <Composer kind={sheet.kind} id={sheet.id} pre={sheet.pre} onClose={() => setSheet(null)} />}
          {sheet?.is === "close" && <CloseDay onClose={() => setSheet(null)} />}
          {sheet?.is === "word" && <WordSheet onClose={() => setSheet(null)} />}
          {sheet?.is === "own" && OwnAdd && <OwnAdd onClose={() => setSheet(null)} />}
        </div>
      </div>
    </AppContext>
  );
}
