import { flushSync } from "react-dom";

declare global {
  /** Newer than TypeScript's own list. */
  interface FocusOptions { focusVisible?: boolean }
}

/** The device asks for less motion. */
export const lessMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** For scrollTo and scrollIntoView. */
export const smooth = (): ScrollBehavior => (lessMotion() ? "instant" : "smooth");

/** The whole page fades into what it is after `change`. It changes at once where a browser can't do that, or the device asks for less motion. */
export function fadeTo(change: () => void) {
  if (!document.startViewTransition || lessMotion()) return change();
  const fade = document.startViewTransition(() => flushSync(change)), page = document.documentElement;
  // Until the fade is over, a tap lands on the page as a whole. It ends the fade, and goes on to what is under the finger.
  const touch = (e: PointerEvent) => {
    if (e.target !== page) return;
    fade.skipTransition();
    addEventListener("click", (c) => { if (c.target === page) document.elementFromPoint(c.clientX, c.clientY)?.dispatchEvent(new MouseEvent("click", c)); }, { once: true });
  };
  addEventListener("pointerdown", touch);
  // A tab in the background, or the next change, refuses the fade. The change is made all the same.
  fade.ready.catch(() => undefined);
  void fade.finished.finally(() => removeEventListener("pointerdown", touch));
}

let pressed = -Infinity;
/** The second half of a double click. A button whose row goes away has to ignore it, or it reaches the next row. */
export function isSecond(e: React.MouseEvent): boolean {
  const soon = e.detail > 0 && e.timeStamp - pressed < 400;
  if (!soon) pressed = e.timeStamp;
  return soon;
}
/** The same for a key that is held down. */
export const noRepeat = (e: React.KeyboardEvent) => { if (e.repeat) e.preventDefault(); };
/** Hands the focus on from a row that is about to go: to the same button of the next one, or of the one before. False when there is none. */
export function leaveRow(button: HTMLElement): boolean {
  const row = button.closest("li"), to = (row?.nextElementSibling ?? row?.previousElementSibling)?.querySelector<HTMLElement>(`.${button.classList[0]}`);
  to?.focus();
  return !!to;
}
/** Focus, with the cursor behind the words that are there already. */
export function focusEnd(field: HTMLElement | null | undefined) {
  field?.focus({ preventScroll: true });
  if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) field.setSelectionRange(field.value.length, field.value.length);
}
/** The second half of a double tap lands where the first one closed a sheet. It must not press what was behind. */
export function ignoreSecond(first: MouseEvent | null, ms = 350) {
  if (!first?.detail || performance.now() - first.timeStamp > ms) return;
  const stop = (e: MouseEvent) => { if (e.detail && Math.hypot(e.clientX - first.clientX, e.clientY - first.clientY) < 30) { e.stopPropagation(); e.preventDefault(); } };
  document.addEventListener("click", stop, true);
  setTimeout(() => document.removeEventListener("click", stop, true), ms);
}
/** A line of Today that answers itself with this click. What comes up in its place must not get the second half of a double click. */
export function leaveLine(e: React.MouseEvent) {
  ignoreSecond(e.nativeEvent);
  e.currentTarget.closest<HTMLElement>(".scroll")?.focus({ preventScroll: true });
}
/** Measures now, and again whenever one of these boxes gets another size. Gives back how to stop. */
export function watchSize(measure: () => void, ...boxes: (Element | null)[]): () => void {
  const watch = new ResizeObserver(measure);
  for (const box of boxes) if (box) watch.observe(box);
  measure();
  return () => watch.disconnect();
}
