/* Hibi · Today page prototype. One set of parts, three layouts, any scene.
   Globals from the build: ICONS, SCENES { id: { meta, ART, FOCUS, art, mount } }, SceneKit, frameScene. */

const PARTS = ["Morning", "Afternoon", "Evening"];
const icon = (n, more = "") => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${more}>${ICONS[n]}</svg>`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const still = matchMedia("(prefers-reduced-motion: reduce)");
let uid = 0;
// Set by pages.js when the other pages exist too: { Today: { html, words, safe }, ... }. CUR is the page being drawn.
let PAGES = null, CUR = "Today";

/** The sample day. Shared by a laptop and a phone, so ticking on one moves both. */
class Day {
  constructor(done = 3) { this.start = done; this.fns = new Set(); this.reset(); }
  reset() {
    this.items = [
      { id: "jp", part: 0, min: 450, at: "7:30 am", title: "Japanese in Michi", meta: "30 min", kind: "habit", tile: "red", glyph: "あ" },
      { id: "code", part: 0, min: 600, at: "10:00 am", title: "Coding practice", meta: "1 hour", kind: "habit", tile: "blue", icon: "code-xml" },
      { id: "mock", part: 1, min: 840, at: "2:00 pm", title: "Pottery class", meta: "45 min", kind: "event", tile: "violet", icon: "video" },
      { id: "follow", part: 1, min: 990, at: "4:30 pm", title: "Email three readers", meta: "Side project", kind: "todo", tile: "teal", icon: "send", main: true },
      { id: "gym", part: 2, min: 1110, at: "6:30 pm", title: "Workout", meta: "40 min", kind: "habit", tile: "orange", icon: "dumbbell" },
      { id: "domain", part: 2, min: 1140, at: "", title: "Renew the domain", meta: "Due Friday", kind: "todo", tile: "slate", icon: "globe" },
      { id: "close", part: 2, min: 1350, at: "10:30 pm", title: "Close the day", meta: "2 minutes", kind: "close", tile: "night", icon: "moon-star" },
    ];
    this.done = new Set(this.items.slice(0, this.start).map((i) => i.id));
    this.moved = []; this.mood = null; this.last = null;
    this.emit("reset");
  }
  on(fn) { this.fns.add(fn); return () => this.fns.delete(fn); }
  emit(why) { this.fns.forEach((fn) => fn(why)); }
  get count() { return this.items.filter((i) => this.done.has(i.id)).length; }
  get left() { return this.items.length - this.count; }
  get now() { return this.items.find((i) => !this.done.has(i.id)); }
  toggle(id) {
    this.last = id;
    this.done.has(id) ? this.done.delete(id) : this.done.add(id);
    this.emit("tick");
  }
  add(item) { this.items.splice(this.items.findIndex((i) => i.min > item.min), 0, item); this.last = null; this.emit("list"); }
  close(drop, mood) {
    const rest = this.items.filter((i) => !this.done.has(i.id) && i.kind !== "close");
    this.moved = rest.filter((i) => !drop.has(i.id)); this.mood = mood;
    this.items = this.items.filter((i) => this.done.has(i.id) || i.kind === "close");
    this.done.add("close"); this.last = "close";
    this.emit("list");
  }
}

/** "call bank tomorrow 4pm" -> title, day and time. */
function parseAdd(text) {
  let t = ` ${text.trim()} `, day = null, min = null;
  const days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  t = t.replace(/\s(tomorrow|tmrw|today|tonight)(?=\s)/i, (_, d) => { day = /tom|tmr/i.test(d) ? "Tomorrow" : null; if (/tonight/i.test(d)) min = 1200; return " "; });
  // Full names anywhere; short ones ("fri") only after "on", before a time, or last, so "sun cream" stays a thing to buy.
  t = t.replace(/\s(?:on\s+)?((?:sun|mon|tues|wednes|thurs|fri|satur)day)(?=\s)|\son\s+(sun|mon|tues?|wed|thur?s?|fri|sat)(?=\s)|\s(sun|mon|tues?|wed|thur?s?|fri|sat)(?=\s+(?:at\s+)?\d|\s*$)/i, (m, a, b, c) => { const d = a || b || c; const full = days.find((x) => x.startsWith(d.slice(0, 3).toLowerCase())); day = full[0].toUpperCase() + full.slice(1); return " "; });
  t = t.replace(/\s(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)(?=\s)/i, (m, h, mm, ap) => { min = ((+h % 12) + (/pm/i.test(ap) ? 12 : 0)) * 60 + (+mm || 0); return " "; });
  t = t.replace(/\sat\s+(\d{1,2})(?::(\d{2}))?(?=\s)/i, (m, h, mm) => { const x = +h; min = (x < 7 ? x + 12 : x) * 60 + (+mm || 0); return " "; });
  const title = t.trim().replace(/\s+/g, " ");
  const at = min == null ? "" : `${((Math.floor(min / 60) + 11) % 12) + 1}:${String(min % 60).padStart(2, "0")} ${min < 720 ? "am" : "pm"}`;
  return { title: title ? title[0].toUpperCase() + title.slice(1) : "", day, min, at };
}

const HABITS = [
  { id: "jp", tile: "red", glyph: "あ", name: "Japanese", how: "Every day", week: ["on", "on", "now", "", "", "", ""], run: 19 },
  { id: "code", tile: "blue", icon: "code-xml", name: "Coding", how: "Weekdays", week: ["on", "free", "now", "", "", "x", "x"], run: 12 },
  { id: "gym", tile: "orange", icon: "dumbbell", name: "Workout", how: "3 times a week", week: ["on", "", "now", "", "", "", ""], run: 2, unit: "weeks" },
];
const GOALS = [
  { name: "My own website", note: "Step 3 of 5: build it", big: "3/5", unit: "steps", p: 0.52 },
  { name: "JLPT N4", note: "4 July, expected", big: "165", unit: "days", p: 0.12 },
  { name: "JLPT N3", note: "5 December, expected", big: "319", unit: "days", p: 0.06 },
];
const WEEK = [["M", 18, 1], ["T", 19, 2], ["W", 20, 3], ["T", 21, 1], ["F", 22, 2], ["S", 23, 1, "class"], ["S", 24, 1, "class"]];
const CLOCK = { morning: "7:48", day: "1:20", evening: "5:52", night: "9:36" };
const HELLO = { morning: "Good morning", day: "Good afternoon", evening: "Good evening", night: "Good evening" };
const LOGO = `<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="10" fill="var(--accent)"/><circle cx="16" cy="15" r="6.500" fill="var(--mark)"/><path d="M0 21.500C5 17 10 17.500 15 20.500S26 24 32 19V22A10 10 0 0 1 22 32H10A10 10 0 0 1 0 22Z" fill="#fff"/><path d="M12 32C13 27.500 19 27 17.500 23.500" stroke="var(--accent)" stroke-width="2.200" fill="none" stroke-linecap="round" stroke-dasharray="2.600 3"/></svg>`;
const NAV = [["sun", "Today"], ["calendar-days", "Calendar"], ["list-checks", "To-dos"], ["repeat", "Habits"], ["flag", "Goals"], ["ellipsis", "More"]];
const FACES = [["Rough", "M8 17q4-4.500 8 0"], ["Low", "M8 16q4-2 8 0"], ["Okay", "M8 15.500h8"], ["Good", "M8 14.500q4 3 8 0"], ["Great", "M7.500 13.500q4.500 6 9 0z"]];

const tile = (x, cls = "") => `<span class="tile ${x.tile} ${cls}" aria-hidden="true">${x.glyph ? `<b lang="ja">${x.glyph}</b>` : icon(x.icon)}</span>`;
const tick = (x, on) => `<button class="tick" type="button" role="checkbox" aria-checked="${on}" aria-label="${esc(x.title)}" data-act="${x.kind === "close" && !on ? "close" : "tick"}" data-id="${x.id}" data-key="tick-${x.id}">${icon("check", 'stroke-width="3.400"')}</button>`;
const go = (n) => `${n === CUR ? 'class="on" aria-current="page"' : ""} ${PAGES ? `data-act="page" data-name="${n}"` : n === CUR ? "" : `data-act="later" data-name="${n}"`}`;

const parts = {
  row: (d, x) => { const on = d.done.has(x.id); return `<li class="row ${on ? "done" : ""} ${d.last === x.id ? "just" : ""}" data-act="${x.kind === "close" && !on ? "close" : "tick"}" data-id="${x.id}">${tile(x)}<div class="txt"><b>${esc(x.title)}</b><span>${x.at ? `<time>${x.at}</time>` : ""}<i>${esc(x.meta)}</i></span></div>${tick(x, on)}</li>`; },
  list: (d, skipMain) => PARTS.map((p, i) => { const xs = d.items.filter((x) => x.part === i && !(skipMain && x.main)); return xs.length ? `<section class="part"><h3>${p}</h3><ul>${xs.map((x) => parts.row(d, x)).join("")}</ul></section>` : ""; }).join("") + (d.moved.length ? `<p class="moved">${d.moved.length === 1 ? "1 thing" : d.moved.length + " things"} moved to tomorrow.</p>` : ""),
  main: (d) => { const x = d.items.find((i) => i.main); if (!x) return ""; const on = d.done.has(x.id); return `<div class="main-thing ${on ? "done" : ""} ${d.last === x.id ? "just" : ""}" data-act="tick" data-id="${x.id}">${tile(x, "lg")}<div class="txt"><small>Main thing</small><b>${esc(x.title)}</b><span><time>${x.at}</time><i>${esc(x.meta)}</i></span></div>${tick(x, on)}</div>`; },
  habits: (d) => `<div class="hd"><h2>Habits</h2><div class="h-days" aria-hidden="true">${["M", "T", "W", "T", "F", "S", "S"].map((x, i) => `<i class="${i === 2 ? "t" : ""}">${x}</i>`).join("")}</div></div><div class="habits">${HABITS.map((h) => { const on = d.done.has(h.id); return `<div class="habit">${tile(h, "sm")}<div class="txt"><b>${h.name}</b><span>${h.how}</span></div><div class="dots ${h.tile}">${h.week.map((w) => (w === "now" ? `<i class="${on ? "on" : "now"}">${on ? icon("check", 'stroke-width="4"') : ""}</i>` : w === "on" ? `<i class="on">${icon("check", 'stroke-width="4"')}</i>` : `<i class="${w}"></i>`)).join("")}</div><div class="run"><b>${h.run + (on && !h.unit ? 1 : 0)}</b><span>${h.unit || "days"}</span></div></div>`; }).join("")}</div><p class="note"><i class="blue"></i>Striped is your free miss. One a week keeps the run going.</p>`,
  goals: (k = 3) => `<div class="hd"><h2>Goals</h2></div><div class="goals">${GOALS.slice(0, k).map((g) => `<div class="goal"><div class="txt"><b>${g.name}</b><span>${g.note}</span></div><div class="big"><b>${g.big}</b><span>${g.unit}</span></div><div class="way" aria-hidden="true"><i style="width:${g.p * 100}%"></i><u style="left:${g.p * 100}%"></u>${icon("flag", 'fill="currentColor"')}</div></div>`).join("")}</div>`,
  week: () => `<div class="week" role="group" aria-label="This week">${WEEK.map(([a, n, k, c]) => `<button type="button" class="${n === 20 ? "t" : n < 20 ? "past" : ""}" ${n === 20 ? 'aria-current="date"' : `data-act="later" data-name="${n} January"`}><span>${a}</span><b>${n}</b><u class="${c || ""}">${"<i></i>".repeat(k)}</u></button>`).join("")}</div>`,
  quick: (cls = "") => { const id = `q${++uid}`; return `<form class="quick ${cls}" data-form="add"><label class="sr" for="${id}">Add something</label>${icon("plus", 'stroke-width="2.600"')}<input id="${id}" name="q" autocomplete="off" placeholder="Call bank tomorrow 4pm"><output></output><button type="submit">Add</button></form>`; },
  tabbar: () => `<nav class="tabbar" aria-label="Pages">${[NAV[0], NAV[1], null, NAV[4], NAV[5]].map((x) => (x ? `<button type="button" ${go(x[1])}>${icon(x[0])}<span>${x[1]}</span></button>` : `<button type="button" class="plus" data-act="add" aria-label="Add something">${icon("plus", 'stroke-width="2.600"')}</button>`)).join("")}</nav>`,
  tabs: () => `<nav class="tabs" aria-label="Pages">${NAV.map(([i, n]) => `<button type="button" ${go(n)}>${n}</button>`).join("")}</nav>`,
  rail: () => `<nav class="rail" aria-label="Pages"><span class="logo">${LOGO}</span>${NAV.map(([i, n]) => `<button type="button" ${go(n)}>${icon(i)}<span>${n}</span></button>`).join("")}</nav>`,
  date: (short) => `<div class="date"><button type="button" aria-label="Day before" data-act="later" data-name="Tuesday">${icon("chevron-left")}</button><span>Wed${short ? "" : '<i class="long">nesday</i>'}, 20 January</span><button type="button" aria-label="Next day" data-act="later" data-name="Thursday">${icon("chevron-right")}</button></div>`,
  hello: (date) => `<div class="hello"><h1></h1><p class="sub">${date ? `<span class="d">Wednesday, 20 January. </span>` : ""}<span class="s"></span></p><p class="streak year">${icon("sparkles")}<span>2027</span><b>Steady</b></p></div>`,
  streak: () => `<span class="pills"><span class="streak">${icon("flame", 'fill="currentColor"')}<b><span data-streak></span> days</b></span></span>`,
};

const LAYOUTS = {
  top: () => `<div class="scroll"><div class="pic"></div><div class="over"><header class="bar"><span class="logo">${LOGO}<b>Hibi</b></span>${parts.tabs()}${parts.streak()}</header>${parts.hello(true)}</div>
<main><div class="lead"><div data-p="main"></div>${parts.week()}</div><div class="cols"><div>${parts.quick()}<div class="list" data-p="list" data-skip="1"></div></div><aside><section class="box" data-p="habits"></section><section class="box">${parts.goals()}</section></aside></div></main></div>`,
  around: () => `<div class="pic"></div>${parts.rail()}<div class="scroll"><div class="top">${parts.date(true)}${parts.hello()}</div>${parts.streak()}<section class="panel glass"><div class="p-head"><h2>Today</h2><span class="ring"></span></div><div class="p-body"><div data-p="main"></div><div class="list" data-p="list" data-skip="1"></div></div>${parts.quick()}</section><div class="wid"><section class="glass" data-p="habits"></section><section class="glass">${parts.goals(2)}</section></div></div>`,
  route: () => `<div class="scroll"><div class="left"><div class="pic"></div><div class="over"><span class="logo">${LOGO}<b>Hibi</b></span>${parts.streak()}${parts.hello()}</div><div class="facts glass"><div><b data-streak></b><span>day streak</span></div><div><b>165</b><span>days to N4</span></div><div class="w"><b>Steady</b><span>word for 2027</span></div></div></div>
<main><header class="bar">${parts.tabs()}</header><div class="r-head">${parts.date()}<span class="count"></span></div><ol class="route" data-p="route"></ol>${parts.quick()}<div class="more"><section class="box" data-p="habits"></section><section class="box">${parts.goals()}</section></div></main></div>`,
};
const MINI = { road: "car", fort: "footprints", train: "train-front" };

parts.route = (d, o) => {
  const now = d.now, i0 = d.items.indexOf(now);
  return d.items.map((x, i) => {
    const on = d.done.has(x.id), cur = x === now, prev = d.items[i - 1], next = d.items[i + 1];
    const body = cur
      ? `<div class="sign"><div class="s-top"><small>${x.main ? "Now · your main thing" : "Now"}</small><b>${esc(x.title)}</b><span>${x.at ? `<time>${x.at}</time>` : ""}<i>${esc(x.meta)}</i></span></div>${tick(x, on)}<div class="s-band"><span>${prev ? icon("chevron-left") + `<i>${esc(prev.title)}</i>` : ""}</span><span>${next ? `<i>${esc(next.title)}</i>` + icon("chevron-right") : ""}</span></div></div>`
      : `<div class="txt"><b>${esc(x.title)}</b><span>${x.main ? "Main thing" : esc(x.meta)}</span></div>${tick(x, on)}`;
    return `<li class="stop ${on ? "done" : ""} ${cur ? "cur" : ""} ${d.last === x.id ? "just" : ""}" ${cur ? "" : `data-act="${x.kind === "close" && !on ? "close" : "tick"}" data-id="${x.id}"`}><time>${x.at || "Any time"}</time><span class="node" aria-hidden="true">${cur ? icon(MINI[o.scene]) : ""}</span>${body}</li>`;
  }).join("") + (now ? "" : `<li class="end"><span class="node" aria-hidden="true">${icon(MINI[o.scene])}</span><div class="sign"><div class="s-top"><small>Day done</small><b>${esc(SCENES[o.scene].meta.end.split(". ")[0])}</b><span>${d.moved.length ? `${d.moved.length === 1 ? "1 thing" : d.moved.length + " things"} moved to tomorrow` : "Nothing left for today"}</span></div></div></li>`);
};

/** Puts one working Today page into `host`. */
function createApp(host, opts) {
  const o = { scene: "road", layout: "top", letters: "stone", time: "evening", day: new Day(), ...opts }, d = o.day, me = `h${++uid}`;
  const app = document.createElement("div");
  app.className = "app"; host.appendChild(app);
  let trip = null, svg = null, at = 0, run = 0, n = 0, ro = null;
  const $ = (s) => app.querySelector(s), $$ = (s) => [...app.querySelectorAll(s)];

  const small = () => host.clientWidth < 760, tall = () => SCENES[o.scene].FOCUS.h > 600, skyRight = () => SCENES[o.scene].meta.sky === "right" && o.layout === "around" && !small();
  // How much of the picture the page covers on each side, in px.
  const safe = (box) => {
    const s = small(), w = box.w, own = PAGES?.[o.page]?.safe?.(s, box, $); if (own) return own;
    if (s) return { l: 12, t: o.layout === "route" ? 326 : 310, r: 12, b: o.layout === "around" ? box.h - 402 : o.layout === "top" ? 50 : 0 };
    // A climb needs height; its top stands clear of the greeting, so it may reach up to the menu.
    if (o.layout === "top") return { l: Math.max(260, w * 0.24), t: tall() ? 88 : 176, r: 40, b: 88 };
    if (o.layout === "around") return { l: 560, t: skyRight() ? 64 : 240, r: 30, b: ($(".wid")?.offsetHeight || 248) + 56 };
    return { l: 26, t: 230, r: 26, b: 136 };
  };
  // Clouds step aside where the greeting is.
  let words4 = [];
  const measure = () => { const a = app.getBoundingClientRect(), z = a.width / (app.offsetWidth || 1) || 1, p = $(".pic").getBoundingClientRect(); words4 = $$(".hello h1,.hello .sub,.hello .year,.over .logo,.top .date,.calbar button,.calbar h2,.gnew,.addb,.status b,.status svg").map((e) => { let b = e.getBoundingClientRect(); if (e.tagName !== "svg") { const r = document.createRange(); r.selectNodeContents(e); b = r.getBoundingClientRect(); } return [(b.left - p.left) / z, (b.top - p.top) / z, (b.right - p.left) / z, (b.bottom - p.top) / z]; }).filter((b) => b[2] > b[0]); };
  const meets = (b) => words4.some((w) => b[0] < w[2] + 10 && b[2] > w[0] - 10 && b[1] < w[3] + 8 && b[3] > w[1] - 6);
  const part = (vb, box) => svg.querySelectorAll(".cloud,.birds").forEach((c) => {
    if (c.matches(".birds")) { const b = (c._box ||= c.getBBox()), k = box.w / vb[2]; return c.classList.toggle("away", meets([(b.x - vb[0]) * k, (b.y - vb[1]) * k, (b.x + b.width - vb[0]) * k, (b.y + b.height - vb[1]) * k])); }
    const m = /translate\(([-\d.]+)[ ,]+([-\d.]+)\)(?:\s*scale\(([-\d.]+)\))?/.exec(c.firstElementChild?.getAttribute("transform") || ""); if (!m) return;
    const k = box.w / vb[2], s = +(m[3] || 1), x = +m[1], y = +m[2], b = [(x - 92 * s - 30 - vb[0]) * k, (y - 64 * s - vb[1]) * k, (x + 92 * s + 44 - vb[0]) * k, (y - vb[1]) * k];
    c.classList.toggle("away", meets(b));
  });
  // The sun and moon move over when they would sit behind a word.
  const aside = (vb, box) => {
    const base = getComputedStyle($(".pic")), x = parseFloat(base.getPropertyValue("--sunx")), y = parseFloat(base.getPropertyValue("--suny")), k = box.w / vb[2], r = 44 * k + 3, a = (x - vb[0]) * k, b = (y - vb[1]) * k;
    const free = (p, q) => p > r * 0.5 && p < box.w - r * 0.5 && q > r * 0.6 && !words4.some((w) => p + r > w[0] && p - r < w[2] && q + r > w[1] && q - r < w[3]);
    let to = [a, b];
    if (a > -r && a < box.w + r && b > -r && !free(a, b)) find: for (let d = 6; d < 260; d += 6) for (const [u, v] of [[1, 0], [-1, 0], [0.8, 0.6], [-0.8, 0.6], [0.8, -0.6], [-0.8, -0.6], [0, 1]]) if (v * d < 80 && free(a + u * d, b + v * d)) { to = [a + u * d, b + v * d]; break find; }
    svg.style.setProperty("--sunx", `${(vb[0] + to[0] / k).toFixed(1)}px`); svg.style.setProperty("--suny", `${(vb[1] + to[1] / k).toFixed(1)}px`);
  };
  const look = (len = at, moving, plan) => {
    if (!trip) return;
    const pic = $(".pic"), box = { w: pic.clientWidth, h: pic.clientHeight }, sc = SCENES[o.scene];
    if (!box.w || !box.h) return;
    // The ground goes on below the drawing, so cards at the bottom never hide the route.
    const art = o.layout === "around" ? { ...sc.ART, h: sc.ART.h + (small() || PAGES ? 760 : 340) } : sc.ART;
    const vb = frameScene(box, safe(box), art, sc.FOCUS, trip.point(len), small() ? sc.meta.phone || 0.57 : o.layout === "route" ? (tall() ? Math.min(0.66, Math.max(0.44, (box.h - 372) / sc.FOCUS.h)) : 0.66) : skyRight() ? 0.44 : 0.5, skyRight() && words4.length ? (Math.min(...words4.map((w) => w[0])) - 24) / (sc.meta.peak - art.x) : 0);
    if (!moving) aside(vb, box);
    if (!plan) { svg.setAttribute("viewBox", vb.map((x) => x.toFixed(2)).join(" ")); part(vb, box); }
  };
  const put = (len, moving) => { at = len; trip.place(len, moving); look(len, moving); };
  const travel = (to) => {
    const id = ++run, from = at, t0 = performance.now(), ms = Math.min(1000 + Math.abs(to - from) * 2.2, 2600);
    if (still.matches || document.hidden || !app.isConnected) return put(to, false);
    look(to, false, true); // the sun starts moving to where it will be free at the end of the trip
    const step = (now) => {
      if (id !== run) return;
      const t = Math.min((now - t0) / ms, 1), e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      put(from + (to - from) * e, t < 1);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const marks = () => {
    const k = d.count;
    svg.classList.toggle("arrived", d.left === 0);
    svg.querySelectorAll("[data-stop]").forEach((e) => e.classList.toggle("done", +e.dataset.stop <= k));
    trip.done && trip.done(k);
  };
  const mountPic = () => {
    const sc = SCENES[o.scene];
    $(".pic").innerHTML = `<svg class="sc sc-${o.scene}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${sc.art.replaceAll("U-", me + "-")}</svg>`;
    svg = $(".pic svg");
    layStops();
  };
  const layStops = () => {
    const sc = SCENES[o.scene];
    n = Math.max(3, Math.min(12, d.items.length));
    trip = sc.mount(svg, n, { ...SceneKit, add: (m, p) => SceneKit.add(m.replaceAll("U-", me + "-"), p) });
    marks(); put(trip.stops[Math.min(d.count, n)], false);
  };

  const words = () => {
    const m = SCENES[o.scene].meta, k = d.count, all = d.items.length;
    const own = PAGES?.[o.page]?.words(d, o);
    $$("h1").forEach((h) => (h.innerHTML = own?.[0] || `${HELLO[o.time]}<span class="nm">, Asha</span>`));
    const c = $(".status b"); if (c) c.textContent = CLOCK[o.time];
    $$(".sub .s").forEach((p) => (p.textContent = own?.[1] ?? (d.left === 0 ? m.end : `${k} of ${all} done. ${d.left} ${m.unit}${d.left === 1 ? "" : "s"} ${m.goal}.`)));
    $$("[data-streak]").forEach((e) => { const x = String(d.streak ?? 19 + d.done.has("close")); if (e.textContent && e.textContent !== x) { e.classList.remove("up"); void e.offsetWidth; e.classList.add("up"); } e.textContent = x; });
    $$(".count").forEach((p) => (p.textContent = `${k} of ${all} done`));
    $$(".ring").forEach((p) => (p.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16"/><circle class="f" cx="20" cy="20" r="16" pathLength="100" stroke-dasharray="${(k / all) * 100} 100"/></svg><b>${k}/${all}</b>`));
  };
  const paint = () => {
    const key = document.activeElement?.dataset?.key, mine = key && app.contains(document.activeElement);
    $$("[data-p]").forEach((el) => (el.innerHTML = parts[el.dataset.p](d, PAGES || el.dataset.p === "route" ? o : el.dataset.skip)));
    words();
    if (mine) $(`[data-key="${key}"]`)?.focus({ preventScroll: true });
  };
  const build = (keepPic) => {
    CUR = o.page || "Today";
    app.innerHTML = (PAGES ? PAGES[CUR].html(d, o) : LAYOUTS[o.layout]()) + parts.quick("float") + parts.tabbar() + (o.status ? `<div class="status" aria-hidden="true"><b></b><svg viewBox="0 0 74 14" fill="currentColor"><path d="M1 13V9.500h3V13zM6 13V7h3v6zM11 13V4h3v9zM16 13V1h3v12z"/><path d="M35 3.200c3 0 5.700 1.100 7.700 3l1.600-1.700A13.400 13.400 0 0 0 35 .9c-3.600 0-6.900 1.300-9.300 3.600l1.600 1.700c2-1.900 4.700-3 7.700-3zm0 4.300c1.800 0 3.400.7 4.600 1.700l1.600-1.700A9 9 0 0 0 35 5.200a9 9 0 0 0-6.200 2.300l1.600 1.700A6.700 6.700 0 0 1 35 7.500zm0 2.100-3 3.100 3 1.200 3-1.200z"/><rect x="50.600" y="1.600" width="20" height="11" rx="3.200" fill="none" stroke="currentColor" stroke-width="1.200" opacity=".5"/><rect x="52.400" y="3.400" width="13" height="7.400" rx="1.700"/><path d="M72 5v4c1-.4 1.500-1.100 1.500-2S73 5.400 72 5z" opacity=".5"/></svg></div>` : "") + `<div class="toast" role="status"></div>`;
    app.classList.remove("adding", "scrolled");
    dress(); paint(); if (keepPic) $(".pic").replaceWith(keepPic); else mountPic(); measure(); look();
    $(".scroll").addEventListener("scroll", (e) => app.classList.toggle("scrolled", e.target.scrollTop > (o.layout === "around" ? 330 : 300)), { passive: true });
    ro?.disconnect(); ro = new ResizeObserver(() => { measure(); look(); }); ro.observe($(".pic"));
    document.fonts?.ready.then(() => { if (app.isConnected) { measure(); look(); } });
  };
  const dress = () => { app.dataset.layout = o.layout; if (PAGES) app.dataset.page = o.page; app.dataset.scene = o.scene; app.dataset.time = o.time; app.dataset.letters = o.letters; app.toggleAttribute("data-tall", tall()); app.toggleAttribute("data-right", SCENES[o.scene].meta.sky === "right"); };

  let hush;
  const toast = (t) => { const b = $(".toast"); b.textContent = t; b.classList.add("on"); clearTimeout(hush); hush = setTimeout(() => b.classList.remove("on"), 3200); };

  // Close the day: whatever is left moves to tomorrow, so you always arrive.
  const sheet = () => {
    const rest = d.items.filter((i) => !d.done.has(i.id) && i.kind !== "close"), drop = new Set(); let mood = null;
    const w = document.createElement("div"); w.className = "veil";
    w.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="${me}-c"><h2 id="${me}-c">Close the day</h2>
${rest.length ? `<p>${PAGES ? "To-dos that are left move to tomorrow. Drop what you don’t need." : "What’s left moves to tomorrow. Drop what you don’t need."}</p><ul>${rest.map((x) => `<li>${tile(x, "sm")}<b>${esc(x.title)}</b>${PAGES && x.kind !== "todo" ? "<i>Not today</i>" : `<button type="button" data-drop="${x.id}" aria-pressed="false">Tomorrow</button>`}</li>`).join("")}</ul>` : `<p>Everything is done. Nothing to move.</p>`}
<fieldset><legend>How was it?</legend>${FACES.map(([n, m], i) => `<button type="button" data-mood="${i}" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.500"/><path class="e" d="M8.700 9v1.200M15.300 9v1.200"/><path class="m" d="${m}"/></svg>${n}</button>`).join("")}</fieldset>
<label for="${me}-l">One line about today</label><input id="${me}-l" autocomplete="off" placeholder="What do you want to remember?">
<div class="s-act"><button type="button" class="ghost" data-x>Not yet</button><button type="button" class="go" data-ok>Close the day</button></div></div>`;
    const shut = () => { w.classList.remove("on"); setTimeout(() => w.remove(), 260); };
    w.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (e.target === w || b?.hasAttribute("data-x")) return shut();
      if (!b) return;
      if (b.dataset.drop) { const x = b.dataset.drop, off = drop.has(x); off ? drop.delete(x) : drop.add(x); b.textContent = off ? "Tomorrow" : "Dropped"; b.setAttribute("aria-pressed", !off); }
      if (b.dataset.mood) { mood = +b.dataset.mood; w.querySelectorAll("[data-mood]").forEach((m) => m.setAttribute("aria-pressed", m === b)); }
      if (b.hasAttribute("data-ok")) { shut(); d.close(drop, mood); }
    });
    w.addEventListener("keydown", (e) => e.key === "Escape" && shut());
    app.appendChild(w); void w.offsetWidth; w.classList.add("on");
    w.querySelector("[data-ok]").focus({ preventScroll: true });
  };

  app.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]"); if (!b || e.target.closest(".veil")) return;
    const a = b.dataset.act; if (PAGES?.act(a, b, ctx, e)) return;
    if (a === "tick") d.toggle(b.dataset.id);
    if (a === "close") sheet();
    if (a === "later") toast(`${b.dataset.name}: drawn after you pick a style.`);
    if (a === "add") { const on = app.classList.toggle("adding"); b.setAttribute("aria-expanded", on); if (on) $(".quick.float input").focus({ preventScroll: true }); }
  });
  app.addEventListener("pointerdown", (e) => { if (!e.target.closest(".quick.float,.plus")) app.classList.remove("adding"); });
  app.addEventListener("keydown", (e) => { if (e.key === "Escape") app.classList.remove("adding"); });
  app.addEventListener("input", (e) => {
    const f = e.target.closest("[data-form=add]"); if (!f) return;
    const p = parseAdd(e.target.value);
    f.querySelector("output").textContent = p.title && (p.day || p.at) ? [p.day || "Today", p.at].filter(Boolean).join(", ") : "";
  });
  app.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target.closest("[data-form=add]"); if (!f) return;
    const p = parseAdd(f.q.value); if (!p.title) return f.q.focus();
    f.reset(); f.querySelector("output").textContent = ""; app.classList.remove("adding");
    if (PAGES) return toast(d.quick(p, o));
    if (p.day) return toast(`Saved for ${p.day === "Tomorrow" ? "tomorrow" : p.day}${p.at ? ", " + p.at : ""}: ${p.title}`);
    const min = p.min ?? 1141;
    d.add({ id: "x" + Date.now(), part: min < 720 ? 0 : min < 1020 ? 1 : 2, min: Math.min(min, 1349), at: p.at, title: p.title, meta: "To-do", kind: "todo", tile: "slate", icon: "square-check-big" });
    toast(`Added to today${p.at ? ", " + p.at : ""}. One more ${SCENES[o.scene].meta.unit}.`);
  });

  const ctx = { app, d, o, toast, paint: () => { paint(); measure(); look(); }, set: (p) => api.set(p) };
  const off = d.on((why) => {
    paint(); measure();
    const more = Math.max(3, Math.min(12, d.items.length)) !== n;
    if (more || why === "reset") { const keep = at; layStops(); if (why !== "reset") { put(Math.min(keep, trip.stops[n]), false); } }
    marks(); travel(trip.stops[Math.min(d.count, n)]);
  });
  build();
  const api = {
    el: app, day: d, get opts() { return o; },
    set(p) {
      const big = ["scene", "layout"].some((k) => k in p && p[k] !== o[k]), page = "page" in p && p.page !== o.page; Object.assign(o, p);
      if (big) build(); else if (page) build($(".pic")); else { dress(); words(); measure(); look(); }
    },
    destroy() { off(); ro?.disconnect(); run++; app.remove(); },
  };
  return api;
}
