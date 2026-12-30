"use client";

import { useSyncExternalStore } from "react";

import { photoId } from "@/lib/planner/board";
import type { Pin } from "@/lib/planner/types";

import { newId } from "./app-context";

/** The longer side of a photo that is sent, and how many bytes it may have. */
const SIDE = 1200, MOST = 300_000;
/** The same for its small copy. */
const SMALL_SIDE = 400, SMALL_MOST = 40_000;
/** A photo added in this visit, or left over from the last one: where to see it, and whether the server has it. */
type Fresh = { url: string; state: "sending" | "waiting" | "sent" };

// ---------- Making it small ----------
const drawn = (canvas: HTMLCanvasElement, type: string, quality: number) => new Promise<Blob | null>((done) => canvas.toBlob(done, type, quality));
/** A photo small enough to send, turned the right way. Drawing it anew also leaves out where it was taken. */
async function shrink(file: Blob, side = SIDE, most = MOST): Promise<{ blob: Blob; w: number; h: number }> {
  const url = URL.createObjectURL(file), img = new Image(), canvas = document.createElement("canvas");
  try {
    img.src = url;
    await img.decode();
    if (!img.naturalWidth) throw new Error("A picture without a size");
    for (let scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight)); scale > 0.01; scale *= 0.8) {
      const w = (canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))), h = (canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))), pen = canvas.getContext("2d")!;
      pen.imageSmoothingQuality = "high";
      // Behind a cut-out there is paper, not black.
      pen.fillStyle = "#fff";
      pen.fillRect(0, 0, w, h);
      pen.drawImage(img, 0, 0, w, h);
      for (const quality of [0.84, 0.74, 0.6]) {
        // A browser that can't write webp answers with png.
        const webp = await drawn(canvas, "image/webp", quality), blob = webp?.type === "image/webp" ? webp : await drawn(canvas, "image/jpeg", quality);
        if (blob && blob.size <= most) return { blob, w, h };
      }
    }
    throw new Error("A picture that can't be drawn");
  } finally { URL.revokeObjectURL(url); }
}

// ---------- What waits is kept in this browser ----------
/** As bytes: a private window of Safari keeps no Blob. */
type Kept = { type: string; bytes: ArrayBuffer };
function shelf<T>(mode: IDBTransactionMode, ask: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((done, fail) => {
    const open = indexedDB.open("hibi", 1);
    open.onupgradeneeded = () => { open.result.createObjectStore("photos"); };
    open.onerror = () => fail(open.error);
    open.onsuccess = () => {
      const db = open.result, job = db.transaction("photos", mode), answer = ask(job.objectStore("photos"));
      job.oncomplete = () => { db.close(); done(answer.result); };
      job.onerror = job.onabort = () => { db.close(); fail(job.error); };
    };
  });
}

const fresh = new Map<string, Fresh>(), left = new Map<string, Blob>(), subs = new Set<() => void>();
let busy = false, tries = 0, timer: ReturnType<typeof setTimeout> | undefined;
const show = (id: string, state: Fresh["state"], url = fresh.get(id)?.url ?? "") => { fresh.set(id, { url, state }); subs.forEach((f) => f()); };

/** Sends what waits, one after the other, and tries again later when it can't. Sending one twice does no harm. */
async function flush() {
  if (busy) return;
  busy = true;
  clearTimeout(timer);
  for (const [id, blob] of left) {
    show(id, "sending");
    const answer = await fetch(`/api/photos/${id}`, { method: "PUT", headers: { "content-type": blob.type }, body: blob }).then((r) => r.status, () => 0);
    // The small copy is only a saving: without it the photo itself is shown.
    const small = answer === 200 && (await shrink(blob, SMALL_SIDE, SMALL_MOST).catch(() => null))?.blob;
    if (small) await fetch(`/api/photos/${id}?small`, { method: "PUT", headers: { "content-type": small.type }, body: small }).catch(() => undefined);
    show(id, answer === 200 ? "sent" : "waiting");
    // 400: it will never take this one.
    if (answer !== 200 && answer !== 400) continue;
    left.delete(id);
    await shelf("readwrite", (s) => s.delete(id)).catch(() => undefined);
  }
  busy = false;
  if (left.size) timer = setTimeout(() => void flush(), Math.min(60_000, 3000 * 2 ** tries++)); else tries = 0;
}

/** Makes a photo small, shows it and starts to send it. Gives its id, or null when the file isn't a photo this browser can read. */
export async function addPhoto(file: Blob): Promise<string | null> {
  const small = await shrink(file).catch(() => null);
  if (!small) return null;
  const id = photoId(newId(), small.w, small.h);
  left.set(id, small.blob);
  show(id, "sending", URL.createObjectURL(small.blob));
  const kept: Kept = { type: small.blob.type, bytes: await small.blob.arrayBuffer() };
  await shelf("readwrite", (s) => s.put(kept, id)).catch(() => undefined);
  void flush();
  return id;
}

/** Sends what an earlier visit couldn't, now and whenever the connection is back. Gives its clean-up. */
export function sendPhotos(): () => void {
  let on = true;
  void (async () => {
    try {
      const ids = (await shelf("readonly", (s) => s.getAllKeys())) as string[], kept = await shelf<Kept[]>("readonly", (s) => s.getAll());
      if (!on) return;
      ids.forEach((id, i) => { if (left.has(id) || !kept[i]) return; const blob = new Blob([kept[i].bytes], { type: kept[i].type }); left.set(id, blob); show(id, "waiting", URL.createObjectURL(blob)); });
      if (left.size) void flush();
    } catch { /* No place to keep them in this browser: then nothing is left over either. */ }
  })();
  const wake = () => { if (left.size && document.visibilityState === "visible") void flush(); };
  addEventListener("online", wake);
  document.addEventListener("visibilitychange", wake);
  return () => { on = false; clearTimeout(timer); removeEventListener("online", wake); document.removeEventListener("visibilitychange", wake); };
}

const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useFresh = (id: string | null) => useSyncExternalStore(subscribe, () => (id ? fresh.get(id) : undefined), () => undefined);
/** How many of the photos on the board are not sent yet, because they can't be. */
export const useWaiting = (pins: Pin[]) => useSyncExternalStore(subscribe, () => pins.filter((x) => x.picture && fresh.get(x.picture)?.state === "waiting").length, () => 0);
/** Some photos on the board are only in this browser so far. */
export const photosLeft = (pins: Pin[]) => pins.some((x) => x.picture && left.has(x.picture));
