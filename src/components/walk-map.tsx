"use client";

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type CSSProperties } from "react";

import { nearDay, type Day } from "@/lib/day";
import type { Light } from "@/lib/look";
import { kmText, reachedOn, STOPS, walked, type Walked } from "@/lib/planner/walk";
import { SPOTS } from "@/scene/island.mjs";
import { drawIsland, WalkStage } from "@/scene/walk-stage";

import { useApp } from "./app-context";

/** What someone looks at on the map. The page sets it, the picture behind the page follows. `over` is a stop that is only pointed at. */
export type Looking = { stop: number | null; over: number | null; whole: boolean | null };
const START: Looking = { stop: null, over: null, whole: null };
let looking = START;
const ears = new Set<() => void>();
export const setLooking = (to: Partial<Looking> | null) => { looking = to ? { ...looking, ...to } : START; ears.forEach((tell) => tell()); };
const hear = (tell: () => void) => { ears.add(tell); return () => { ears.delete(tell); }; };
export const useLooking = () => useSyncExternalStore(hear, () => looking, () => START);

/** The flag that is closest to a point on the screen, if one is close. Flags can stand so near each other that buttons over them would overlap. */
export function flagAt(x: number, y: number): number | null {
  const signs = document.querySelector<HTMLElement>(".isle .signs");
  if (!signs) return null;
  const box = signs.getBoundingClientRect(), [mx, my, k] = ["--mx", "--my", "--mk"].map((v) => +signs.style.getPropertyValue(v));
  const far = SPOTS.map(([sx, sy]) => Math.hypot(box.left + (sx - 8 - mx) * k - x, box.top + (sy - 26 - my) * k - y)), i = far.indexOf(Math.min(...far));
  return far[i] < 28 ? i : null;
}
/** What a sign says about each stop: how far it still is, or when it was reached. */
export function aboutStops(w: Walked, today: Day): string[] {
  const on = reachedOn(w);
  return STOPS.map((s, i) => { const km = i === w.next % STOPS.length ? w.left : s.km - w.at, day = on[i]; return km > 0 ? kmText(km) : day ? nearDay(day, today) : ""; });
}

/** The island, in the place of the picture. Signs stand at the stop that is next, at the last one, and at one that someone looks at. */
export function Island({ light }: { light: Light }) {
  const { p, today } = useApp(), w = walked(p), about = aboutStops(w, today), { stop, over, whole } = useLooking(), next = w.next % STOPS.length;
  const pic = useRef<HTMLDivElement>(null), art = useRef<HTMLDivElement>(null), signs = useRef<HTMLDivElement>(null), stage = useRef<WalkStage | null>(null);
  useEffect(() => {
    stage.current = new WalkStage(pic.current!.closest<HTMLElement>(".app")!, pic.current!, signs.current!, art.current!);
    return () => { stage.current?.destroy(); stage.current = null; };
  }, []);
  const { layout, letters } = p.profile.look;
  useEffect(() => { stage.current?.update({ km: w.km, stop, whole }); }, [w.km, stop, whole, light, layout, letters]);
  useLayoutEffect(() => stage.current?.point(), [over]);
  return (
    <div className="pic isle" data-scene="island" data-time={light} ref={pic}>
      <div ref={art} />
      <div className="signs" ref={signs} aria-hidden>
        {STOPS.map((s, i) => {
          const kind = i === next ? "next" : i === w.last && w.km > 0 ? "last" : "", asked = i === stop || i === over;
          return <p key={s.name} className={`${kind} ${asked ? "asked" : ""} ${asked || (stop === null && kind) ? "on" : ""}`} style={{ "--x": SPOTS[i][0], "--y": SPOTS[i][1] } as CSSProperties}><b>{s.name}</b>{(i !== w.last || asked) && <span>{about[i]}</span>}</p>;
        })}
      </div>
    </div>
  );
}

/** The part of the island someone is in, for the tile on More. */
export function IslandAround({ light }: { light: Light }) {
  const { p } = useApp(), { km } = walked(p), ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const { svg, way, lengthAt } = drawIsland(ref.current!), len = lengthAt(km), { x, y } = way.point(len);
    svg.setAttribute("viewBox", `${x - 330} ${y - 150} 660 240`);
    svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
    way.place(len, false, 1.7);
  }, [km]);
  return <div className="pic still w-tile" data-scene="island" data-time={light} ref={ref} />;
}
