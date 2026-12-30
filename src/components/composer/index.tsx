"use client";

import { useEffect, useEffectEvent, useId, useRef, useState } from "react";

import { focusEnd } from "@/lib/dom";
import { isPrivate } from "@/lib/planner/rules";

import { newId, sayOf, useApp } from "../app-context";
import { changesOf, draftOf, findRow, LOOKS, partsOf, restoreOf, toneOf, type Draft, type FormKind, type Prefill } from "../composer-draft";
import { Icon } from "../icon";
import { NavIcon, type NavPage } from "../nav-icons";
import { Veil } from "../sheet";
import { Card } from "./card";
import { ByTray, DayTray } from "./days";
import { Face, named } from "./parts";
import { read, setBy, slotsOf, withoutWords, type Said, type Slot } from "./read";
import { steer } from "./steer";
import { isOff, SWITCHES, TRAYS, wentTo, type TrayName } from "./tools";
import { CountTray, GoalTray, LookTray, OftenTray, RepeatTray, StepsTray, TimeTray } from "./trays";

/** Each kind has the icon of its page. */
const KINDS: [FormKind, NavPage][] = [["todo", "To-dos"], ["event", "Calendar"], ["habit", "Habits"], ["goal", "Goals"]];

/** What was typed for a new thing when its form was put away with a tap outside or Escape. It is there again the next time, that day. */
let left: { kind: FormKind; today: string; own: Draft; hand: Slot[]; plain: string[] } | null = null;

/** Adds or changes anything. You change the thing itself: it is a card, its parts lie below, and one small tray is open at a time. */
export function Composer({ kind, id, pre, onClose }: { kind: FormKind; id?: string; pre?: Prefill; onClose: () => void }) {
  const app = useApp(), { p, today } = app, trayId = useId(), name = useRef<HTMLTextAreaElement>(null);
  const [old] = useState(() => (id ? findRow(p, kind, id) : null)), [back] = useState(() => (!old && !pre?.title && left?.kind === kind && left.today === today ? left : null));
  const [own, setOwn] = useState<Draft>(() => back?.own ?? draftOf(kind, today, old, pre)), [hand, setHand] = useState<Slot[]>(back?.hand ?? []), [plain, setPlain] = useState<string[]>(back?.plain ?? []), [typing, setTyping] = useState(false);
  const [tray, setTray] = useState<TrayName>(own.kind === "event" && own.repeat === "week" ? "repeat" : TRAYS[kind][0][0]), [error, setError] = useState(""), [tapped, setTapped] = useState(false);

  // What the name says counts by itself while something is new: "Call bank tomorrow 4pm".
  const understand = (typing: boolean) => (old ? { name: own.title, words: [], d: own } : read(own.title, { d: own, today, hand, plain, typing }));
  const { d, words } = understand(typing);
  useEffect(() => {
    if (!typing) return;
    const wait = setTimeout(() => setTyping(false), 600);
    return () => clearTimeout(wait);
  }, [typing, own.title]);
  const type = (title: string) => { setOwn({ ...own, title }); setPlain(plain.filter((x) => title.includes(x))); setTyping(true); setError(""); };
  const keep = (w: Said) => setPlain([...plain, own.title.slice(w.from, w.to)]);
  /** Something set by hand. Words that said it leave the name, and what else they said stays. */
  const set = (x: Partial<Draft>) => {
    const gone = words.filter((w) => slotsOf(w.set).some((s) => slotsOf(x).includes(s))), said = setBy(gone);
    setOwn((was) => ({ ...was, ...said, ...x, title: gone.length ? withoutWords(was.title, gone) : was.title }));
    setHand([...new Set([...hand, ...slotsOf({ ...said, ...x })])]);
    setError("");
  };

  /** Something that comes every week already has its days in Repeat. Another first day would wipe the weeks that were. */
  const weekly = old?.kind === "event" && old.row.repeat === "week" && d.repeat === "week";
  const trays = TRAYS[d.kind].filter(([t]) => t !== "goal" || p.goals.length > 0), extra = SWITCHES[d.kind], goal = isOff(d, "goal") ? undefined : p.goals.find((g) => g.id === d.goalId);
  const show = (t: TrayName) => setTray(t === tray && t === "look" ? trays[0][0] : t);
  const switchKind = (k: FormKind) => { setOwn({ ...own, kind: k }); setError(""); if (!TRAYS[k].some(([t]) => t === tray)) setTray(TRAYS[k][0][0]); };

  // Changing something on a phone shouldn't throw the keyboard up. With a mouse, start in the name.
  const startInName = useEffectEvent(() => { if (old && !(app.hidden && (own.priv || isPrivate(p, own.goalId))) && matchMedia("(pointer:fine)").matches) focusEnd(name.current); });
  useEffect(() => startInName(), []);

  const finish = () => { if (!old) left = null; onClose(); };
  const putAway = () => { if (!old) left = own.title.trim() || own.steps.some((s) => s.t.trim()) ? { kind, today, own, hand, plain } : null; onClose(); };
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const now = understand(false), done = { ...now.d, title: now.name }, id = newId(), changes = changesOf(done, p, today, old, id);
    if ("error" in changes) {
      setError(changes.error);
      if (done.title.trim()) setTray(d.kind === "habit" ? "often" : "repeat"); else name.current?.focus();
      return;
    }
    app.change(changes);
    app.toast(old ? "Saved" : sayOf(app, wentTo(done, changes, app, id), done.title, done.priv || isPrivate(p, done.goalId)));
    finish();
  };
  const remove = () => {
    if (!old) return;
    const undo = restoreOf(p, old);
    app.change([{ do: "remove", kind: old.kind, id: old.row.id }]);
    app.toast(sayOf(app, "Deleted", own.title, own.priv || isPrivate(p, own.goalId)), undo);
    onClose();
  };

  const word = LOOKS[d.kind].name.toLowerCase(), line = partsOf(d, today), at = trays.findIndex(([t]) => t === tray), props = { d, set };
  return (
    <Veil onClose={putAway}>
      <form className={`cmp ${toneOf(d)}`} role="dialog" aria-modal aria-label={`${old ? "Change" : "Add"} ${word}`} tabIndex={-1} noValidate onSubmit={save}
        onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); e.currentTarget.requestSubmit(); } else if (!e.defaultPrevented) steer(e); }}
        /* A tap on a button leaves you in the name: the keyboard stays, and Enter still adds. */
        onMouseDown={(e) => { if ((e.target as Element).closest("button")) e.preventDefault(); }}>
        <Card d={d} line={line} goal={goal} tray={tray} show={show} name={name} old={!!old} error={error} words={words} type={type} keep={keep} />
        <div className="c-tools">
          <div className="c-parts">
            <div role="tablist" aria-label={`Parts of the ${word}`}>
              {trays.map(([t, label], i) => (
                <button key={t} type="button" role="tab" aria-label={[label, line.find((x) => x.part === t)?.text ?? (t === "goal" && goal?.name)].filter(Boolean).join(", ")} aria-selected={t === tray} aria-controls={trayId} tabIndex={t === tray || (at < 0 && !i) ? 0 : -1} disabled={isOff(d, t) || (t === "day" && weekly)} onClick={(e) => { setTray(t); setTapped(e.detail > 0); }}>
                  <i><Face tray={t} d={d} goal={goal} /></i><span>{label}</span>
                </button>
              ))}
            </div>
            {extra && (
              <button type="button" title={extra.says} aria-pressed={d[extra.key]} disabled={extra.key === "main" && isOff(d, "main")} onClick={() => { set({ [extra.key]: !d[extra.key] }); if (extra.key === "birthday") setTray("day"); }}>
                <i><Icon name={extra.icon} fill={extra.key === "main" && d.main ? "currentColor" : "none"} /></i><span>{extra.name}</span>
              </button>
            )}
          </div>
          <div id={trayId} role="tabpanel" aria-label={tray === "look" ? "Icon and colour" : trays[at]?.[1]} className="c-tray" data-tray={tray} style={{ "--at": at, "--n": trays.length + (extra ? 1 : 0) } as React.CSSProperties}
            // A month opens its days and is gone itself. The keyboard goes on in what took its place.
            onClick={(e) => { const box = e.currentTarget; if (!e.detail) setTimeout(() => { if (document.activeElement === document.body) (box.querySelector<HTMLElement>("[aria-pressed=true]") ?? box.querySelector("button"))?.focus(); }); }}>
            <div key={`${d.kind}${tray}${d.birthday}`}>
              {tray === "look" && <LookTray {...props} />}
              {tray === "day" && <DayTray {...props} today={today} p={p} />}
              {tray === "by" && <ByTray {...props} today={today} />}
              {tray === "time" && <TimeTray {...props} p={p} />}
              {tray === "repeat" && <RepeatTray {...props} />}
              {tray === "goal" && <GoalTray {...props} p={p} />}
              {tray === "often" && <OftenTray {...props} />}
              {tray === "count" && <CountTray {...props} />}
              {tray === "steps" && <StepsTray {...props} write={tapped} />}
            </div>
          </div>
          <footer className="c-foot">
            {old ? <button type="button" className="c-del" onClick={remove}><Icon name="trash-2" />Delete</button>
              : <div className="c-kinds" role="group" aria-label="What to add">{KINDS.map(([k, page]) => <button key={k} type="button" className={d.kind === k ? "on" : ""} aria-pressed={d.kind === k} onClick={() => switchKind(k)}><NavIcon page={page} today={today} /><span>{LOOKS[k].name}</span></button>)}</div>}
            <button type="submit" className="c-go go">{old ? "Save" : `Add ${word}`}</button>
          </footer>
        </div>
        <button type="button" className="c-x" {...named("Close")} onClick={finish}><Icon name="x" /></button>
      </form>
    </Veil>
  );
}
