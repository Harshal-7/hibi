"use client";

import { useEffect, useRef } from "react";

import { DAY_NAMES, longDay, nearDay, weekday } from "@/lib/day";
import { smooth } from "@/lib/dom";
import { amountOn, bumpHabit, did, isPrivate, stepOf } from "@/lib/planner/rules";
import type { Change, Habit } from "@/lib/planner/types";
import { ahead, eachWalk, kmText, perKm, reachedOn, ROUND, STOPS, walked, weekWalks, type Walked } from "@/lib/planner/walk";
import { defs } from "@/scene/island.mjs";
import { stamp } from "@/scene/island-places.mjs";

import { spoken, useApp, type View, type Words } from "./app-context";
import { Count, Nothing, Priv, Tick, Way } from "./bits";
import { Icon, Tile } from "./icon";
import { aboutStops, flagAt, IslandAround, setLooking, useLooking } from "./walk-map";

const more = (n: number) => `${["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"][n] ?? n} more walk${n === 1 ? "" : "s"}`;
export function walkWords({ p }: View): Words {
  const w = walked(p), next = STOPS[w.next % STOPS.length], here = STOPS[w.last];
  if (!w.habit) return ["Around the island", `${STOPS.length} places and ${ROUND} km, one walk at a time.`];
  if (!w.km) return [`On to ${next.the}`, `${kmText(w.left)} from home. Every walk takes you further.`];
  if (!w.at) return ["Home again", `You walked all the way around. It is ${kmText(w.left)} to ${next.the}.`];
  const far = `${kmText(w.km)} so far${w.rounds ? `, round ${w.rounds + 1}` : ""}.`;
  if (w.at === here.km) return [`You are at ${here.the}`, `${far} ${kmText(w.left)} to ${next.the}.`];
  return [w.next === STOPS.length ? "On the way home" : `On to ${next.the}`, `${far} ${more(w.walks)}.`];
}
/** A stop in a list: pointing at it shows its name on the island, choosing it goes there and choosing it again comes back. On a phone the island can be out of view by then. */
const stopButton = (i: number, stop: number | null) => ({
  type: "button" as const, "aria-pressed": stop === i,
  onPointerEnter: () => setLooking({ over: i }), onPointerLeave: () => setLooking({ over: null }), onFocus: () => setLooking({ over: i }), onBlur: () => setLooking({ over: null }),
  onClick: () => { setLooking({ stop: stop === i ? null : i }); document.querySelector(".map")?.scrollIntoView({ block: "nearest", behavior: smooth() }); },
});

/** Today's walk: the same tick as on Today, also when the week's walks are done already. */
function TodayWalk({ h }: { h: Habit }) {
  const app = useApp(), { p, today } = app, amount = amountOn(p, h, today), done = did(p, h, today), far = perKm(h), step = h.type === "mins" && h.target >= 45 ? 15 : stepOf(h.target), log = (c: Change) => app.tick(h.id, [c]);
  return (
    <div className={`w-now ${h.tile} ${app.just === h.id ? "just" : ""}`}>
      <Tile x={h} />
      <div className="txt"><Priv on={isPrivate(p, h.goalId)}>{h.name}</Priv><span>{done ? "Done today" : far ? "How far today?" : "Did you walk today?"}</span></div>
      {!far ? <Tick on={done} label={spoken(app, h.name, isPrivate(p, h.goalId))} onClick={() => log({ do: "log", habitId: h.id, date: today, amount: done ? 0 : Math.max(h.target, amount), done: !done })} /> : (
        <Count names={["Less", "More"].map((x) => `${x} ${spoken(app, h.name, isPrivate(p, h.goalId))}`) as [string, string]} less={amount > 0 && (() => log(bumpHabit(p, h, today, -step)))} more={() => log(bumpHabit(p, h, today, step))} n={amount} unit={h.type === "mins" ? " min" : ` ${h.unit}`} met={done} />
      )}
    </div>
  );
}

/** The next stops. Choosing one shows it on the island. */
function Ahead({ w }: { w: Walked }) {
  const { stop } = useLooking(), leg = STOPS[w.last + 1]?.km ?? ROUND;
  return (
    <section className="w-ahead">
      <h2>Next stops</h2>
      <Way at={(w.at - STOPS[w.last].km) / (leg - STOPS[w.last].km)} />
      <ul className="w-next">
        {ahead(w, 4).map(({ stop: i, km }) => <li key={i}><button {...stopButton(i, stop)}><Icon name="flag" /><b>{STOPS[i].name}</b><span>{kmText(km)}</span></button></li>)}
      </ul>
    </section>
  );
}

function Week({ w }: { w: Walked }) {
  const { today } = useApp(), week = weekWalks(w, today), sum = week.reduce((n, d) => n + d.km, 0), top = Math.max(6, ...week.map((d) => d.km));
  return (
    <section className="w-days">
      <div className="hd"><h2>This week</h2><span>{sum ? kmText(sum) : "No walk yet"}</span></div>
      <ol className="w-week">
        {week.map(({ d, km }) => <li key={d} className={`${km ? "on" : ""} ${d === today ? "t" : ""}`} aria-label={`${longDay(d)}: ${km ? kmText(km) : "no walk"}`}><i style={{ height: km ? `${Math.max(24, (km / top) * 100)}%` : undefined }} /><span aria-hidden>{DAY_NAMES[weekday(d)][0]}</span></li>)}
      </ol>
    </section>
  );
}

/** The pictures on the stamps, made once. The first one brings the gradients for all. */
let made: { view: string; art: string }[] | null = null;
const stamps = () => (made ??= STOPS.map((_, i) => { const { view, art } = stamp(i); return { view, art: (i ? art : defs() + art).replaceAll("U-", "s-") }; }));
/** A stamp for every stop that was reached, in the colours of the day at any hour. The one that someone points at is named above them. */
function Stamps({ w }: { w: Walked }) {
  const { today } = useApp(), on = reachedOn(w), about = aboutStops(w, today), { stop, over } = useLooking(), n = on.filter(Boolean).length, named = over ?? stop;
  return (
    <section className="w-all-stamps">
      <div className="hd"><h2>Stamps</h2><span>{named === null ? `${n} of ${STOPS.length}` : [STOPS[named].name, about[named]].filter(Boolean).join(", ")}</span></div>
      <ul className="w-stamps">
        {STOPS.map((s, i) => {
          const { view, art } = stamps()[i];
          return (
            <li key={s.name}>
              <button {...stopButton(i, stop)} className={on[i] ? "got" : ""} aria-label={`${s.name}, ${on[i] ? `reached ${nearDay(on[i], today)}` : `${about[i]} from here`}`}>
                {on[i] ? <svg className="tint" data-scene="island" data-time="day" viewBox={view} aria-hidden dangerouslySetInnerHTML={{ __html: art }} /> : <Icon name="flag" />}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Which of the habits moves you. */
function Choose({ h, label }: { h: Habit | null; label: string }) {
  const { p, change, hidden } = useApp();
  return (
    <label className="w-row"><span>{label}</span>
      <select value={h?.id ?? ""} onChange={(e) => change([{ do: "walk", habitId: e.target.value, km: eachWalk(p) }])}>
        {!h && <option value="" disabled>Choose</option>}
        {p.habits.map((x) => <option key={x.id} value={x.id}>{hidden && isPrivate(p, x.goalId) ? "A private habit" : x.name}</option>)}
      </select>
    </label>
  );
}
/** What moves you, and how far one time of it goes. */
function Counts({ h }: { h: Habit }) {
  const { p, today, change } = useApp(), each = eachWalk(p), per = perKm(h), earlier = !per && !!p.profile.walk?.before && Object.keys(p.logs[h.id] ?? {}).some((d) => eachWalk(p, d) !== each), by = (n: number) => change([{ do: "walk", habitId: h.id, km: Math.min(30, Math.max(0.5, each + n)), from: today }]);
  return (
    <section className="w-set">
      <h2>What counts</h2>
      {p.habits.length > 1 && <Choose h={h} label="Habit" />}
      {per ? <p>{per === 12 ? "An hour counts as 5 km." : per === 1 ? "Every km counts." : "1,300 steps count as 1 km."}</p> : (
        <div className="w-row"><span>One walk</span>
          <Count names={["Shorter walk", "Longer walk"]} less={each > 0.5 && (() => by(-0.5))} more={each < 30 && (() => by(0.5))} n={Math.round(each * 10) / 10} unit=" km" />
        </div>
      )}
      {earlier && <p>Walks before the change keep their distance.</p>}
    </section>
  );
}

/** Lies over the island: every flag can be tapped, and a button looks from closer or further away. By keyboard the stamps do the same as the flags. */
function Flags() {
  const { stop, over } = useLooking(), far = (whole: boolean | null) => setLooking({ stop: null, whole });
  /** The flag under the pointer. The page can scroll away under a mouse that rests, and must not take the name that the keyboard asked for. */
  const under = useRef<number | null>(null), hover = (i: number | null) => { if (i !== under.current) { under.current = i; setLooking({ over: i }); } };
  const onFlag = (e: React.MouseEvent, then: (i: number | null) => void) => { if (e.target === e.currentTarget) then(flagAt(e.clientX, e.clientY)); };
  return (
    <div className="wid map" role="group" aria-label="The island" style={{ cursor: over === null ? undefined : "pointer" }}
      onPointerMove={(e) => onFlag(e, hover)} onPointerLeave={() => hover(null)} onClick={(e) => onFlag(e, (i) => { if (i !== null) setLooking({ stop: stop === i ? null : i }); })}>
      {stop !== null ? <button type="button" className="streak w-look" aria-label="Back to where you are" onClick={() => far(null)}><Icon name="arrow-left" /><b>Back</b></button> : <>
        <button type="button" className="streak w-look w-near" aria-label="Look around you" onClick={() => far(false)}><Icon name="footprints" /><b>Around you</b></button>
        <button type="button" className="streak w-look w-all" aria-label="Look at the whole island" onClick={() => far(true)}><Icon name="map" /><b>Whole island</b></button>
      </>}
    </div>
  );
}

export function WalkPage({ hello }: { hello: React.ReactNode }) {
  const { p, open } = useApp(), w = walked(p);
  useEffect(() => () => setLooking(null), []);
  return (
    <>
      <div className="top"><div className="hello">{hello}</div></div>
      <section className="panel glass">
        <div className="p-body">
          {w.habit ? <><TodayWalk h={w.habit} /><Ahead w={w} /><Week w={w} /><Stamps w={w} /><Counts h={w.habit} /></>
            : <>
              <Nothing text="No walking habit yet." more="Make one, and every tick takes you further." step="New walking habit" onClick={() => open({ kind: "habit", pre: { title: "Walk", icon: "footprints", tile: "teal", pattern: "times", times: 3 } })} />
              {p.habits.length > 0 && <Choose h={null} label="Or choose a habit" />}
            </>}
        </div>
      </section>
      <Flags />
    </>
  );
}

/** The small picture on More. It fills its box. */
export function WalkTile() {
  return <IslandAround light={useApp().light} />;
}
/** What there is to say about it in a few words, under its name on More. */
export function walkFact({ p }: View): string {
  const w = walked(p);
  return w.habit ? `${kmText(w.left)} to ${STOPS[w.next % STOPS.length].the}` : "No walks yet";
}
