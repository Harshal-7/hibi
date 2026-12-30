import type { Reminder } from "@/lib/planner/types";

/**
 * Reminders in this browser. "iphone": only from the Home Screen. "unset": the server has no keys yet.
 * "away": the server can't be reached.
 */
export type Here = "asking" | "on" | "off" | "denied" | "none" | "iphone" | "unset" | "away";

const post = (body: object) => fetch("/api/push", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
const wrong = async (res: Response | null) => (res?.ok ? null : ((await res?.json().catch(() => null)) as { error?: string } | null)?.error ?? "Hibi can’t be reached. Check your connection and try again.");
/** An iPad says that it is a Mac, but a Mac has no touch screen. */
const isApple = () => /iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const mine = async () => (await (await navigator.serviceWorker.getRegistration("/"))?.pushManager.getSubscription()) ?? null;

/** How it is in this browser, and the server's key to ask with. */
export async function lookHere(): Promise<{ here: Here; key: string | null }> {
  const res = await fetch("/api/push", { cache: "no-store" }).catch(() => null), key = res?.ok ? ((await res.json()) as { key: string | null }).key : null;
  if (!res?.ok) return { here: "away", key };
  if (!key) return { here: "unset", key };
  if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window)) return { here: isApple() ? "iphone" : "none", key };
  if (Notification.permission === "denied") return { here: "denied", key };
  const device = await mine();
  if (!device || Notification.permission !== "granted") return { here: "off", key };
  // The server may have forgotten this browser. Then it is on only once it knows it again.
  return { here: (await post({ do: "on", device, again: true }))?.ok ? "on" : "off", key };
}

/** Asks, and tells the server. It answers with a first reminder. Call it right in the tap: Safari asks for nothing later. */
export async function turnOn(key: string): Promise<{ here: Here; error?: string }> {
  const may = await Notification.requestPermission();
  if (may !== "granted") return { here: may === "denied" ? "denied" : "off" };
  let device: PushSubscription;
  try {
    await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
    const { pushManager } = await navigator.serviceWorker.ready;
    // One that was made with another key of the server is of no use, and stands in the way.
    await (await pushManager.getSubscription())?.unsubscribe();
    device = await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  } catch { return { here: "off", error: "Your browser didn’t turn them on. Try again in a moment." }; }
  const error = await wrong(await post({ do: "on", device }));
  if (error) { await device.unsubscribe(); await post({ do: "off", endpoint: device.endpoint }); return { here: "off", error }; }
  return { here: "on" };
}
export async function turnOff(): Promise<void> {
  const device = await mine();
  // A device the server still knows about is dropped when the next reminder comes back.
  if (device) await Promise.all([device.unsubscribe(), post({ do: "off", endpoint: device.endpoint })]);
}
/** Shows an example here. What went wrong, or null. */
export async function example(kind: Reminder): Promise<string | null> {
  const device = await mine();
  return device ? wrong(await post({ do: "example", kind, endpoint: device.endpoint })) : "Reminders are off on this device.";
}
