"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { focusEnd, ignoreSecond } from "@/lib/dom";

/** A phone's keyboard covers the page without making it smaller. This keeps on `ref`, which fills the screen, how much it covers (--kb) and how far the page moved up behind it (--kt). */
export function useKeyboard(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const view = window.visualViewport, el = ref.current;
    if (!view || !el) return;
    let was = "";
    const follow = () => {
      // Zoomed in with two fingers, the view is small for another reason.
      const box = el.getBoundingClientRect(), up = view.scale < 1.01 && box.height - view.height > 100;
      const kb = Math.max(0, Math.round(box.bottom - view.offsetTop - view.height)), kt = Math.max(0, Math.round(view.offsetTop - box.top)), now = up ? `${kb} ${kt}` : "";
      if (now === was) return;
      was = now;
      // The keyboard also covers the home bar, so no room is kept for that.
      for (const [name, px] of [["--kb", kb], ["--kt", kt], ["--sab", 10]] as const) el.style.setProperty(name, up ? `${px}px` : "");
      if (up) document.activeElement?.scrollIntoView({ block: "nearest" });
    };
    follow();
    view.addEventListener("resize", follow);
    view.addEventListener("scroll", follow);
    return () => { view.removeEventListener("resize", follow); view.removeEventListener("scroll", follow); };
  }, [ref]);
}

/** The message on screen, while it can be undone. */
const said = () => (typeof document === "undefined" ? undefined : document.querySelector(".toast.on:has(button) span")?.textContent);
const never = () => () => undefined, theApp = () => document.querySelector<HTMLElement>(".app");

/**
 * The dimmed app with a sheet on it, above a phone's keyboard, whichever page opens it. Nothing behind it can be reached.
 * It keeps Tab inside, closes on Escape or a tap outside, and gives the focus back.
 */
export function Veil({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null), pressed = useRef(false), tap = useRef<MouseEvent>(null);
  // Noted before the page behind is closed off, which takes the focus away from it.
  const [opener] = useState(() => {
    const el = typeof document === "undefined" ? null : (document.activeElement as HTMLElement | null);
    return { el, focusVisible: !!el?.matches(":focus-visible"), said: said() };
  });
  const app = useSyncExternalStore(never, theApp, () => null);
  useEffect(() => {
    const el = ref.current;
    if (!app || !el) return;
    // Safari's Tab would go behind it, as it skips every button in the sheet.
    const behind = app.querySelectorAll<HTMLElement>(".scroll,.rail,.tabbar"), close = (on: boolean) => behind.forEach((e) => { e.inert = on; });
    close(true);
    void el.offsetWidth;
    el.classList.add("on");
    if (!el.contains(document.activeElement)) focusEnd(el.querySelector<HTMLElement>("[data-first]") ?? el.querySelector<HTMLElement>("[role=dialog]"));
    // What opened it may be deleted by now. Then the Undo of that is next, or the page. After a tap no ring is drawn around it.
    return () => {
      if (!app.querySelector(".veil")) close(false);
      ignoreSecond(tap.current);
      // Of two that close together, the one below has given it back already.
      const next = opener.el?.isConnected ? opener.el : document.activeElement === document.body ? app.querySelector<HTMLElement>(said() === opener.said ? ".scroll" : ".toast.on button") : null;
      next?.focus({ preventScroll: true, focusVisible: opener.focusVisible });
    };
  }, [app, opener]);
  // What had the focus can be gone, such as a part of a form that made way for another. Escape and Tab go on from the sheet on top.
  useEffect(() => {
    const el = ref.current;
    if (el && document.activeElement === document.body && [...document.querySelectorAll(".veil")].at(-1) === el) el.querySelector<HTMLElement>("[role=dialog]")?.focus({ preventScroll: true, focusVisible: false });
  });
  if (!app) return null;
  const keys = (e: React.KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === "Escape" && !e.nativeEvent.isComposing) return onClose();
    if (e.key !== "Tab") return;
    const all = [...ref.current!.querySelectorAll<HTMLElement>("a[href],button,input,select,textarea,[tabindex]")].filter((x) => x.tabIndex >= 0 && x.offsetParent && !x.matches(":disabled")), first = all[0], last = all.at(-1), now = document.activeElement;
    if (e.shiftKey ? now === first || !all.includes(now as HTMLElement) : now === last) { e.preventDefault(); (e.shiftKey ? last : first)?.focus(); }
  };
  // A tap has to begin and end outside. Closing as soon as it begins would let the finger press what is behind.
  return createPortal(<div ref={ref} className="veil" onKeyDown={keys} onPointerDown={(e) => { pressed.current = e.target === ref.current; }} onClickCapture={(e) => { tap.current = e.nativeEvent; }} onClick={(e) => { if (pressed.current && e.target === ref.current) onClose(); }}>{children}</div>, app);
}
