
import { did, due, inList } from "@/lib/planner/rules";
import type { Tone } from "@/lib/planner/types";

import { useApp, type View, type Words } from "@/components/app-context";
import { boardFact, BoardTile } from "@/components/board";
import { LOOKS } from "@/components/composer-draft";
import { Icon, Tile, type IconName } from "@/components/icon";
import { lastTimeFact, LastTimeTile } from "@/components/last-time";
import { moneyFact, MoneyTile } from "@/components/money";
import { postcardsFact, PostcardsTile } from "@/components/postcards";
import { sleepFact, SleepTile } from "@/components/sleep";
import { walkFact, WalkTile } from "@/components/walk";
import { yearFact, YearTile } from "@/components/year";

import { useRound, type PageName } from "./round";
import { workFact, WorkTile } from "./work";

/** The pages behind a small picture: what it shows, and a few words of what is on it now. */
const WORLD: [Exclude<PageName, "Work">, () => React.ReactNode, (view: View) => React.ReactNode][] = [
  ["Board", BoardTile, boardFact], ["Sleep", SleepTile, sleepFact], ["Walk", WalkTile, walkFact], ["Last time", LastTimeTile, lastTimeFact], ["Year", YearTile, yearFact], ["Postcards", PostcardsTile, postcardsFact],
];
export const moreWords = (): Words => ["More", "The rest of Hibi."];

type LineProps = { icon: IconName; tile: Tone; name: React.ReactNode; sub: string; end?: React.ReactNode };
function Line({ icon, tile, name, sub, end = <Icon name="chevron-right" />, ...button }: LineProps & Omit<React.ComponentProps<"button">, "name">) {
  return (
    <li>
      <button type="button" {...button}><Tile x={{ tile, icon }} size="sm" /><div className="txt"><b>{name}</b><span>{sub}</span></div>{end}</button>
    </li>
  );
}

export function MorePage({ hello }: { hello: React.ReactNode }) {
  const { p, date, today, minute, hidden, setHidden, lock, toast } = useApp(), { s, goTo: go } = useRound(), on = p.habits.filter((h) => due(p, h, today));
  /** On a phone these two have no tab, so they stand first here. */
  const inbox = inList(p, "inbox", today).filter((t) => !t.doneOn).length;
  const daily = [["To-dos", LOOKS.todo, inbox ? `${inbox} to sort` : "All sorted"], ["Habits", LOOKS.habit, on.length ? `${on.filter((h) => did(p, h, today)).length} of ${on.length} done` : p.habits.length ? "A rest day" : "None yet"]] as const;
  return (
    <>
      <div className="top"><div className="hello">{hello}</div></div>
      <nav className="wid world" aria-label="More pages">
        {daily.map(([page, look, fact]) => <button key={page} type="button" className="glass daily thin" onClick={() => go(page)}><Tile x={look} size="sm" /><span className="txt"><b>{page}</b><span>{fact}</span></span></button>)}
        {/* Eight pages now, so Money and Work share the first row and nothing is left over at the end. */}
        <button type="button" className="glass" onClick={() => go("Money")}><span className="peek"><MoneyTile /></span><b>Money</b><span>{moneyFact({ p, date, today })}</span></button>
        <button type="button" className="glass" onClick={() => go("Work")}><span className="peek"><WorkTile /></span><b>Work</b><span>{workFact(s, today, minute)}</span></button>
        {WORLD.map(([page, Picture, fact]) => <button key={page} type="button" className="glass" onClick={() => go(page)}><span className="peek"><Picture /></span><b>{page}</b><span>{fact({ p, date, today })}</span></button>)}
      </nav>
      <section className="panel glass">
        <div className="p-body">
          <ul className="mlist">
            <Line icon="palette" tile="violet" name="Settings" sub="Look, habits, reminders, connections" onClick={() => go("Settings")} />
            <Line icon="eye-off" tile="slate" name={<>Hide private things<kbd className="wide">H</kbd></>} sub="Blurs what is private" end={<i className="sw" />} role="switch" aria-checked={hidden} onClick={() => setHidden(!hidden)} />
            <Line icon="download" tile="blue" name="Download everything" sub="One file with all your data" end={null} onClick={() => toast("Downloading works in the real app.")} />
            <Line icon="lock" tile="night" name="Lock Hibi" sub="Opens with your passphrase" end={null} onClick={lock} />
          </ul>
        </div>
      </section>
    </>
  );
}
