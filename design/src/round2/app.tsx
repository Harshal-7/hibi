import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { dayOf, minuteOf, type Day } from "@/lib/day";
import { fadeTo, smooth, watchSize } from "@/lib/dom";
import { helloAt, lightOf, type Light } from "@/lib/look";
import { applyAll } from "@/lib/planner/changes";
import type { Change, Planner } from "@/lib/planner/types";
import { dress, SCENES } from "@/scene/scenes";

import { AppContext, type App, type AppPage, type View, type Words } from "@/components/app-context";
import { BoardAdd, BoardPage, boardWords } from "@/components/board";
import { CloseDay, WordSheet } from "@/components/close-day";
import { Composer } from "@/components/composer";
import type { FormKind, Prefill } from "@/components/composer-draft";
import { GoalsPage, goalsWords } from "@/components/goals";
import { HabitsPage, habitsWords } from "@/components/habits";
import { Icon } from "@/components/icon";
import { LastTimeAdd, LastTimePage, lastTimeWords } from "@/components/last-time";
import { Mark } from "@/components/logo";
import { MoneyAdd } from "@/components/money";
import { NavIcon, type NavPage } from "@/components/nav-icons";
import { Picture } from "@/components/picture";
import { PostcardsPage, postcardsWords } from "@/components/postcards";
import { SleepPage, sleepWords } from "@/components/sleep";
import { TodosPage, todosWords } from "@/components/todos";
import { WalkPage, walkWords } from "@/components/walk";
import { YearPage, yearWords } from "@/components/year";

import { CalendarPage, calendarWords } from "./calendar";
import { BillForm, LimitForm, PutForm, TargetForm } from "./money-forms";
import { MoneyPages, moneyPageWords } from "./money";
import { MorePage, moreWords } from "./more";
import { counts, dayOf2, RoundContext, type MoneyTab, type Open, type PageName, type SettingsTab } from "./round";
import { empty, filled, asha, NOW, type Round2 } from "./data";
import { SettingsPages, settingsWords } from "./settings";
import { TodayPage, todayWords } from "./today";
import { InterviewSheet, InviteSheet, WorkAdd, WorkPage, workWords } from "./work";

const RAIL: NavPage[] = ["Today", "Calendar", "To-dos", "Habits", "Goals", "More"];
const TABS = RAIL.filter((name) => name !== "To-dos" && name !== "Habits");
const ADDS: Partial<Record<PageName, FormKind>> = { Calendar: "event", Habits: "habit", Goals: "goal" };
const LABELS: Partial<Record<PageName, string>> = { "Last time": "Add a thing", Board: "Add to the board", Work: "Add a win or an interview" };
type Page = (props: { hello: React.ReactNode }) => React.ReactNode;
/** The pages as they are today, straight from the app. Round 2 only brings its own Today, Calendar, Money, Work, Settings and More. */
const REST: Record<Exclude<PageName, "Today" | "Work" | "Money" | "Calendar" | "Settings" | "More">, [Page, (view: View) => Words]> = {
  "To-dos": [TodosPage, todosWords], Habits: [HabitsPage, habitsWords], Goals: [GoalsPage, goalsWords], Sleep: [SleepPage, sleepWords], Walk: [WalkPage, walkWords],
  "Last time": [LastTimePage, lastTimeWords], Board: [BoardPage, boardWords], Year: [YearPage, yearWords], Postcards: [PostcardsPage, postcardsWords],
};
type Sheet = { is: "form"; kind: FormKind; id?: string; pre?: Prefill } | { is: "close" } | { is: "word" } | { is: "own" } | { is: "round"; open: Open };
type Message = { text: string; undo?: () => void; gone?: boolean };
export type Spot = { page: PageName; tab?: MoneyTab | SettingsTab };

/** The app around the pages: the same frame as src/components/hibi.tsx, on made-up data and a clock that stands still. */
export function Hibi({ first, spot, moved }: { first: boolean; spot: Spot; moved: (spot: Spot) => void }) {
  const [now, setNow] = useState(NOW), today = dayOf(now), minute = minuteOf(now), { page } = spot;
  const [p, setP] = useState<Planner>(() => asha(first)), [s, setS] = useState<Round2>(() => (first ? empty() : filled()));
  const [picked, setPicked] = useState<Day | null>(null), date = page === "Today" ? (picked ?? today) : today, [opened, setAt] = useState<Day | null>(null), at = opened ?? today;
  const [sheet, setSheet] = useState<Sheet | null>(null), [message, setMessage] = useState<Message | null>(null), [held, setHeld] = useState(false), [just, setJust] = useState<string | null>(null), [hidden, setHidden] = useState(false), [small, setSmall] = useState(false);
  const [bell, setBell] = useState<{ title: string; text: string } | null>(null);
  const root = useRef<HTMLDivElement>(null), scroller = useRef<HTMLDivElement>(null);
  const tab: MoneyTab = page === "Money" ? ((spot.tab as MoneyTab) ?? "month") : "month", part: SettingsTab = page === "Settings" ? ((spot.tab as SettingsTab) ?? "look") : "look";
  useLayoutEffect(() => watchSize(() => setSmall(root.current!.clientWidth < 760), root.current), []);
  // The clock moves a minute a minute, so "in 1 h 50 min" is alive.
  useEffect(() => { const t = setInterval(() => setNow((n) => n + 30_000), 30_000); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (!message || message.gone || held || sheet) return;
    const t = setTimeout(() => setMessage({ ...message, gone: true }), message.undo ? 10_000 : 4000);
    return () => clearTimeout(t);
  }, [message, held, sheet]);
  useEffect(() => { if (!bell) return; const t = setTimeout(() => setBell(null), 6000); return () => clearTimeout(t); }, [bell]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key.toLowerCase() === "h" && !e.metaKey && !e.ctrlKey && !e.altKey && !(e.target as Element).closest?.("input:not([type=radio],[type=range]),textarea")) setHidden((on) => !on); };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  useLayoutEffect(() => { scroller.current!.scrollTop = 0; }, [page, spot.tab]);

  const { look } = p.profile, wanted = lightOf(look, minute), [turned, setTurned] = useState<Light>(wanted), light = page === "Sleep" ? "night" : turned;
  useLayoutEffect(() => { if (wanted !== turned) fadeTo(() => setTurned(wanted)); }, [wanted, turned]);

  const change = (changes: Change[]) => setP((was) => applyAll(was, changes));
  const toast = (text: string, undo?: () => void) => { setMessage({ text, undo }); setHeld(false); };
  const goTo = (to: PageName, tab?: Spot["tab"]) => { setPicked(null); setAt(null); setJust(null); moved({ page: to, tab }); };
  const show = (open: Open) => setSheet({ is: "round", open });
  const app: App = {
    p, today, minute, light, date, at, setAt, just, hidden, setHidden, page: page === "Work" ? "More" : page,
    setDate: (d) => { setPicked(d === today ? null : d < p.profile.startedOn ? p.profile.startedOn : d); setJust(null); },
    go: (to: AppPage) => goTo(to),
    change: (changes) => { setJust(null); change(typeof changes === "function" ? changes(p) : changes); },
    tick: (id, changes) => { setJust(id); change(changes); },
    toast: (text, undo) => toast(text, undo && (() => change(undo))),
    open: (form) => setSheet({ is: "form", ...form }), closeDay: () => setSheet({ is: "close" }), openWord: () => setSheet({ is: "word" }),
    lock: () => toast("Locking works in the real app."),
  };
  const set = (next: (s: Round2) => Partial<Round2>) => setS((was) => ({ ...was, ...next(was) }));
  const round = {
    s, set, goTo, page, tab, part, show, small,
    act: (says: string, next: (s: Round2) => Partial<Round2>, planner?: { now: Change[]; undo: Change[] }) => {
      const was = s;
      set(next);
      if (planner) change(planner.now);
      toast(says, () => { setS(was); if (planner) change(planner.undo); });
    },
    ring: (title: string, text: string) => setBell({ title, text }),
  };

  const view = { p, date, today, demo: true }, meta = SCENES[look.scene].meta, items = counts(dayOf2(p, s, date, today)), trip = { total: items.length, done: items.filter((x) => x.done).length, page: page === "Work" ? (small ? ("Today" as const) : ("Year" as const)) : page === "Money" && small ? ("Settings" as const) : page, day: date };
  const [title, sub] = page === "Today" ? todayWords(view, s, helloAt(minute), meta) : page === "Work" ? workWords(s, today, minute) : page === "Money" ? moneyPageWords(view, s, tab) : page === "Settings" ? settingsWords(part) : page === "Calendar" ? calendarWords(view, s) : page === "More" ? moreWords() : REST[page][1](view);
  const hello = <><h1>{title}</h1><p className="sub">{sub}</p></>;
  const Page: Page = page === "Today" ? TodayPage : page === "Work" ? WorkPage : page === "Money" ? MoneyPages : page === "Settings" ? SettingsPages : page === "Calendar" ? CalendarPage : page === "More" ? MorePage : REST[page][0];
  const links = (names: NavPage[]) => names.map((name) => {
    const here = name === page, on = here || (name === "More" && !names.some((x) => x === page));
    return <button key={name} type="button" className={on ? "on" : ""} aria-current={here ? "page" : on || undefined} onClick={() => app.go(name)}><NavIcon page={name} today={today} /><span>{name}</span></button>;
  });
  const toTop = (e: React.MouseEvent) => { if ((e.target as Element).closest("[aria-current=page]")) scroller.current!.scrollTo({ top: 0, behavior: smooth() }); };
  const kind = ADDS[page] ?? "todo", own: Open | null = page === "Work" ? { is: "add" } : page === "Money" && tab === "bills" ? { is: "bill" } : page === "Money" && tab === "budget" ? { is: "target" } : null;
  const label = own?.is === "bill" ? "Add a bill" : own?.is === "target" ? "Save for something" : page === "Money" ? "Add an amount" : (LABELS[page] ?? `Add ${kind === "todo" ? "to-do" : kind}`);
  const Own = { Money: MoneyAdd, Board: BoardAdd, "Last time": LastTimeAdd }[page as string];
  const add = () => (own ? show(own) : Own ? setSheet({ is: "own" }) : app.open({ kind, pre: page === "To-dos" ? { when: "inbox" } : { date: page === "Calendar" ? at : date } }));
  const plus = <button key="plus" type="button" className="plus" aria-label={label} aria-haspopup="dialog" onClick={add}><Icon name="plus" weight={2.6} /></button>;
  // Bills and Budget have no picture of their own on a phone, so there they look like any other page.
  const dressed = page === "Money" && small && (tab === "bills" || tab === "budget") ? "Bills" : page, close = () => setSheet(null), open = sheet?.is === "round" ? sheet.open : null;

  return (
    <AppContext value={app}><RoundContext value={round}>
      <div className="device">
        <div ref={root} className={`app ${hidden ? "hidep" : ""}`} {...dress(look, light)} data-page={dressed} data-tab={page === "Money" ? tab : page === "Settings" ? part : undefined}>
          <span className="sat" />
          <Picture look={look} light={light} trip={trip} words={`${light}${sub}${date}${dressed}`} />
          <nav className="rail" aria-label="Pages" onClick={toTop}><span className="logo"><Mark /><b>Hibi</b></span>{links(RAIL)}{plus}</nav>
          <div ref={scroller} className="scroll" tabIndex={-1}><Page key={page} hello={hello} /></div>
          <div className="dock">
            <div role="status">
              <div className={`toast ${message && !message.gone ? "on" : ""}`} onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)}>
                <span id="message">{message?.text}</span>
                {message?.undo && <button type="button" aria-describedby="message" onClick={() => { message.undo!(); toast("Undone"); scroller.current!.focus({ preventScroll: true }); }}>Undo</button>}
              </div>
            </div>
          </div>
          <nav className="tabbar" aria-label="Pages" onClick={toTop}>{links(TABS).toSpliced(2, 0, plus)}</nav>
          {bell && <div role="status"><button type="button" className="bell" onClick={() => setBell(null)}><Mark /><span><b>{bell.title}</b><span>{bell.text}</span></span><time>now</time></button></div>}
          {sheet?.is === "form" && <Composer kind={sheet.kind} id={sheet.id} pre={sheet.pre} onClose={close} />}
          {sheet?.is === "close" && <CloseDay onClose={close} />}
          {sheet?.is === "word" && <WordSheet onClose={close} />}
          {sheet?.is === "own" && Own && <Own onClose={close} />}
          {open?.is === "interview" && <InterviewSheet id={open.id!} onClose={close} />}
          {open?.is === "invite" && <InviteSheet id={open.id!} onClose={close} />}
          {open?.is === "add" && <WorkAdd onClose={close} />}
          {open?.is === "win" && <WorkAdd id={open.id} onClose={close} />}
          {open?.is === "bill" && <BillForm id={open.id} name={open.name} onClose={close} />}
          {open?.is === "limit" && <LimitForm id={open.id} onClose={close} />}
          {open?.is === "target" && <TargetForm id={open.id} onClose={close} />}
          {open?.is === "put" && <PutForm id={open.id} onClose={close} />}
        </div>
      </div>
    </RoundContext></AppContext>
  );
}
