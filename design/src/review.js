/* The page around the round 1 screens: jump to a page, see it on both sizes, say what to change. */
{
  const page = document.getElementById("page"), q = new URLSearchParams(location.hash.slice(1));
  const PG = [["Today", "sun"], ["To-dos", "list-checks"], ["Calendar", "calendar-days"], ["Habits", "repeat"], ["Goals", "flag"], ["More", "ellipsis"], ["Lock", "lock"]], T4 = [["morning", "sunrise", "Morning"], ["day", "sun", "Day"], ["evening", "sunset", "Evening"], ["night", "moon", "Night"]];
  const KEY = "hibi-round1"; let st = { page: "Today", time: "day", ok: {}, note: {} };
  try { st = { ...st, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
  if (!PAGES[st.page] || typeof PAGES[st.page] === "function") st.page = "Today";
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };
  if (q.get("page")) st.page = q.get("page"); if (q.get("time")) st.time = q.get("time");
  const seg = () => `<div class="seg" role="group" aria-label="Time of day">${T4.map(([id, i, n]) => `<button class="bb" type="button" data-time-set="${id}" aria-pressed="${st.time === id}" title="${n}">${icon(i)}<span>${n}</span></button>`).join("")}</div>`;
  const device = (w, h) => { const d = document.createElement("div"); d.className = "device"; if (w) d.style.cssText = `width:${w}px;height:${h}px`; return d; };
  const day = (window.HIBI_DAY = new Book(+(q.get("done") ?? 3))), apps = [];
  const mark = () => { page.querySelectorAll("[data-time-set]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.timeSet === st.time)); page.querySelectorAll("[data-pg]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.pg === st.page)); };
  const show = (p) => { Object.assign(st, p); save(); mark(); apps.forEach((a) => a.set({ page: st.page, time: st.time })); };
  const make = (host, x = {}) => { const a = createHibi(host, { page: st.page, time: st.time, day, ...x }); a.opts.onpage = (n) => show({ page: n }); apps.push(a); return a; };
  const pick = (e) => { const t = e.target.closest("[data-time-set]"); if (t) show({ time: t.dataset.timeSet }); const g = e.target.closest("[data-pg]"); if (g) show({ page: g.dataset.pg }); };

  if (q.has("solo") || q.has("full")) {
    const bare = q.has("solo"), phone = q.get("dev") === "phone";
    if (bare) { const h = device(); h.classList.add("solo"); page.appendChild(h); make(h, { status: true, ...(q.get("view") ? { view: q.get("view") } : {}) }); }
    else {
      page.innerHTML = `<div class="full"><div class="strip"><button class="bb plain" type="button" data-back>${icon("arrow-left")}Back</button><span class="push"></span>${seg()}</div><div class="room"></div></div>`;
      const room = page.querySelector(".room");
      if (phone) { const f = document.createElement("div"), h = device(390, 844); f.className = "frame pho"; f.style.cssText = "width:408px;height:862px"; f.innerHTML = `<div class="bezel"></div><div class="hole"></div>`; f.querySelector(".hole").appendChild(h); room.appendChild(f); make(h, { status: true }); }
      else { const h = device(); h.style.cssText = "position:absolute;left:0;top:0;transform-origin:0 0"; room.appendChild(h); const fill = () => { const W = room.clientWidth, w = W < 640 ? W : Math.max(W, 1240), k = W / w; h.style.width = w + "px"; h.style.height = room.clientHeight / k + "px"; h.style.transform = `scale(${k})`; }; addEventListener("resize", fill); fill(); make(h); }
      page.addEventListener("click", (e) => { if (e.target.closest("[data-back]")) { location.hash = ""; location.reload(); } if (e.target.closest(".strip")) pick(e); });
    }
  } else {
    page.innerHTML = `<div class="wrap"><header class="b-top"><h1 class="b-h1">Check your round 1 pages</h1><p>Everything works: tick, add, change, delete. Laptop and phone share the same data. All names and dates here are examples, and “Start again” brings them back.</p></header>
<div class="pgs" role="group" aria-label="Pages">${PG.map(([n, i]) => `<button class="bb" type="button" data-pg="${n}">${icon(i)}${n === "Lock" ? "Lock screen" : n}</button>`).join("")}</div>
<div class="bar2">${seg()}<button class="bb plain" type="button" title="Start again" data-again>${icon("rotate-ccw")}Start again</button><span class="push"></span><button class="bb plain" type="button" title="Full size" data-full="laptop">${icon("laptop")}Full size</button><button class="bb plain" type="button" title="Phone size" data-full="phone">${icon("smartphone")}Phone size</button></div>
<div class="stage"><div class="frame lap"><div class="bezel"></div><div class="hole"></div></div><div class="frame pho"><div class="bezel"></div><div class="hole"></div></div></div>
<section class="mix"><h2 class="b-h2">Your answer</h2><p>Press Good, or write what to change.</p><ul class="checks">${PG.map(([n]) => `<li><b>${n === "Lock" ? "Lock screen" : n}</b><button class="bb" type="button" data-ok="${n}" aria-pressed="${!!st.ok[n]}">${icon("check", 'stroke-width="3"')}Good</button><input type="text" data-note="${n}" aria-label="Change on ${n}" placeholder="What should change?" value="${esc(st.note[n] || "")}"></li>`).join("")}</ul>
<div class="send"><button class="bb solid" type="button" data-copy>${icon("copy")}Copy my answer</button><output></output><textarea aria-label="Your answer" readonly hidden></textarea></div></section></div>`;
    const $ = (s) => page.querySelector(s), lap = $(".frame.lap"), pho = $(".frame.pho"), dl = device(1440, 900), dp = device(390, 844);
    lap.querySelector(".hole").appendChild(dl); pho.querySelector(".hole").appendChild(dp); make(dl); make(dp, { status: true }); window.HIBI = apps;
    const fit = () => { const w = $(".stage").clientWidth, both = innerWidth >= 1100, s = both ? Math.min((w - 64) / 1830, (innerHeight - 110) / 900, 1) : Math.min((w - 20) / 1440, 1), sp = both ? s * 1.02 : Math.min((w - 18) / 390, 0.92); for (const [f, d, a, b, k, z] of [[lap, dl, 1440, 900, s, 20], [pho, dp, 390, 844, sp, 18]]) { f.style.width = a * k + z + "px"; f.style.height = b * k + z + "px"; d.style.transform = `scale(${k})`; } };
    const answer = () => { const bad = PG.filter(([n]) => st.note[n]?.trim()), good = PG.filter(([n]) => st.ok[n] && !st.note[n]?.trim()).map((x) => x[0]), quiet = PG.map((x) => x[0]).filter((n) => !st.ok[n] && !st.note[n]?.trim()); return `Hibi round 1 pages. ${quiet.length === PG.length ? "No answers yet." : good.length === PG.length ? "All good, build round 1." : [good.length && `Good: ${good.join(", ")}.`, ...bad.map(([n]) => `Change ${n}: ${st.note[n].trim()}`), quiet.length && `Not checked: ${quiet.join(", ")}.`].filter(Boolean).join("\n")}`; };
    page.addEventListener("input", (e) => { const n = e.target.dataset?.note; if (n) { st.note[n] = e.target.value; save(); } });
    page.addEventListener("click", async (e) => {
      if (e.target.closest(".device")) return; pick(e); const b = e.target.closest("button"); if (!b) return;
      if (b.hasAttribute("data-again")) day.reset();
      if (b.dataset.ok) { st.ok[b.dataset.ok] = !st.ok[b.dataset.ok]; b.setAttribute("aria-pressed", st.ok[b.dataset.ok]); save(); }
      if (b.dataset.full) { location.hash = `full&dev=${b.dataset.full}`; location.reload(); }
      if (b.hasAttribute("data-copy")) { const t = answer(), box = $(".send textarea"), out = $(".send output"); try { await navigator.clipboard.writeText(t); out.textContent = "Copied. Paste it in our chat."; box.hidden = true; } catch { box.hidden = false; box.value = t; box.focus(); box.select(); out.textContent = "Press Cmd C to copy this:"; } }
    });
    const io = new IntersectionObserver((es) => es.forEach((x) => x.target.classList.toggle("asleep", !x.isIntersecting))); io.observe(lap); io.observe(pho);
    addEventListener("resize", fit); fit(); mark();
  }
}
