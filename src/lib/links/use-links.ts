import { useEffect, useEffectEvent, useRef } from "react";

import type { Link, Planner } from "@/lib/planner/types";

const STALE_MS = 15 * 60_000;

/** Has the server read Google again when the app opens or wakes up and the events are older than 15 minutes, and then shows them. */
export function useLinks(links: Planner["links"], refresh: () => Promise<void>): void {
  const google: Link | undefined = links.google, on = !!google?.on, was = useRef(on), tried = useRef(0);
  const read = useEffectEvent(async (force: boolean) => {
    if (!on || document.visibilityState !== "visible") return;
    if (!force && Date.now() - Math.max(tried.current, Date.parse(google?.at ?? "") || 0) < STALE_MS) return;
    tried.current = Date.now();
    try {
      const res = await fetch("/api/links/google", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ read: true, force }) });
      if (res.ok && ((await res.json()) as { read: boolean }).read) await refresh();
    } catch { tried.current = 0; /* offline: the next time it wakes up */ }
  });
  useEffect(() => {
    // Turned on again after a pause. The server has to know first, so not at once.
    const again = on && !was.current, first = setTimeout(() => void read(again), again ? 1500 : 0), wake = () => void read(false);
    was.current = on;
    addEventListener("focus", wake);
    document.addEventListener("visibilitychange", wake);
    return () => { clearTimeout(first); removeEventListener("focus", wake); document.removeEventListener("visibilitychange", wake); };
  }, [on]);
}
