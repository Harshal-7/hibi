/* Which part of a drawing to show. `box` is the picture's size in px, `safe` the px on each side that panels cover.
   Shows the whole route when it fits at a readable size; otherwise follows the one who travels. */
function frameScene(box, safe, art, focus, head, min, max) {
  const clamp = (v, a, b) => (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v)));
  const sw = Math.max(40, box.w - safe.l - safe.r), sh = Math.max(40, box.h - safe.t - safe.b);
  const s = Math.max(Math.min(sw / focus.w, sh / focus.h, max || 9), box.w / art.w, box.h / art.h, min || 0);
  const fw = sw / s, fh = sh / s;
  const cx = focus.w <= fw + 1 ? focus.x + focus.w / 2 : clamp(head.x + fw * 0.12, focus.x + fw / 2, focus.x + focus.w - fw / 2);
  const cy = focus.h <= fh + 1 ? focus.y + focus.h / 2 : clamp(head.y - fh * 0.05, focus.y + fh / 2, focus.y + focus.h - fh / 2);
  const vw = box.w / s, vh = box.h / s;
  return [clamp(cx - (safe.l + sw / 2) / s, art.x, art.x + art.w - vw), clamp(cy - (safe.t + sh / 2) / s, art.y, art.y + art.h - vh), vw, vh];
}
