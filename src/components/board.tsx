"use client";

import { many } from "@/lib/day";
import { boxOf, cameTrue, goalAhead, goalOf } from "@/lib/planner/board";

import { useApp, type View, type Words } from "./app-context";
import { lowerFirst } from "./bits";
import { Board } from "./board-page";
import { filled, Paper, placed, Wall } from "./board-wall";

export { BoardAdd } from "./board-add";

/** `said` ends a sentence that ends with someone's own words. */
const said = (s: string) => (/[.!?…]$/.test(s) ? s : `${s}.`);
export function boardWords(view: View): Words {
  const next = goalAhead(view.p);
  return ["Vision board", next ? said(`Next for ${next.goal.name}: ${lowerFirst(next.step)}`) : `${boardFact(view)}.`];
}
export const BoardPage = ({ hello }: { hello: React.ReactNode }) => <><div className="top"><div className="hello">{hello}</div></div><Board /></>;

/** The part of the board a tile shows is no higher than this. */
const PEEK = 760;
/** The board in small, as close as what is on it allows. */
export function BoardTile() {
  const { p, light } = useApp(), box = p.pins.length ? filled(p.pins, PEEK) : null;
  return (
    <span className="b-room b-small" aria-hidden>
      <Wall light={light}>
        {box ? (
          <span className="b-board" style={{ "--w": box.w, "--h": box.h } as React.CSSProperties}>
            {p.pins.map((pin, i) => boxOf(pin).y < box.y + box.h && <span key={pin.id} className="b-pin" style={placed({ ...pin, x: pin.x - box.x, y: pin.y - box.y }, i)}><Paper small pin={pin} priv={!!goalOf(p, pin)?.priv} done={cameTrue(goalOf(p, pin))} /></span>)}
          </span>
        ) : <span className="b-blank" />}
      </Wall>
    </span>
  );
}
/** What there is to say about it in a few words, under its name on More. */
export function boardFact({ p }: View): string {
  const n = p.pins.length, done = p.pins.filter((x) => cameTrue(goalOf(p, x))).length;
  return !n ? "Nothing on it yet" : done ? `${done} of ${n} came true` : `${many(n, "thing")} you want`;
}
