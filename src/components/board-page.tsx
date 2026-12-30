"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";

import { isSecond, smooth } from "@/lib/dom";
import { boardHigh, cameTrue, goalOf, inReadingOrder, nameOf, SCREENS, sized, WIDE, type Drawing } from "@/lib/planner/board";
import type { Pin } from "@/lib/planner/types";

import { useApp } from "./app-context";
import { drawings, Picks, PinForm, useWall, Ways } from "./board-add";
import { CloseUp, fly, spotOf, type Spot } from "./board-close";
import { useHands, useZoom } from "./board-hands";
import { useWaiting } from "./board-photos";
import { filled, Paper, placed, Wall } from "./board-wall";
import { named } from "./composer/parts";
import { Icon } from "./icon";

/** One step of a key or a button. */
const GROW = 1.1, TURN = 3, STEP = 10, FAR = 50;
const KEYS: Record<string, (pin: Pin, step: number) => Partial<Pin>> = {
  ArrowLeft: (x, n) => ({ x: x.x - n }), ArrowRight: (x, n) => ({ x: x.x + n }), ArrowUp: (x, n) => ({ y: x.y - n }), ArrowDown: (x, n) => ({ y: x.y + n }),
  "+": (x) => sized(x, x.size * GROW), "=": (x) => sized(x, x.size * GROW), "-": (x) => sized(x, x.size / GROW), ",": (x) => ({ turn: x.turn - TURN }), ".": (x) => ({ turn: x.turn + TURN }),
};

const show = (el?: HTMLElement | null) => el?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: smooth() });

/** The first visit: the wall is there, and a first picture is one tap away. */
function First({ wall, onWords }: { wall: ReturnType<typeof useWall>; onWords: () => void }) {
  const [chosen, setChosen] = useState<Drawing[]>([]), n = chosen.length;
  return (
    <div className="b-first">
      <h2>What do you want to see every morning?</h2>
      <p>Pin what you are working for. Tie it to a goal, and it shows the next step.</p>
      <Ways onFiles={(files) => void wall.photos(files)} onWords={onWords} />
      <Picks chosen={chosen} set={setChosen} />
      <button type="button" className="go b-hang" disabled={!n} onClick={() => wall.pin(drawings(chosen))}>{n > 1 ? `Pin ${n} pictures` : "Pin it"}</button>
    </div>
  );
}

/** The board itself, on the wall. */
export function Board() {
  const { p, light, hidden, change } = useApp(), view = useRef<HTMLDivElement>(null), board = useRef<HTMLUListElement>(null), wall = useWall(), waiting = useWaiting(p.pins);
  const hands = useHands(view, board, p.pins, (row) => change([{ do: "pin", row }])), zoom = useZoom(view, board), { picked, live } = hands;
  const [near, setNear] = useState<{ id: string; from: Spot } | null>(null), home = useRef<typeof near>(null), [form, setForm] = useState<{ pin?: Pin } | null>(null), [drop, setDrop] = useState(false), [said, say] = useState("");
  // The order for the keyboard and the size of the board stay as they were when you came, so nothing jumps while you move things.
  const [order] = useState(() => inReadingOrder(p.pins).map((x) => x.id)), [fit] = useState(() => boardHigh(p.pins)), place = (id: string) => { const i = order.indexOf(id); return i < 0 ? order.length : i; };
  const pins = p.pins.map((x) => (x.id === live?.id ? { ...x, x: live.x, y: live.y, size: live.size, turn: live.turn } : x)), front = new Map(pins.map((x, i) => [x.id, i + 1])), held = pins.find((x) => x.id === picked), close = near && pins.find((x) => x.id === near.id);
  // A phone sees this much of it at once.
  const wide = pins.length > 0 && filled(pins, Infinity).w > WIDE / SCREENS;
  const on = (id: string) => view.current?.querySelector<HTMLElement>(`[data-pin="${CSS.escape(id)}"]`);

  /** On a phone the board is wider than the screen. It opens where the pictures begin, or with all of them in the middle. */
  const begin = useEffectEvent(() => {
    const el = view.current!, u = board.current!.offsetWidth / WIDE, { x, w } = filled(p.pins, Infinity), seen = el.clientWidth / u;
    el.scrollLeft = u * (w < seen ? x + (w - seen) / 2 : x) + 16;
  });
  const had = useRef(p.pins.length);
  useLayoutEffect(() => { if (had.current) begin(); }, []);
  // Something new is shown, wherever it found its place. The first ones are shown from where they begin. What is in the hand comes clear of the edges, and of the bar.
  const newest = p.pins.filter((x) => !order.includes(x.id)).at(-1)?.id, inHand = hands.dragging ? null : picked;
  useEffect(() => { if (newest) { if (had.current) show(on(newest)); else begin(); } }, [newest]);
  useEffect(() => { had.current = p.pins.length; }, [p.pins.length]);
  useEffect(() => { if (inHand) show(on(inHand)); }, [inHand]);

  // Photos can be dropped anywhere in the window, and pasted.
  const pasted = useEffectEvent((e: ClipboardEvent) => {
    const files = [...(e.clipboardData?.files ?? [])];
    if (!files.length || (e.target as Element).closest?.("input,textarea,.veil")) return;
    e.preventDefault();
    void wall.photos(files);
  });
  const dropped = useEffectEvent((e: DragEvent) => {
    const files = [...(e.dataTransfer?.files ?? [])], b = board.current!.getBoundingClientRect(), u = b.width / WIDE;
    if (files.length) void wall.photos(files, { x: (e.clientX - b.left) / u, y: (e.clientY - b.top) / u });
  });
  useEffect(() => {
    const over = (e: DragEvent) => { if (e.dataTransfer?.types.includes("Files")) { e.preventDefault(); setDrop(true); } }, out = (e: DragEvent) => { if (!e.relatedTarget) setDrop(false); };
    const down = (e: DragEvent) => { if (e.dataTransfer?.types.includes("Files")) { e.preventDefault(); setDrop(false); dropped(e); } }, paste = (e: ClipboardEvent) => pasted(e);
    addEventListener("dragover", over);
    addEventListener("dragleave", out);
    addEventListener("drop", down);
    document.addEventListener("paste", paste);
    return () => { removeEventListener("dragover", over); removeEventListener("dragleave", out); removeEventListener("drop", down); document.removeEventListener("paste", paste); };
  }, []);

  const nameFor = (pin: Pin) => { const goal = goalOf(p, pin); return goal?.priv && hidden ? "Something private" : [nameOf(pin) || "Photo", goal && `for ${goal.name}`, cameTrue(goal) && "came true"].filter(Boolean).join(", "); };
  const remove = (pin: Pin) => {
    const row = p.pins.find((x) => x.id === pin.id), li = on(pin.id), next = (li?.nextElementSibling ?? li?.previousElementSibling)?.querySelector("button");
    if (!row) return;
    hands.pick(null);
    wall.remove(row);
    (next ?? view.current)?.focus({ preventScroll: true });
  };
  const tap = (pin: Pin, e: React.MouseEvent) => {
    if (hands.wasDrag()) return;
    // While you arrange with a finger, a tap takes the next one in your hand.
    if (picked && hands.byFinger(e)) { if (picked !== pin.id) hands.pick(pin.id); return; }
    hands.letGo();
    // The second half of a double click would put it back at once (board-close.tsx).
    const el = !isSecond(e) && on(pin.id);
    if (el) setNear({ id: pin.id, from: spotOf(el, pin.turn) });
  };
  const keys = (pin: Pin, e: React.KeyboardEvent) => {
    const mine = picked === pin.id, to = mine ? KEYS[e.key] : undefined;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === " " || (mine && (e.key === "Escape" || e.key === "Enter"))) {
      e.preventDefault();
      if (e.repeat) return;
      if (mine) hands.letGo(); else hands.pick(pin.id);
      say(mine ? "Put down." : "Picked up. Arrow keys move it, plus and minus change its size, comma and full stop turn it. Space puts it down.");
    } else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); remove(pin); } else if (to) {
      e.preventDefault();
      hands.nudge({ ...pin, ...to(pin, e.shiftKey ? FAR : STEP) });
      on(pin.id)?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  };
  /** Back on the wall, from where it was held. */
  const back = () => { const large = document.querySelector<HTMLElement>(".b-large"); home.current = near && large && { id: near.id, from: spotOf(large, 0) }; setNear(null); };
  useLayoutEffect(() => {
    const way = home.current, el = way && on(way.id);
    home.current = null;
    if (el) fly(el, way.from, pins.find((x) => x.id === way.id)?.turn);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when it comes back
  }, [near]);
  const nudge = (to: (pin: Pin) => Partial<Pin>) => held && hands.nudge({ ...held, ...to(held) });

  return (
    <>
      <section className={`panel b-room b-page ${hands.dragging ? "b-moving" : ""}`} aria-label="Vision board">
        <Wall light={light}>
          <div ref={view} className="b-view" tabIndex={-1} onClick={(e) => { if (!(e.target as Element).closest("[data-pin]") && picked && !hands.wasDrag()) hands.letGo(); }}>
            <ul ref={board} className="b-board" aria-label="On the board" style={{ "--fit": fit, "--high": boardHigh(pins, fit), ...(zoom.scale && { "--u": `${zoom.scale}px` }) } as React.CSSProperties}>
              {[...pins].sort((a, b) => place(a.id) - place(b.id) || a.sort - b.sort).map((pin) => (
                <li key={pin.id} className={`b-pin ${picked === pin.id ? "b-picked" : ""} ${close?.id === pin.id ? "b-away" : ""} ${order.includes(pin.id) ? "" : "b-landed"}`} data-pin={pin.id} style={placed(pin, front.get(pin.id)!)}>
                  <button type="button" aria-label={nameFor(pin)} aria-describedby="b-how" aria-haspopup="dialog" onClick={(e) => tap(pin, e)} onKeyDown={(e) => keys(pin, e)}><Paper pin={pin} priv={!!goalOf(p, pin)?.priv} done={cameTrue(goalOf(p, pin))} /></button>
                  {picked === pin.id && <i className="b-corner"><i><Icon name="rotate-cw" weight={2.6} /></i></i>}
                </li>
              ))}
            </ul>
            {!pins.length && <First wall={wall} onWords={() => setForm({})} />}
          </div>
        </Wall>
        {held && (
          <div className="b-tools glass" role="toolbar" aria-label={`Arrange ${hidden && goalOf(p, held)?.priv ? "something private" : nameOf(held) || "photo"}`}>
            <button type="button" {...named("Smaller")} onClick={() => nudge((x) => sized(x, x.size / GROW))}><Icon name="minus" weight={2.6} /></button>
            <button type="button" {...named("Larger")} onClick={() => nudge((x) => sized(x, x.size * GROW))}><Icon name="plus" weight={2.6} /></button>
            <button type="button" {...named("Turn left")} onClick={() => nudge((x) => ({ turn: x.turn - TURN }))}><Icon name="rotate-ccw" /></button>
            <button type="button" {...named("Turn right")} onClick={() => nudge((x) => ({ turn: x.turn + TURN }))}><Icon name="rotate-cw" /></button>
            <button type="button" {...named("Delete")} onClick={() => remove(held)}><Icon name="trash-2" /></button>
            <button type="button" className="b-done" onClick={() => { on(held.id)?.querySelector("button")?.focus({ preventScroll: true, focusVisible: false }); hands.letGo(); }}>Done</button>
          </div>
        )}
        {!held && wide && <button type="button" className="b-far glass thin" {...named(zoom.whole ? "Come closer" : "See the whole board")} onClick={zoom.flip}><Icon name={zoom.whole ? "zoom-in" : "zoom-out"} /></button>}
        {waiting > 0 && <p className="b-out" role="status">{waiting === 1 ? "One photo isn’t" : `${waiting} photos aren’t`} saved yet. Trying again.</p>}
        {drop && <p className="b-drop"><b>Let go to pin it</b></p>}
        <p id="b-how" hidden>Enter brings it close. Space picks it up to move it. Delete takes it off.</p>
        <p className="sr" role="status">{said}</p>
      </section>
      {close && near && <CloseUp key={close.id} pin={close} from={near.from} onClose={back} onChange={() => { back(); setForm({ pin: close }); }} onMove={() => { back(); hands.pick(close.id); }} />}
      {form && <PinForm pin={form.pin} onClose={() => setForm(null)} />}
    </>
  );
}
