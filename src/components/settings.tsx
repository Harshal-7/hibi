"use client";

import { useDeferredValue, useEffect, useId, useRef, useState } from "react";

import { clock, dayName } from "@/lib/day";
import { smooth } from "@/lib/dom";
import { LETTERS, LIGHTS, OFFERED_LAYOUTS, SCENE_IDS, type Look } from "@/lib/look";
import { SCENES } from "@/scene/scenes";

import { useApp } from "./app-context";
import { Icon } from "./icon";
import { preloadLetters } from "./letters";
import { Still } from "./picture";
import { DAY, Hours } from "./settings-light";

/** The page in small, on a laptop and on a phone: its cards and lines, drawn over the chosen picture. */
const LAYOUT: Record<Look["layout"], { name: string; laptop: React.ReactNode; phone: React.ReactNode }> = {
  around: {
    name: "All around",
    laptop: <><rect x="4" y="4" width="34" height="66" rx="6" /><rect x="43" y="49" width="38" height="21" rx="6" /><rect x="85" y="49" width="27" height="21" rx="6" /><path d="M10 13h15M10 23h22M10 31h18M10 39h22M10 47h16M49 57h16M49 63h24M91 57h9M91 63h14" /></>,
    phone: <><rect x="6" y="46" width="73" height="62" rx="9" /><path d="M14 58h20M14 70h42M14 80h28M14 90h36" /></>,
  },
  top: {
    name: "On top",
    laptop: <><rect x="8" y="33" width="58" height="15" rx="5" /><rect x="71" y="33" width="37" height="15" rx="5" /><path d="M25 40.5h26M78 40.5h23M12 56h44M12 64h32M75 56h29M75 64h20" /><rect className="key" x="12.5" y="37" width="7" height="7" rx="2.5" /></>,
    phone: <><rect x="6" y="40" width="73" height="19" rx="6.5" /><path d="M26 49.5h34M9 70h46M9 80h30M9 90h40" /><rect className="key" x="12" y="45.5" width="8" height="8" rx="3" /></>,
  },
  route: {
    name: "As a route",
    laptop: <><path d="M75 11h28M75 21h20M75 57h26M75 65h16M62 38v29" /><path className="gone" d="M62 9v29" /><rect className="key" x="72" y="29" width="38" height="18" rx="5" /><circle className="key" cx="62" cy="38" r="5" /></>,
    phone: <><path d="M29 57h34M29 93h30M15 74v26" /><path className="gone" d="M15 55v19" /><rect className="key" x="27" y="65" width="52" height="18" rx="6" /><circle className="key" cx="15" cy="74" r="5" /></>,
  },
};
const LIGHT_NAMES: Record<Look["light"], string> = { clock: "Follows the clock", morning: "Morning", day: "Afternoon", evening: "Evening", night: "Night" };
const LETTER_NAMES: Record<Look["letters"], string> = { clean: "Clean", milestone: "Milestone", round: "Round", book: "Book" };

/** One of a few, each shown in small. The app follows at once, so the page around it is the big preview. */
function Choice<T extends string>({ title, all, now, pick, show, big }: { title: string; all: readonly T[]; now: T; pick: (x: T) => void; show: (x: T, drawn: boolean) => React.ReactNode; /** Its small pictures are big drawings. */ big?: boolean }) {
  const drawn = useFrames(big ? all.length : 0);
  return <div className="looks" role="radiogroup" aria-label={title}>{all.map((x, i) => <label key={x} className="look"><input type="radio" className="sr" name={title} checked={x === now} onChange={() => pick(x)} />{show(x, drawn > i)}<span className="ok"><Icon name="check" weight={3.6} /></span></label>)}</div>;
}

/** Counts up to `n`, one a frame. So the page answers first, and then the drawings come one by one. */
function useFrames(n: number): number {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (at >= n) return;
    const frame = requestAnimationFrame(() => setAt(at + 1));
    return () => cancelAnimationFrame(frame);
  }, [at, n]);
  return at;
}

type Row = { title: string; /** What is chosen, in words. */ now: string; /** And in small. */ peek: React.ReactNode; body: React.ReactNode };
/** How long a row takes to open or close, in ms. As in settings.css. */
const TURN = 260;
/** Rows of which one is open. Only that one is drawn, and the one that closes until it is shut. */
function Rows({ all }: { all: Row[] }) {
  const id = useId(), list = useRef<HTMLDivElement>(null), [{ open, last, turning }, set] = useState<{ open: number | null; last: number | null; turning: boolean }>({ open: 0, last: null, turning: false });
  useEffect(() => {
    if (!turning) return;
    const t = setTimeout(() => {
      set((s) => ({ ...s, last: null, turning: false }));
      if (open != null) list.current?.children[open].scrollIntoView({ block: "nearest", behavior: smooth() });
    }, TURN);
    return () => clearTimeout(t);
  }, [open, turning]);
  return (
    <div className="folds" ref={list}>
      {all.map(({ title, now, peek, body }, i) => {
        const on = i === open;
        return (
          <section key={title} className="fold">
            <h2><button type="button" id={`${id}b${i}`} aria-expanded={on} aria-controls={`${id}p${i}`} onClick={() => set({ open: on ? null : i, last: open, turning: true })}><span className="txt"><b>{title}</b><span>{now}</span></span>{!on && <span className="mini-see" aria-hidden>{peek}</span>}<Icon name="chevron-down" weight={2.6} /></button></h2>
            <div className="f-body" id={`${id}p${i}`} role="region" aria-labelledby={`${id}b${i}`} inert={!on}><div>{(on || i === last) && body}</div></div>
          </section>
        );
      })}
    </div>
  );
}

const Drawn = ({ layout }: { layout: Look["layout"] }) => <><svg className="wide" viewBox="0 0 116 74" aria-hidden>{LAYOUT[layout].laptop}</svg><svg className="thin" viewBox="0 0 85 100" aria-hidden>{LAYOUT[layout].phone}</svg></>;

export function SettingsPage() {
  const { p, today, minute, light, change } = useApp(), { look } = p.profile, sample = `${dayName(today).slice(0, 3)}, ${clock(minute)}`, chosen = useDeferredValue(look.scene);
  LETTERS.forEach(preloadLetters);
  return (
    <Rows all={[
      { title: "Picture", now: SCENES[look.scene].meta.name, peek: <span className="see"><Still scene={chosen} light={light} /></span>,
        body: <Choice big title="Picture" all={SCENE_IDS} now={look.scene} pick={(scene) => change([{ do: "look", scene }])} show={(scene, drawn) => <><span className="see">{drawn && <Still scene={scene} light={light} />}</span>{SCENES[scene].meta.name}</>} /> },
      { title: "Time of day", now: look.light === "clock" ? `${LIGHT_NAMES.clock}, now ${LIGHT_NAMES[light].toLowerCase()}` : LIGHT_NAMES[look.light], peek: <span className="see"><Hours scene={chosen} lights={[light]} /></span>,
        body: <Choice title="Time of day" all={LIGHTS} now={look.light} pick={(light) => change([{ do: "look", light }])} show={(light) => <><span className={`see ${light === "clock" ? "whole" : ""}`}><Hours scene={chosen} lights={light === "clock" ? DAY : [light]} /></span>{LIGHT_NAMES[light]}</>} /> },
      { title: "Layout", now: LAYOUT[look.layout].name, peek: <span className={`see in-${look.layout}`}><Hours scene={chosen} lights={[light]} /><Drawn layout={look.layout} /></span>,
        body: <Choice big title="Layout" all={OFFERED_LAYOUTS} now={look.layout} pick={(layout) => change([{ do: "look", layout }])} show={(layout, drawn) => <><span className={`see in-${layout}`}>{drawn && <Still scene={chosen} light={light} />}<Drawn layout={layout} /></span>{LAYOUT[layout].name}</>} /> },
      { title: "Letters", now: LETTER_NAMES[look.letters], peek: <span className="see abc" data-letters={look.letters}><b>Aa</b></span>,
        body: <Choice title="Letters" all={LETTERS} now={look.letters} pick={(letters) => change([{ do: "look", letters }])} show={(letters) => <span className="see abc" data-letters={letters}><b>{LETTER_NAMES[letters]}</b><span aria-hidden>{sample}</span></span>} /> },
    ]} />
  );
}
