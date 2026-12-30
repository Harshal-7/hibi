"use client";

import { useEffect, useRef } from "react";

import type { Light, Look } from "@/lib/look";
import { SCENES } from "@/scene/scenes";
import { draw, Stage, type Trip } from "@/scene/stage";

import { Island } from "./walk-map";

type Props = { look: Look; light: Light; trip: Trip; words?: string };
/** The picture behind everything. On the page Walk it is the island. */
export const Picture = (props: Props) => (props.trip.page === "Walk" ? <Island light={props.light} /> : <Scenery {...props} />);

/** `trip` says how far the day has come; `words` changes when the text over it does. */
function Scenery({ look, light, trip, words = "" }: Props) {
  const ref = useRef<HTMLDivElement>(null), stage = useRef<Stage | null>(null), { scene, layout, letters } = look, { total, done, page, day } = trip;
  useEffect(() => {
    stage.current = new Stage(ref.current!.closest<HTMLElement>(".app")!, ref.current!, scene);
    return () => { stage.current?.destroy(); stage.current = null; };
  }, [scene]);
  useEffect(() => { stage.current?.update({ total, done, page, day }); }, [total, done, page, day, words, light, scene, layout, letters]);
  return <div className="pic" data-scene={scene} data-time={light} ref={ref} />;
}

/** A small still of a picture, to choose it by. Fills the box it is in. */
export function Still({ scene, light }: { scene: Look["scene"]; light: Light }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const { svg, mount, reach } = draw(ref.current!, scene), { view, done } = SCENES[scene].meta.still, route = mount(7);
    svg.setAttribute("viewBox", view);
    svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
    reach(done);
    route.place(route.stops[done]);
  }, [scene]);
  return <div className="pic still" data-scene={scene} data-time={light} ref={ref} />;
}
