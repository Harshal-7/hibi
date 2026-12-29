/* Small browser helpers that every scene's mount() gets as `kit`. */
const SceneKit = {
  el(name, attrs, parent, text) {
    const n = document.createElementNS("http://www.w3.org/2000/svg", name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  },
  /** Adds a piece of SVG markup inside `parent` and returns its first element. */
  add(markup, parent) {
    const g = this.el("g", {}, null);
    g.innerHTML = markup;
    const first = g.firstElementChild;
    while (g.firstChild) parent.appendChild(g.firstChild);
    return first;
  },
  /** Position and slope (degrees) at `len` along a path. */
  pose(route, len, reach = 14) {
    const total = route.getTotalLength(), l = Math.max(0, Math.min(total, len));
    const p = route.getPointAtLength(l), a = route.getPointAtLength(Math.max(0, l - reach)), b = route.getPointAtLength(Math.min(total, l + reach));
    return { x: p.x, y: p.y, deg: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI, dx: b.x - a.x, dy: b.y - a.y };
  },
  /** Length along a path that always runs to the right, at a given x. */
  lenAtX(route, x) {
    let lo = 0, hi = route.getTotalLength();
    for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; route.getPointAtLength(m).x < x ? (lo = m) : (hi = m); }
    return (lo + hi) / 2;
  },
};
