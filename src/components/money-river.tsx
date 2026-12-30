"use client";

import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";

import { dayNo, daysInMonth, monthName } from "@/lib/day";
import { watchSize } from "@/lib/dom";
import type { Water } from "@/lib/planner/money-course";
import { fullness, rupees, shortRupees, type Month, type Share } from "@/lib/planner/money";
import { houseBox, labelBox, planRiver, type Label, type Room } from "@/lib/planner/money-plan";
import type { Flow } from "@/lib/planner/types";

import { useApp } from "./app-context";
import { Priv } from "./bits";
import { Icon, Tile } from "./icon";
import { armOf, backdrop, current, farms, freeOf, river, skin, things } from "./money-land";

const water = (xs: Share[]): Water[] => xs.map(({ flow, amount }) => ({ id: flow.id, amount }));
const px = (x: string) => parseFloat(x) || 0;

/** Reads the room from money.css: how wide it is, how high at least, what lies over its sides (its padding), and where the title over its sky ends. */
function useRoom() {
  const ref = useRef<HTMLElement>(null), [room, setRoom] = useState<Room | null>(null);
  useLayoutEffect(() => {
    const el = ref.current!, title = el.closest(".scroll")!.querySelector(".hello");
    const measure = () => {
      const box = el.getBoundingClientRect(), style = getComputedStyle(el), words = title?.getBoundingClientRect(), over = words && words.left < box.right && words.right > box.left ? words.bottom - box.top : 0;
      // A phone doesn't show it beside Bills and Budget.
      if (!box.width) return;
      const next: Room = { w: Math.round(box.width), h: px(style.minHeight) || null, left: px(style.paddingLeft), right: Math.round(box.width) - px(style.paddingRight), sky: Math.round(Math.max(px(style.paddingTop), over > 0 && over < 420 ? over + px(style.getPropertyValue("--hills")) : 0)) };
      setRoom((was) => (was && (Object.keys(next) as (keyof Room)[]).every((k) => was[k] === next[k]) ? was : next));
    };
    return watchSize(measure, el, el.parentElement, title);
  }, []);
  return [ref, room] as const;
}

/** A number that moves when it changes. */
const Live = ({ n, text }: { n: number; text: string }) => { const [first] = useState(n); return <span key={n} className={n === first ? "" : "up"}>{text}</span>; };
/** The label of a branch. A tap adds to it. On the first visit it only shows what will be. */
function PlaceName({ at, stream: { flow, amount }, tap, point }: { at: Label; stream: Share; tap?: () => void; point: (on: boolean) => void }) {
  const { hidden } = useApp(), says = <><Tile x={flow} size="sm" /><span><b>{flow.name}</b>{(tap || amount > 0) && <Priv as="span"><Live n={amount} text={shortRupees(amount)} /></Priv>}</span></>;
  return (
    <li className={at.tie} style={{ "--x": `${at.x}px`, "--y": `${at.y}px`, "--max": `${at.max}px` } as React.CSSProperties}>
      {tap ? <button type="button" className="m-label" aria-label={`${flow.name}, ${hidden ? "amount hidden" : rupees(amount)}. Add an amount`} onClick={tap} onPointerEnter={(e) => { if (e.pointerType === "mouse") point(true); }} onPointerLeave={() => point(false)} onFocus={(e) => point(e.target.matches(":focus-visible"))} onBlur={() => point(false)}>{says}</button> : <div className="m-label">{says}</div>}
    </li>
  );
}
/** What reaches the sea. On a phone it also leads to the list below. Until something comes in, it asks for that. */
export function Sum({ m, now, list, add }: { m: Month; now: boolean; list?: () => void; add?: () => void }) {
  const month = monthName(m.month), says = m.left < 0 ? "more went out than came in" : now ? `left in ${month}` : `was left in ${month}`;
  if (!m.got && add) return <div className="m-sum"><p>{m.gone ? <><Priv>{rupees(m.gone)}</Priv> went out, nothing came in.</> : "Nothing has come in yet."}</p><button type="button" className="go new" onClick={add}><Icon name="plus" weight={2.6} />Add what came in</button></div>;
  if (!m.got && !m.gone) return null;
  return <div className="m-sum"><Priv><Live n={m.left} text={rupees(m.left)} /></Priv><span>{says}{list && <button type="button" className="thin" aria-label={`Everything in ${month}`} onClick={list}><Icon name="chevron-down" weight={2.8} /></button>}</span></div>;
}

/** The month as a river: what comes in, a branch for every place it goes to, and what is left for the sea. */
export function River({ month: m, today, tap, children }: { month: Month; today: string | null; tap?: (flow: Flow) => void; children?: React.ReactNode }) {
  const app = useApp(), { p, light } = app, { scene } = p.profile.look, id = useId(), [ref, room] = useRoom(), full = fullness(p, m, app.today);
  const plan = useMemo(() => room && planRiver({ ...room, full }, water(m.ins), water(m.outs)), [room, m, full]);
  const [under, flow, over] = useMemo(() => {
    if (!plan) return [];
    const flows = new Map([...m.ins, ...m.outs].map((s) => [s.flow.id, s.flow])), taken = [...plan.labels.map(labelBox), ...plan.houses.map(houseBox)], fields = farms(plan, freeOf(plan.course, taken), scene), free = freeOf(plan.course, [...taken, ...fields.taken]);
    const places = plan.houses.map((x) => ({ ...x, icon: flows.get(x.id)!.icon, tile: flows.get(x.id)!.tile }));
    const day = today ? { on: dayNo(today), of: daysInMonth(today) } : null;
    return [backdrop(plan, scene) + fields.art + river(plan, plan.course), current(plan.course), things(plan, plan.course, free, places, scene, day)].map((x) => x.replaceAll("U-", `${id}-`));
  }, [plan, m, scene, today, id]);
  const all = [...m.ins, ...m.outs], [hot, setHot] = useState<string | null>(null), [seen, setSeen] = useState(m), [grew, setGrew] = useState<Share | null>(null);
  // An amount that was just added flashes all the way down its arm.
  if (seen !== m) {
    const had = new Map([...seen.ins, ...seen.outs].map((s) => [s.flow.id, s.amount]));
    setSeen(m);
    setGrew(seen.month === m.month ? all.find((s) => s.amount > (had.get(s.flow.id) ?? 0)) ?? null : null);
  }
  return (
    <section ref={ref} className="wid river" data-big={plan?.big} data-flat={plan?.flat} data-tall={!!plan && !!room?.h && plan.h > room.h} aria-label="The month as a river" style={{ ...skin(light), ...(plan && { "--h": `${plan.h}px`, "--sea": `${plan.sea}px` }) } as React.CSSProperties}>
      {plan && <>
        {[under, flow, over].map((art = "", i) => <svg key={i} viewBox={`0 0 ${plan.w} ${plan.h}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: art }} />)}
        <svg className="m-arm" viewBox={`0 0 ${plan.w} ${plan.h}`} aria-hidden="true">{hot && <path d={armOf(plan.course, hot)} />}{grew && <path key={`${grew.flow.id}${grew.amount}`} className="new" d={armOf(plan.course, grew.flow.id)} />}</svg>
        <ul>{plan.labels.map((at, i) => <PlaceName key={at.id} at={at} stream={all[i]} tap={tap && (() => tap(all[i].flow))} point={(on) => setHot(on ? at.id : null)} />)}</ul>
        {children}
      </>}
    </section>
  );
}
