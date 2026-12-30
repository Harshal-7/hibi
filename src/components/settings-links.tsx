import { useState } from "react";

import { sinceText, type Day } from "@/lib/day";
import { michiHabit } from "@/lib/links/habit";
import { isPrivate } from "@/lib/planner/rules";
import { LINKS, type LinkName, type Mark, type Tone } from "@/lib/planner/types";

import { useApp } from "./app-context";
import { Priv } from "./bits";
import { Tile, type IconName } from "./icon";

type About = { name: string; tile: Tone; icon: IconName | Mark; does: string; cannot: string; /** What turning it off means. */ gone: string; /** What stays when it is forgotten. */ stays: string };
const ABOUT: Record<LinkName, About> = {
  google: { name: "Google Calendar", tile: "blue", icon: "calendar-days", does: "Shows your invites on Today and in the Calendar.", cannot: "It can only read. Nothing changes in Google.", gone: "Its events are gone from Hibi", stays: "Google keeps its events" },
  michi: { name: "Michi", tile: "red", icon: "あ", does: "Ticks your habit Kanji when you studied that day.", cannot: "It sees nothing in Hibi.", gone: "Kanji waits for your own tick again", stays: "The days it ticked stay" },
  tracker: { name: "Job tracker", tile: "teal", icon: "briefcase", does: "Sends your numbers, follow-ups and interviews to Work.", cannot: "It sees nothing in Hibi.", gone: "What it sent already stays", stays: "Your interviews and follow-ups stay" },
  claude: { name: "Claude on this Mac", tile: "orange", icon: "sparkles", does: "Adds to-dos, events and wins when you ask it to.", cannot: "It can’t read, change or delete what is here.", gone: "Claude can’t add anything now", stays: "What it added stays" },
};
/** "today at 9:04 am", and the last two never part. */
const since = (at: string, today: Day) => sinceText(at, today).replace(/ (?=[ap]m$)/, "\u00a0");
const AWAY = "Hibi can’t be reached. Check your connection and try again.";
/** What went wrong, or null. */
async function ask(name: LinkName, method: "POST" | "DELETE", body?: object): Promise<string | null> {
  try {
    const res = await fetch(`/api/links/${name}`, { method, headers: { "content-type": "application/json" }, body: body && JSON.stringify(body) });
    return res.ok ? null : ((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? AWAY;
  } catch { return AWAY; }
}
/** 32 random bytes. The server keeps only a hash of it, so it can never be shown again. */
const newKey = () => `hibi_${btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll("+", "-").replaceAll("/", "_").replace("=", "")}`;

/** What fills Hibi in. Turning one off only pauses it. */
export function LinkSettings() {
  const { p, today, change, toast, refresh } = useApp(), [setting, setSetting] = useState<LinkName | null>(null), [more, setMore] = useState<LinkName | null>(null), [busy, setBusy] = useState(false);
  const flip = (name: LinkName) => {
    const link = p.links[name], { name: called, gone } = ABOUT[name];
    if (!link) return setSetting(setting === name ? null : name);
    change([{ do: "link", name, on: !link.on }]);
    if (link.on) toast(`${called} is off. ${gone}`, [{ do: "link", name, on: true }]);
    else toast(`${called} is on`);
  };
  const forget = async (name: LinkName) => {
    const error = await ask(name, "DELETE");
    if (!error) await refresh();
    setMore(null);
    toast(error ?? `${ABOUT[name].name} is forgotten. ${ABOUT[name].stays}`);
  };
  const again = async () => {
    setBusy(true);
    const error = await ask("google", "POST", { read: true, force: true });
    await refresh();
    setBusy(false);
    if (error) toast(error);
  };
  const habit = michiHabit(p.habits), does = (name: LinkName) => (name === "michi" && habit ? <>Ticks your habit <Priv as="span" on={isPrivate(p, habit.goalId)}>{habit.name}</Priv> when you studied that day.</> : ABOUT[name].does);
  return (
    <ul className="conf links">{LINKS.map((name) => {
      const x = ABOUT[name], link = p.links[name], on = !!link?.on, open = setting === name, fresh = name === "google" ? "Use a new address" : "Use a new key";
      const setUp = () => { setSetting(name); setMore(null); };
      return (
        <li key={name} className={on ? "" : "off"}>
          <button type="button" role="switch" aria-checked={on} aria-expanded={link ? undefined : open} onClick={() => flip(name)}><Tile x={x} size="sm" /><span className="txt"><b>{x.name}</b><span className={on ? `live${link?.problem ? " bad" : ""}` : ""}>{on ? <><u />{link?.problem ? "Needs a look" : link?.at ? `Updated ${since(link.at, today)}` : "Waits for the first update"}</> : open && !link ? (name === "tracker" ? "Three steps" : "Two steps") : link ? "Paused" : "Off"}</span></span><i className="sw" /></button>
          {open && name === "tracker" ? <TrackerSetUp anew={!!link} close={() => setSetting(null)} /> : open ? <SetUp name={name} anew={!!link} close={() => setSetting(null)} /> : <>
            {on && link?.problem && <div className="wrong"><p role="status">{link.problem}{link.at && ` The last time it worked was ${since(link.at, today)}. What came until then is still here.`}</p>{name === "google" && <button type="button" className="mini" disabled={busy} onClick={again}>{busy ? "Reading…" : "Try again"}</button>}<button type="button" className="mini" onClick={setUp}>{fresh}</button></div>}
            <p>{does(name)} {x.cannot}{link && <> <button type="button" className="lk" aria-expanded={more === name} aria-label={`Change the link to ${x.name}`} onClick={() => setMore(more === name ? null : name)}>Change</button></>}</p>
            {link && more === name && <div className="acts">{!(on && link.problem) && <button type="button" className="mini" onClick={setUp}>{fresh}</button>}<button type="button" className="mini" onClick={() => forget(name)}>Forget it</button></div>}
          </>}
        </li>);
    })}</ul>
  );
}

/** Something to copy, with its button. */
function Copy({ label, text }: { label: string; text: string }) {
  const { toast } = useApp();
  const copy = async () => { try { await navigator.clipboard.writeText(text); toast("Copied"); } catch { toast("Your browser didn’t allow copying."); } };
  return <span className="key"><code>{text}</code><button type="button" className="mini" aria-label={`Copy ${label}`} onClick={copy}>Copy</button></span>;
}
/** Goes to the clipboard, or false. The text may still be on its way: Safari only allows it right at the tap. */
async function toClipboard(text: string | Promise<string>): Promise<boolean> {
  try {
    if (typeof text === "string") await navigator.clipboard.writeText(text);
    else await navigator.clipboard.write([new ClipboardItem({ "text/plain": text.then((x) => new Blob([x], { type: "text/plain" })) })]);
    return true;
  } catch { return false; }
}
/** The script for a Google sheet (public/hibi-sheet.txt). Signed out, the sign-in page would come instead. */
async function sheetScript(): Promise<string> {
  const res = await fetch("/hibi-sheet.txt", { cache: "no-store" });
  if (!res.ok || res.redirected) throw new Error("There is no script.");
  return res.text();
}
/**
 * The job tracker lives in a Google sheet, or in a file on this Mac. For the sheet the key counts from the moment it is
 * copied, as it is pasted there before anyone is done here. So "Done" only closes, and never takes away a key that is needed.
 */
function TrackerSetUp({ anew, close }: { anew: boolean; close: () => void }) {
  const { toast, refresh } = useApp(), [mac, setMac] = useState(false), [had] = useState(anew), [key] = useState(newKey), [kept, setKept] = useState(false), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const copyScript = async () => {
    const script = sheetScript(), copied = await toClipboard(script);
    toast(copied ? "Script copied" : await script.then(() => "Your browser didn’t allow copying.", () => AWAY));
  };
  const copyKey = async () => {
    if (busy) return;
    const copying = toClipboard(key);
    setError("");
    if (!kept) {
      setBusy(true);
      const wrong = await ask("tracker", "POST", { key });
      setBusy(false);
      if (wrong) return setError(wrong);
      setKept(true);
      await refresh();
    }
    toast((await copying) ? "Key copied" : "Your browser didn’t allow copying. Select the key and copy it yourself.");
  };
  const done = (e: React.FormEvent) => {
    e.preventDefault();
    if (!kept) return setError("Copy the key first. It works from then on.");
    close();
    toast(`${ABOUT.tracker.name} is on`);
  };
  const way = <p className="or">{mac ? "Is it in a Google sheet?" : "Is it a file on this Mac?"} <button type="button" className="lk" onClick={() => setMac(!mac)}>{mac ? "From the sheet instead" : "From this Mac instead"}</button></p>;
  if (mac) return <SetUp name="tracker" anew={anew} close={close}>{way}</SetUp>;
  return (
    <form className="setup" onSubmit={done}>
      <ol>
        <li>On a computer, open your Google sheet, then Extensions, Apps Script. Delete what is there, paste this script and save it.{had && " If it is there already, go on with step 2."}<span className="key"><code>The script</code><button type="button" className="mini" onClick={copyScript}>Copy the script</button></span></li>
        <li>Copy this key. It is only shown now{had ? ", and the old one stops working" : ""}.<span className="key"><code>{key}</code><button type="button" className="mini" aria-label="Copy the key" disabled={busy} onClick={copyKey}>Copy</button></span></li>
        <li>Reload the sheet. Open its new menu Hibi and pick Connect. Google asks once for permission. Then paste the key, and tap Done here.</li>
      </ol>
      {error && <p role="alert">{error}</p>}
      <div className="s-do"><button type="submit" className="go new">Done</button>{had && !kept && <button type="button" className="mini" onClick={close}>Cancel</button>}</div>
      {!kept && way}
    </form>
  );
}
/** The two steps. A key counts from the moment "Done" is tapped, and is gone from here then. */
function SetUp({ name, anew, close, children }: { name: LinkName; anew: boolean; close: () => void; children?: React.ReactNode }) {
  const { toast, refresh } = useApp(), [key] = useState(newKey), [text, setText] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false), google = name === "google";
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (google && !text.trim()) return setError("Paste the address first.");
    setBusy(true);
    const wrong = await ask(name, "POST", google ? { address: text } : { key });
    if (wrong) { setBusy(false); return setError(wrong); }
    await refresh();
    close();
    toast(`${ABOUT[name].name} is on`);
  };
  return (
    <form className="setup" onSubmit={submit} noValidate>
      <ol>
        {google ? <><li>In Google Calendar, open Settings, pick your calendar, and copy the “Secret address in iCal format”.</li><li>Paste it here. Treat it like a password.<input type="url" autoFocus aria-label="Secret address of your Google Calendar" placeholder="https://… .ics" autoComplete="off" value={text} onChange={(e) => { setText(e.target.value); setError(""); }} /></li></>
          : <><li>Copy this key. It is only shown now{anew ? ", and the old one stops working" : ""}.<Copy label="the key" text={key} /></li><li>{name === "michi" ? "In Michi, open Settings, Hibi, and paste it." : <>Run this in Terminal on your Mac. It asks for the key twice, so paste it twice.{name === "claude" && " Then say “add this to Hibi” to Claude."}<Copy label="the command" text={`security add-generic-password -U -a hibi -s hibi-${name} -w`} /></>}</li></>}
      </ol>
      {error && <p role="alert">{error}</p>}
      <div className="s-do"><button type="submit" className="go new" disabled={busy}>{google ? (busy ? "Connecting…" : "Connect") : "Done"}</button>{anew && <button type="button" className="mini" onClick={close}>Cancel</button>}</div>
      {children}
    </form>
  );
}
