/* The plan for the week: sessions made of lessons, practice and snaps, ticked off as the student goes. */
(function () {
"use strict";
const { $, $$, esc, md, plural, icon, meter, toast } = window.UI, St = window.Store, Gm = window.Games, pg = () => window.Page;
const pages = window.PAGES = window.PAGES || [];
const dateOf = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); }, day = (k, o) => dateOf(k).toLocaleDateString("en-GB", o || { day: "numeric", month: "long" });
const chips = on => `<nav class="st-chips" aria-label="You">${[["you", "Overview"], ["plan", "This week"], ["notebook", "Notebook"], ["gamelog", "Game log"]].map(([h, t]) => `<a href="#${h}" ${h === on ? 'aria-current="page"' : ""}>${t}</a>`).join("")}</nav>`;

/* ---------- what a week is made of ---------- */
const DAYS = [1, 2, 3, 4, 5, 6, 7], MIN = [10, 20, 30, 45, 60], drillOf = id => window.Drills.LIST.find(d => d.id === id), PACE = .6; // minutes a snap takes, with reading
// the Monday of a week, and how many days the running week still has
const monday = wk => { const [y, w] = wk.split("-").map(Number), a = new Date(y, 0, 4); return St.dayKey(new Date(y, 0, 4 - (a.getDay() + 6) % 7 + (w - 1) * 7)); }, daysLeft = () => 7 - (new Date().getDay() + 6) % 7;
const charted = () => St.book.list("games").filter(g => g.c.length >= 20).length, inSeason = () => { const m = new Date().getMonth(); return m >= 8 || m <= 1; };
// a task: [kind, what, how many, counted from, session]. This is what it is called, where it leads and how many minutes it takes
const KIND = {
  lesson: id => { const l = pg().byId[id]; return l && { b: l.title, s: `Course ${l.course.n}, lesson ${l.n}`, go: "lesson-" + id, m: l.minutes + 3, i: "book" }; },
  exam: id => { const c = pg().courseById[id]; return c && { b: "Final exam", s: c.title, go: "exam-" + id, m: 8, i: "target" }; },
  watch: id => { const w = window.Watch.byId(id); return w && { b: "Watch: " + w.title, s: w.line, go: "watch-" + id, m: w.min, i: "play" }; },
  drill: (id, n) => { const d = drillOf(id); return d && { b: d.title, s: id === "review" ? `${plural(n, "question")} you missed before` : `Drill, ${n} questions`, go: "drill-" + id, m: 4, i: "target" }; },
  call: (id, n) => { const g = Gm.GAMES[id] || Gm.GAMES.drive; return { b: `Call ${n} snaps`, s: `${g.title}, with the coach`, go: "call-" + (Gm.GAMES[id] ? id : "drive"), m: Math.round(n * PACE), i: "ball" }; },
  game: id => { const g = Gm.GAMES[id] || Gm.GAMES.off; return { b: id === "full" ? "Play a full game" : `Finish a ${g.title.split(":")[0].toLowerCase()}`, s: id === "full" ? "Both sides of the ball" : g.title.split(": ")[1] === "defense" ? "You call the defense" : "You call the offense", go: "call-" + (Gm.GAMES[id] ? id : "off"), m: id === "full" ? 40 : 20, i: "ball" }; },
  week: () => ({ b: "Weekly challenge", s: "Ten snaps, the same for all your friends", go: "call-week", m: 8, i: "people" }),
  log: () => ({ b: "Chart a real game", s: "Say run or pass before 20 snaps or more", go: "gamelog", m: 25, i: "chart" }),
  daily: (id, n) => ({ b: "Today's five", s: n > 1 ? `On ${n} days this week` : "Once this week", go: "daily", m: 2, i: "target" })
};
const info = t => (KIND[t[0]] || (() => null))(t[1], t[2]);
function state([kind, id, n, from], wk) {
  const S = St.s, to = x => ({ done: x - from >= n, have: Math.max(0, Math.min(n, x - from)), of: n }), is = x => ({ done: !!x, have: x ? 1 : 0, of: 1 });
  if (kind === "lesson") { const l = pg().byId[id]; return is(!l || St.passed(id) || pg().complete(l.course)); }
  if (kind === "exam") return is(S.certs[id]); if (kind === "watch") return is(S.watch[id]); if (kind === "week") return is(S.week[id]);
  if (kind === "drill") return to((S.drills[id] || { n: 0 }).n); if (kind === "call") return to(S.calls.snaps); if (kind === "game") return to(S.calls.games); if (kind === "log") return to(charted());
  if (kind === "daily") { const d = monday(wk); return to([0, 1, 2, 3, 4, 5, 6].filter(i => S.daily[St.shift(d, i)] != null).length); } return is(1);
}
// sessions for this student: something new, practice that fits it, then snaps in a game. The last one holds the weekly challenge
function build(sessions, min, first) {
  first = first || 1; const { ahead, knows } = pg(), S = St.s, wk = Gm.weekOf().key, had = new Set(first > 1 ? S.plan.list.map(t => t[0] + t[1]) : []), steps = ahead().map(s => s.exam ? ["exam", s.c.id] : ["lesson", s.l.id]).filter(s => !had.has(s[0] + s[1])), will = new Set(), used = new Set(), turns = {}, list = [];
  const can = id => !id || knows(id) || will.has(id), calls = S.calls, rate = calls.n ? calls.p / calls.n : 0, skill = d => { const x = S.drills[d.id]; return x && x.n >= 8 ? x.right / x.n : .5; };
  // which game: the practice drive first, then the others in turn
  const where = k => calls.snaps < 50 || rate < .6 ? "drive" : ["two", "drive", "def", "off"].filter(g => g === "drive" || can({ two: "sit-two-minute", def: "def-two-high", off: "sit-third-long" }[g]))[k % 4] || "drive";
  let snaps = calls.snaps, due = Math.min(8, St.due().length), challenged = !!S.week[wk] || had.has("week" + wk);
  for (let k = first, end = first + sessions - 1; k <= end; k++) {
    let left = min + (min < 20 ? 1 : 2), lessons = 0, extra = 0, last = null; const here = [], fits = m => m <= left || !here.length;
    const add = (kind, id, n, from) => { const t = [kind, id, n, from, k]; here.push(t); left -= info(t).m; last = t; return true; };
    const learn = () => { const s = steps[0]; if (!s || lessons > (min > 45 ? 5 : 3) || !fits(info([...s, 1]).m)) return false; steps.shift(); lessons++; if (s[0] === "lesson") will.add(s[1]); return add(s[0], s[1], 1, 0); };
    const watch = w => { if (!w || S.watch[w.id] || used.has(w.id) || !fits(w.min)) return false; used.add(w.id); return add("watch", w.id, 1, 0); };
    const practise = () => {
      if (extra > 2) return false; if (last && last[0] === "lesson" && watch(window.Watch.forLesson(last[1]))) { extra++; return true; } if (!fits(4)) return false;
      if (due >= 3) { const n = due; due = 0; extra++; return add("drill", "review", n, (S.drills.review || { n: 0 }).n); }
      // the drill that had the fewest turns this week, and of those the one with the most mistakes
      const D = window.Drills.LIST.filter(x => x.id !== "review" && can(x.from) && !here.some(t => t[1] === x.id)).sort((a, b) => (turns[a.id] || 0) - (turns[b.id] || 0) || skill(a) - skill(b)), d = D[0];
      if ((!d || turns[d.id]) && watch((window.School.watch || []).find(w => can(w.lesson) && !S.watch[w.id] && !used.has(w.id)))) { extra++; return true; } if (!d) return false; const k0 = turns[d.id] = (turns[d.id] || 0) + 1; extra++; return add("drill", d.id, 8, (S.drills[d.id] || { n: 0 }).n + (k0 - 1) * 8);
    };
    const play = () => { const n = Math.min(steps.length ? 30 : 50, Math.floor(left / PACE / 5) * 5); if (n < 5 || !can("off-pass-concepts") && !calls.snaps) return false; add("call", where(k), n, snaps); snaps += n; return true; };
    const challenge = () => { if (challenged || !can("read-safeties") || !fits(8)) return false; challenged = true; return add("week", wk, 1, 0); };
    const final = k === end && sessions > 1, most = min >= 60 ? 3 : min >= 30 ? 2 : 1, big = min >= 45 && can("sit-third-long") && k === first + Math.floor((sessions - 1) / 2);
    if (!(final && min < 20 && sessions > 2 && challenge())) learn(); if (final) challenge(); if (big && fits(20)) add("game", min >= 60 && !steps.length ? "full" : k % 2 ? "off" : "def", 1, calls.games); if (min >= 20) practise();
    while (lessons < most && learn()) if (min >= 45) practise(); if (min >= 20 && (!big || !steps.length)) play(); while (left >= 4 && (practise() || learn())); // what is left over goes to more practice
    list.push(...here);
  }
  if (first === 1) { if (can("zero-downs")) list.push(["daily", "", Math.min(sessions, daysLeft()), 0, 0]); if (inSeason() && can("watch-where-to-look")) list.push(["log", "", 1, charted(), 0]); }
  return list;
}
// the plan as it stands today. In a new week the old list is counted and a new one is made
function now() {
  const p = St.s.plan; if (!p.days) return null; const wk = Gm.weekOf().key, soon = Gm.weekOf(new Date(Date.now() + 7 * 864e5)).key; if (p.wk >= wk && p.wk <= soon) return p;
  const past = p.list.length ? [[p.wk, p.list.filter(t => state(t, p.wk).done).length, p.list.length], ...p.past.filter(x => x[0] !== p.wk)].slice(0, 12) : p.past;
  St.plan({ wk, made: Date.now(), list: build(Math.min(p.days, daysLeft()), p.min), past }, true); return St.s.plan;
}
const choose = (days, min) => { const t = Date.now(); St.plan({ days, min, at: t, wk: Gm.weekOf().key, made: t, list: build(Math.min(days, daysLeft()), min) }, true); };
const renew = () => { const p = St.s.plan; if (p.days) choose(p.days, p.min); };
const facts = p => { const S = p.list.map(t => ({ t, w: info(t), s: state(t, p.wk), k: t[4] })).filter(x => x.w), ks = [...new Set(S.map(x => x.k).filter(Boolean))]; return { all: S, ks, of: k => S.filter(x => x.k === k), done: S.filter(x => x.s.done).length, n: S.length, next: ks.find(k => S.some(x => x.k === k && !x.s.done)) || 0 }; };
const about = L => L.reduce((a, x) => a + x.w.m, 0), taskHTML = x => `<li class="${x.s.done ? "done" : ""}"><a href="#${x.w.go}"><span class="state">${icon(x.s.done ? "check" : x.w.i)}</span><span class="pt"><b>${esc(x.w.b)}</b><small>${esc(x.w.s)}</small></span><em>${x.s.done ? '<span class="sr">Done</span>' : x.s.of > 1 && x.s.have ? `${x.s.have} of ${x.s.of}` : `${x.w.m} min`}</em></a></li>`;
// lessons a week at this pace, and what that means for the course and the whole school
function forecast(days, min) {
  const { ahead, C } = pg(), steps = ahead(), per = build(days, min).filter(t => t[0] === "lesson" || t[0] === "exam").length; if (!steps.length) return "You have finished every course, so the plan keeps you sharp: drills, snaps and your old mistakes."; if (!per) return "";
  const at = n => day(St.shift(St.dayKey(), Math.ceil(n / per * 7))), c = steps[0].c, here = steps.filter(s => s.c === c).length, weeks = Math.ceil(steps.length / per);
  return steps.length === here ? `At this pace you finish **${c.title}**, your last course, around ${at(here)}.` : `At this pace you finish **${c.title}** around ${at(here)} and ${steps.length === C.reduce((a, x) => a + x.lessons.length + 1, 0) || c.n === 1 ? "the whole school" : "the rest of the school"} in about ${plural(weeks, "week")}.`;
}

/* ---------- the page with the plan ---------- */
let pick = null; // the choice on the setup page
function setup() {
  const { view, room, light, chosen } = pg(), s = St.s.plan; pick = pick || { days: s.days || 3, min: s.min || 20 }; light("#1f4fbf", "#17804a");
  const row = (id, title, key, list, text) => `<div class="pl-q" role="group" aria-labelledby="${id}"><h2 id="${id}">${title}</h2><div class="st-chips wrap pl-row" style="--n:${list.length}">${list.map(v => `<button type="button" data-${key}="${v}">${text(v)}</button>`).join("")}</div></div>`;
  view.innerHTML = room(`${chips("plan")}<header class="page-head"><h1>Plan your week</h1><p>Choose how often and how long. The school fills each session with lessons, practice and snaps, and ticks them off as you go.</p></header>
    <div class="pl-setup"><section class="st-glass st-panel">${row("q-days", "How many days a week?", "days", DAYS, v => v)}${row("q-min", "How long each time?", "min", MIN, v => v + " min")}<p class="pl-cast" id="pl-cast" aria-live="polite"></p><div class="st-actions"><button type="button" class="st-btn primary" id="pl-save">${s.days ? "Use this plan" : "Start this plan"}</button>${s.days ? '<button type="button" class="st-btn glass" id="pl-keep">Keep the old plan</button>' : ""}</div></section><section class="st-glass st-panel" id="pl-look"></section></div>`, "page-room"); chosen();
  const paint = () => {
    for (const k of ["days", "min"]) $$(`[data-${k}]`, view).forEach(b => b.setAttribute("aria-pressed", +b.dataset[k] === pick[k]));
    const n = Math.min(pick.days, daysLeft()), L = facts({ list: build(n, pick.min), wk: Gm.weekOf().key }), one = L.of(1); $("#pl-cast").innerHTML = md(forecast(pick.days, pick.min)) + (n < pick.days ? ` This week has room for ${plural(n, "session")}. From Monday there are ${pick.days}.` : "");
    $("#pl-look").innerHTML = `<h2>Your first session <small>about ${about(one)} min</small></h2><ul class="pl-list">${one.map(taskHTML).join("")}</ul>`;
  };
  $$("[data-days],[data-min]", view).forEach(b => b.onclick = () => { if (b.dataset.days) pick.days = +b.dataset.days; else pick.min = +b.dataset.min; paint(); });
  $("#pl-save").onclick = () => { choose(pick.days, pick.min); pick = null; plan(); scrollTo(0, 0); const h = $("h1", view); h.tabIndex = -1; h.focus({ preventScroll: true }); toast("Your plan is ready"); }; const k = $("#pl-keep"); if (k) k.onclick = () => { pick = null; plan(); }; paint();
}
function plan() {
  const p = now(); if (!p || pick) return setup(); const { view, room, light, C, ahead, chosen } = pg(), L = facts(p), d0 = monday(p.wk), c = (ahead()[0] || { c: C[0] }).c, over = !L.next, full = L.done === L.n, same = d0.slice(0, 7) === St.shift(d0, 6).slice(0, 7); light(c.color, c.color2);
  const any = L.all.filter(x => !x.k), card = k => { const R = L.of(k), ok = R.every(x => x.s.done), on = k === L.next, open = R.find(x => !x.s.done); return `<section class="st-glass st-panel pl-card ${ok ? "ok" : on ? "on" : ""}"><span class="st-outline" aria-hidden="true">${k}</span><h2>Session ${k}${ok ? '<span class="st-pill good">Done</span>' : on ? '<span class="st-pill">Next</span>' : ""}<small>about ${about(R)} min</small></h2><ul class="pl-list">${R.map(taskHTML).join("")}</ul>${on ? `<div class="st-actions"><a class="st-btn primary" href="#${open.w.go}">${icon("play")}${R.some(x => x.s.done) ? "Go on" : "Start"}</a></div>` : ""}</section>`; };
  view.innerHTML = room(`${chips("plan")}<header class="page-head pl-head"><h1>This week</h1><p>${day(d0, same ? { day: "numeric" } : undefined)} to ${day(St.shift(d0, 6))}. ${plural(L.ks.length, "session")} of about ${p.min} minutes, on the days that suit you.</p><div class="pl-bar"><span class="pbar"><i style="width:${L.n ? L.done / L.n * 100 : 0}%"></i></span><b>${L.done} of ${L.n} done</b></div></header>
    ${over ? `<section class="daily pl-full"><span class="cr-text"><b>${full ? "That was the whole week" : "All sessions are done"}</b><small>The next plan starts on Monday. If you have time left, take one more session.</small></span><button type="button" class="st-btn primary" id="pl-more">Add a session</button></section>` : ""}
    <div class="pl-grid n${L.ks.length}">${L.ks.map(card).join("")}</div>
    <div class="pair pl-rest">${any.length ? `<section class="st-glass st-panel"><h2>On any day</h2><ul class="pl-list">${any.map(taskHTML).join("")}</ul></section>` : ""}<section class="st-glass st-panel"><h2>Your pace</h2><p class="note">${md(forecast(p.days, p.min))}</p><div class="st-actions"><button type="button" class="st-btn glass small" id="pl-edit">Change the plan</button><button type="button" class="st-btn glass small" id="pl-stop">Stop planning</button></div></section>${p.past.length ? `<section class="st-glass st-panel"><h2>Earlier weeks</h2><div class="st-meters">${p.past.slice(0, 6).map(([wk, a, b]) => meter(day(monday(wk), { day: "numeric", month: "short" }), b ? a / b : 0, `${a} of ${b}`)).join("")}</div></section>` : ""}</div>`, "page-room"); chosen();
  $("#pl-edit").onclick = () => { pick = { days: p.days, min: p.min }; setup(); scrollTo(0, 0); }; const m = $("#pl-more"); if (m) m.onclick = () => { St.plan({ list: [...St.s.plan.list, ...build(1, p.min, Math.max(0, ...L.ks) + 1)] }, true); plan(); };
  $("#pl-stop").onclick = () => { St.plan({ days: 0, min: 0, at: Date.now(), wk: "", made: 0, list: [] }, true); toast("Planning is off"); setup(); scrollTo(0, 0); };
}
// the next session, for the home page
function card(el) {
  if (!el) return; const p = now(); if (!p) { el.innerHTML = '<a class="courserow wide" href="#plan"><span class="cr-text"><b>Make a plan for your week</b><small>Say how much time you have. Lessons, practice and snaps are laid out for you and ticked off as you go.</small></span><span class="st-btn glass">Make a plan</span></a>'; return; }
  const L = facts(p), R = L.of(L.next); el.innerHTML = `<div class="st-shelf-head"><h2>This week</h2><span>${L.done} of ${L.n} done</span></div>${L.next ? `<div class="pl-now"><a class="pl-no" href="#plan"><span class="st-outline" aria-hidden="true">${L.next}</span><b>Session ${L.next}</b><small>about ${about(R)} min</small></a><ul class="pl-list">${R.map(taskHTML).join("")}</ul></div>` : `<a class="courserow wide" href="#plan"><span class="cr-text"><b>${L.done === L.n ? "That was the whole week" : "All sessions are done"}</b><small>${L.done === L.n ? "Everything in your plan is done." : "Only the things for any day are left this week."} The next plan starts on Monday.</small></span><span class="st-btn glass">See the week</span></a>`}`;
}
// the next task of the plan, under the result of a lesson, a round of drills, a film or a game
function line() {
  const p = St.s.plan.days && pg() ? now() : null, L = p && facts(p), x = L && L.next && L.of(L.next).find(y => !y.s.done); if (!x || x.w.go === location.hash.slice(1)) return "";
  return `<p class="pl-line">Next in your plan: <a href="#${x.w.go}">${esc(x.w.b)}</a></p>`;
}

pages.push({ re: /^plan$/, tab: "you", run: plan });
window.Plan = { now, choose, renew, card, line, chips, day, facts: () => { const p = now(); return p && facts(p); }, _build: build, state };
})();
