"use client";

import { useEffect, useId, useRef, useState } from "react";

import { many } from "@/lib/day";
import { focusEnd } from "@/lib/dom";
import { DRAWINGS, goalOf, hang, highOf, nameOf, roomFor, SCREENS, settle, WIDE, type Box, type Drawing, type Point } from "@/lib/planner/board";
import { isPrivate } from "@/lib/planner/rules";
import type { Pin, Tone } from "@/lib/planner/types";

import { newId, sayOf, spoken, useApp } from "./app-context";
import { Art } from "./board-drawings";
import { addPhoto } from "./board-photos";
import { Paper } from "./board-wall";
import { named } from "./composer/parts";
import { Goals, Tones } from "./composer/trays";
import { Icon } from "./icon";
import { Veil } from "./sheet";

/** The part of the board that is on the screen. An empty one isn't drawn: then it is what a first picture would see. */
function seenNow(): Box {
  const view = document.querySelector<HTMLElement>(".b-view"), board = view?.querySelector<HTMLElement>(".b-board"), v = view?.getBoundingClientRect(), b = board?.getBoundingClientRect();
  if (!v || !b) return { x: 0, y: 0, w: WIDE, h: 620 };
  const near = v.width < 760 ? SCREENS : 1, u = (b.width || v.width * near) / WIDE;
  return b.width ? { x: (v.left - b.left) / u, y: (v.top - b.top) / u, w: v.width / u, h: v.height / u } : { x: 0, y: 0, w: v.width / u, h: v.height / u };
}

/** New things get tape of another colour each time. */
const TAPES: Tone[] = ["orange", "teal", "pink", "blue", "violet", "red"];
type New = Pick<Pin, "kind" | "picture" | "text"> & Partial<Pick<Pin, "tile" | "goalId">>;
/** Something new as it hangs: where it was dropped, or in a free place. */
function hung(x: New, pins: Pin[], spot?: Point): Pin {
  const id = newId(), row: Pin = { tile: TAPES[pins.length % TAPES.length], goalId: null, ...x, id, ...hang(x, id), x: 0, y: 0, sort: Math.max(-1, ...pins.map((p) => p.sort)) + 1 };
  return spot ? settle({ ...row, x: spot.x - row.size / 2, y: spot.y - (row.size * highOf(row)) / 2 }) : { ...row, ...roomFor(pins, row, seenNow(), id) };
}

/** Hangs drawings, notes and photos, or takes one off, and says so. */
export function useWall() {
  const app = useApp(), { p, change, toast } = app;
  /** Until the first one has a goal, it says how that is done. */
  const tell = (n: number, word: string) => toast(`${n > 1 ? `${many(n, word)} pinned.` : "Pinned."}${p.pins.some((x) => x.goalId) ? "" : ` Tap ${n > 1 ? "one" : "it"} to say what it’s for.`}`);
  const pin = (xs: New[]) => {
    const pins = [...p.pins];
    for (const x of xs) pins.push(hung(x, pins));
    change(pins.slice(p.pins.length).map((row) => ({ do: "pin", row })));
    tell(xs.length, "thing");
  };
  const photos = async (files: File[], spot?: Point) => {
    let n = 0;
    // One after the other: each hangs as soon as it is small enough to send.
    for (const file of files) {
      const picture = await addPhoto(file);
      if (!picture) continue;
      const at = n++ ? undefined : spot;
      change(({ pins }) => [{ do: "pin", row: hung({ kind: "photo", picture, text: "" }, pins, at) }]);
    }
    const bad = files.length - n;
    if (!bad) tell(n, "photo");
    else toast(files.length === 1 ? "Hibi can’t read that file. A photo as JPEG, PNG or WebP works." : `${bad} of ${files.length} files can’t be read. Photos as JPEG, PNG or WebP work.`);
  };
  const remove = (row: Pin) => {
    change([{ do: "remove", kind: "pin", id: row.id }]);
    toast(nameOf(row) ? sayOf(app, "Deleted", nameOf(row), !!goalOf(p, row)?.priv) : "Deleted", [{ do: "pin", row }]);
  };
  return { pin, photos, remove };
}

/** The two things you bring yourself. */
export function Ways({ onFiles, onWords }: { onFiles: (files: File[]) => void; onWords: () => void }) {
  const file = useRef<HTMLInputElement>(null);
  return (
    <div className="b-ways">
      <button type="button" onClick={() => file.current!.click()}><Icon name="image-plus" /><span><b>Photos</b>One or more</span></button>
      <button type="button" onClick={onWords}><Icon name="type" /><span><b>Words</b>On paper</span></button>
      <input ref={file} type="file" accept="image/*" multiple hidden onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; if (files.length) onFiles(files); }} />
    </div>
  );
}
/** Hibi's own drawings to choose from, as many as you like. */
export function Picks({ chosen, set }: { chosen: Drawing[]; set: (chosen: Drawing[]) => void }) {
  return (
    <div className="b-picks" role="group" aria-label="Hibi’s drawings">
      {(Object.keys(DRAWINGS) as Drawing[]).map((name) => {
        const { w, h, name: says } = DRAWINGS[name], on = chosen.includes(name);
        // About as much paper each, so a tall one isn't larger than a wide one.
        return <button key={name} type="button" aria-pressed={on} {...named(says)} onClick={() => set(on ? chosen.filter((x) => x !== name) : [...chosen, name])}><span className="b-pick" style={{ width: `${Math.min(100, 89 * Math.sqrt(w / h))}%` }}><Art name={name} /></span><i className="ok"><Icon name="check" weight={3.6} /></i></button>;
      })}
    </div>
  );
}
export const drawings = (chosen: Drawing[]): New[] => chosen.map((picture) => ({ kind: "drawing", picture, text: "" }));

/** What plus opens on the board. */
export function BoardAdd({ onClose }: { onClose: () => void }) {
  const wall = useWall(), id = useId(), [chosen, setChosen] = useState<Drawing[]>([]), [words, setWords] = useState(false);
  return (
    <Veil onClose={onClose}>
      {words ? <PaperForm onClose={onClose} /> : <form className="sheet b-add" role="dialog" aria-modal aria-labelledby={id} tabIndex={-1} onSubmit={(e) => { e.preventDefault(); wall.pin(drawings(chosen)); onClose(); }}>
        <div className="s-body">
          <header><h2 id={id}>Add to the board</h2></header>
          <Ways onFiles={(files) => { void wall.photos(files); onClose(); }} onWords={() => setWords(true)} />
          <h3>Or a drawing</h3>
          <Picks chosen={chosen} set={setChosen} />
        </div>
        <div className="s-act"><button type="button" className="ghost" onClick={onClose}>Cancel</button><button type="submit" className="go" disabled={!chosen.length}>{chosen.length > 1 ? `Pin ${chosen.length}` : "Pin it"}</button></div>
      </form>}
    </Veil>
  );
}

type FormProps = { pin?: Pin; onClose: () => void };
export const PinForm = (props: FormProps) => <Veil onClose={props.onClose}><PaperForm {...props} /></Veil>;
/** Writes a note, or changes what is on the board already. You write on the paper itself. */
function PaperForm({ pin, onClose }: FormProps) {
  const app = useApp(), { p, change, toast } = app, wall = useWall(), field = useRef<HTMLTextAreaElement>(null);
  const [d, setD] = useState<Omit<Pin, "x" | "y" | "size" | "turn" | "sort">>(() => pin ?? { id: "", kind: "note", picture: null, text: "", tile: "orange", goalId: null }), [error, setError] = useState("");
  const note = d.kind === "note", ask = note ? "A few words" : "Words under it", priv = !!pin && isPrivate(p, d.goalId);
  const save = () => {
    const text = d.text.trim(), now = p.pins.find((x) => x.id === pin?.id);
    if (note && !text) { setError("Write a few words first."); field.current?.focus(); return; }
    if (!pin) wall.pin([{ kind: d.kind, picture: d.picture, text, tile: d.tile, goalId: d.goalId }]);
    else if (now) { change([{ do: "pin", row: { ...now, text, tile: d.tile, goalId: d.goalId } }]); toast("Saved"); }
    onClose();
  };
  // Inside the tap that asked for it, or a phone keeps its keyboard down.
  useEffect(() => { if (!pin) focusEnd(field.current); }, [pin]);
  return (
    <form className={`cmp thing b-form ${d.tile}`} role="dialog" aria-modal aria-label={pin ? `Change ${spoken(app, nameOf(pin) || "photo", priv)}` : "Add words"} tabIndex={-1} noValidate onSubmit={(e) => { e.preventDefault(); save(); }}
      /* A tap on a button leaves you in the words, as in the add form. */
      onMouseDown={(e) => { if ((e.target as Element).closest("button")) e.preventDefault(); }}>
      <section className="c-card b-room" onClick={(e) => { if (!(e.target as Element).closest("textarea")) field.current?.focus(); }}>
        <div className={note ? "b-one" : "b-one b-print"}>
          <Paper pin={{ ...d, text: d.text || ask }} priv={priv} words={
            <span className="b-field">
              <i aria-hidden>{d.text || ask}{" "}</i>
              <textarea ref={field} rows={1} className={priv ? "priv" : ""} aria-label={ask} autoComplete="off" maxLength={note ? 160 : 80} enterKeyHint="done" value={d.text} placeholder={ask} onChange={(e) => { setD({ ...d, text: e.target.value.replace(/\n/g, " ") }); setError(""); }}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); save(); } }} />
            </span>
          } />
        </div>
        <p className="c-error" role="alert">{error}</p>
      </section>
      <div className="c-tools">
        <div className="c-tray"><div>
          <Tones tile={d.tile} set={(tile) => setD({ ...d, tile })} />
          {p.goals.length > 0 && <><h3>What is it for?</h3><Goals p={p} now={d.goalId} pick={(goalId) => setD({ ...d, goalId })} /></>}
        </div></div>
        <footer className="c-foot">
          {pin && <button type="button" className="c-del" onClick={() => { wall.remove(pin); onClose(); }}><Icon name="trash-2" />Delete</button>}
          <button type="submit" className="c-go go">{pin ? "Save" : "Pin it"}</button>
        </footer>
      </div>
      <button type="button" className="c-x" {...named("Close")} onClick={onClose}><Icon name="x" /></button>
    </form>
  );
}
