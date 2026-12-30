import { useEffect, useRef, useState } from "react";

import { lessMotion } from "@/lib/dom";

const calm = (t: number) => 1 - (1 - t) ** 3;
/** Follows a number for a moment, so a drawing moves to its new shape instead of jumping. `ease` goes from 0 to 1 and may swing past it. */
export function useGlide(to: number, ms = 260, wait = 0, ease = calm): number {
  const [at, setAt] = useState(to), now = useRef(to);
  useEffect(() => {
    const from = now.current, start = performance.now() + wait, still = lessMotion();
    if (from === to) return;
    let frame = requestAnimationFrame(function step(time) {
      const t = still ? 1 : Math.min(1, Math.max(0, (time - start) / ms));
      setAt((now.current = from + (to - from) * ease(t)));
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [to, ms, wait, ease]);
  return at;
}
