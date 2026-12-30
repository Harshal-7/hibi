import { useEffect, useState } from "react";

import { clock } from "@/lib/day";
import { readTime } from "@/lib/planner/parse";
import { REMINDERS, type Reminder, type Tone } from "@/lib/planner/types";
import { example, lookHere, turnOff, turnOn, type Here } from "@/lib/remind/browser";

import { useApp } from "./app-context";
import { Stepper } from "./composer/parts";
import { Tile, type IconName } from "./icon";

const ABOUT: Record<Reminder, { name: string; sub: string; tile: Tone; icon: IconName }> = {
  morning: { name: "The plan for today", sub: "What is on today, in one line", tile: "orange", icon: "sun" },
  evening: { name: "Close the day", sub: "Only when the day is still open", tile: "night", icon: "moon-star" },
  before: { name: "Before an event", sub: "Interviews and Google invites too", tile: "blue", icon: "calendar-days" },
  bills: { name: "A bill is due", sub: "A week before, and on the day", tile: "teal", icon: "wallet" },
};
/** What the first line says. The last four say what to do. */
const HERE: Record<Here, string> = {
  asking: "One moment.", on: "They come even when Hibi is closed.", off: "Your browser asks once if that is fine.",
  denied: "They are blocked here. Allow notifications for Hibi in the settings of your browser or phone, then tap this again.",
  none: "This browser can’t show reminders. Open Hibi in Chrome, Edge, Firefox or Safari.",
  iphone: "Tap Share, then Add to Home Screen. Open Hibi from there and turn this on.",
  unset: "Reminders aren’t set up on the server yet. Everything else works as before.",
  away: "Hibi can’t be reached right now. Check your connection, then open this page again.",
};

/** When Hibi speaks up. The switches and times are for all your devices, and each device is turned on by itself. */
export function ReminderSettings() {
  const { p, change, toast } = useApp(), { remind } = p.profile, [{ here, key }, setHere] = useState<{ here: Here; key: string | null }>({ here: "asking", key: null }), [busy, setBusy] = useState(false);
  useEffect(() => {
    let gone = false;
    void lookHere().then((x) => { if (!gone) setHere(x); });
    return () => { gone = true; };
  }, []);
  const on = here === "on", can = !!key && ["on", "off", "denied"].includes(here);
  const put = (kind: Reminder, x: Partial<{ on: boolean; at: number }>) => change([{ do: "remind", [kind]: { ...remind[kind], ...x } }]);
  /** Runs one thing at a time: the browser may take a while to ask. */
  const wait = async (what: () => Promise<void>) => { if (busy) return; setBusy(true); try { await what(); } finally { setBusy(false); } };
  const flip = () => wait(async () => {
    if (on) { await turnOff(); setHere({ here: "off", key }); toast("Reminders are off on this device"); return; }
    const now = await turnOn(key!);
    setHere({ here: now.here, key });
    if (now.error) toast(now.error);
    // On without a single one of them would never say a thing.
    else if (now.here === "on" && !REMINDERS.some((x) => remind[x].on)) change([{ do: "remind", ...Object.fromEntries(REMINDERS.map((x) => [x, { ...remind[x], on: true }])) }]);
  });
  const show = (kind: Reminder) => wait(async () => { toast((await example(kind)) ?? "Sent. It comes in a moment."); });
  return (
    <>
      <ul className="conf">
        <li className="first"><button type="button" role="switch" aria-checked={on} aria-busy={busy || here === "asking"} disabled={!can} onClick={flip}><span className="txt"><b>Reminders on this device</b><span role="status">{HERE[here]}</span></span><i className="sw" /></button></li>
        {REMINDERS.map((kind) => { const { name, sub, ...tile } = ABOUT[kind], x = remind[kind], shown = on && x.on; return (
          <li key={kind} className={on ? "" : "off"}>
            <button type="button" role="switch" aria-checked={shown} disabled={!on} onClick={() => put(kind, { on: !x.on })}><Tile x={tile} size="sm" /><span className="txt"><b>{name}</b><span>{sub}</span></span><i className="sw" /></button>
            {shown && <div className="set">
              {kind === "before" ? <Stepper label="Minutes before" value={`${x.at} min before`} numeric read={(t) => { const m = parseInt(t); if (m > 0 && m <= 120) put(kind, { at: m }); }} step={(up) => put(kind, { at: Math.max(5, Math.min(120, x.at + (up ? 5 : -5))) })} />
                : <Stepper label={`${name}, time`} value={clock(x.at)} read={(t) => { const m = readTime(t); if (m != null) put(kind, { at: m }); }} step={(up) => put(kind, { at: (x.at + (up ? 15 : -15) + 1440) % 1440 })} />}
              <button type="button" className="mini" aria-label={`See an example: ${name}`} onClick={() => show(kind)}>Example</button>
            </div>}
          </li>); })}
      </ul>
      {here !== "iphone" && <p className="quiet">On an iPhone, put Hibi on your Home Screen first. Apple only allows reminders from there.</p>}
    </>
  );
}
