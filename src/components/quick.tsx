"use client";

import { useId, useRef, useState } from "react";

import { newId, useApp } from "./app-context";
import { lowerFirst } from "./bits";
import { changesOf, draftOf, partsOf } from "./composer-draft";
import { read } from "./composer/read";
import { wentTo } from "./composer/tools";
import { Icon } from "./icon";

/** Adds a to-do: "Call bank tomorrow 4pm", understood the way the form does. */
export function Quick() {
  const app = useApp(), { p, today } = app, input = useRef<HTMLInputElement>(null), [text, setText] = useState("");
  // Without a day it is for the day you are looking at; from the To-dos page it goes to the inbox to sort later.
  const { name: title, words, d } = read(text, { d: draftOf("todo", today, null, app.page === "Today" ? { date: app.date } : { when: "inbox" }), today });
  const add = () => {
    const row = newId(), changes = changesOf({ ...d, title }, p, today, null, row);
    if ("error" in changes) return input.current?.focus();
    app.change(changes);
    app.toast(`${wentTo(d, changes, app, row)}: ${title}`);
    setText("");
    input.current?.focus();
  };
  const hint = words.length > 0 && partsOf(d, today).map(({ text }, i) => (i ? lowerFirst(text) : text)).join(", ") + (title ? "" : ". What is it?");
  return <AddLine field={input} label="Add something" example="Call bank tomorrow 4pm" text={text} setText={setText} hint={hint} ready={!!title} add={add} />;
}

type LineProps = {
  field: React.RefObject<HTMLInputElement | null>; label: string; example: string;
  text: string; setText: (text: string) => void;
  /** What the words will become, while someone types. */
  hint: React.ReactNode;
  ready: boolean; add: () => void;
  /** A question that comes up over the line, and what Escape does then. */
  children?: React.ReactNode; escape?: () => void;
};
/** One line that ends a list on a laptop: type, Enter, and it is there. A phone has plus. */
export function AddLine({ field, label, example, text, setText, hint, ready, add, children, escape }: LineProps) {
  const id = useId();
  return (
    <form className="quick" onSubmit={(e) => { e.preventDefault(); add(); }} onKeyDown={(e) => { if (e.key === "Escape") escape?.(); }}>
      {children}
      <label htmlFor={id}><Icon name="plus" weight={2.6} /><span className="sr">{label}</span></label>
      <span>
        <input id={id} ref={field} value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" maxLength={200} placeholder={example} enterKeyHint="done" />
        <output>{hint}</output>
      </span>
      {ready && <button type="submit" className="go">Add</button>}
    </form>
  );
}
