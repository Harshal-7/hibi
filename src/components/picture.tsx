"use client";

import { useEffect, useRef } from "react";

import { Stage, type Trip } from "@/scene/stage";

/** The picture behind everything. `trip` says how far the day has come; `words` changes when the text over it does. */
export function Picture({ trip, words = "" }: { trip: Trip; words?: string }) {
  const ref = useRef<HTMLDivElement>(null), stage = useRef<Stage | null>(null);
  useEffect(() => {
    stage.current = new Stage(ref.current!.closest<HTMLElement>(".app")!, ref.current!);
    return () => { stage.current?.destroy(); stage.current = null; };
  }, []);
  const { total, done, page, day } = trip;
  useEffect(() => { stage.current?.update({ total, done, page, day }); }, [total, done, page, day, words]);
  return <div className="pic" ref={ref} />;
}
