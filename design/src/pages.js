/* Hibi · every round 1 page, in the chosen look (picture all around). Builds on app.js. */

const NOW = "2027-01-20", DAY = 864e5;
const D = (iso) => new Date(iso + "T00:00:00Z"), iso = (t) => new Date(t).toISOString().slice(0, 10);
const shift = (d, n) => iso(+D(d) + n * DAY), gap = (a, b) => Math.round((D(b) - D(a)) / DAY), wd = (d) => (D(d).getUTCDay() + 6) % 7;
const monday = (d) => shift(d, -wd(d));
const DN = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], MN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const dayNo = (d) => +d.slice(8), mon = (d) => MN[+d.slice(5, 7) - 1], say = (d) => `${DN[wd(d)]}, ${dayNo(d)} ${mon(d)}`;
const near = (d) => (d === NOW ? "Today" : d === shift(NOW, 1) ? "Tomorrow" : d === shift(NOW, -1) ? "Yesterday" : `${DN[wd(d)].slice(0, 3)}, ${dayNo(d)} ${mon(d).slice(0, 3)}`);
const clock = (m) => (m == null ? "" : `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, "0")} ${m < 720 ? "am" : "pm"}`);
const hhmm = (m) => (m == null ? "" : `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`), mins = (t) => (t ? +t.slice(0, 2) * 60 + +t.slice(3) : null);
const many = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

/** Everything the pages show. Same shape as Day, so the Today page works on it unchanged. */
class Book {
  constructor(done = 3) { this.start = done; this.fns = new Set(); this.reset(); }
  reset() {
    let n = 0; const T = (title, x) => ({ id: "t" + ++n, title, date: null, min: null, list: "", tile: "slate", icon: "square-check-big", ...x });
    this.date = NOW; this.moved = []; this.mood = null; this.last = null; this.word = "Steady"; this.hide = false;
    this.closed = new Set(Array.from({ length: 19 }, (_, i) => shift("2027-01-01", i))); this.seen = new Set();
    this.todos = [
      T("Email three readers", { id: "follow", date: NOW, min: 990, main: true, goal: "job", meta: "Side project", tile: "teal", icon: "send" }),
      T("Renew the domain", { id: "domain", date: NOW, from: "Yesterday", meta: "Due Friday", icon: "globe" }),
      T("Read the notes from the N4 class", { list: "inbox", goal: "n4" }), T("Buy a desk lamp", { list: "inbox" }), T("Ask about the gym’s yearly price", { list: "inbox" }),
      T("Thank-you note to the teacher", { date: "2027-01-21", min: 600, goal: "job", tile: "teal", icon: "send" }), T("Pay the electricity bill", { date: "2027-01-22", repeat: "month", icon: "zap" }),
      T("Revise the last lesson before class", { date: "2027-01-23", min: 510, repeat: "week", goal: "n4", tile: "red", icon: "book-open" }), T("Weekly shopping", { date: "2027-01-24", min: 1080, repeat: "week", icon: "shopping-basket" }),
      T("Trek to Rajgad", { list: "someday" }), T("Learn to swim", { list: "someday" }), T("Sell the old phone", { list: "someday" }),
    ];
    this.events = [
      { id: "class", title: "Japanese class", date: "2027-01-02", min: 600, len: 120, repeat: "week", days: [5, 6], tile: "red", icon: "graduation-cap" },
      { id: "mock", title: "Pottery class", date: NOW, min: 840, len: 45, meta: "45 min", tile: "violet", icon: "video", goal: "job" },
      { id: "second", title: "Call with the designer", date: "2027-01-22", min: 660, len: 60, tile: "violet", icon: "video", goal: "job" },
      { id: "rep", title: "Republic Day", date: "2027-01-26", min: null, repeat: "year", tile: "orange", icon: "flag" },
      { id: "b1", title: "Rohan’s birthday", date: "2027-01-27", min: null, repeat: "year", birthday: true, tile: "pink", icon: "cake" },
      { id: "b2", title: "Meera’s birthday", date: "2027-02-14", min: null, repeat: "year", birthday: true, tile: "pink", icon: "cake" },
    ];
    const days = (list) => Object.fromEntries(list.map((x) => [`2027-01-${String(x).padStart(2, "0")}`, 1])), all = Array.from({ length: 19 }, (_, i) => i + 1);
    const times = (log, k) => Object.fromEntries(Object.keys(log).map((d) => [d, k]));
    this.habits = [
      { id: "jp", name: "Japanese", title: "Japanese in Michi", tile: "red", glyph: "あ", days: "every", type: "mins", target: 30, step: 10, min: 450, goal: "n4", log: times(days(all), 30) },
      { id: "code", name: "Coding", title: "Coding practice", tile: "blue", icon: "code-xml", days: "week", type: "mins", target: 60, step: 15, min: 600, goal: "job", log: times(days([1, 4, 5, 6, 7, 8, 11, 12, 13, 14, 15, 18]), 60) },
      { id: "gym", name: "Workout", title: "Workout", tile: "orange", icon: "dumbbell", days: "times", times: 3, type: "yes", target: 1, min: 1110, len: 40, log: days([4, 6, 8, 11, 13, 16, 18]) },
      { id: "read", name: "Reading", title: "Reading", tile: "violet", icon: "book-open", days: "every", type: "count", unit: "pages", target: 10, step: 5, min: null, late: 1290, log: times(days(all.filter((x) => x !== 5 && x !== 14)), 10) },
    ];
    this.goals = [
      { id: "job", name: "My own website", by: null, steps: [["Pages sketched", 1], ["Write every week", 1], ["Build it", 0], ["Show five friends", 0], ["Put it online", 0]] },
      { id: "n4", name: "JLPT N4", by: "2027-07-04", note: "expected", steps: [["Finish the N5 review", 0], ["N4 kanji and words", 0], ["N4 grammar", 0], ["Three practice tests", 0]] },
      { id: "n3", name: "JLPT N3", by: "2027-12-05", note: "expected", steps: [["Pass N4", 0], ["N3 kanji and words", 0], ["N3 grammar", 0], ["Three practice tests", 0]] },
    ].map((g) => ({ ...g, steps: g.steps.map(([t, k]) => ({ t, k: !!k })) }));
    ["jp", "code", "mock", "follow", "gym", "domain"].slice(0, this.start).forEach((id) => this.flip(id));
    this.last = null; this.emit("reset");
  }
  on(fn) { this.fns.add(fn); return () => this.fns.delete(fn); }
  emit(why) { this.fns.forEach((f) => f(why)); }

  // --- habits
  due(h, d) {
    if (h.days === "every") return true;
    if (h.days === "week") return wd(d) < 5;
    if (h.days === "set") return h.on.includes(wd(d));
    return this.did(h, d) || this.weekCount(h, d) < h.times;
  }
  did(h, d) { return (h.log[d] || 0) >= h.target; }
  weekCount(h, d) { const m = monday(d); return [0, 1, 2, 3, 4, 5, 6].filter((i) => this.did(h, shift(m, i))).length; }
  /** on, free (the week's one free miss), miss, part, off, now, next */
  state(h, d) {
    if (this.did(h, d)) return "on";
    if (d === NOW) return this.due(h, d) ? "now" : "off";
    if (d > NOW) return h.days !== "times" && !this.due(h, d) ? "off" : "next";
    if (h.days === "times" || !this.due(h, d) || d < "2027-01-01") return "off";
    for (let x = monday(d); x < d; x = shift(x, 1)) if (x >= "2027-01-01" && this.due(h, x) && !this.did(h, x)) return "miss";
    return "free";
  }
  run(h) {
    let k = 0;
    if (h.days === "times") { if (this.weekCount(h, NOW) >= h.times) k++; for (let m = shift(monday(NOW), -7); this.weekCount(h, m) >= h.times; m = shift(m, -7)) k++; return k; }
    for (let d = NOW; d >= "2027-01-01"; d = shift(d, -1)) { const s = this.state(h, d); if (s === "on") k++; else if (s === "miss") break; }
    return k;
  }
  pattern(h) { return (h.days === "every" ? "Every day" : h.days === "week" ? "Weekdays" : h.days === "set" ? h.on.map((i) => DN[i].slice(0, 3)).join(", ") : `${h.times} times a week`); }
  amount(h) { return h.type === "yes" ? "" : `${h.target} ${h.type === "mins" ? "min" : h.unit}`; }
  bump(id, by) { const h = this.habits.find((x) => x.id === id), v = Math.max(0, (h.log[NOW] || 0) + by); v ? (h.log[NOW] = v) : delete h.log[NOW]; this.last = id; this.emit("tick"); }

  // --- days
  falls(e, d) {
    if (d === e.date) return e.repeat !== "week" || !e.days?.length || e.days.includes(wd(d));
    if (d < e.date) return false;
    return e.repeat === "week" ? (e.days?.length ? e.days.includes(wd(d)) : wd(d) === wd(e.date)) : e.repeat === "year" ? d.slice(5) === e.date.slice(5) : false;
  }
  on_(d) {
    const len = (n) => (n >= 60 && n % 60 === 0 ? many(n / 60, "hour") : `${n} min`), part = (m) => (m < 720 ? 0 : m < 1020 ? 1 : 2);
    const ev = this.events.filter((e) => this.falls(e, d)).map((e) => ({ ...e, ref: e.id, kind: e.birthday ? "birthday" : "event", at: clock(e.min), meta: e.meta || (e.min == null ? "All day" : len(e.len || 60)), part: part(e.min ?? 0) }));
    const hb = this.habits.filter((h) => this.due(h, d) && d >= "2027-01-01").map((h) => ({ ...h, ref: h.id, kind: "habit", at: clock(h.min), meta: h.type === "yes" ? (h.len ? `${h.len} min` : this.pattern(h)) : h.type === "mins" ? len(h.target) : this.amount(h), min: h.min ?? h.late ?? 1200, any: h.min == null, len: h.type === "mins" ? h.target : h.len, part: part(h.min ?? h.late ?? 1200) }));
    const td = this.todos.filter((t) => t.date === d).map((t) => ({ ...t, ref: t.id, kind: "todo", at: clock(t.min), meta: t.from ? `From ${t.from.toLowerCase()}${t.meta ? " · " + t.meta : ""}` : t.meta || (t.repeat ? REPEAT[t.repeat] : this.goals.find((g) => g.id === t.goal)?.name || "To-do"), any: t.min == null, min: t.min ?? 1140, part: part(t.min ?? 1140) }));
    return [...ev, ...hb, ...td].sort((a, b) => (a.min ?? -1) - (b.min ?? -1));
  }
  isDone(x, d) { return x.kind === "habit" ? this.did(this.habits.find((h) => h.id === x.id), d) : x.kind === "todo" ? !!x.done : x.kind === "close" ? this.closed.has(d) : this.seen.has(`${x.id}@${d}`); }
  get items() {
    const d = this.date, xs = this.on_(d).filter((x) => x.kind !== "birthday" && !(x.kind === "event" && x.min == null)), shut = this.closed.has(d) && d === NOW;
    const c = { id: "close", part: 2, min: 1350, at: "10:30 pm", title: "Close the day", meta: "2 minutes", kind: "close", tile: "night", icon: "moon-star" };
    return [...(shut ? xs.filter((x) => this.isDone(x, d)) : xs), c].sort((a, b) => a.min - b.min);
  }
  get done() { return new Set(this.items.filter((x) => this.isDone(x, this.date)).map((x) => x.id)); }
  get count() { return this.done.size; }
  get left() { return this.items.length - this.count; }
  get now() { const k = this.done; return this.items.find((i) => !k.has(i.id)); }
  get streak() { return this.closed.size; }
  flip(id) {
    const d = this.date, h = this.habits.find((x) => x.id === id), t = this.todos.find((x) => x.id === id);
    if (h) this.did(h, d) ? delete h.log[d] : (h.log[d] = h.target);
    else if (t) {
      t.done = !t.done;
      if (t.done && t.repeat) { const x = { ...t, id: "t" + Date.now(), done: false, from: null, main: false, date: t.repeat === "day" ? shift(t.date, 1) : t.repeat === "week" ? shift(t.date, 7) : iso(Date.UTC(+t.date.slice(0, 4), +t.date.slice(5, 7), dayNo(t.date))) }; this.todos.push(x); t.next = x.id; }
      else if (t.next) { this.todos = this.todos.filter((x) => x.id !== t.next); t.next = null; }
    } else if (id === "close") this.closed.has(d) ? this.closed.delete(d) : this.closed.add(d);
    else { const k = `${id}@${d}`; this.seen.has(k) ? this.seen.delete(k) : this.seen.add(k); }
  }
  toggle(id) { this.last = id; this.flip(id); this.emit("tick"); }
  close(drop, mood) {
    const rest = this.todos.filter((t) => t.date === this.date && !t.done), to = shift(this.date, 1);
    this.moved = rest.filter((t) => !drop.has(t.id)); this.mood = mood;
    this.todos = this.todos.filter((t) => !drop.has(t.id)); this.moved.forEach((t) => { t.date = to; t.from = DN[wd(this.date)]; });
    this.closed.add(this.date); this.last = "close"; this.emit("list");
  }
  goTo(d) { if (d < "2027-01-01" || d > "2027-12-31") return; this.date = d; this.last = null; this.moved = []; this.emit("reset"); }
  /** A typed line. Returns what to tell the person. */
  quick(p, o) {
    let date = null; if (p.day === "Tomorrow") date = shift(NOW, 1); else if (p.day) { const k = DN.indexOf(p.day); date = shift(NOW, ((k - wd(NOW) + 7) % 7) || 7); }
    if (!date && (p.min != null || o.page !== "To-dos")) date = o.page === "Today" ? this.date : NOW;
    this.todos.push({ id: "t" + Date.now(), title: p.title, date, min: p.min, list: date ? "" : "inbox", tile: "slate", icon: "square-check-big" });
    this.last = null; this.emit("list");
    return date ? `Saved for ${near(date).toLowerCase().replace(/^(\w)(.*,)/, (m) => m[0].toUpperCase() + m.slice(1))}${p.at ? ", " + p.at : ""}: ${p.title}` : `In your inbox: ${p.title}`;
  }
  soon() { return this.events.filter((e) => e.birthday).map((e) => { let d = "2027" + e.date.slice(4); if (d < NOW) d = "2028" + e.date.slice(4); return { ...e, next: d, in: gap(NOW, d) }; }).sort((a, b) => a.in - b.in); }
}
const REPEAT = { day: "Every day", week: "Every week", month: "Every month", year: "Every year" };

/* ---------- Parts ---------- */
const nameOf = (x) => `<b class="${x.goal === "job" ? "priv" : ""}">${esc(x.title || x.name)}</b>`;
const row = parts.row, mainThing = parts.main;
const shy = (html, x) => (x?.goal === "job" ? html.replace(/<b>(?=[^<])/, '<b class="priv">') : html);
parts.row = (d, x) => shy(row(d, x), x);
parts.main = (d) => shy(mainThing(d), d.items.find((i) => i.main)) + parts.heads(d);
parts.heads = (d) => d.soon().filter((b) => gap(d.date, b.next) === 7).map((b) => `<button type="button" class="heads" data-act="gift" data-id="${b.id}">${icon("cake")}<span>${esc(b.title)} is in a week</span><b>Plan a gift</b></button>`).join("");
parts.date = () => `<div data-p="day"></div>`;
parts.day = (d) => `<div class="date"><button type="button" aria-label="Day before" data-act="day" data-n="-1">${icon("chevron-left")}</button><span>${DN[wd(d.date)].slice(0, 3)}, ${dayNo(d.date)} ${mon(d.date)}</span><button type="button" aria-label="Next day" data-act="day" data-n="1">${icon("chevron-right")}</button>${d.date !== NOW ? `<button type="button" class="back" data-act="day" data-n="0">Today</button>` : ""}</div>`;
parts.p_title = (d) => (d.date === NOW ? "Today" : DN[wd(d.date)]);
const dots = (d, h, k = "") => { const m = monday(NOW); return `<div class="dots ${h.tile} ${k}">${[0, 1, 2, 3, 4, 5, 6].map((i) => { const s = d.state(h, shift(m, i)); return `<i class="${{ on: "on", now: "now", free: "free", off: h.days === "times" ? "" : "x", miss: "", next: "" }[s]}">${s === "on" ? icon("check", 'stroke-width="4"') : ""}</i>`; }).join("")}</div>`; };
const runOf = (d, h) => `<div class="run"><b>${d.run(h)}</b><span>${h.days === "times" ? "week" : "day"}${d.run(h) === 1 ? "" : "s"}</span></div>`;
parts.habits = (d) => `<div class="hd"><h2>Habits</h2><div class="h-days" aria-hidden="true">${["M", "T", "W", "T", "F", "S", "S"].map((x, i) => `<i class="${i === 2 ? "t" : ""}">${x}</i>`).join("")}</div></div><div class="habits">${d.habits.slice(0, 3).map((h) => `<div class="habit">${tile(h, "sm")}<div class="txt"><b>${esc(h.name)}</b><span>${d.pattern(h)}</span></div>${dots(d, h)}${runOf(d, h)}</div>`).join("")}</div>`;
const goalFacts = (g) => { const k = g.steps.filter((s) => s.k).length, n = g.steps.length || 1, now = g.steps.find((s) => !s.k); return { k, n, now, days: g.by ? gap(NOW, g.by) : null, p: g.by && !k ? gap("2027-01-01", NOW) / gap("2027-01-01", g.by) : Math.min(1, (k + (now ? 0.4 : 0)) / n) }; };
const way = (p) => `<div class="way" aria-hidden="true"><i style="width:${p * 100}%"></i><u style="left:${p * 100}%"></u>${icon("flag", 'fill="currentColor"')}</div>`;
parts.goals2 = (d) => `<div class="hd"><h2>Goals</h2></div><div class="goals">${d.goals.slice(0, 2).map((g) => { const f = goalFacts(g); return `<div class="goal"><div class="txt"><b class="${g.id === "job" ? "priv" : ""}">${esc(g.name)}</b><span>${g.by ? `${dayNo(g.by)} ${mon(g.by)}${g.note ? ", " + g.note : ""}` : f.now ? `Now: ${esc(f.now.t.toLowerCase())}` : "All steps done"}</span></div><div class="big"><b>${f.days ?? `${f.k}/${f.n}`}</b><span>${f.days != null ? "days" : "steps"}</span></div>${way(f.p)}</div>`; }).join("")}</div>`;

/* To-dos */
const LISTS = [["inbox", "Inbox"], ["today", "Today"], ["soon", "Upcoming"], ["someday", "Someday"]];
const inList = (d, k) => d.todos.filter((t) => (k === "today" ? t.date === NOW : k === "soon" ? t.date > NOW && !t.done : t.list === k && !t.date)).sort((a, b) => (a.date || "").localeCompare(b.date || "") || (a.min ?? 1140) - (b.min ?? 1140));
const EMPTY = { inbox: "Inbox is empty. Everything has a place.", today: "No to-dos for today.", soon: "Nothing coming up.", someday: "No someday ideas yet." };
const todoRow = (d, t, k) => `<li class="row ${t.done ? "done" : ""} ${d.last === t.id ? "just" : ""}" data-act="edit" data-kind="todo" data-id="${t.id}">${tick({ ...t, kind: "todo" }, !!t.done)}<div class="txt">${nameOf(t)}<span>${[t.from && `From ${t.from.toLowerCase()}`, t.min != null && `<time>${clock(t.min)}</time>`, t.repeat && REPEAT[t.repeat], t.goal && `<u class="${t.goal === "job" ? "priv" : ""}">${esc(d.goals.find((g) => g.id === t.goal)?.name || "")}</u>`].filter(Boolean).map((x) => `<i>${x}</i>`).join("")}</span></div>${k === "inbox" ? `<button type="button" class="mini" data-act="today" data-id="${t.id}">Today</button>` : ""}</li>`;
parts.todos = (d, o) => {
  const cur = (o.list ||= "inbox"), xs = inList(d, cur); let html = "";
  if (cur === "soon") { const by = {}; xs.forEach((t) => (by[t.date] ||= []).push(t)); html = Object.entries(by).map(([k, v]) => `<section class="part"><h3>${k === shift(NOW, 1) ? "Tomorrow" : say(k)}</h3><ul>${v.map((t) => todoRow(d, t, cur)).join("")}</ul></section>`).join(""); }
  else html = xs.length ? `<ul>${xs.map((t) => todoRow(d, t, cur)).join("")}</ul>` : "";
  return `<div class="lists" role="group" aria-label="Lists">${LISTS.map(([k, n]) => `<button type="button" data-act="list" data-k="${k}" data-key="list-${k}" aria-pressed="${k === cur}"><b>${inList(d, k).filter((t) => !t.done).length}</b><span>${n}</span></button>`).join("")}</div><div class="list">${html || `<p class="moved">${EMPTY[cur]}</p>`}</div>`;
};
parts.repeats = (d) => { const xs = d.todos.filter((t) => t.repeat && !t.done); return `<div class="hd"><h2>Repeating</h2></div><ul class="plain">${xs.map((t) => `<li data-act="edit" data-kind="todo" data-id="${t.id}">${tile(t, "sm")}<div class="txt"><b>${esc(t.title)}</b><span>${REPEAT[t.repeat]}</span></div><span class="when">${near(t.date)}</span></li>`).join("") || `<li>Nothing repeats yet.</li>`}</ul>`; };

/* Habits */
parts.hlist = (d, o) => `<ul class="hl">${d.habits.map((h) => { const v = h.log[NOW] || 0, on = d.did(h, NOW), due = d.due(h, NOW), sel = (o.habit ||= "jp") === h.id; return `<li class="${sel ? "sel" : ""}" data-act="habit" data-id="${h.id}"><div class="h1">${tile(h)}<div class="txt"><button type="button" class="nm2" data-act="habit" data-id="${h.id}" data-key="hb-${h.id}" aria-pressed="${sel}">${esc(h.name)}</button><span>${d.pattern(h)}${d.amount(h) ? `, ${d.amount(h)}` : ""}</span></div>${h.type === "yes" || !due ? (due ? tick({ id: h.id, title: h.name, kind: "habit" }, on) : `<span class="when">Rest day</span>`) : `<div class="step"><button type="button" data-act="bump" data-id="${h.id}" data-n="${-h.step}" data-key="dn-${h.id}" aria-label="Less ${esc(h.name)}" ${v ? "" : "disabled"}>${icon("minus", 'stroke-width="2.800"')}</button><span class="${on ? "met" : ""}"><b>${v}</b>/${h.target}</span><button type="button" data-act="bump" data-id="${h.id}" data-n="${h.step}" data-key="up-${h.id}" aria-label="More ${esc(h.name)}">${icon("plus", 'stroke-width="2.800"')}</button></div>`}</div><div class="h2">${dots(d, h)}${runOf(d, h)}</div></li>`; }).join("")}</ul>`;
parts.hmonth = (d, o) => {
  const h = d.habits.find((x) => x.id === o.habit) || d.habits[0], first = "2027-01-01", lead = wd(first), cells = [];
  for (let i = 0; i < 31; i++) { const x = shift(first, i), s = d.state(h, x); cells.push(`<i class="${s}" title="${say(x)}">${s === "on" ? icon("check", 'stroke-width="4"') : dayNo(x)}</i>`); }
  const did = Object.keys(h.log).filter((x) => d.did(h, x)).length, left = [0, 1, 2, 3, 4, 5, 6].some((i) => { const x = shift(monday(NOW), i); return x < NOW && d.state(h, x) === "free"; });
  return `<div class="hd"><h2>${esc(h.name)} in January</h2><button type="button" class="ed" data-act="edit" data-kind="habit" data-id="${h.id}" aria-label="Change ${esc(h.name)}">${icon("pencil")}</button></div><div class="hm"><div><div class="mh" aria-hidden="true">${["M", "T", "W", "T", "F", "S", "S"].map((x) => `<span>${x}</span>`).join("")}</div><div class="mg ${h.tile}">${"<i class='gapc'></i>".repeat(lead)}${cells.join("")}</div></div><dl><div><dt>In a row</dt><dd>${many(d.run(h), h.days === "times" ? "week" : "day")}</dd></div><div><dt>This month</dt><dd>${many(did, "day")}</dd></div>${h.days === "times" ? `<div><dt>This week</dt><dd>${d.weekCount(h, NOW)} of ${h.times}</dd></div>` : `<div><dt>Free miss this week</dt><dd>${left ? "Used" : "Still there"}</dd></div>`}</dl></div>${h.days === "times" ? "" : `<p class="note ${h.tile}"><i></i>Striped is a free miss. One a week keeps the run going.</p>`}`;
};

/* Goals */
parts.gcards = (d) => d.goals.map((g) => { const f = goalFacts(g), m = monday(NOW), hs = d.habits.filter((h) => h.goal === g.id), ts = d.todos.filter((t) => t.goal === g.id), wk = (x) => x >= m && x <= shift(m, 6), dn = ts.filter((t) => t.done && wk(t.date)).length, op = ts.filter((t) => !t.done && t.date && wk(t.date)).length, P = g.id === "job" ? "priv" : "";
  return `<article class="glass gc"><header><div class="txt"><h2 class="${P}">${esc(g.name)}</h2><span>${g.by ? `${dayNo(g.by)} ${mon(g.by)}${g.note ? ", " + g.note : ""}` : "No date"}</span></div><div class="big"><b>${f.days ?? `${f.k}/${f.n}`}</b><span>${f.days != null ? "days" : "steps"}</span></div><button type="button" class="ed" data-act="edit" data-kind="goal" data-id="${g.id}" aria-label="Change ${esc(g.name)}">${icon("pencil")}</button></header>${way(f.p)}<ul class="steps">${g.steps.map((s, i) => `<li class="${s.k ? "done" : ""} ${s === f.now ? "now" : ""}"><button type="button" role="checkbox" aria-checked="${s.k}" data-act="gstep" data-id="${g.id}" data-n="${i}" data-key="g-${g.id}-${i}"><i>${icon("check", 'stroke-width="3.600"')}</i><span class="${P}">${esc(s.t)}</span></button></li>`).join("")}</ul><footer><b>This week</b>${[...hs.map((h) => `<span>${tile(h, "xs")}${esc(h.name)}, ${many(d.weekCount(h, NOW), "day")}</span>`), ts.length ? `<span>${tile({ tile: "slate", icon: "list-checks" }, "xs")}${dn ? `${many(dn, "to-do")} done` : ""}${dn && op ? ", " : ""}${op ? `${op} to go` : dn ? "" : "No to-dos"}</span>` : ""].filter(Boolean).join("") || `<span>Nothing linked yet</span>`}</footer></article>`; }).join("");
parts.word = (d) => `<button type="button" class="streak year" data-act="word">${icon("sparkles")}<span>2027</span><b>${esc(d.word)}</b>${icon("pencil")}</button>`;
parts.yword = (d) => `<p class="streak year">${icon("sparkles")}<span>2027</span><b>${esc(d.word)}</b></p>`;

/* Calendar */
const KINDS = [["event", "Events", "violet"], ["todo", "To-dos", "slate"], ["habit", "Habits", "blue"], ["birthday", "Birthdays", "pink"]];
const calOf = (d, o, x) => d.on_(x).filter((i) => o.show.has(i.kind));
const chip = (i, x, d) => `<button type="button" class="chip ${i.tile} ${d.isDone(i, x) ? "dn" : ""}" data-act="edit" data-kind="${i.kind === "birthday" ? "event" : i.kind}" data-id="${i.ref}" title="${esc(i.title)}"><span class="${i.goal === "job" ? "priv" : ""}">${esc(i.title)}</span></button>`;
parts.calbar = (d, o) => {
  const [y, m] = [+o.at.slice(0, 4), +o.at.slice(5, 7) - 1], a = monday(o.at), b = shift(a, 6);
  const t = o.view === "month" ? `${MN[m]} ${y}` : o.view === "week" ? (mon(a) === mon(b) ? `${dayNo(a)} to ${dayNo(b)} ${mon(b)}` : `${dayNo(a)} ${mon(a).slice(0, 3)} to ${dayNo(b)} ${mon(b).slice(0, 3)}`) : `${DN[wd(o.at)].slice(0, 3)}<i class="lng">${DN[wd(o.at)].slice(3)}</i>, ${dayNo(o.at)} ${mon(o.at).slice(0, 3)}<i class="lng">${mon(o.at).slice(3)}</i>`;
  return `<div class="c1"><h2 class="c-t">${t}</h2><div class="arr"><button type="button" data-act="cal" data-n="-1" data-key="c-" aria-label="Before">${icon("chevron-left")}</button><button type="button" class="tdy" data-act="cal" data-n="0">Today</button><button type="button" data-act="cal" data-n="1" data-key="c+" aria-label="After">${icon("chevron-right")}</button></div></div><div class="c2"><div class="vs" role="group" aria-label="View">${["month", "week", "day"].map((v) => `<button type="button" data-act="view" data-k="${v}" data-key="v-${v}" aria-pressed="${o.view === v}">${v[0].toUpperCase() + v.slice(1)}</button>`).join("")}</div><div class="fl" role="group" aria-label="Show">${KINDS.map(([k, n, c]) => `<button type="button" class="${c}" data-act="show" data-k="${k}" data-key="s-${k}" aria-pressed="${o.show.has(k)}"><i></i>${n}</button>`).join("")}</div></div>`;
};
const agenda = (d, o, x, title = true) => { const xs = calOf(d, o, x); return `${title ? `<h3>${x === NOW ? "Today, " + dayNo(x) + " " + mon(x) : say(x)}</h3>` : ""}<ul class="plain">${xs.map((i) => `<li class="${d.isDone(i, x) ? "done" : ""}" data-act="edit" data-kind="${i.kind === "birthday" ? "event" : i.kind}" data-id="${i.ref}">${tile(i, "sm")}<div class="txt">${nameOf(i)}<span>${i.any || i.min == null ? (i.kind === "birthday" || i.kind === "event" ? "All day" : "Any time") : i.at}</span></div></li>`).join("") || `<li class="none">Nothing planned.</li>`}</ul>`; };
const hours = (d, o, xs) => {
  const one = xs.length === 1 && calOf(d, o, xs[0]).filter((i) => i.min != null && !i.any), A = one ? Math.max(6, Math.min(9, ...one.map((i) => Math.floor(i.min / 60) - 1))) : 6, B = 24, H = 54;
  const col = (x) => { const it = calOf(d, o, x).filter((i) => i.min != null && !i.any).map((i) => ({ i, a: Math.max(i.min, A * 60), b: Math.max(i.min + (i.len || 30), i.min + 30) })), out = []; let grp = [], end = -1;
    const flush = () => { const lanes = []; grp.forEach((g) => { let k = lanes.findIndex((e) => e <= g.a); if (k < 0) k = lanes.push(0) - 1; lanes[k] = g.b; g.k = k; }); grp.forEach((g) => (g.n = lanes.length)); out.push(...grp); grp = []; end = -1; };
    it.forEach((g) => { if (grp.length && g.a >= end) flush(); grp.push(g); end = Math.max(end, g.b); }); flush();
    return `<div class="hc ${x === NOW ? "t" : ""}">${out.map(({ i, a, b, k, n }) => `<button type="button" class="ev ${i.tile} ${b - a < 50 ? "short" : ""} ${d.isDone(i, x) ? "dn" : ""}" style="top:${((a - A * 60) / 60) * H}px;height:${((b - a) / 60) * H - 3}px;left:${(k / n) * 100}%;width:calc(${100 / n}% - 4px)" data-act="edit" data-kind="${i.kind}" data-id="${i.ref}"><b class="${i.goal === "job" ? "priv" : ""}">${esc(i.title)}</b><span>${i.at}</span></button>`).join("")}</div>`; };
  const any = xs.map((x) => `<div>${calOf(d, o, x).filter((i) => i.min == null || i.any).map((i) => chip(i, x, d)).join("")}</div>`);
  return `<div class="hw ${xs.length === 1 ? "one" : ""}" style="--n:${xs.length}"><div class="hh"><span></span>${xs.map((x) => `<button type="button" class="${x === NOW ? "t" : ""}" data-act="pick" data-d="${x}" data-v="day"><span>${DN[wd(x)].slice(0, 3)}</span><b>${dayNo(x)}</b></button>`).join("")}</div>${any.some((a) => a.length > 11) ? `<div class="ha"><span>Any time</span>${any.join("")}</div>` : ""}<div class="hs"><div class="hg" style="height:${(B - A) * H}px"><div class="hl2">${Array.from({ length: B - A }, (_, i) => `<span style="top:${i * H}px">${clock((A + i) * 60).replace(":00", "")}</span>`).join("")}</div>${xs.map(col).join("")}</div></div></div>`;
};
parts.cal = (d, o) => {
  if (o.view === "week") { const m = monday(o.at), xs = [0, 1, 2, 3, 4, 5, 6].map((i) => shift(m, i)); return `<div class="wide">${hours(d, o, xs)}</div><div class="thin">${xs.map((x) => `<section class="wk ${x === NOW ? "t" : ""}">${agenda(d, o, x)}</section>`).join("")}</div>`; }
  if (o.view === "day") return hours(d, o, [o.at]);
  const first = o.at.slice(0, 8) + "01", a = monday(first), rows = Math.ceil((wd(first) + new Date(Date.UTC(+o.at.slice(0, 4), +o.at.slice(5, 7), 0)).getUTCDate()) / 7);
  return `<div class="mo" style="--rows:${rows}"><div class="mhd" aria-hidden="true">${DN.map((x) => `<span>${x.slice(0, 3)}</span>`).join("")}</div><div class="mb">${Array.from({ length: rows * 7 }, (_, i) => { const x = shift(a, i), all = calOf(d, o, x), xs = all.filter((k) => k.kind !== "habit"), hb = all.filter((k) => k.kind === "habit"); return `<div class="md ${x === NOW ? "t" : ""} ${x === o.at ? "sel" : ""} ${x.slice(0, 7) !== o.at.slice(0, 7) ? "out" : ""}" data-act="pick" data-d="${x}"><button type="button" class="dn2" data-act="pick" data-d="${x}" data-key="d-${x}" aria-label="${say(x)}, ${many(all.length, "thing")}" aria-pressed="${x === o.at}">${dayNo(x)}</button><u class="hd2" aria-hidden="true">${hb.map((h) => `<i class="${h.tile} ${d.isDone(h, x) ? "f" : ""}"></i>`).join("")}</u><div class="chs">${xs.map((k) => chip(k, x, d)).join("")}</div><u class="pt" aria-hidden="true">${xs.slice(0, 3).map((k) => `<i class="${k.tile}"></i>`).join("")}</u><em class="mr" aria-hidden="true"></em></div>`; }).join("")}</div></div>`;
};
parts.calday = (d, o) => agenda(d, o, o.at) + `<button type="button" class="new" data-act="new" data-kind="event">${icon("plus", 'stroke-width="2.600"')}New event</button>`;
parts.births = (d) => `<h3>Birthdays</h3><ul class="plain">${d.soon().map((b) => `<li data-act="edit" data-kind="event" data-id="${b.id}">${tile(b, "sm")}<div class="txt"><b>${esc(b.title.replace("’s birthday", ""))}</b><span>${dayNo(b.next)} ${mon(b.next)}</span></div><span class="when">${b.in === 0 ? "Today" : `in ${many(b.in, "day")}`}</span></li>`).join("")}</ul>`;

/* More */
parts.more = (d) => { const r = (i, c, n, s, act, end = icon("chevron-right"), cls = "") => `<li class="${cls}"><button type="button" ${act}>${tile({ tile: c, icon: i }, "sm")}<div class="txt"><b>${n}</b><span>${s}</span></div>${end}</button></li>`;
  return `<ul class="mlist">${r("list-checks", "teal", "To-dos", `${many(inList(d, "inbox").length, "thing")} in the inbox`, 'data-act="page" data-name="To-dos"', undefined, "thin")}${r("repeat", "red", "Habits", `${d.habits.filter((h) => d.did(h, NOW)).length} of ${d.habits.filter((h) => d.due(h, NOW)).length} done today`, 'data-act="page" data-name="Habits"', undefined, "thin")}${r("eye-off", "slate", "Hide private things", `Blurs job details<em class="nm">. Key: H</em>`, `data-act="hide" role="switch" aria-checked="${d.hide}" data-key="hide"`, `<i class="sw"></i>`)}${r("download", "blue", "Download everything", "Last backup: Sunday, 17 January", 'data-act="say" data-t="In the real app this saves one file with all your data."', "")}${r("lock", "night", "Lock Hibi", "Asks for your passphrase next time", 'data-act="page" data-name="Lock"', "")}</ul>`; };

/* ---------- Pages ---------- */
const P = (k, tag = "div", cls = "") => `<${tag} data-p="${k}" class="${cls}"></${tag}>`;
const shell = (body) => `<div class="pic"></div>${parts.rail()}<div class="scroll">${body}</div>`;
const head = (extra = "") => `<div class="top"><div class="hello"><h1></h1><p class="sub"><span class="s"></span></p>${extra}</div></div>`;
const wide = (s, box, $, l, b) => (s ? { l: 12, t: 226, r: 12, b: box.h - 334 } : { l, t: 190, r: 30, b });
PAGES = {
  Today: {
    html: () => shell(`<div class="top">${parts.date()}<div class="hello"><h1></h1><p class="sub"><span class="s"></span></p>${P("yword")}</div></div>${parts.streak()}<section class="panel glass"><div class="p-head"><h2 data-p="p_title"></h2><span class="ring"></span></div><div class="p-body"><div data-p="main"></div><div class="list" data-p="list" data-skip="1"></div></div>${parts.quick()}</section><div class="wid"><section class="glass" data-p="habits"></section><section class="glass" data-p="goals2"></section></div>`),
    words: (d) => (d.date === NOW ? [] : [d.date < NOW ? `Fill in ${DN[wd(d.date)]}` : `Plan ${DN[wd(d.date)]}`, d.date < NOW ? `${d.count} of ${d.items.length} done. Tick what you did.` : `${many(d.items.length - 1, "thing")} planned.`]),
  },
  "To-dos": {
    html: () => shell(`${head()}<section class="panel glass">${`<div class="p-body">${P("todos")}</div>`}${parts.quick()}</section><div class="wid"><section class="glass" data-p="repeats"></section></div>`),
    words: (d) => { const n = inList(d, "inbox").length, t = inList(d, "today").filter((x) => !x.done).length; return ["To-dos", `${t ? `${t} for today` : "Today is clear"}. ${n ? `${n} to sort in the inbox.` : "Inbox is empty."}`]; },
    safe: (s, box, $) => wide(s, box, $, 670, 330),
  },
  Calendar: {
    html: () => shell(`${head()}<div class="calbar" data-p="calbar"></div><section class="glass calm" data-p="cal"></section><div class="cside"><section class="glass" data-p="calday"></section><section class="glass bd" data-p="births"></section></div>`),
    words: (d) => { const n = d.on_(NOW).filter((x) => x.kind === "event").length; return ["Calendar", `${n ? many(n, "event") : "No events"} today.`]; },
    safe: (s, box) => (s ? { l: 12, t: 170, r: 12, b: box.h - 292 } : { l: 130, t: 60, r: 20, b: 60 }),
  },
  Habits: {
    html: () => shell(`${head(`<button type="button" class="streak addb" data-act="new" data-kind="habit">${icon("plus", 'stroke-width="2.600"')}<b>New habit</b></button>`)}<section class="panel glass"><div class="p-body">${P("hlist")}</div></section><div class="wid"><section class="glass" data-p="hmonth"></section></div>`),
    words: (d) => { const k = d.habits.filter((h) => d.did(h, NOW)).length, n = d.habits.filter((h) => d.due(h, NOW)).length; return ["Habits", `${k} of ${n} done today.`]; },
    safe: (s, box, $) => wide(s, box, $, 640, 380),
  },
  Goals: {
    html: () => shell(`${head(`${P("word", "div", "wrow")}`)}<div class="wid" data-p="gcards"></div><button type="button" class="streak addb gnew" data-act="new" data-kind="goal">${icon("plus", 'stroke-width="2.600"')}<b>New goal</b></button>`),
    words: (d) => { const g = d.goals.filter((x) => x.by).sort((a, b) => a.by.localeCompare(b.by))[0]; return ["Goals", g ? `${many(gap(NOW, g.by), "day")} to ${esc(g.name)}.` : `${many(d.goals.length, "goal")}.`]; },
    safe: (s, box, $) => (s ? { l: 12, t: 250, r: 12, b: box.h - 352 } : { l: 480, t: 60, r: 30, b: ($(".wid")?.offsetHeight || 380) + 34 }),
  },
  More: { html: () => shell(`${head()}<section class="panel glass"><div class="p-body">${P("more")}</div></section>`), words: () => ["More", "Your data, your lock."], safe: (s, box, $) => wide(s, box, $, 600, 40) },
  Lock: {
    html: () => `<div class="pic"></div><div class="scroll lk"><form class="lock glass" data-form="lock"><span class="logo">${LOGO}<b>Hibi</b></span><h1></h1><label for="pw${++uid}">Passphrase</label><input id="pw${uid}" type="password" autocomplete="off" placeholder="Any word opens this drawing"><button type="submit">Open</button></form></div>`,
    words: () => ["Welcome back"], safe: (s, box) => (s ? { l: 12, t: 510, r: 12, b: 30 } : { l: Math.max(500, box.w * 0.4), t: 230, r: 40, b: 60 }),
  },
  act(a, b, c, e) {
    const { d, o, app } = c, { id, k, n, kind } = b.dataset;
    const did = { page: () => { if (o.page !== b.dataset.name || o.page === "Today") { if (b.dataset.name === "Today" && d.date !== NOW) d.goTo(NOW); c.set({ page: b.dataset.name }); o.onpage?.(b.dataset.name); } },
      day: () => d.goTo(+n ? shift(d.date, +n) : NOW), list: () => { o.list = k; c.paint(); }, today: () => { const t = d.todos.find((x) => x.id === id); t.date = NOW; t.list = ""; d.last = null; d.emit("list"); c.toast(`Moved to today: ${t.title}`); },
      habit: () => { o.habit = id; c.paint(); }, bump: () => d.bump(id, +n), gstep: () => { const s = d.goals.find((g) => g.id === id).steps[+n]; s.k = !s.k; d.emit("tick"); },
      view: () => { o.view = k; c.paint(); calFit(app, o); }, show: () => { o.show.has(k) ? o.show.delete(k) : o.show.add(k); c.paint(); calFit(app); }, pick: () => { if (b.dataset.v) o.view = b.dataset.v; o.at = b.dataset.d; c.paint(); calFit(app, b.dataset.v && o); },
      cal: () => { if (+n === 0) o.at = NOW; else if (o.view === "month") { const t = new Date(Date.UTC(+o.at.slice(0, 4), +o.at.slice(5, 7) - 1 + +n, 1)); o.at = iso(+t); if (o.at.slice(0, 7) === NOW.slice(0, 7)) o.at = NOW; } else o.at = shift(o.at, +n * (o.view === "week" ? 7 : 1)); c.paint(); calFit(app); },
      edit: () => openForm(c, kind, id), new: () => openForm(c, kind), gift: () => { const x = d.events.find((y) => y.id === id); openForm(c, "todo", null, { title: `Gift for ${x.title.replace("’s birthday", "")}`, date: NOW }); }, word: () => openWord(c),
      hide: () => { d.hide = !d.hide; d.emit("tick"); }, say: () => c.toast(b.dataset.t), add: () => { const f = { Calendar: "event", Habits: "habit", Goals: "goal" }[o.page]; if (!f) return false; openForm(c, f); } }[a];
    if (!did) return false; return did() !== false;
  },
};

/* ---------- Add and change ---------- */
const field = (label, html, cls = "") => `<div class="fd ${cls}"><b class="fl2">${label}</b>${html}</div>`;
const pickOne = (name, opts, v) => `<div class="pk">${opts.map(([k, n]) => `<label><input type="radio" name="${name}" value="${k}" ${String(k) === String(v ?? "") ? "checked" : ""}><span>${n}</span></label>`).join("")}</div>`;
function veil(c, title, inner, go, onOk, del) {
  const w = document.createElement("form"), back = document.activeElement?.dataset?.key; w.className = "veil"; w.noValidate = true;
  w.innerHTML = `<div class="sheet form" role="dialog" aria-modal="true" aria-label="${esc(title)}"><h2>${esc(title)}</h2>${inner}<p class="err" role="alert"></p><div class="s-act">${del ? `<button type="button" class="ghost del" data-del aria-label="Delete">${icon("trash-2")}</button>` : ""}<button type="button" class="ghost" data-x>Cancel</button><button type="submit" class="go">${go}</button></div></div>`;
  const shut = () => { w.classList.remove("on"); setTimeout(() => w.remove(), 260); back && c.app.querySelector(`[data-key="${back}"]`)?.focus({ preventScroll: true }); };
  w.addEventListener("click", (e) => { if (e.target === w || e.target.closest("[data-x]")) shut(); if (e.target.closest("[data-del]")) { del(); shut(); } });
  w.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Escape") shut(); });
  w.addEventListener("submit", (e) => { e.preventDefault(); e.stopPropagation(); const bad = onOk(Object.fromEntries(new FormData(w)), w); if (bad) w.querySelector(".err").textContent = bad; else shut(); });
  w.addEventListener("input", (e) => { e.stopPropagation(); w.dataset.when = w.elements.when?.value ?? ""; w.dataset.days = w.elements.days?.value ?? ""; w.dataset.type = w.elements.type?.value ?? ""; w.dataset.rep = w.elements.repeat?.value ?? ""; w.querySelector(".err").textContent = ""; });
  c.app.appendChild(w); w.dispatchEvent(new Event("input")); void w.offsetWidth; w.classList.add("on"); w.querySelector("input[type=text]")?.focus({ preventScroll: true });
}
const openWord = (c) => veil(c, "Your word for 2027", `<input type="text" name="word" aria-label="Your word" maxlength="18" value="${esc(c.d.word)}">`, "Save", (f) => { if (!f.word.trim()) return "Type one word."; c.d.word = f.word.trim(); c.d.emit("tick"); });
/** Month cells show as many names as fit, then "+2". The hour view starts at the first thing of the day. */
function calFit(app, scroll) {
  app.dataset.view = app.querySelector(".vs [aria-pressed=true]")?.dataset.k || "";
  app.querySelectorAll(".md").forEach((c) => { const box = c.querySelector(".chs"), xs = [...box.children], m = c.querySelector(".mr"); xs.forEach((x) => (x.hidden = false)); m.textContent = ""; if (!box.offsetHeight && !xs.length) return; const h = box.clientHeight, fit = Math.floor((h + 3) / 25); if (xs.length > fit) { const k = Math.max(0, fit); xs.forEach((x, i) => (x.hidden = i >= k)); m.textContent = `+${xs.length - k}`; } });
  if (scroll) app.querySelectorAll(".hs").forEach((s) => { const t = Math.min(...[...s.querySelectorAll(".ev")].map((e) => e.offsetTop), 200); s.scrollTop = Math.max(0, t - 20); });
}

/** One Hibi app: the page, its own small state and keys. */
function createHibi(host, opts) {
  const o = { page: "Today", view: "month", at: NOW, show: new Set(["event", "todo", "birthday"]), scene: "road", layout: "around", letters: "clean", time: "day", ...opts };
  const a = createApp(host, o), S = a.opts, el = a.el, after = () => { el.classList.toggle("hidep", a.day.hide); calFit(el); };
  const set = a.set; a.set = (p) => { set(p); after(); if (p.page) calFit(el, S); };
  a.day.on(after); after(); calFit(el, S); document.fonts?.ready.then(() => calFit(el));
  new ResizeObserver(() => calFit(el)).observe(el);
  el.addEventListener("submit", (e) => { if (e.target.matches("[data-form=lock]")) { e.preventDefault(); a.set({ page: "Today" }); S.onpage?.("Today"); } });
  return a;
}
document.addEventListener("keydown", (e) => { if (e.key.toLowerCase() === "h" && !e.metaKey && !e.ctrlKey && !e.altKey && !e.target.closest?.("input,textarea")) { const d = window.HIBI_DAY; if (d) { d.hide = !d.hide; d.emit("tick"); } } });
