"use client";

import { useState, useTransition } from "react";

import { shortDay } from "@/lib/day";
import { copyText } from "@/lib/planner/backup-text";
import { did, due, inList } from "@/lib/planner/rules";
import type { Tone } from "@/lib/planner/types";

import { useApp, type AppPage, type View, type Words } from "./app-context";
import { boardFact, BoardTile } from "./board";
import { LOOKS } from "./composer-draft";
import { Icon, Tile, type IconName } from "./icon";
import { lastTimeFact, LastTimeTile } from "./last-time";
import { moneyFact, MoneyTile } from "./money";
import { postcardsFact, PostcardsTile } from "./postcards";
import { sleepFact, SleepTile } from "./sleep";
import { walkFact, WalkTile } from "./walk";
import { workFact, WorkTile } from "./work";
import { yearFact, YearTile } from "./year";

/** The pages behind a small picture: what it shows, and a few words of what is on it now. */
const WORLD: [AppPage, () => React.ReactNode, (view: View) => React.ReactNode][] = [
  ["Money", MoneyTile, moneyFact], ["Work", WorkTile, workFact], ["Board", BoardTile, boardFact], ["Sleep", SleepTile, sleepFact], ["Walk", WalkTile, walkFact], ["Last time", LastTimeTile, lastTimeFact], ["Year", YearTile, yearFact], ["Postcards", PostcardsTile, postcardsFact],
];
export const moreWords = ({ demo }: View): Words => ["More", demo ? "Made-up data. Yours isn’t touched." : "The rest of Hibi."];

const inView = (e: HTMLElement | null) => e?.scrollIntoView({ block: "nearest" });

type LineProps = { icon: IconName; tile: Tone; name: React.ReactNode; sub: string; problem?: string; end?: React.ReactNode };
function Line({ icon, tile, name, sub, problem, end = <Icon name="chevron-right" />, ...button }: LineProps & Omit<React.ComponentProps<"button">, "name">) {
  return (
    <li>
      <button type="button" {...button}><Tile x={{ tile, icon }} size="sm" /><div className="txt"><b>{name}</b><span>{sub}</span></div>{end}</button>
      {problem && <p ref={inView} role="alert">{problem}</p>}
    </li>
  );
}

export function MorePage({ hello }: { hello: React.ReactNode }) {
  const { p, date, today, minute, go, hidden, setHidden, change, lock } = useApp(), on = p.habits.filter((h) => due(p, h, today)), last = p.profile.lastDownload, copy = copyText(p.profile.lastBackup, today, p.profile.startedOn);
  const [failed, setFailed] = useState(""), [saving, start] = useTransition();
  /** On a phone these two have no tab, so they stand first here. */
  const inbox = inList(p, "inbox", today).filter((t) => !t.doneOn).length;
  const daily = [["To-dos", LOOKS.todo, inbox ? `${inbox} to sort` : "All sorted"], ["Habits", LOOKS.habit, on.length ? `${on.filter((h) => did(p, h, today)).length} of ${on.length} done` : p.habits.length ? "A rest day" : "None yet"]] as const;
  const download = () => start(async () => {
    setFailed("");
    // A link can't tell whether it worked, so ask first.
    const ready = await fetch("/api/backup", { method: "HEAD" }).then((r) => r.ok, () => false);
    if (!ready) return setFailed("That didn’t work. Check your connection and try again.");
    const a = document.createElement("a");
    a.href = "/api/backup";
    a.download = "";
    a.click();
    change([{ do: "profile", lastDownload: today }]);
  });
  return (
    <>
      <div className="top"><div className="hello">{hello}</div></div>
      <nav className="wid world" aria-label="More pages">
        {daily.map(([page, look, fact]) => <button key={page} type="button" className="glass daily thin" onClick={() => go(page)}><Tile x={look} size="sm" /><span className="txt"><b>{page}</b><span>{fact}</span></span></button>)}
        {WORLD.map(([page, Picture, fact]) => <button key={page} type="button" className="glass" onClick={() => go(page)}><span className="peek"><Picture /></span><b>{page}</b><span>{fact({ p, date, today, minute })}</span></button>)}
      </nav>
      <section className="panel glass">
        <div className="p-body">
          <ul className="mlist">
            <Line icon="palette" tile="violet" name="Settings" sub="Look, habits, reminders, connections" onClick={() => go("Settings")} />
            <Line icon="eye-off" tile="slate" name={<>Hide private things<kbd className="wide">H</kbd></>} sub="Blurs what is private" end={<i className="sw" />} role="switch" aria-checked={hidden} onClick={() => setHidden(!hidden)} />
            <Line icon="download" tile="blue" name="Download everything" sub={saving ? "Getting your file…" : last ? `Downloaded ${last === today ? "today" : `on ${shortDay(last, today)}`}` : "One file with all your data"} problem={failed} end={null} disabled={saving} onClick={download} />
            <li className={`copy ${copy.missed ? "bad" : ""}`}><Tile x={{ tile: "teal", icon: "hard-drive" }} size="sm" /><div className="txt"><b>Weekly backup</b><span>{copy.text}</span></div></li>
            <Line icon="lock" tile="night" name="Lock Hibi" sub="Opens with your passphrase" end={null} onClick={lock} />
          </ul>
        </div>
      </section>
    </>
  );
}
