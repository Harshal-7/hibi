import { applyAll, applyChange } from "@/lib/planner/changes";
import type { Change, Planner } from "@/lib/planner/types";

/**
 * The planner in the browser. A change shows at once and waits in an outbox until the server has it, so
 * a tick made on the train is not lost: the outbox is kept in this browser and sent when it can be.
 * Sending something twice is harmless (see applyChange), so it only leaves the outbox after an answer.
 */
type Waiting = { cid: string; change: Change };
const KEY = "hibi-outbox", BATCH = 200, STALE_MS = 20_000;

/** A full load on purpose: the session is over, so nothing of the planner should stay in memory. The outbox waits. */
const toSignIn = () => window.location.assign(new URL(`/sign-in?next=${encodeURIComponent(location.pathname)}`, location.origin));

export type Saving = "saved" | "waiting";

export class Store {
  saving: Saving = "saved";
  private subs = new Set<() => void>();
  private memory: Waiting[] = [];
  private busy = false;
  private again = false;
  private tries = 0;
  private version = 0;
  private loadedAt = Date.now();
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(public planner: Planner, private readonly onRefused: () => void) {}

  subscribe = (fn: () => void) => { this.subs.add(fn); return () => { this.subs.delete(fn); }; };
  get = () => this.planner;
  getSaving = () => this.saving;

  /** After the first paint: puts back what an earlier visit couldn't send, and starts listening. */
  start(): () => void {
    const left = this.read();
    if (left.length) { this.set(applyAll(this.planner, left.map((w) => w.change))); void this.flush(); }
    const wake = () => { if (document.visibilityState === "visible") { void this.flush(); void this.refresh(); } };
    addEventListener("online", wake);
    addEventListener("focus", wake);
    document.addEventListener("visibilitychange", wake);
    return () => { removeEventListener("online", wake); removeEventListener("focus", wake); document.removeEventListener("visibilitychange", wake); clearTimeout(this.timer); };
  }

  change(changes: Change[]) {
    if (!changes.length) return;
    this.version++;
    this.write([...this.read(), ...changes.map((change) => ({ cid: crypto.randomUUID(), change }))]);
    this.set(changes.reduce(applyChange, this.planner));
    void this.flush();
  }

  /** Sends the outbox. True when nothing is left in it. */
  async flush(): Promise<boolean> {
    if (this.busy) { this.again = true; return false; }
    this.busy = true;
    clearTimeout(this.timer);
    try {
      do {
        this.again = false;
        for (let batch = this.read().slice(0, BATCH); batch.length; batch = this.read().slice(0, BATCH)) {
          const res = await fetch("/api/changes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ changes: batch }) });
          if (res.status === 401) { toSignIn(); return false; }
          if (!res.ok) throw new Error(`Saving failed: ${res.status}`);
          const { refused } = (await res.json()) as { refused: string[] }, sent = new Set(batch.map((w) => w.cid));
          this.write(this.read().filter((w) => !sent.has(w.cid)));
          if (refused.length) { this.onRefused(); this.loadedAt = 0; void this.refresh(); }
        }
      } while (this.again);
      this.tries = 0;
      this.setSaving("saved");
      return true;
    } catch {
      this.setSaving("waiting");
      this.timer = setTimeout(() => void this.flush(), Math.min(60_000, 2000 * 2 ** this.tries++));
      return false;
    } finally {
      this.busy = false;
    }
  }

  /** Picks up what another device saved, unless something here is still on its way. */
  async refresh(now = false) {
    if ((!now && Date.now() - this.loadedAt < STALE_MS) || this.read().length) return;
    const before = this.version;
    this.loadedAt = Date.now();
    try {
      const res = await fetch("/api/planner", { cache: "no-store" });
      if (res.status === 401) return toSignIn();
      if (res.ok) { const fresh = (await res.json()) as Planner; if (before === this.version) this.set(fresh); }
    } catch { /* offline: what is on screen stays */ }
  }

  private set(planner: Planner) { this.planner = planner; this.subs.forEach((f) => f()); }
  private setSaving(s: Saving) { if (s !== this.saving) { this.saving = s; this.subs.forEach((f) => f()); } }
  private read(): Waiting[] {
    try { return JSON.parse(localStorage.getItem(KEY) ?? "[]") as Waiting[]; } catch { return this.memory; }
  }
  private write(list: Waiting[]) {
    this.memory = list;
    try { if (list.length) localStorage.setItem(KEY, JSON.stringify(list)); else localStorage.removeItem(KEY); } catch { /* private window: memory only */ }
  }
}
