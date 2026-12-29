"use client";

import { useId, useRef, useState } from "react";

import { clock, nearDay } from "@/lib/day";
import { parseLine } from "@/lib/planner/parse";

import { newId, useApp } from "./app-context";
import { Icon } from "./icon";

/** One line to add a to-do: "Call bank tomorrow 4pm". */
export function Quick({ floating = false, onDone, focusRef }: { floating?: boolean; onDone?: () => void; focusRef?: React.RefObject<HTMLInputElement | null> }) {
  const app = useApp(), id = useId(), own = useRef<HTMLInputElement>(null), input = focusRef ?? own, [text, setText] = useState("");
  const typed = parseLine(text, app.today);
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typed.title) return input.current?.focus();
    // Without a day it is for the day you are looking at; from the To-dos page it goes to the inbox to sort later.
    const date = typed.date ?? (app.page === "Today" ? app.date : typed.min == null ? null : app.today);
    app.change([{ do: "todo", row: { id: newId(), title: typed.title, tile: "slate", icon: "square-check-big", date, list: "inbox", min: date ? typed.min : null, repeat: "", anchor: null, main: false, movedFrom: null, goalId: null, doneOn: null, nextId: null } }]);
    const near = date && nearDay(date, app.today);
    app.toast(near ? `Saved for ${/^(Today|Tomorrow|Yesterday)$/.test(near) ? near.toLowerCase() : near}${typed.min != null ? `, ${clock(typed.min)}` : ""}: ${typed.title}` : `In your inbox: ${typed.title}`);
    setText("");
    onDone?.();
  };
  const hint = typed.title && (typed.date || typed.min != null) ? [typed.date ? nearDay(typed.date, app.today) : nearDay(app.page === "Today" ? app.date : app.today, app.today), typed.min != null && clock(typed.min)].filter(Boolean).join(", ") : "";
  return (
    <form className={`quick ${floating ? "float" : ""}`} onSubmit={add}>
      <label className="sr" htmlFor={id}>Add something</label>
      <Icon name="plus" weight={2.6} />
      <input id={id} ref={input} value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" maxLength={200} placeholder="Call bank tomorrow 4pm" enterKeyHint="done" />
      <output>{hint}</output>
      <button type="submit">Add</button>
    </form>
  );
}
