export type Box = { x: number; y: number; w: number; h: number };
export type Size = { w: number; h: number };
/** How much of the picture the page covers on each side, in px. */
export type Cover = { l: number; t: number; r: number; b: number };

/**
 * Which part of a drawing to show, as a viewBox. The whole route when it fits between the smallest and
 * the largest size; otherwise it follows the one who travels.
 */
export function frameScene(box: Size, safe: Cover, art: Box, focus: Box, head: { x: number; y: number }, min: number, max = 9): number[] {
  const clamp = (v: number, a: number, b: number) => (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v)));
  const sw = Math.max(40, box.w - safe.l - safe.r), sh = Math.max(40, box.h - safe.t - safe.b);
  const s = Math.max(Math.min(sw / focus.w, sh / focus.h, max), box.w / art.w, box.h / art.h, min);
  const fw = sw / s, fh = sh / s;
  const cx = focus.w <= fw + 1 ? focus.x + focus.w / 2 : clamp(head.x + fw * 0.12, focus.x + fw / 2, focus.x + focus.w - fw / 2);
  const cy = focus.h <= fh + 1 ? focus.y + focus.h / 2 : clamp(head.y - fh * 0.05, focus.y + fh / 2, focus.y + focus.h - fh / 2);
  const vw = box.w / s, vh = box.h / s;
  return [clamp(cx - (safe.l + sw / 2) / s, art.x, art.x + art.w - vw), clamp(cy - (safe.t + sh / 2) / s, art.y, art.y + art.h - vh), vw, vh];
}
