import { useState } from "react";

import { clock } from "@/lib/day";
import { readTime } from "@/lib/planner/parse";
import type { Tone } from "@/lib/planner/types";

import { useApp, type Words } from "@/components/app-context";
import { Stepper } from "@/components/composer/parts";
import { Tile, type IconName } from "@/components/icon";
import { SettingsPage } from "@/components/settings";
import { HabitSettings } from "@/components/settings-habits";

import { fromTracker, type LinkName, type Round2 } from "./data";
import { Tabs } from "./parts";
import { coming, dueFollow, useRound, type SettingsTab } from "./round";

const TABS = [["look", "Look"], ["habits", "Habits"], ["reminders", "Reminders"], ["connected", "Connected"]] as const satisfies [SettingsTab, string][];
export const settingsWords = (part: SettingsTab): Words => ["Settings", { look: "How Hibi looks.", habits: "Your habits, and their order.", reminders: "When Hibi speaks up.", connected: "What fills Hibi in for you." }[part]];

/** Settings is four parts now. Each one alone fits a screen. */
export function SettingsPages({ hello }: { hello: React.ReactNode }) {
  const { part, goTo } = useRound(), tabs = <div className="s-tabs"><Tabs label="Settings" all={TABS} now={part} pick={(x) => goTo("Settings", x)} /></div>;
  if (part === "look") return <>{tabs}<SettingsPage hello={hello} /></>;
  return <>{tabs}<div className="top"><div className="hello">{hello}</div></div>{part === "habits" ? <div className="wid"><HabitSettings /></div> : <section className="panel glass"><div className="p-body">{part === "reminders" ? <Reminders /> : <Connected />}</div></section>}</>;
}

// ---------- Reminders ----------
type Kind = "morning" | "evening" | "before" | "bills";
const KINDS: [Kind, string, string, IconName, Tone][] = [
  ["morning", "The plan for today", "What is on today, in one line", "sun", "orange"],
  ["evening", "Close the day", "Only when the day is still open", "moon-star", "night"],
  ["before", "Before an event", "Interviews and Google invites too", "calendar-days", "blue"],
  ["bills", "A bill is due", "A week before, and on the day", "wallet", "teal"],
];
function Reminders() {
  const { today } = useApp(), { s, set, ring } = useRound(), { here } = s.remind, next = coming(s, today)[0], n = dueFollow(s, today).length;
  const put = (kind: Kind, x: Partial<Round2["remind"][Kind]>) => set((was) => ({ remind: { ...was.remind, [kind]: { ...was.remind[kind], ...x } } }));
  /** What each one says. The words are real, so you know what will be on your locked screen. */
  const says: Record<Kind, [string, string]> = {
    morning: ["Good morning", next?.date === today ? `${next.who} at ${clock(next.min)}${n ? `, and ${n} follow-ups` : ""}.` : "Your day is open. What is the one thing?"],
    evening: ["How was today?", "Pick a face, and the day is closed."],
    before: next ? [`${next.who} in ${s.remind.before.at} minutes`, next.sheet ? "Tap for the prep sheet." : "Tap for your checklist."] : [`Coffee with Ravi in ${s.remind.before.at} minutes`, "Corner House"],
    bills: ["A bill is due today", "Tap to tick it when it’s paid."],
  };
  const allow = () => { set((was) => ({ remind: { ...was.remind, here: !here, ...(!here && !KINDS.some(([k]) => was.remind[k].on) ? { morning: { ...was.remind.morning, on: true }, evening: { ...was.remind.evening, on: true }, before: { ...was.remind.before, on: true }, bills: { ...was.remind.bills, on: true } } : {}) } })); if (!here) ring("Reminders are on", "This is how they look."); };
  return (
    <>
      <ul className="conf">
        <li className="first"><button type="button" role="switch" aria-checked={here} onClick={allow}><span className="txt"><b>Reminders on this device</b><span>{here ? "They come even when Hibi is closed." : "Your browser asks once if that is fine."}</span></span><i className="sw" /></button></li>
        {KINDS.map(([kind, name, sub, icon, tile]) => { const x = s.remind[kind], on = here && x.on; return (
          <li key={kind} className={here ? "" : "off"}>
            <button type="button" role="switch" aria-checked={on} disabled={!here} onClick={() => put(kind, { on: !x.on })}><Tile x={{ tile, icon }} size="sm" /><span className="txt"><b>{name}</b><span>{sub}</span></span><i className="sw" /></button>
            {on && <div className="set">
              {kind === "before" ? <Stepper label="Minutes before" value={`${x.at} min before`} numeric read={(t) => { const m = parseInt(t); if (m > 0 && m <= 120) put(kind, { at: m }); }} step={(up) => put(kind, { at: Math.max(5, Math.min(120, x.at + (up ? 5 : -5))) })} />
                : <Stepper label={`${name}, time`} value={clock(x.at)} read={(t) => { const m = readTime(t); if (m != null) put(kind, { at: m }); }} step={(up) => put(kind, { at: (x.at + (up ? 15 : -15) + 1440) % 1440 })} />}
              <button type="button" className="mini" aria-label={`See an example: ${name}`} onClick={() => ring(...says[kind])}>Example</button>
            </div>}
          </li>); })}
      </ul>
      <p className="quiet">On an iPhone, put Hibi on your Home Screen first. Apple only allows reminders from there.</p>
    </>
  );
}

// ---------- Connected ----------
type About = { name: string; tile: Tone; icon: IconName | "あ"; does: string; cannot: string; steps: [string, string]; gone: string };
const LINKS: Record<LinkName, About> = {
  google: { name: "Google Calendar", tile: "blue", icon: "calendar-days", does: "Shows your invites on Today and in the Calendar.", cannot: "It can only read. Nothing changes in Google.", steps: ["In Google Calendar, open Settings, pick your calendar, and copy the “Secret address in iCal format”.", "Paste it here. Treat it like a password."], gone: "Its events are gone from Hibi" },
  michi: { name: "Michi", tile: "red", icon: "あ", does: "Ticks your habit Kanji when you studied that day.", cannot: "It sees nothing in Hibi.", steps: ["Copy this key.", "In Michi, open Settings, Hibi, and paste it."], gone: "Kanji waits for your own tick again" },
  tracker: { name: "Job tracker", tile: "teal", icon: "briefcase", does: "Sends your numbers, follow-ups and interviews to Work.", cannot: "It sees nothing in Hibi.", steps: ["Copy this key.", "Give it to the tracker on your Mac. It sends an update after every change."], gone: "Your interviews stay, the numbers are gone" },
  claude: { name: "Claude on this Mac", tile: "orange", icon: "sparkles", does: "Adds to-dos, events and wins when you ask it to.", cannot: "It can’t read, change or delete what is here.", steps: ["Copy this key.", "Give it to Claude. Then say “add this to Hibi”."], gone: "Claude can’t add anything now" },
};
const KEY = "hibi-made-up-key";
function Connected() {
  const { s, act } = useRound(), [opened, setOpened] = useState<LinkName | null>(null);
  const flip = (name: LinkName) => {
    if (!s.links[name].on) return setOpened(opened === name ? null : name);
    act(`${LINKS[name].name} is off. ${LINKS[name].gone}`, (was) => ({ links: { ...was.links, [name]: { on: false, at: "" } }, ...(name === "tracker" ? { numbers: null, follow: [] } : {}) }));
  };
  const connect = (name: LinkName) => { act(`${LINKS[name].name} is on`, (was) => ({ links: { ...was.links, [name]: { on: true, at: "Updated just now" } }, ...(name === "tracker" ? (({ numbers, follow, interviews }) => ({ numbers, follow, interviews: [...interviews, ...was.interviews.filter((x) => !interviews.some((y) => y.id === x.id))] }))(fromTracker()) : {}) })); setOpened(null); };
  return <ul className="conf links">{(Object.keys(LINKS) as LinkName[]).map((name) => { const x = LINKS[name], { on, at } = s.links[name], setting = opened === name && !on; return (
    <li key={name} className={on ? "" : "off"}>
      <button type="button" role="switch" aria-checked={on} aria-expanded={on ? undefined : setting} onClick={() => flip(name)}><Tile x={x} size="sm" /><span className="txt"><b>{x.name}</b><span className={on ? "live" : ""}>{on ? <><u />{at}</> : setting ? "Two steps" : "Off"}</span></span><i className="sw" /></button>
      {setting ? <SetUp name={name} done={() => connect(name)} /> : <p>{x.does} {x.cannot}</p>}
    </li>); })}</ul>;
}
function SetUp({ name, done }: { name: LinkName; done: () => void }) {
  const { toast } = useApp(), { steps: [one, two] } = LINKS[name], [text, setText] = useState(""), [error, setError] = useState("");
  const submit = (e: React.FormEvent) => { e.preventDefault(); if (name === "google" && !/^https:\/\/\S+\.ics$/.test(text.trim())) return setError(text.trim() ? "That isn’t the secret address. It starts with https and ends with .ics." : "Paste the address first."); done(); };
  const copy = async () => { try { await navigator.clipboard.writeText(KEY); toast("Copied"); } catch { toast("Your browser didn’t allow copying."); } };
  return (
    <form className="setup" onSubmit={submit} noValidate>
      <ol><li>{one}{name !== "google" && <span className="key"><code>{KEY}</code><button type="button" className="mini" onClick={copy}>Copy</button></span>}</li><li>{two}{name === "google" && <input type="url" autoFocus aria-label="Secret address of your Google Calendar" placeholder="https://… .ics" autoComplete="off" value={text} onChange={(e) => { setText(e.target.value); setError(""); }} />}</li></ol>
      {error && <p role="alert">{error}</p>}
      <button type="submit" className="go new">{name === "google" ? "Connect" : "Done"}</button>
    </form>
  );
}
