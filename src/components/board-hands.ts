"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { lessMotion } from "@/lib/dom";
import { boardHigh, inFront, middleOf, pinched, settle, WIDE, type Point } from "@/lib/planner/board";
import type { Pin } from "@/lib/planner/types";

type Ref = React.RefObject<HTMLElement | null>;
/** A finger or the mouse: where it took hold on the board, where it came down on the screen, and where it is now. */
type Finger = { from: Point; x0: number; y0: number; x: number; y: number };
/** What is being held. It is `on` once it really moves: a tap is not a move, and a swipe scrolls. */
type Grip = { pin: Pin; fingers: Map<number, Finger>; corner: boolean; touch: boolean; on: boolean };

/** How long a finger rests on something before it picks it up, how far it may stray meanwhile, and how near an edge the board starts to follow. */
const HOLD = 360, STRAY = 7, EDGE = 46;

/**
 * Moving things on the board. The mouse takes hold of anything at once. A finger scrolls, and picks something up when it
 * rests on it. What is picked follows one finger, and two make it larger and turn it.
 * `live` is the thing as it is in the hand. It is saved when it is put down.
 */
export function useHands(view: Ref, boardRef: Ref, pins: Pin[], save: (pin: Pin) => void) {
  const [picked, setPicked] = useState<string | null>(null), [live, setLive] = useState<Pin | null>(null), [dragging, setDragging] = useState(false);
  /** The same for the listeners below, which are there before a new drawing of the page is. */
  const now = useRef({ pins, save, picked }), hand = useRef<Pin | null>(null), grip = useRef<Grip | null>(null), dragged = useRef(false), finger = useRef(false);
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined), rest = useRef<ReturnType<typeof setTimeout>>(undefined), frame = useRef(0);
  useLayoutEffect(() => { now.current = { pins, save, picked }; });

  const show = (pin: Pin | null) => { hand.current = pin; setLive(pin); };
  /** Taking something in your hand brings it to the front. */
  const pick = (id: string | null) => {
    const { pins, save } = now.current, pin = pins.find((x) => x.id === id), front = pin && inFront(pins, pin);
    now.current.picked = id;
    setPicked(id);
    if (front && front !== pin) save(front);
  };
  /** Saves what is in the hand, if it changed. */
  const put = () => {
    const { pins, save } = now.current, next = hand.current, was = pins.find((x) => x.id === next?.id);
    clearTimeout(rest.current);
    if (next && was && (was.x !== next.x || was.y !== next.y || was.size !== next.size || was.turn !== next.turn)) save(inFront(pins, { ...was, x: next.x, y: next.y, size: next.size, turn: next.turn }));
    show(null);
  };
  /** A small step by a key or a button. Several in a row are saved together. */
  const nudge = (next: Pin) => { show(settle(next)); clearTimeout(rest.current); rest.current = setTimeout(put, 450); };

  useEffect(() => {
    const el = view.current!, board = boardRef.current!;
    const at = (x: number, y: number): Point => { const b = board.getBoundingClientRect(), u = b.width / WIDE; return { x: (x - b.left) / u, y: (y - b.top) / u }; };
    const takes = (e: PointerEvent): Finger => ({ from: at(e.clientX, e.clientY), x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY });
    /** The held thing, as the fingers have it now. */
    const held = (g: Grip): Pin => {
      const [a, b] = [...g.fingers.values()], to = at(a.x, a.y);
      if (b) return pinched(g.pin, [a.from, b.from], [to, at(b.x, b.y)]);
      if (g.corner) return pinched(g.pin, [middleOf(g.pin), a.from], [middleOf(g.pin), to]);
      // Not further down than below everything else.
      const low = boardHigh(now.current.pins.filter((x) => x.id !== g.pin.id));
      return settle({ ...g.pin, x: g.pin.x + to.x - a.from.x, y: Math.min(low, g.pin.y + to.y - a.from.y) });
    };
    /** A finger came or went: what is held now is where the others start from. */
    const again = (g: Grip) => { g.pin = held(g); for (const f of g.fingers.values()) f.from = at(f.x, f.y); };
    const start = (g: Grip) => { g.on = true; setDragging(true); if (now.current.picked !== g.pin.id) pick(g.pin.id); show(g.pin); };
    const end = () => { clearTimeout(hold.current); cancelAnimationFrame(frame.current); grip.current = null; setDragging(false); };
    /** Near an edge the board moves along, so every place can be reached. */
    const follow = () => {
      const g = grip.current;
      cancelAnimationFrame(frame.current);
      if (!g?.on) return;
      if (!g.corner && g.fingers.size === 1) {
        const [{ x, y }] = g.fingers.values(), v = el.getBoundingClientRect(), pull = (p: number, a: number, b: number) => (p < a + EDGE ? p - a - EDGE : p > b - EDGE ? p - b + EDGE : 0) / 4, dx = pull(x, v.left, v.right), dy = pull(y, v.top, v.bottom);
        if (dx || dy) { el.scrollBy(dx, dy); frame.current = requestAnimationFrame(follow); }
      }
      show(held(g));
    };

    const down = (e: PointerEvent) => {
      const target = e.target as Element, touch = e.pointerType === "touch", g = grip.current;
      if (e.button || (g && !touch)) return;
      finger.current = touch;
      if (g) {
        // A second finger joins the one that holds something. While nothing is held, two fingers are for the board (useZoom).
        if (now.current.picked !== g.pin.id || g.fingers.size > 1) { if (!g.on) end(); return; }
        if (!g.on) start(g);
        again(g);
        g.corner = false;
        g.fingers.set(e.pointerId, takes(e));
        return;
      }
      const id = target.closest<HTMLElement>("[data-pin]")?.dataset.pin;
      if (hand.current) put();
      const pin = now.current.pins.find((x) => x.id === id);
      if (!pin) return;
      const mine: Grip = (grip.current = { pin, fingers: new Map([[e.pointerId, takes(e)]]), corner: !!target.closest(".b-corner"), touch, on: false });
      if (touch && now.current.picked !== id) hold.current = setTimeout(() => { if (grip.current === mine) { navigator.vibrate?.(10); start(mine); } }, HOLD);
    };
    const move = (e: PointerEvent) => {
      const g = grip.current, f = g?.fingers.get(e.pointerId);
      if (!g || !f) return;
      f.x = e.clientX;
      f.y = e.clientY;
      if (!g.on) {
        if (Math.hypot(f.x - f.x0, f.y - f.y0) < STRAY) return;
        if (g.touch && now.current.picked !== g.pin.id) return end();
        start(g);
      }
      follow();
    };
    const up = (e: PointerEvent) => {
      const g = grip.current;
      if (!g?.fingers.has(e.pointerId)) return;
      if (g.fingers.size > 1) { again(g); g.fingers.delete(e.pointerId); return; }
      // Its click comes right after it, if at all.
      if (g.on) { dragged.current = true; setTimeout(() => { dragged.current = false; }, 100); show(held(g)); put(); }
      end();
    };
    const cancel = (e: PointerEvent) => { if (grip.current?.fingers.has(e.pointerId)) { end(); show(null); } };
    // Until the first move is refused, a phone may still turn the touch into a scroll.
    const still = (e: TouchEvent) => { if (grip.current?.on && e.cancelable) e.preventDefault(); };
    // A long press opens a menu on Android.
    const menu = (e: Event) => { if (grip.current?.touch) e.preventDefault(); };

    el.addEventListener("pointerdown", down);
    el.addEventListener("touchmove", still, { passive: false });
    el.addEventListener("contextmenu", menu);
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", cancel);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("touchmove", still);
      el.removeEventListener("contextmenu", menu);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", cancel);
      end();
      put();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- everything it uses is a ref, or a function that only reads refs
  }, []);

  const letGo = () => { put(); pick(null); };
  /** Whether a click only ends a drag, and whether a finger made it. An older Safari doesn't say so itself. */
  const wasDrag = () => dragged.current, byFinger = (e: React.MouseEvent) => e.detail > 0 && finger.current;
  return { picked, live, dragging, pick, letGo, nudge, wasDrag, byFinger };
}

/** Two fingers on the board bring it closer, or show all of it. `scale` is the px of a thousandth of its width, or null for what board.css says. */
export function useZoom(view: Ref, boardRef: Ref) {
  const [{ scale, whole }, setScale] = useState<{ scale: number | null; whole: boolean }>({ scale: null, whole: false });
  /** A spot on the board, and where on the screen it stays while the board grows. */
  const keep = useRef<{ on: Point; x: number; y: number } | null>(null);
  const room = () => {
    const el = view.current!, board = boardRef.current!, s = getComputedStyle(el), u = board.offsetWidth / WIDE;
    return { u, all: Math.min((el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight)) / WIDE, (el.clientHeight * u) / board.offsetHeight) };
  };
  const stay = (x: number, y: number) => { const b = boardRef.current!.getBoundingClientRect(), u = b.width / WIDE; keep.current = { on: { x: (x - b.left) / u, y: (y - b.top) / u }, x, y }; };

  useLayoutEffect(() => {
    const k = keep.current, b = boardRef.current!.getBoundingClientRect(), u = b.width / WIDE;
    if (k) view.current!.scrollBy(b.left + k.on.x * u - k.x, b.top + k.on.y * u - k.y);
  }, [scale, view, boardRef]);

  useEffect(() => {
    const el = view.current!, far = ({ touches: [a, b] }: TouchEvent) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), mid = ({ touches: [a, b] }: TouchEvent) => ({ x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 });
    let from: { far: number; u: number; all: number } | null = null;
    const down = (e: TouchEvent) => {
      from = null;
      // Something in the hand grows instead.
      if (e.touches.length !== 2 || el.querySelector(".b-picked")) return;
      from = { far: far(e), ...room() };
      const { x, y } = mid(e);
      stay(x, y);
    };
    const move = (e: TouchEvent) => {
      if (!from || e.touches.length !== 2) return;
      if (e.cancelable) e.preventDefault();
      keep.current = { ...keep.current!, ...mid(e) };
      const next = Math.min(1.8, Math.max(from.all, (from.u * far(e)) / from.far));
      setScale({ scale: next, whole: next < from.all * 1.1 });
    };
    const up = () => { from = null; };
    el.addEventListener("touchstart", down, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", up);
    return () => { el.removeEventListener("touchstart", down); el.removeEventListener("touchmove", move); el.removeEventListener("touchend", up); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- everything it uses is a ref, or a function that only reads refs
  }, []);

  /** From close to all of it, and back. */
  const flip = () => {
    const board = boardRef.current!, v = view.current!.getBoundingClientRect(), { u, all } = room(), was = board.getBoundingClientRect();
    stay(v.left + v.width / 2, v.top + v.height / 2);
    setScale(u > all * 1.1 ? { scale: all, whole: true } : { scale: null, whole: false });
    if (lessMotion()) return;
    requestAnimationFrame(() => {
      const b = board.getBoundingClientRect();
      board.animate([{ transformOrigin: "0 0", transform: `translate(${was.left - b.left}px,${was.top - b.top}px) scale(${was.width / b.width})` }, { transformOrigin: "0 0", transform: "none" }], { duration: 260, easing: "cubic-bezier(.2,.9,.3,1)" });
    });
  };
  return { scale, whole, flip };
}
