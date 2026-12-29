"use client";

import { useEffect, useRef } from "react";

/** The dimmed page with a sheet on it. Keeps Tab inside, closes on Escape or a tap outside, and gives the focus back. */
export function Veil({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null, el = ref.current!;
    void el.offsetWidth;
    el.classList.add("on");
    if (!el.contains(document.activeElement)) (el.querySelector<HTMLElement>("[data-first]") ?? el.querySelector<HTMLElement>("[role=dialog]"))?.focus({ preventScroll: true });
    return () => back?.focus({ preventScroll: true });
  }, []);
  const keys = (e: React.KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === "Escape") return onClose();
    if (e.key !== "Tab") return;
    const all = [...ref.current!.querySelectorAll<HTMLElement>("button:not(:disabled),input,textarea")].filter((x) => x.offsetParent), first = all[0], last = all.at(-1), now = document.activeElement;
    if (e.shiftKey ? now === first : now === last) { e.preventDefault(); (e.shiftKey ? last : first)?.focus(); }
  };
  return <div ref={ref} className="veil" onKeyDown={keys} onPointerDown={(e) => { if (e.target === ref.current) onClose(); }}>{children}</div>;
}
