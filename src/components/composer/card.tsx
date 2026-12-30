import { DAY_NAMES } from "@/lib/day";
import type { Goal } from "@/lib/planner/types";

import { Priv, Way } from "../bits";
import { LOOKS, markOf, toneOf, type Draft, type partsOf } from "../composer-draft";
import { Tile } from "../icon";
import { Name } from "./name";
import { named } from "./parts";
import type { Said } from "./read";
import { SWITCHES, type TrayName } from "./tools";

type Props = {
  d: Draft; line: ReturnType<typeof partsOf>; goal?: Goal; tray: TrayName; show: (tray: TrayName) => void;
  name: React.RefObject<HTMLTextAreaElement | null>; old: boolean; error: string; words: Said[]; type: (text: string) => void; keep: (words: Said) => void;
};

/** The thing itself, as its list will show it. Every part of it opens the tray that changes it. */
export function Card({ d, line, goal, tray, show, name, old, error, words, type, keep }: Props) {
  const extra = SWITCHES[d.kind], says = extra && d[extra.key] && (extra.key !== "main" || d.when === "date") ? extra.says : "";
  return (
    <section className="c-card" onClick={(e) => { if (!(e.target as Element).closest("button,textarea")) name.current?.focus(); }}>
      <button type="button" className="c-tile" {...named("Icon and colour")} aria-expanded={tray === "look"} onClick={() => show("look")}><Tile key={`${toneOf(d)}${markOf(d)}`} x={{ tile: toneOf(d), icon: markOf(d) }} size="lg" /></button>
      <div className="c-words">
        <div className="c-slot" data-full={!!(error || says)}>
          <div>
            <p className="c-error" role="alert">{error}</p>
            {!error && says && <p key={says} className="c-says c-land">{says}</p>}
          </div>
        </div>
        <Name ref={name} text={d.title} ask={d.kind === "event" && d.birthday ? "Whose birthday?" : LOOKS[d.kind].ask} says={line.map((x) => x.text).join(", ")} priv={d.priv || (!!goal?.priv && old)} old={old} words={words} type={type} keep={keep} />
        {/* The round buttons do the same for the keyboard, so these stay out of its way. */}
        <p className="c-line">
          {line.map(({ part, text }) => <button key={part} type="button" tabIndex={-1} data-open={part === tray} onClick={() => show(part)}><span key={text} className="c-land">{text}</span></button>)}
          {goal && <button type="button" tabIndex={-1} data-open={tray === "goal"} onClick={() => show("goal")}><Priv key={goal.id} as="span" on={goal.priv} className="c-land">{goal.name}</Priv></button>}
        </p>
        {d.kind === "habit" && <button type="button" tabIndex={-1} className="c-week" aria-label="Days" onClick={() => show("often")}>{DAY_NAMES.map((n, i) => <i key={n} data-on={d.pattern === "times" ? i < d.times : d.on.includes(i)} />)}</button>}
        {d.kind === "goal" && <Road steps={d.steps.filter((s) => s.t.trim())} />}
      </div>
    </section>
  );
}

/** The goal's road, with a stop for each step. */
const Road = ({ steps }: { steps: Draft["steps"] }) => (
  <div className="c-road" aria-hidden>
    <Way at={steps.length ? steps.filter((s) => s.k).length / steps.length : 0} />
    <div>{steps.map((_, i) => <i key={i} style={{ left: `${((i + 1) / steps.length) * 100}%` }} />)}</div>
  </div>
);
