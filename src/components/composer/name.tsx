import { useRef } from "react";

import type { Said } from "./read";

/** A long name gets smaller, so all of it stays in view. */
const fit = (name: string) => ({ "--fit": name.length > 68 ? 0.64 : name.length > 34 ? 0.8 : 1 }) as React.CSSProperties;

type Props = {
  ref: React.RefObject<HTMLTextAreaElement | null>; text: string; ask: string; says: string; priv: boolean;
  /** Changing something that is there already. New things start in their name. */
  old: boolean;
  words: Said[]; type: (text: string) => void; keep: (words: Said) => void;
};
/** The name. Words that count lie on a soft mark, drawn under the field in the same letters. A tap on it, or Backspace right after it, makes them plain words again. */
export function Name({ ref, text, ask, says, priv, old, words, type, keep }: Props) {
  const wasIn = useRef(false), pieces: React.ReactNode[] = [];
  let at = 0;
  for (const w of words) { pieces.push(text.slice(at, w.from), <mark key={w.from} data-from={w.from}>{text.slice(w.from, w.to)}</mark>); at = w.to; }
  const markAt = (x: number, y: number) => { const mark = document.elementsFromPoint(x, y).find((el) => el.matches(".c-name mark")); return words.find((w) => mark?.getAttribute("data-from") === String(w.from)); };
  return (
    <div className="c-name" style={fit(text)}>
      <p aria-hidden>{pieces}{text.slice(at) || (!at && ask)}{" "}</p>
      <textarea ref={ref} rows={1} className={priv ? "priv" : ""} data-first={old ? undefined : ""} aria-label="Name" aria-describedby={old ? undefined : "c-understood"} autoComplete="off" spellCheck={false} maxLength={200} enterKeyHint="done" value={text} placeholder={ask} onChange={(e) => type(e.target.value.replace(/\n/g, " "))}
        // The first tap only brings the keyboard.
        onMouseDown={(e) => { wasIn.current = document.activeElement === e.currentTarget; }}
        onClick={(e) => { const { selectionStart, selectionEnd } = e.currentTarget, w = wasIn.current && selectionStart === selectionEnd && markAt(e.clientX, e.clientY); if (w) keep(w); }}
        onKeyDown={(e) => {
          const { selectionStart: from, selectionEnd: to } = e.currentTarget, w = e.key === "Backspace" && from === to && words.find((x) => x.to === from);
          if (w) { e.preventDefault(); keep(w); }
          if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); }
        }} />
      <span id="c-understood" className="sr" role="status">{words.length > 0 && `${says}. Backspace keeps the words.`}</span>
    </div>
  );
}
