type Point = { x: number; y: number };
/** A path that is worked out: the point at a length along it, and how far along it each of its joints lies, from the start to the end. */
export type Way = { length: number; at: (len: number) => Point; joints: number[] };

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
  /** Works out a path of C and S curves, once, as a fine line. The browser knows its points too, but for each one it walks along the whole path, and a picture needs thousands. A `round` way starts again past its end, any other stops there. */
  way(path: SVGPathElement, round = false): Way {
    const line: [x: number, y: number, len: number][] = [], joints: number[] = [], FINE = 64;
    let x = 0, y = 0, cx = 0, cy = 0, length = 0;
    const to = (nx: number, ny: number) => { const last = line.at(-1); if (last) length += Math.hypot(nx - last[0], ny - last[1]); line.push([nx, ny, length]); };
    for (const [, letter, rest] of path.getAttribute("d")!.matchAll(/([MCS])([^MCS]*)/g)) {
      const n = rest.match(/-?[\d.]+/g)!.map(Number), size = letter === "C" ? 6 : 4;
      if (letter === "M") { [x, y] = n; to(x, y); joints.push(0); continue; }
      for (let i = 0; i < n.length; i += size) {
        // An S curve leaves its first handle out: it is the last one of the curve before, mirrored.
        const [ax, ay, bx, by, ex, ey] = letter === "C" ? n.slice(i, i + 6) : [2 * x - cx, 2 * y - cy, ...n.slice(i, i + 4)];
        for (let k = 1; k <= FINE; k++) { const t = k / FINE, u = 1 - t, p = u ** 3, q = 3 * u * u * t, r = 3 * u * t * t, s = t ** 3; to(p * x + q * ax + r * bx + s * ex, p * y + q * ay + r * by + s * ey); }
        [x, y, cx, cy] = [ex, ey, bx, by];
        joints.push(length);
      }
    }
    return {
      length, joints,
      at(len) {
        const l = round ? ((len % length) + length) % length : Math.max(0, Math.min(len, length));
        let lo = 0, hi = line.length - 1;
        while (hi - lo > 1) { const m = (lo + hi) >> 1; if (line[m][2] <= l) lo = m; else hi = m; }
        const [ax, ay, al] = line[lo], [bx, by, bl] = line[hi], t = (l - al) / (bl - al || 1);
        return { x: ax + (bx - ax) * t, y: ay + (by - ay) * t };
      },
    };
  },
  /** Position, slope (degrees) and direction at `len` along a way. */
  pose(way: Way, len: number, reach = 14) {
    const p = way.at(len), a = way.at(len - reach), b = way.at(len + reach);
    const dx = b.x - a.x, dy = b.y - a.y;
    return { x: p.x, y: p.y, deg: (Math.atan2(dy, dx) * 180) / Math.PI, dx, dy };
  },
  /** Length along a way that always runs to the right, at a given x. */
  lenAtX(way: Way, x: number): number {
    let lo = 0, hi = way.length;
    for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (way.at(m).x < x) lo = m; else hi = m; }
    return (lo + hi) / 2;
  },
};
export type Kit = typeof kit;

let pictures = 0;
/** Puts a drawing into `box`. Gradients are found by their id, so in every picture on a page those ids begin with its own `id`. */
export function put(box: HTMLElement, name: string, art: string) {
  const id = `p${++pictures}-`, own = (markup: string) => markup.replaceAll("U-", id);
  box.innerHTML = `<svg class="sc sc-${name}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${own(art)}</svg>`;
  return { id, svg: box.firstElementChild as SVGSVGElement, kit: { ...kit, add: (markup: string, parent: Element) => kit.add(own(markup), parent) } satisfies Kit };
}
export const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
