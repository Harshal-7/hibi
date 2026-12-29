/** Small helpers every picture's mount() gets as `kit`. */
export const kit = {
  el(name: string, attrs: Record<string, string | number>, parent?: Element | null): SVGElement {
    const n = document.createElementNS("http://www.w3.org/2000/svg", name);
    for (const k in attrs) n.setAttribute(k, String(attrs[k]));
    parent?.appendChild(n);
    return n;
  },
  /** Adds a piece of SVG markup inside `parent` and returns its first element. Only our own drawings come through here. */
  add(markup: string, parent: Element): Element {
    const g = this.el("g", {});
    g.innerHTML = markup;
    const first = g.firstElementChild!;
    while (g.firstChild) parent.appendChild(g.firstChild);
    return first;
  },
  /** Position and slope (degrees) at `len` along a path. */
  pose(route: SVGPathElement, len: number, reach = 14) {
    const total = route.getTotalLength(), l = Math.max(0, Math.min(total, len));
    const p = route.getPointAtLength(l), a = route.getPointAtLength(Math.max(0, l - reach)), b = route.getPointAtLength(Math.min(total, l + reach));
    return { x: p.x, y: p.y, deg: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI };
  },
  /** Length along a path that always runs to the right, at a given x. */
  lenAtX(route: SVGPathElement, x: number): number {
    let lo = 0, hi = route.getTotalLength();
    for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (route.getPointAtLength(m).x < x) lo = m; else hi = m; }
    return (lo + hi) / 2;
  },
};
export type Kit = typeof kit;
