{
  const page = document.getElementById("page"), q = new URLSearchParams(location.hash.slice(1)), has = (id) => !!SCENES[id];
  const IDEAS = [
    { scene: "road", layout: "top", letters: "stone", time: "evening", name: "Hill road", line: "Picture on top, day below" },
    { scene: "fort", layout: "around", letters: "round", time: "morning", name: "Fort trek", line: "Picture all around you", mine: true },
    { scene: "train", layout: "route", letters: "clean", time: "night", name: "Night train", line: "Your day as a train line" },
  ].filter((x) => has(x.scene));
  const TIMES4 = [["morning", "sunrise", "Morning"], ["day", "sun", "Day"], ["evening", "sunset", "Evening"], ["night", "moon", "Night"]];
  const SCN = { road: ["Hill road", "car", "#1f6b52"], fort: ["Fort trek", "mountain", "#b8470a"], train: ["Night train", "train-front", "#3b43ab"] };
  const LAY = {
    top: ["Picture on top", `<rect width="58" height="42" rx="8" fill="#fff"/><path d="M0 8a8 8 0 0 1 8-8h42a8 8 0 0 1 8 8v13H0z" fill="#9db7e8"/><path d="M0 16q14-7 28-1t30-3v9H0z" fill="#5f8f6a"/><rect x="5" y="17" width="28" height="8" rx="3" fill="#1a2030"/><rect x="36" y="17" width="17" height="8" rx="3" fill="#c3c9d6"/><path d="M6 31h26M6 36h20M37 31h15M37 36h11" stroke="#c3c9d6" stroke-width="2.600" stroke-linecap="round"/>`],
    around: ["Picture all around", `<rect width="58" height="42" rx="8" fill="#9db7e8"/><path d="M0 26q14-9 30-2t28-5v15a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8z" fill="#5f8f6a"/><rect x="4" y="4" width="20" height="34" rx="4" fill="#fff"/><path d="M8 11h12M8 17h12M8 23h9M8 29h11" stroke="#1a2030" stroke-width="2.600" stroke-linecap="round" opacity=".75"/><rect x="28" y="28" width="12" height="10" rx="3" fill="#fff"/><rect x="42" y="28" width="12" height="10" rx="3" fill="#fff"/>`],
    route: ["Day as a route", `<rect width="58" height="42" rx="8" fill="#fff"/><path d="M4 8a5 5 0 0 1 5-5h13a5 5 0 0 1 5 5v26a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" fill="#9db7e8"/><path d="M4 26q12-7 23-2v10a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" fill="#5f8f6a"/><path d="M34 5v32" stroke="#1a2030" stroke-width="3"/><circle cx="34" cy="8" r="3" fill="#1a2030"/><circle cx="34" cy="21" r="4.500" fill="#1a2030"/><circle cx="34" cy="35" r="3" fill="#1a2030"/><path d="M41 8h11M41 35h9" stroke="#c3c9d6" stroke-width="2.600" stroke-linecap="round"/><rect x="40" y="16" width="15" height="10" rx="3" fill="#1a2030"/>`],
  };
  const LET = { stone: ["Milestone", `"Superclarendon","Besley",serif`, 700], round: ["Round", `"Baloo 2",sans-serif`, 700], clean: ["Clean", `"Bricolage Grotesque",sans-serif`, 720] };
  const KEEP = { all: "Yes, I can switch", one: "No, only my pick" };

  // --- remembers the picks on this Mac
  const KEY = "hibi-look", first = IDEAS.find((x) => x.mine) || IDEAS[0];
  let st = { scene: first.scene, layout: first.layout, letters: first.letters, time: first.time, keep: "all" };
  try { const x = JSON.parse(localStorage.getItem(KEY)); if (x && has(x.scene) && LAY[x.layout] && LET[x.letters]) st = { ...st, ...x }; } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };
  for (const k of ["scene", "layout", "letters", "time"]) if (q.get(k)) st[k] = q.get(k);
  const seg = () => `<div class="seg" role="group" aria-label="Time of day">${TIMES4.map(([id, i, n]) => `<button class="bb" type="button" data-time-set="${id}" aria-pressed="${st.time === id}" title="${n}">${icon(i)}<span>${n}</span></button>`).join("")}</div>`;
  const device = (w, h) => { const d = document.createElement("div"); d.className = "device"; if (w) { d.style.width = w + "px"; d.style.height = h + "px"; } return d; };

  // --- one app filling the window: #solo (bare) or #full (with a way back)
  if (q.has("solo") || q.has("full")) {
    const phone = q.get("dev") === "phone", bare = q.has("solo");
    const host = bare ? device() : phone ? device(390, 844) : device();
    let app;
    if (bare) { host.classList.add("solo"); page.appendChild(host); }
    else {
      page.innerHTML = `<div class="full"><div class="strip"><button class="bb plain" type="button" data-back>${icon("arrow-left")}Back</button><b>${SCN[st.scene][0]} · ${LAY[st.layout][0]}</b><span class="push"></span>${seg()}</div><div class="room"></div></div>`;
      const room = page.querySelector(".room");
      if (phone) { const f = document.createElement("div"); f.className = "frame pho"; f.style.cssText = "width:408px;height:862px"; f.innerHTML = `<div class="bezel"></div><div class="hole"></div>`; f.querySelector(".hole").appendChild(host); room.appendChild(f); }
      else {
        // Narrow window: draw at laptop width and shrink it to fit.
        host.style.cssText = "position:absolute;left:0;top:0;transform-origin:0 0"; room.appendChild(host);
        const fill = () => { const W = room.clientWidth, w = W < 640 ? W : Math.max(W, 1240), k = W / w; host.style.width = w + "px"; host.style.height = room.clientHeight / k + "px"; host.style.transform = `scale(${k})`; };
        addEventListener("resize", fill); fill();
      }
      page.addEventListener("click", (e) => {
        if (e.target.closest("[data-back]")) { location.hash = ""; location.reload(); }
        const t = e.target.closest("[data-time-set]"); if (t) { st.time = t.dataset.timeSet; save(); app.set({ time: st.time }); page.querySelectorAll("[data-time-set]").forEach((b) => b.setAttribute("aria-pressed", b === t)); }
      });
    }
    app = window.HIBI = createApp(host, { ...st, status: phone || bare, day: new Day(+(q.get("done") ?? 3)) });
  } else {
    // --- the page you pick from
    const pick = (name, id, inner, on) => `<label class="opt"><input type="radio" name="${name}" value="${id}" ${on ? "checked" : ""}>${inner}</label>`;
    page.innerHTML = `<div class="wrap"><header class="b-top"><h1 class="b-h1">Pick your Today page</h1><p>Three ideas, all working. Tick a task and the picture moves one stop. Laptop and phone share the same day. The tasks and the word “Steady” are only examples.</p></header>
<fieldset class="ideas"><legend class="b-sr">Three ideas</legend>${IDEAS.map((x, i) => `<label class="idea"><input type="radio" name="idea" value="${i}"><div class="thumb" aria-hidden="true" inert></div><div class="b-t"><span class="b-num">${i + 1}</span><b>${x.name}${x.mine ? " <em>my pick</em>" : ""}</b><span class="b-l">${x.line}</span><span class="b-on">${icon("check", 'stroke-width="3.400"')}</span></div></label>`).join("")}</fieldset>
<div class="bar2">${seg()}<button class="bb plain" type="button" title="Start again" data-again>${icon("rotate-ccw")}Start again</button><span class="push"></span><button class="bb plain" type="button" title="Full size" data-full="laptop">${icon("laptop")}Full size</button><button class="bb plain" type="button" title="Phone size" data-full="phone">${icon("smartphone")}Phone size</button></div>
<div class="stage"><div class="frame lap"><div class="bezel"></div><div class="hole"></div></div><div class="frame pho"><div class="bezel"></div><div class="hole"></div></div></div>
<section class="mix"><h2 class="b-h2">Or mix your own</h2><p>Change any part. The screens above follow.</p><div class="rows">
<fieldset><legend><span>Picture</span></legend><div class="opts">${Object.entries(SCN).filter(([id]) => has(id)).map(([id, [n, i, c]]) => pick("scene", id, `<span class="ic" style="background:${c}">${icon(i)}</span>${n}`)).join("")}</div></fieldset>
<fieldset><legend><span>Layout</span></legend><div class="opts">${Object.entries(LAY).map(([id, [n, w]]) => pick("layout", id, `<svg class="w" viewBox="0 0 58 42" aria-hidden="true">${w}</svg>${n}`)).join("")}</div></fieldset>
<fieldset><legend><span>Letters</span></legend><div class="opts">${Object.entries(LET).map(([id, [n, f, w]]) => pick("letters", id, `<span class="aa" style='font-family:${f};font-weight:${w}'>Aa</span>${n}`)).join("")}</div></fieldset>
<fieldset><legend><span>Keep all three pictures?</span></legend><div class="opts">${Object.entries(KEEP).map(([id, n]) => pick("keep", id, `<span></span>${n}${id === "all" ? " <em>my pick</em>" : ""}`)).join("")}</div></fieldset></div>
<div class="send"><button class="bb solid" type="button" data-copy>${icon("copy")}Copy my answer</button><output></output><textarea aria-label="Your answer" readonly hidden></textarea></div></section></div>`;
    const $ = (s) => page.querySelector(s), day = new Day(3);
    // thumbnails: still pictures of each idea
    const thumbs = IDEAS.map((x, i) => { const box = page.querySelectorAll(".thumb")[i], d = device(1440, 900); box.appendChild(d); createApp(d, { ...x, day: new Day(3) }); return [box, d]; });
    const lap = $(".frame.lap"), pho = $(".frame.pho"), dl = device(1440, 900), dp = device(390, 844);
    lap.querySelector(".hole").appendChild(dl); pho.querySelector(".hole").appendChild(dp);
    const apps = [createApp(dl, { ...st, day }), createApp(dp, { ...st, day, status: true })];
    window.HIBI = apps;
    const fit = () => {
      thumbs.forEach(([b, d]) => (d.style.transform = `scale(${b.clientWidth / 1440})`));
      const w = $(".stage").clientWidth, both = innerWidth >= 1100;
      const s = both ? Math.min((w - 26 - 38) / 1830, (innerHeight - 110) / 900, 1) : Math.min((w - 20) / 1440, 1), sp = both ? s * 1.02 : Math.min((w - 18) / 390, 0.92);
      const size = (f, d, a, b, k, z) => { f.style.width = a * k + z + "px"; f.style.height = b * k + z + "px"; d.style.transform = `scale(${k})`; };
      size(lap, dl, 1440, 900, s, 20); size(pho, dp, 390, 844, sp, 18);
    };
    const answer = () => {
      const i = IDEAS.findIndex((x) => ["scene", "layout", "letters"].every((k) => x[k] === st[k]));
      return `Hibi look: ${i >= 0 ? `idea ${i + 1}, ${IDEAS[i].name}, as shown` : `my mix: ${SCN[st.scene][0]} picture, ${LAY[st.layout][0].toLowerCase()}, ${LET[st.letters][0].toLowerCase()} letters`}. ${st.keep === "all" ? "Keep all three pictures so I can switch." : "Only this picture."}`;
    };
    const sync = () => {
      const i = IDEAS.findIndex((x) => ["scene", "layout", "letters"].every((k) => x[k] === st[k]));
      page.querySelectorAll("[name=idea]").forEach((r) => (r.checked = +r.value === i));
      for (const k of ["scene", "layout", "letters", "keep"]) page.querySelectorAll(`[name=${k}]`).forEach((r) => (r.checked = r.value === st[k]));
      page.querySelectorAll("[data-time-set]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.timeSet === st.time));
      $(".send output").textContent = ""; $(".send textarea").hidden = true;
    };
    const show = (p) => { Object.assign(st, p); save(); sync(); const { keep, ...look } = st; apps.forEach((a) => a.set(look)); };
    page.addEventListener("change", (e) => {
      const { name, value } = e.target;
      if (name === "idea") { const { scene, layout, letters, time } = IDEAS[+value]; show({ scene, layout, letters, time }); }
      else if (["scene", "layout", "letters", "keep"].includes(name)) show({ [name]: value });
    });
    page.addEventListener("click", async (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.timeSet) show({ time: b.dataset.timeSet });
      if (b.hasAttribute("data-again")) day.reset();
      if (b.dataset.full) { location.hash = `full&dev=${b.dataset.full}`; location.reload(); }
      if (b.hasAttribute("data-copy")) {
        const t = answer(), box = $(".send textarea"), out = $(".send output");
        try { await navigator.clipboard.writeText(t); out.textContent = "Copied. Paste it in our chat."; box.hidden = true; }
        catch { box.hidden = false; box.value = t; box.focus(); box.select(); out.textContent = "Press Cmd C to copy this:"; }
      }
    });
    // pictures rest while they are off the screen
    const io = new IntersectionObserver((es) => es.forEach((x) => x.target.classList.toggle("asleep", !x.isIntersecting))); io.observe(lap); io.observe(pho);
    addEventListener("resize", fit); fit(); sync();
  }
}
