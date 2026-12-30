"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { isSecond, lessMotion } from "@/lib/dom";
import { cameTrue, goalOf, highOf, nameOf } from "@/lib/planner/board";
import { goalFacts, tickStep } from "@/lib/planner/rules";
import type { Goal, Pin } from "@/lib/planner/types";

import { spoken, useApp } from "./app-context";
import { goalWhen, Left, Nothing, Priv, Way } from "./bits";
import { useFresh } from "./board-photos";
import { Paper } from "./board-wall";
import { named } from "./composer/parts";
import { Goals } from "./composer/trays";
import { Icon, Tile } from "./icon";
import { Veil } from "./sheet";

/** Where something was on the screen: its middle, its width and how far it was turned. */
export type Spot = { x: number; y: number; w: number; turn: number };
export const spotOf = (el: HTMLElement, turn: number): Spot => { const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: el.offsetWidth, turn }; };
/** Lets it arrive from where it was. `turn` is how it hangs now. */
export function fly(el: HTMLElement, from: Spot, turn = 0) {
  if (lessMotion()) return;
  const to = spotOf(el, turn), zIndex = 999;
  el.animate([{ zIndex, transform: `rotate(${-turn}deg) translate(${from.x - to.x}px,${from.y - to.y}px) rotate(${from.turn}deg) scale(${from.w / to.w})` }, { zIndex, transform: "none" }], { duration: 280, easing: "cubic-bezier(.2,.9,.3,1)" });
}

/** The goal it is for, and the next step. One that is ticked here stays, so a slip can be taken back. */
function Toward({ goal }: { goal: Goal }) {
  const { p, today, change, open } = useApp(), f = goalFacts(p, goal, today), [ticked, setTicked] = useState<number[]>([]);
  const toggle = (i: number) => {
    setTicked((x) => (x.includes(i) ? x : [...x, i]));
    change([tickStep(goal, i)]);
  };
  return (
    <>
      <header>
        <Tile x={goal} size="sm" />
        <div className="txt"><Priv as="h2" on={goal.priv}>{goal.name}</Priv><Priv as="span" on={goal.priv}>{[goalWhen(goal, today), goal.note].filter(Boolean).join(", ")}</Priv></div>
      </header>
      <div className="gw"><Left f={f} /><Way at={f.progress} /></div>
      {!f.total && <Nothing text="No steps yet." step="Add steps" onClick={() => open({ kind: "goal", id: goal.id })} />}
      {f.total > 0 && <h3>{f.now ? "Next step" : "It came true"}</h3>}
      <ul className="steps">
        {goal.steps.map((s, i) => (s === f.now || ticked.includes(i)) && (
          <li key={i} className={s.k ? "done" : "now"}><button type="button" role="checkbox" aria-checked={s.k} onClick={() => toggle(i)}><i><Icon name="check" weight={3.6} /></i><Priv as="span" on={goal.priv}>{s.t}</Priv></button></li>
        ))}
      </ul>
    </>
  );
}

/** A picture taken off the wall and held close, with what it is for. */
export function CloseUp({ pin, from, onClose, onChange, onMove }: { pin: Pin; from: Spot; onClose: () => void; onChange: () => void; onMove: () => void }) {
  const app = useApp(), { p, change, open } = app, goal = goalOf(p, pin), large = useRef<HTMLDivElement>(null), fresh = useFresh(pin.kind === "photo" ? pin.picture : null), asked = useRef<number | null>(null);
  // From where it hung, once.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { if (large.current) fly(large.current, from); }, []);
  // A goal made from here is what it is for. `asked` is how many there were when the form for it was opened.
  useEffect(() => {
    if (asked.current == null || p.goals.length <= asked.current) return;
    asked.current = null;
    if (!pin.goalId) change([{ do: "pin", row: { ...pin, goalId: p.goals.at(-1)!.id } }]);
  }, [p.goals, pin, change]);
  return (
    <Veil onClose={onClose}>
      <div className="b-close" role="dialog" aria-modal aria-label={spoken(app, nameOf(pin) || "Photo", !!goal?.priv)} tabIndex={-1}>
        <div className="b-stage"><div ref={large} className={`b-large ${cameTrue(goal) ? "b-true" : ""}`} style={{ "--high": highOf(pin) } as React.CSSProperties} onClick={(e) => { if (!isSecond(e)) onClose(); }}><Paper pin={pin} priv={!!goal?.priv} done={cameTrue(goal)} /></div></div>
        <section className="b-card">
          {goal ? <Toward key={goal.id} goal={goal} /> : (
            <>
              <header><h2>What is it for?</h2></header>
              {p.goals.length ? <div className="b-goals"><Goals p={p} now={null} pick={(goalId) => change([{ do: "pin", row: { ...pin, goalId } }])} /></div> : <p>Tie it to a goal, and its next step shows up here.</p>}
              <button type="button" className="mini" onClick={() => { asked.current = p.goals.length; open({ kind: "goal", pre: { title: pin.text } }); }}>New goal</button>
            </>
          )}
          {fresh?.state === "waiting" && <p className="b-late"><Icon name="hourglass" />Not saved yet. Hibi tries again by itself.</p>}
          <footer>
            <button type="button" onClick={onChange}><Icon name="pencil" />Change</button>
            <button type="button" onClick={onMove}><Icon name="move" />Move</button>
          </footer>
          <button type="button" className="ed" {...named("Close")} onClick={onClose}><Icon name="x" /></button>
        </section>
      </div>
    </Veil>
  );
}
