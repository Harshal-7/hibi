const GROUPS = "[role=group],[role=tablist]", SCROLLERS = ".c-weeks,.c-months,.c-row,.c-marks,.c-tray>div", CHOSEN = "input,[aria-pressed=true],[aria-selected=true]";
const middle = (x: Element) => { const r = x.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
/** How far `v` is outside of a stretch. */
const gap = (v: number, from: number, to: number) => Math.max(0, from - v, v - to);
/** Not scrolled out of sight. */
const inSight = (x: HTMLElement) => {
  const r = x.closest(SCROLLERS)?.getBoundingClientRect(), [a, b] = middle(x);
  return !!x.offsetParent && (!r || (a > r.left && a < r.right && b > r.top && b < r.bottom));
};

/** Tab goes from group to group, so a calendar is one stop and not a hundred. Arrow keys go to the nearest button that way: left and right stay in their row. A tray opens as soon as you are on its button. */
export function steer(e: React.KeyboardEvent<HTMLElement>) {
  const from = e.target as HTMLElement, form = e.currentTarget, way = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
  let to: HTMLElement | null = null;
  if (e.key === "Tab") {
    const stops = new Map<Element, HTMLElement>(), home = (x: Element) => x.closest(GROUPS) ?? x;
    for (const x of form.querySelectorAll<HTMLElement>(":is(button,input,textarea):not(:disabled,[tabindex='-1'])")) {
      const was = stops.get(home(x));
      if (home(x) === x || (inSight(x) && (!was || (x.matches(CHOSEN) && !was.matches(CHOSEN))))) stops.set(home(x), x);
    }
    const all = [...stops.values()];
    to = all[([...stops.keys()].indexOf(home(from)) + (e.shiftKey ? -1 : 1) + all.length) % all.length];
    e.stopPropagation();
  } else if (way && from instanceof HTMLButtonElement) {
    const [x, y] = middle(from), box = from.closest(SCROLLERS);
    let least = Infinity;
    for (const b of form.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")) {
      const r = b.getBoundingClientRect(), [bx, by] = middle(b), along = (bx - x) * way[0] + (by - y) * way[1], aside = way[0] ? gap(y, r.top, r.bottom) : gap(x, r.left, r.right);
      if (b === from || along < 6 || aside > (way[0] ? 8 : along) || along * 2 + aside >= least || !(inSight(b) || (box && b.closest(SCROLLERS) === box))) continue;
      to = b;
      least = along * 2 + aside;
    }
    // A tray and the button that opened it lead to each other.
    const tray = form.querySelector("[role=tabpanel]")!, opener = form.querySelector<HTMLElement>("[aria-selected=true],[aria-expanded=true]");
    if (e.key === "ArrowUp" && tray.contains(from) && !tray.contains(to)) to = opener;
    if (e.key === "ArrowDown" && from === opener) to = tray.querySelector<HTMLElement>(CHOSEN) ?? to;
  } else return;
  e.preventDefault();
  to?.focus();
  if (way && to?.role === "tab") to.click();
}
