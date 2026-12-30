import type { Mark, Tone } from "@/lib/planner/types";

import { Tile, type IconName } from "./icon";

/** The parts of a page in one row. */
export const Tabs = <T extends string>({ label, all, now, pick }: { label: string; all: readonly (readonly [T, string])[]; now: T; pick: (x: T) => void }) => (
  <div className="tabs" role="group" aria-label={label}>{all.map(([x, name]) => <button key={x} type="button" aria-pressed={x === now} onClick={() => pick(x)}>{name}</button>)}</div>
);

/** An empty page: what it is good for, in a line, and the first step. */
export const Start = ({ title, text, look, step, onClick }: { title: string; text: string; look?: { tile: Tone; icon: IconName | Mark }; step?: string; onClick?: () => void }) => (
  <div className="start">{look && <Tile x={look} />}<b>{title}</b><p>{text}</p>{step && <button type="button" className="go new" onClick={onClick}>{step}</button>}</div>
);
