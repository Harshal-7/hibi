import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

import type { Change } from "@/lib/planner/types";

import { Icon, type IconName } from "./icon";

/** `gone` keeps the words while the message fades. `walk`: a walk came to a new place. `n` tells two of the same words apart. */
export type Message = { text: string; undo?: Change[]; gone?: boolean; walk?: boolean; n: number };

/** What it looks like comes from its words, so whoever sends one only has to write them. */
function lookOf(text: string, walk?: boolean): [tone: string, icon: IconName] {
  if (/couldn’t|can’t|^Not (?!done)|isn’t/.test(text)) return ["t-bad", "x"];
  if (/^Deleted/.test(text)) return ["t-off", "trash-2"];
  if (/^Undone/.test(text)) return ["t-off", "rotate-ccw"];
  return walk ? ["t-ok", "footprints"] : /^Locking/.test(text) ? ["t-off", "lock"] : ["t-ok", "check"];
}

/** What just happened, with a way back. It always comes to the same place, above everything, and can be sent away. */
export function Toast({ message, wait, undo, close }: { message: Message | null; /** A sheet is open over it. */ wait: boolean; undo: () => void; close: () => void }) {
  const [held, setHeld] = useState(false), on = !!message && !message.gone, stops = held || wait, left = useRef(0);
  const [tone, icon] = lookOf(message?.text ?? "", message?.walk), life = message?.undo ? 8000 : 4000;
  // The part before the colon says what was done, the rest to which.
  const [, did, what] = message?.text.match(/^([^:]{3,40}): (.+)$/) ?? [];
  useLayoutEffect(() => { left.current = life; }, [message?.n, life]);
  // It goes when its time is over. While someone points at it, the time stands still.
  useEffect(() => {
    if (!on || stops) return;
    const from = Date.now(), t = setTimeout(close, left.current);
    return () => { clearTimeout(t); left.current = Math.max(1500, left.current - (Date.now() - from)); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, stops, message?.n]);
  return (
    <div className={`toast ${tone} ${on ? "on" : ""}`} data-held={stops || undefined} onPointerEnter={(e) => { if (e.pointerType === "mouse") setHeld(true); }} onPointerLeave={() => setHeld(false)} onFocus={(e) => setHeld(e.target.matches(":focus-visible"))} onBlur={() => setHeld(false)}>
      <i className="t-mark"><Icon name={icon} weight={2.8} /></i>
      <span id="message">{what ? <>{did}: <b>{what}</b></> : message?.text}</span>
      {message?.undo && <button type="button" className="undo" aria-describedby="message" aria-keyshortcuts="Control+Z Meta+Z" onClick={() => { setHeld(false); undo(); }}><Icon name="rotate-ccw" weight={2.6} />Undo</button>}
      <button type="button" className="t-close" aria-label="Close the message" onClick={() => { setHeld(false); close(); }}><Icon name="x" weight={2.4} /></button>
      {message?.undo && <i key={message.n} className="t-time" style={{ "--life": `${life}ms` } as CSSProperties} />}
    </div>
  );
}
