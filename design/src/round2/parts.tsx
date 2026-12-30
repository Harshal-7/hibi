import type { Tone } from "@/lib/planner/types";

import { Tile, type IconName } from "@/components/icon";
import type { Mark } from "@/lib/planner/types";

import type { Extra } from "./round";

/** The coloured square. What is only read from Google has a hollow one: it belongs to someone else. */
export const TileOf = ({ x, size }: { x: Pick<Extra, "more" | "tile" | "icon">; size?: "" | "xs" | "sm" | "lg" }) => <Tile x={x.more === "invite" ? { ...x, tile: `${x.tile} hollow` as Tone } : x} size={size} />;

/** The parts of a page in one row. On a laptop they top the list, on a phone they are the first thing on the page. */
export const Tabs = <T extends string>({ label, all, now, pick }: { label: string; all: readonly (readonly [T, string])[]; now: T; pick: (x: T) => void }) => (
  <div className="tabs" role="group" aria-label={label}>{all.map(([x, name]) => <button key={x} type="button" aria-pressed={x === now} onClick={() => pick(x)}>{name}</button>)}</div>
);

/** An empty part of a page: what it is good for, in one line, and the first step. */
export const Start = ({ title, text, icon, step, onClick }: { title: string; text: string; icon?: IconName | Mark; step?: string; onClick?: () => void }) => (
  <div className="start">{icon && <Tile x={{ tile: "slate", icon }} />}<b>{title}</b><p>{text}</p>{step && <button type="button" className="go new" onClick={onClick}>{step}</button>}</div>
);
