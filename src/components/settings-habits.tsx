"use client";

import { useEffect, useRef, useState } from "react";

import { isSecond, leaveRow, noRepeat } from "@/lib/dom";
import { amountText, habitsOnToday, isPrivate, patternText } from "@/lib/planner/rules";
import type { Habit } from "@/lib/planner/types";

import { sayOf, spoken, useApp } from "./app-context";
import { Nothing, Priv } from "./bits";
import { restoreOf } from "./composer-draft";
import { Icon, Tile } from "./icon";

/** A row in someone's hand: `y` px away from its place, over the place `to`. The rows it passes make room, `size` px each. */
type Held = { from: number; to: number; y: number; size: number };
/** Held this close to the top or bottom, a row makes the page scroll. */
const EDGE = 120;

/** What the list scrolls in. That is another box in every layout. */
function scrollerOf(e: Element): Element {
  const up = e.parentElement;
  return !up || (up.scrollHeight > up.clientHeight && /auto|scroll/.test(getComputedStyle(up).overflowY)) ? (up ?? e) : scrollerOf(up);
}

export function HabitSettings() {
  const app = useApp(), { p, change, open, toast } = app, list = useRef<HTMLUListElement>(null);
  const [held, setHeld] = useState<Held | null>(null), [put, setPut] = useState<{ id: string; y: number } | null>(null), [said, setSaid] = useState("");
  const { habits } = p, ids = habits.map((h) => h.id), shown = habitsOnToday(p).map((h) => h.id);
  useEffect(() => { if (put) list.current?.querySelector(".put")?.scrollIntoView({ block: "nearest" }); }, [put]);

  const rows = () => [...list.current!.children] as HTMLElement[];
  /** A deleted habit keeps its place in this list, for when it comes back. */
  const show = (h: Habit, on: boolean) => change([{ do: "shown", habits: [...(p.profile.shown ?? shown).filter((id) => id !== h.id), ...(on ? [h.id] : [])] }]);
  /** How far apart two places are. A row going down ends where the other one ended. */
  const way = (from: number, to: number) => { const a = rows()[from], b = rows()[to]; return b.offsetTop - a.offsetTop + (to > from ? b.offsetHeight - a.offsetHeight : 0); };
  /** Puts a habit in another place, coming from `y` px away from where it was. */
  const move = (from: number, to: number, y = 0) => {
    const { id, name, goalId } = habits[from];
    setHeld(null);
    setPut({ id, y: y - way(from, to) });
    if (to === from) return;
    // Until someone chooses, the first three are on the card. A new order must not change which.
    change([{ do: "order", habits: ids.toSpliced(from, 1).toSpliced(to, 0, id) }, { do: "shown", habits: shown }]);
    setSaid(`${spoken(app, name, isPrivate(p, goalId))} is now ${to + 1} of ${ids.length}.`);
  };
  const grab = (e: React.PointerEvent<HTMLElement>, from: number) => {
    if (e.button || held) return;
    const grip: HTMLElement = e.currentTarget, box = scrollerOf(grip), first = e.clientY, start = first + box.scrollTop, up = way(from, 0), down = way(from, ids.length - 1);
    const mids = rows().map((r) => r.offsetTop + r.offsetHeight / 2), done = new AbortController(), { signal } = done;
    const size = rows()[from].offsetHeight;
    let at = first, now: Held = { from, to: from, y: 0, size };
    const follow = () => {
      if (signal.aborted || !grip.isConnected) return;
      const { top, bottom } = box.getBoundingClientRect(), past = Math.min(0, at - top - EDGE) + Math.max(0, at - bottom + EDGE);
      if (past * (at - first) > 0) box.scrollTop += past / 9;
      const y = Math.min(Math.max(at + box.scrollTop - start, up), down);
      // A row makes room as soon as half of it is covered.
      if (y !== now.y) setHeld((now = { from, size, y, to: mids.filter((mid, i) => i !== from && mid < mids[from] + y + (i > from ? size : -size) / 2).length }));
      requestAnimationFrame(follow);
    };
    grip.setPointerCapture(e.pointerId);
    grip.addEventListener("pointermove", (m) => { at = m.clientY; }, { signal });
    grip.addEventListener("pointerup", () => { done.abort(); move(from, now.to, now.y); }, { signal });
    grip.addEventListener("pointercancel", () => { done.abort(); move(from, from, now.y); }, { signal });
    addEventListener("keydown", (k) => { if (k.key === "Escape") { done.abort(); move(from, from, now.y); } }, { signal });
    setHeld(now);
    follow();
  };
  const nudge = (e: React.KeyboardEvent, from: number) => {
    const by = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!by) return;
    e.preventDefault();
    if (habits[from + by]) move(from, from + by);
  };
  const remove = (h: Habit, button: HTMLElement) => {
    if (!leaveRow(button)) list.current!.parentElement!.querySelector<HTMLElement>(".newh")?.focus();
    change([{ do: "remove", kind: "habit", id: h.id }]);
    toast(sayOf(app, "Deleted", h.name, isPrivate(p, h.goalId)), restoreOf(p, { kind: "habit", row: h }));
  };
  const shift = (i: number) => (!held ? 0 : i === held.from ? held.y : i > held.from && i <= held.to ? -held.size : i < held.from && i >= held.to ? held.size : 0);

  return (
    <section className="glass habs">
      <div className="hd"><h2>Habits</h2>{habits.length > 0 && <span className="when" aria-hidden>On the Habits card</span>}</div>
      {habits.length ? <p>Each habit is on Today’s list on its days. The switch also puts it on the Habits card. Pick one to change it.</p> : <Nothing text="No habits yet. Start with something small." />}
      <ul ref={list} className={`order ${held ? "moving" : ""}`}>
        {habits.map((h, i) => {
          const on = shown.includes(h.id), amount = amountText(h);
          return (
            <li key={h.id} className={held?.from === i ? "held" : put?.id === h.id ? "put" : ""} style={held ? { translate: `0 ${shift(i)}px` } : put?.id === h.id ? ({ "--y": `${put.y}px` } as React.CSSProperties) : undefined}>
              <button type="button" className="grip" aria-label={`Move ${spoken(app, h.name, isPrivate(p, h.goalId))}`} aria-describedby="how-to-move" onPointerDown={(e) => grab(e, i)} onKeyDown={(e) => nudge(e, i)}><Icon name="grip-vertical" /></button>
              <button type="button" className="pick" onClick={() => open({ kind: "habit", id: h.id })}><Tile x={h} size="sm" /><span className="txt"><i className="sr">Change </i><Priv on={isPrivate(p, h.goalId)}>{h.name}</Priv><span>{patternText(h)}{amount && `, ${amount}`}</span></span></button>
              <button type="button" role="switch" aria-checked={on} aria-label={`${spoken(app, h.name, isPrivate(p, h.goalId))} on the Habits card`} onClick={() => show(h, !on)}><i className="sw" /></button>
              <button type="button" className="ed" aria-label={`Delete ${spoken(app, h.name, isPrivate(p, h.goalId))}`} onKeyDown={noRepeat} onClick={(e) => { if (!isSecond(e)) remove(h, e.currentTarget); }}><Icon name="trash-2" /></button>
            </li>
          );
        })}
      </ul>
      <button type="button" className="newh" onClick={() => open({ kind: "habit" })}><span className="tile sm"><Icon name="plus" weight={2.6} /></span><b>New habit</b></button>
      <p id="how-to-move" hidden>Drag it, or press the arrow keys up and down.</p>
      <p className="sr" role="status">{said}</p>
    </section>
  );
}
