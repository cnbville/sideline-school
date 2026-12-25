/* Pages and navigation. Each view draws into #view from the address hash. */
(function () {
"use strict";
const PL = window.Plays, St = window.Store, { $, $$, esc, md, num, plural, art, icon, toast, meter, setFace } = window.UI;
// the light of each course and the play that stands for it
const LOOK = [["#17804a", "#a71930", "curlflat"], ["#1f4fbf", "#17804a", "boot"], ["#b4381a", "#1f3a8a", "mesh"], ["#6d28d9", "#0f766e", "def:c3"], ["#0f766e", "#1f4fbf", "verts"], ["#b45309", "#7c2d12", "texas"], ["#1d6fa5", "#6d28d9", "yankee"], ["#a71930", "#b45309", "counter"], ["#7a1f5c", "#1f3a8a", "def:fire"], ["#8a6a12", "#17804a", "hail"], ["#0e7490", "#a71930", "unit:punt"], ["#4d7c0f", "#1f4fbf", "bubble"], ["#9a3412", "#6d28d9", "toss"]];
const C = window.School.courses.map((c, i) => ({ ...c, n: i + 1, color: LOOK[i % LOOK.length][0], color2: LOOK[i % LOOK.length][1], art: LOOK[i % LOOK.length][2] }));
// the ten courses that lead to the interview. The ones after that are for people who want more
const CORE = C.filter(c => !c.extra), LESSONS = C.flatMap(c => c.lessons.map((l, i) => ({ ...l, course: c, n: i + 1 })));
const byId = Object.fromEntries(LESSONS.map(l => [l.id, l])), courseById = Object.fromEntries(C.map(c => [c.id, c]));
const doneIn = c => c.lessons.filter(l => St.passed(l.id)).length;
// a course is complete once its final exam is passed; the school is the list of lessons with an exam after each course
const complete = c => !!St.s.certs[c.id], ready = () => CORE.every(complete);
const STEPS = C.flatMap(c => [...LESSONS.filter(l => l.course === c).map(l => ({ c, l })), { c, exam: true }]);
const open = s => !complete(s.c) && (s.exam || !St.passed(s.l.id));
// the student is at the lesson opened last. Looking something up in a course before the one the placement test chose does not move that back
const ahead = () => { const at = STEPS.findIndex(s => s.l && s.l.id === St.s.last), from = STEPS.findIndex(s => s.c.id === St.s.start), i = at < from && !St.passed(St.s.last) ? from : Math.max(0, at); return [...STEPS.slice(i), ...STEPS.slice(0, i)].filter(open); }, nextStep = () => ahead()[0] || null;
// what a student has met so far: passed, covered by a passed exam, or skipped by the placement test
const knows = id => { const l = byId[id]; return !l || St.passed(id) || complete(l.course) || (courseById[St.s.start] || { n: 0 }).n > l.course.n; };
const reached = () => Math.max(1, ...C.map(c => doneIn(c) || complete(c) || c.id === St.s.start ? c.n : 0));
// where a finished course leads: the next one, or the interview once the ten exams are passed
const onward = c => { const nx = C[c.n]; if (nx && !nx.extra === !c.extra) return { c: nx }; const open = CORE.find(x => !complete(x)); return open && open !== c ? { c: open } : St.s.job ? nx ? { c: nx } : { go: "season", text: "Play a season" } : { go: "interview", text: "Go to the interview" }; };
const share = c => complete(c) ? 1 : doneIn(c) / c.lessons.length;
const andList = a => a.length < 2 ? a.join("") : a.length === 2 ? a.join(" and ") : `${a.slice(0, 2).join(", ")} and ${a.length - 2} more`;
const glide = () => matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
// a row of choices that does not fit starts at the chosen one
const chosen = () => { const on = $('.st-chips [aria-current], .st-chips [aria-pressed="true"]', view), row = on && on.parentNode; if (row && row.scrollWidth > row.clientWidth) row.scrollLeft += on.getBoundingClientRect().left - row.getBoundingClientRect().left - 16; };
const SAVED = () => St.kept ? "Your progress is saved on this device." : "This browser does not keep your progress. Copy your progress code under You before you leave.";
let retry = ""; // the exam to go back to after a review round
const hours = m => m < 90 ? `${m} min` : `${num(Math.round(m / 30) / 2)} hours`, minutes = c => c.lessons.reduce((a, l) => a + l.minutes, 0);
const view = $("#view");
const room = (inner, cls) => `<div class="st-room ${cls || ""}"><i></i><i></i><i></i><div class="st-wrap"><div class="inner stack">${inner}</div></div></div>`;
const plain = inner => `<div class="st-wrap"><div class="inner stack plain-page">${inner}</div></div>`;
const light = (a, b) => { const s = document.documentElement.style; s.setProperty("--accent", a); s.setProperty("--accent-2", b); };
const back = (href, text) => `<a class="st-btn glass small back" href="#${href}">${icon("left")}${esc(text)}</a>`;

/* ---------- home ---------- */
function weekDots() { const today = St.dayKey(), d0 = (new Date().getDay() + 6) % 7; return `<div class="week">${["M", "T", "W", "T", "F", "S", "S"].map((x, i) => { const k = St.shift(today, i - d0); return `<span class="${St.s.days[k] ? "on" : ""} ${i === d0 ? "today" : ""}"><i></i>${x}</span>`; }).join("")}</div>`; }
const poster = c => { const d = doneIn(c), n = c.lessons.length; return `<div class="st-ranked"><span class="st-outline" aria-hidden="true">${c.n}</span><a class="st-poster" style="--accent:${c.color}" href="#course-${c.id}">${art(c.art)}<span class="st-pill ${complete(c) ? "good" : ""}">${complete(c) ? "Complete" : c.level}</span><span class="st-poster-cap"><b>${esc(c.title)}</b><small>${d ? `${d} of ${n} lessons` : plural(n, "lesson")}</small><span class="pbar"><i style="width:${share(c) * 100}%"></i></span></span></a></div>`; };
// drills in the order that fits the student: the ones that can be played now, then the rest by the lesson that teaches them
const drills = () => { const at = d => d.id === "review" ? (St.waiting() ? 0 : 1e3) : knows(d.from) || (St.s.drills[d.id] || {}).n ? 0 : LESSONS.indexOf(byId[d.from]) + 1; return window.Drills.LIST.slice().sort((a, b) => at(a) - at(b)); };
const drillCard = d => { const s = St.s.drills[d.id], due = d.id === "review" ? St.due().length : 0, acc = due ? `${due} waiting` : d.id !== "review" && s && s.n ? Math.round(s.right / s.n * 100) + "%" : d.from && !knows(d.from) ? `Course ${byId[d.from].course.n}` : null; return `<a class="drillcard" style="--accent:${d.color}" href="#drill-${d.id}">${art(d.art)}<span class="dc-text"><b>${esc(d.title)}</b><small>${esc(d.sub)}</small></span>${acc == null ? "" : `<span class="st-pill">${acc}</span>`}</a>`; };
function shelf(title, note, inner, id) { return `<section class="st-shelf"><div class="st-shelf-head"><h2>${title}</h2><div class="shelf-nav">${note ? `<span>${note}</span>` : ""}<button type="button" class="st-icon-btn sm" data-rail="${id}" data-dir="-1" aria-label="Scroll back">${icon("left")}</button><button type="button" class="st-icon-btn sm" data-rail="${id}" data-dir="1" aria-label="Scroll forward">${icon("right")}</button></div></div><div class="st-rail" id="${id}" tabindex="0" aria-label="${title}">${inner}</div></section>`; }
function bindRails() { $$("[data-rail]", view).forEach(b => b.onclick = () => { const r = $("#" + b.dataset.rail); r.scrollBy({ left: +b.dataset.dir * r.clientWidth * .8, behavior: glide() }); }); }

function home() {
  const s = nextStep(), l = s && s.l, c = s ? s.c : C[C.length - 1], total = LESSONS.length, d = LESSONS.filter(x => St.passed(x.id)).length, fresh = !d && !St.s.last && !Object.keys(St.s.certs).length, lv = St.level(), key = St.dayKey(), today = St.s.daily[key], started = LESSONS.some(x => knows(x.id)) || today != null;
  const door = s && s.c.extra && ready() && !St.s.job, H = door ? { pill: "Ten exams passed", meta: "One thing is left", h: "The interview is waiting", line: "Ida Brick has a glass of water for you, and seven questions. The courses after that are for fun.", go: ["#interview", "Go to the interview"] } : !s ? { pill: "School finished", meta: "Every exam passed", h: "You finished the school", line: St.s.job ? "You have the job. Keep sharp with today's five and a few drives." : "One thing is left: the interview for the job.", go: St.s.job ? ["#play", "Call a game"] : ["#interview", "Go to the interview"] }
    : fresh ? { pill: "Start here", meta: `Course 1: ${c.title}`, h: "From the couch to the headset", line: `${C.length} courses and ${total} short lessons. Start without knowing what a down is, and finish by calling plays like a coordinator.`, go: ["#lesson-" + l.id, "Start lesson 1"] }
    : s.exam ? { pill: "Up next", meta: `Course ${c.n}: ${c.title}`, h: "Final exam", line: "Twelve questions from the whole course. Pass to earn your certificate.", go: ["#exam-" + c.id, "Take the exam"] }
    : { pill: "Up next", meta: `Course ${c.n}: ${c.title}`, h: l.title, line: l.summary, go: ["#lesson-" + l.id, `Lesson ${l.n} of ${c.lessons.length}`] };
  light(c.color, c.color2);
  view.innerHTML = `<section class="st-hero home-hero"><div class="st-hero-art"></div><span class="st-outline" aria-hidden="true">${fresh ? 1 : c.n}</span>${art(c.art, "hero-art3")}
    <div class="st-hero-copy st-wrap"><div class="inner stack tight">
      <div class="st-hero-meta"><span class="st-pill">${H.pill}</span><span>${esc(H.meta)}</span></div>
      <h1>${esc(H.h)}</h1>
      <p class="st-hero-line">${esc(H.line)}</p>
      <div class="st-actions"><a class="st-btn primary" href="${H.go[0]}">${icon("play")}${esc(H.go[1])}</a>${fresh ? '<a class="st-btn glass" href="#placement">I already watch football</a>' : !started ? '<a class="st-btn glass" href="#courses">All courses</a>' : door ? `<a class="st-btn glass" href="#lesson-${LESSONS.find(x => x.course.extra && !St.passed(x.id)) ? LESSONS.find(x => x.course.extra && !St.passed(x.id)).id : LESSONS.find(x => x.course.extra).id}">Go on learning</a>` : today == null ? '<a class="st-btn glass" href="#daily">Play today\'s five</a>' : '<a class="st-btn glass" href="#play">Call a drive</a>'}</div>
    </div></div></section>
  <div class="st-wrap"><div class="inner stack loose">
    <section class="strip">
      <div class="s-level"><span class="st-label">Level ${lv.n}</span><b>${lv.name}</b><span class="pbar"><i style="width:${lv.frac * 100}%"></i></span><small>${lv.next ? `${lv.next - lv.xp} XP to ${lv.nextName}` : `${lv.xp} XP`}</small></div>
      <div class="s-week"><span class="st-label">${St.streak() ? `${plural(St.streak(), "day")} in a row` : "This week"}</span>${weekDots()}<small>${St.weekXp()} XP this week</small></div>
      <a class="s-daily" href="#daily"><span class="st-label">Today's five</span><b>${today != null ? `${num(today)} out of 5` : started ? "Ready to play" : "After lesson 1"}</b><small>${today != null ? "New questions tomorrow" : "Five quick questions about what you have learned"}</small></a>
    </section>
    ${window.Season.card()}<section id="home-plan" class="stack"></section>
    ${fresh ? "" : window.News.shelf()}
    ${shelf("Courses", `${d} of ${total} lessons done`, C.map(poster).join(""), "rail-courses")}
    ${shelf("Drills", "", drills().map(drillCard).join(""), "rail-drills")}
    <section id="home-live" class="stack"></section>
    <section id="board"></section>
  </div></div>`;
  bindRails(); drawBoard(); window.Plan.card($("#home-plan")); window.Live.card($("#home-live"));
}

/* ---------- friends board ---------- */
async function drawBoard() {
  const el = $("#board"); if (!el) return; const cl = St.cloud, week = r => { const k = St.dayKey(), mon = St.shift(k, -((new Date().getDay() + 6) % 7)); return r.day >= mon ? r.week : 0; };
  if (cl.state === "local") { el.innerHTML = `<div class="st-shelf-head"><h2>Friends board</h2></div><p class="note">${window.claude ? "Sign in to Claude to see the friends board. If it stays empty, ask the owner of the school to invite you as an editor." : "The friends board lives on the school's page on claude.ai. " + SAVED()}</p>${window.claude || $$(".go-online").some(a => !el.contains(a)) ? "" : window.UI.goOnline()}`; return; }
  const rows = cl.rows.slice().sort((a, b) => week(b) - week(a) || b.xp - a.xp), names = rows.length ? await St.names(rows.map(r => r.id)) : {}; if (!document.body.contains(el)) return; const held = el.contains(document.activeElement) && document.activeElement.id;
  const alive = St.shift(St.dayKey(), -1);
  el.innerHTML = `<div class="st-shelf-head"><h2>Friends board</h2><span>XP this week</span></div>${rows.length ? `<div class="st-rows">${rows.map((r, i) => `<div class="st-row"><span class="st-row-num">${i + 1}</span><span class="st-row-thumb av" aria-hidden="true" data-av="${i}"></span><span><b data-nm="${i}"></b><small>${plural(r.lessons, "lesson")} · ${r.day >= alive ? plural(r.streak, "day") + " in a row" : "resting"}${r.daily != null && r.day === St.dayKey() ? ` · today's five: ${num(r.daily)}` : ""}</small></span><span class="st-row-col"><b>${week(r)}</b> XP</span></div>`).join("")}</div>` : '<p class="note">Nobody has joined yet.</p>'}
    <div class="st-actions">${cl.state === "view" ? '<p class="note">To join, ask the owner of the school to invite you as an editor. Until then your progress stays in this browser.</p>' : St.s.board ? '<button type="button" class="st-btn glass small" id="b-leave">Leave the board</button>' : '<button type="button" class="st-btn primary" id="b-join">Join the board</button><p class="note">Friends will see your name, XP, lessons done and streak.</p>'}</div>`;
  rows.forEach((r, i) => { const p = names[r.id]; $(`[data-nm="${i}"]`, el).textContent = (p && p.name || r.name || "A friend") + (r.id === cl.me ? " (you)" : ""); setFace($(`[data-av="${i}"]`, el), p && p.name || r.name || "A friend", p && p.avatarUrl); });
  const j = $("#b-join"), lv = $("#b-leave"); if (j) j.onclick = async () => { j.disabled = true; if (await St.joinBoard()) toast("You are on the board"); else { j.disabled = false; toast("That did not save. Ask the owner to invite you as an editor."); } }; if (lv) lv.onclick = () => { St.leaveBoard(); toast("You left the board"); };
  if (held) { const b = document.getElementById(held); if (b) b.focus({ preventScroll: true }); }
}

/* ---------- courses ---------- */
function courses() {
  const c0 = (nextStep() || STEPS[0]).c; light(c0.color, c0.color2);
  const groups = ["Beginner", "Intermediate", "Advanced", "Extra"].map(lv => [lv, C.filter(c => c.level === lv)]).filter(g => g[1].length);
  view.innerHTML = plain(`<header class="page-head"><h1>Courses</h1><p>Take them in order, or jump to what you need. Every course ends with a final exam and a certificate.</p></header>
    <div class="findbar"><label class="search" for="l-search"><span class="st-label">Find a lesson</span><input type="search" id="l-search" placeholder="Blitz, fourth down, screen" autocomplete="off"></label><a class="st-btn glass" href="#placement">Find my starting point</a></div>
    <div id="found" class="st-rows" hidden></div><div id="all" class="stack loose">${groups.map(([lv, list]) => `<section class="stack"><h2 class="sub">${lv === "Extra" ? "Going deeper" : lv}</h2>${lv === "Extra" ? '<p class="note">For people who want more. You do not need these for the interview.</p>' : ""}<div class="courselist">${list.map(c => { const d = doneIn(c), n = c.lessons.length; return `<a class="courserow" style="--accent:${c.color}" href="#course-${c.id}"><span class="cr-art"><span class="st-outline" aria-hidden="true">${c.n}</span>${art(c.art)}</span><span class="cr-text"><b>${esc(c.title)}</b><small>${esc(c.tagline)}</small><span class="pbar"><i style="width:${share(c) * 100}%"></i></span><span class="cr-meta">${complete(c) ? "Complete" : d === n ? "Exam next" : `${d} of ${n} lessons`} · ${hours(minutes(c))}</span></span></a>`; }).join("")}</div></section>`).join("")}</div>`);
  const q = $("#l-search"), found = $("#found"), all = $("#all"); q.oninput = () => {
    const w = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean); found.hidden = !w.length; all.hidden = !!w.length; if (!w.length) return;
    const text = l => [l.title, l.summary, l.course.title, ...l.goals].join(" ").toLowerCase(), score = l => w.filter(x => l.title.toLowerCase().includes(x)).length, hit = LESSONS.filter(l => w.every(x => text(l).includes(x))).sort((a, b) => score(b) - score(a));
    found.innerHTML = hit.length ? hit.map(l => lessonRow(l, l.course.n, `${l.course.title} · ${l.summary}`)).join("") : '<p class="note">No lesson matches that. The Library has a glossary of football words.</p>';
  };
}
const lessonRow = (l, n, sub, next) => { const s = St.s.lessons[l.id], ok = St.passed(l.id); return `<a class="st-row lesson-row ${ok ? "done" : next ? "next" : ""}" href="#lesson-${l.id}"><span class="st-row-num">${n}</span><span class="state">${ok ? icon("check") : next ? icon("play") : ""}</span><span><b>${esc(l.title)}</b><small>${esc(sub)}</small></span><span class="st-row-col">${s && s.best ? `<b>${s.best}%</b> best` : `<b>${l.minutes}</b> min`}</span></a>`; };
const watchRow = id => { const w = window.Watch.forLesson(id); return w ? `<a class="st-row lesson-row watch-row ${St.s.watch[w.id] ? "done" : ""}" href="#watch-${w.id}"><span class="st-row-num" aria-hidden="true"></span><span class="state">${icon(St.s.watch[w.id] ? "check" : "play")}</span><span><b>Watch: ${esc(w.title)}</b><small>${esc(w.line)}</small></span><span class="st-row-col"><b>${w.min}</b> min</span></a>` : ""; };
function course(id) {
  const c = courseById[id]; if (!c) return go("courses"); light(c.color, c.color2);
  const d = doneIn(c), n = c.lessons.length, ok = complete(c), nx = ok ? null : c.lessons.find(l => !St.passed(l.id)), sp = c.spots || [], spd = sp.filter(s => St.s.spots[s.id]).length, ex = St.s.exams[c.id];
  view.innerHTML = `<section class="st-hero course-hero"><div class="st-hero-art"></div><span class="st-outline" aria-hidden="true">${c.n}</span>${art(c.art, "hero-art3")}<div class="st-hero-copy st-wrap"><div class="inner stack tight"><div class="st-hero-meta"><span class="st-pill">${c.level}</span><span>${plural(n, "lesson")} and a final exam · ${hours(minutes(c))}</span></div><h1>${esc(c.title)}</h1><p class="st-hero-line">${esc(c.about)}</p><div class="st-actions">${nx ? `<a class="st-btn primary" href="#lesson-${nx.id}">${icon("play")}${d ? "Continue" : "Start"}: ${esc(nx.title)}</a>` : ok ? `<button type="button" class="st-btn primary" id="see-cert">See your certificate</button>` : `<a class="st-btn primary" href="#exam-${c.id}">${icon("play")}Take the final exam</a>`}<a class="st-btn glass" href="#courses">All courses</a></div></div></div></section>
    <div class="st-wrap"><div class="inner stack loose"><section class="st-shelf"><div class="st-shelf-head"><h2>Lessons</h2><span>${d} of ${n} done</span></div><div class="st-rows">${c.lessons.map((l, i) => lessonRow(l, i + 1, l.summary, l === nx) + watchRow(l.id)).join("")}</div></section>
    <div class="pair">${sp.length ? `<section class="courserow wide"><span class="cr-text"><b>Game decisions</b><small>${plural(sp.length, "situation")} that use what this course teaches. ${spd ? `You have played ${spd}.` : ""}</small></span><a class="st-btn glass" href="#decisions-${c.id}">Play them</a></section>` : ""}
    <section class="courserow wide"><span class="cr-text"><b>Final exam</b><small>${ok ? `Passed. Your best score is ${ex ? ex.best : 75}%.` : ex ? `Your best score is ${ex.best}%. You need 75%.` : "Twelve questions from the whole course. Know it all already? Take it any time."}</small></span><a class="st-btn glass" href="#exam-${c.id}">${ex ? "Take it again" : "Take the exam"}</a></section></div></div></div>`;
  const b = $("#see-cert"); if (b) b.onclick = () => certificate(c);
}

/* ---------- a lesson ---------- */
// after the check: the page where you use this lesson at once, or the drill that belongs to it
const useCard = id => { const d = window.Drills.LIST.find(x => x.from === id), u = EXTRA[id] || d && ["drill-" + d.id, d.art, "Practice it", d.title, d.sub]; return u ? `<a class="w-link" href="#${u[0]}">${art(u[1])}<span class="cr-text"><small>${u[2]}</small><b>${u[3]}</b><small>${u[4]}</small></span><span class="wc-play">${icon("play")}</span></a>` : ""; };
// lessons that lead to a tool of their own
const EXTRA = {
  "co-week": ["season", "def:c3", "Your turn", "A season with the Geese", "Live this week yourself: the report, practice, the game and Monday."], "co-call-sheet": ["sheet", "mesh", "Your turn", "Call sheet builder", "Fill in your own sheet, save it and print it."], "off-pass-concepts": ["designer", "smash", "Your turn", "Play designer", "Draw a play, line it up against a coverage and run it."],
  "watch-where-to-look": ["gamelog", "slants", "For the next game on TV", "Game-day log", "Guess run or pass before every snap and see how well you read them."], "run-interview": ["interview", "hail", "The last step", "The interview", "A general manager has seven questions for you."], "co-sequencing": ["play", "counter", "Your turn", "Call a drive", "You call every play, and a coach tells you what he thinks of it."], "cd-third-down": ["play", "def:fire", "Your turn", "Call the defense", "Fourth quarter, their ball. Get the stop."]
};
function lesson(id) {
  const l = byId[id]; if (!l) return go("courses"); const c = l.course; light(c.color, c.color2); St.visit(id);
  const idx = LESSONS.indexOf(l), nx = LESSONS[idx + 1], told = window.Watch.forLesson(id), last = l.n === c.lessons.length;
  view.innerHTML = room(`<div class="crumbs lesson-crumbs">${back("course-" + c.id, c.title)}<button type="button" class="st-btn glass small" id="listen" hidden>${icon("sound")}<span>Listen</span><small></small></button><span class="count"><i>Lesson </i>${l.n} of ${c.lessons.length}</span></div>
    <header class="lesson-head"><span class="st-outline" aria-hidden="true">${l.n}</span><h1>${esc(l.title)}</h1><p>${esc(l.summary)}</p></header>
    <div class="lesson-grid"><article class="blocks">${l.blocks.map(window.Lesson.block).join("")}
      ${told ? `<a class="w-link" href="#watch-${told.id}">${art(told.art)}<span class="cr-text"><small>Watch it happen, ${told.min} min</small><b>${esc(told.title)}</b><small>${esc(told.line)}</small></span><span class="wc-play">${icon("play")}</span></a>` : ""}
      <section class="checkbox" id="check"><div class="st-glass st-panel"><h2>Lesson check <small>${plural(l.check.length, "question")}</small></h2><p class="q">Ready? Get 70% to pass the lesson.</p><div class="st-actions"><button type="button" class="st-btn primary" id="start-check">Start the check</button></div></div></section>
      ${useCard(id)}
      ${window.Ask.state === "off" ? "" : `<p class="note unclear">Something still unclear? <button type="button" class="linkish" data-ask="">Ask the coach about this lesson</button></p>`}
      <nav class="lesson-nav" aria-label="Lessons">${idx ? `<a class="st-btn glass" href="#lesson-${LESSONS[idx - 1].id}">${icon("left")}Previous</a>` : "<span></span>"}${last && !complete(c) ? `<a class="st-btn glass" href="#exam-${c.id}">Final exam${icon("right")}</a>` : nx ? `<a class="st-btn glass" href="#lesson-${nx.id}">Next lesson${icon("right")}</a>` : ""}</nav></article>
    <aside class="lesson-side"><div class="st-glass st-panel"><h2>After this lesson</h2><ul class="goals">${l.goals.map(g => `<li>${md(g)}</li>`).join("")}</ul></div><div class="st-glass st-panel"><h2>${esc(c.title)}</h2><ol class="st-feed side-feed">${c.lessons.map((x, i) => `<li class="${x.id === id ? "now" : St.passed(x.id) ? "" : "future"}"><a href="#lesson-${x.id}" ${x.id === id ? 'aria-current="page"' : ""}><span class="n">${i + 1}</span><b>${esc(x.title)}</b>${St.passed(x.id) ? icon("check") : ""}</a></li>`).join("")}</ol></div></aside></div>`, "page-room");
  window.Lesson.mountBlocks(view, l.blocks, c.level === "Beginner"); window.Listen.button($("#listen"), id, $(".blocks", view), l.blocks);
  const box = $("#check"), start = () => { box.innerHTML = '<section class="st-glass st-panel"></section>'; window.Lesson.check(box.firstChild, l, (score, right, n, missed) => {
    const r = St.lesson(id, score), pass = score >= 70, still = complete(c) ? [] : c.lessons.filter(x => !St.passed(x.id)), exam = !still.length && !complete(c), gaps = last && still.length, toExam = ["Take the final exam", () => { location.hash = "exam-" + c.id; }];
    window.Drills.result(box, { kicker: pass ? "Lesson passed" : "Not yet", score: `${right}/${n}`, sub: !pass ? "You need 70% to pass" : r.gain ? `+${r.gain} XP` : "Still sharp", list: missed, line: pass ? (exam ? `That was the last lesson of **${c.title}**. The final exam is next.` : gaps ? `That is the end of **${c.title}**. Still open: ${andList(still.map(x => `**${x.title}**`))}.` : nx ? `Next up: **${nx.title}**. ${nx.summary}` : "That was the last lesson in the school.") : "Read about these once more, then try the check again. They are also saved under **Review mistakes**.", actions: pass ? [...(exam ? [toExam] : gaps ? [["Open the first one", () => { location.hash = "lesson-" + still[0].id; }], toExam] : nx ? [["Next lesson", () => { location.hash = "lesson-" + nx.id; }]] : []), ["Back to the course", () => { location.hash = "course-" + c.id; }]] : [["Try again", start], ["Back to the top", () => window.scrollTo({ top: 0, behavior: glide() })]] });
  }); const f = $("[data-i]", box); if (f) f.focus({ preventScroll: true }); box.scrollIntoView({ block: "center" }); };
  $("#start-check").onclick = start;
}

/* ---------- the big moment ---------- */
let closeCert = null; // set while a certificate is open
function certificate(c) {
  const was = document.activeElement, on = onward(c), nx = on.c, el = document.createElement("div"), when = St.s.certs[c.id] ? new Date(St.s.certs[c.id]) : new Date();
  el.className = "st-moment fixed st"; el.style.setProperty("--accent", c.color); el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Course complete");
  el.innerHTML = `<div class="st-reveal"><span class="st-kicker">Course complete</span><span class="st-outline" aria-hidden="true">${c.n}</span><span class="st-reveal-sub"></span><h2>${esc(c.title)}</h2><div class="st-verdict"><b>${(St.s.exams[c.id] || { best: 75 }).best}%</b><span>in the final exam. Passed on ${when.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}.</span></div><div class="st-actions"><a class="st-btn primary" href="#${nx ? "course-" + nx.id : on.go}">${nx ? `Next course: ${esc(nx.title)}` : on.text}</a><button type="button" class="st-btn glass">Close</button></div></div>`;
  $(".st-reveal-sub", el).textContent = St.s.name ? `${St.s.name} has finished` : "You have finished";
  const close = closeCert = () => { closeCert = null; el.remove(); document.removeEventListener("keydown", key, true); if (was && document.body.contains(was)) was.focus({ preventScroll: true }); }, key = e => { if (e.key === "Escape") { e.stopPropagation(); close(); } else if (e.key === "Tab") { const f = $$("a,button", el), i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); } };
  document.addEventListener("keydown", key, true); $("button", el).onclick = close; $("a", el).onclick = close; document.body.append(el); $("a", el).focus({ preventScroll: true });
}

/* ---------- final exams and the starting point ---------- */
function exam(id) {
  const c = courseById[id]; if (!c) return go("courses"); light(c.color, c.color2); const x = St.s.exams[id], d = doneIn(c), n = c.lessons.length;
  view.innerHTML = room(`<div class="crumbs">${back("course-" + c.id, c.title)}</div><header class="page-head slim"><h1>Final exam</h1><p>${esc(c.title)}</p></header><div id="drill"><section class="st-glass st-panel round"><h2>Before you start <small>${x ? `Best so far ${x.best}%` : "About 6 minutes"}</small></h2><ul class="goals big"><li>Eight questions from the lessons and four game decisions.</li><li>You need 75% to pass. A fine choice in a decision counts half.</li><li>The questions change every time, and you can try as often as you like.</li></ul>${d < n && !complete(c) ? `<p class="note">You have finished ${d} of ${n} lessons. That is fine: passing the exam completes the course.</p>` : ""}<div class="st-actions"><button type="button" class="st-btn primary" id="go-exam">Start the exam</button></div></section></div>`, "page-room narrow");
  const root = $("#drill"), run = () => window.Drills.exam(root, c, (pts, n) => {
    const score = Math.round(pts / n * 100), pass = score >= 75, r = St.exam(c.id, score), on = onward(c), nx = on.c;
    if (pass && nx && !complete(nx)) St.visit(nx.lessons[0].id);
    window.Drills.result(root, { kicker: pass ? "Exam passed" : "Not yet", score: `${num(pts)}/${n}`, sub: !pass ? "You need 75% to pass" : r.gain ? `+${r.gain} XP` : "Still sharp", line: pass ? (nx ? `Next course: **${nx.title}**. ${nx.tagline}` : on.go === "interview" ? "That was the last of the ten exams. Somebody is waiting for you." : "That was the last exam in the school.") : "The questions you missed are waiting under **Review mistakes**. Go through those, then come back.", actions: pass ? [nx ? ["Next course", () => { location.hash = "course-" + nx.id; }] : [on.text, () => { location.hash = on.go; }], ["Your certificate", () => certificate(c)]] : [["Review mistakes", () => { retry = c.id; location.hash = "drill-review"; }], ["Try again", run]] });
    if (r.first) certificate(c);
  });
  $("#go-exam").onclick = () => { run(); root.scrollIntoView({ block: "start" }); };
}
function placement() {
  light("#1f4fbf", "#17804a");
  view.innerHTML = room(`<div class="crumbs">${back("courses", "Courses")}</div><header class="page-head slim"><h1>Find your starting point</h1><p>For anyone who has watched a few games.</p></header><div id="drill"><section class="st-glass st-panel round"><h2>How it works <small>3 to 8 minutes</small></h2><ul class="goals big"><li>Up to three questions from each course, getting harder.</li><li>It stops when a course has something to teach you, and sends you there.</li><li>Guessing sends you too far, so pick the answer you would really give.</li></ul><div class="st-actions"><button type="button" class="st-btn primary" id="go-place">Start</button></div></section></div>`, "page-room narrow");
  const root = $("#drill");
  $("#go-place").onclick = () => window.Drills.placement(root, CORE, (k, asked) => {
    const top = k >= CORE.length, c = CORE[Math.min(k, CORE.length - 1)]; St.place(k ? c.id : ""); if (k) St.visit(c.lessons[0].id); window.Plan.renew();
    window.Drills.result(root, { kicker: "Your starting point", score: String(c.n), sub: `Course ${c.n}: ${c.title}`, line: top ? `You passed every stage in ${asked} questions. Go for the exams and collect the certificates.` : k ? `${c.about} You can still take the exams of the courses before it to earn their certificates.` : "Start at the beginning. It goes quickly when some of it is familiar.", actions: [["Go to the course", () => { location.hash = "course-" + c.id; }], ["See all courses", () => { location.hash = "courses"; }]] });
  });
}

/* ---------- training ---------- */
function train() {
  light("#1f4fbf", "#17804a"); const t = St.s.daily[St.dayKey()], sp = window.Drills.spots(), seen = sp.filter(s => St.s.spots[s.id]).length;
  view.innerHTML = plain(`${window.Page.tableChips("train")}<header class="page-head"><h1>Drills</h1><p>Short rounds with instant feedback. Little and often beats one long session.</p></header>
    <a class="daily" href="#daily"><span class="cr-text"><b>Today's five</b><small>${t == null ? "Five mixed questions about what you have learned so far. New ones every day." : `You scored ${num(t)} out of 5. New questions tomorrow.`}</small></span>${art("slants")}<span class="st-btn primary">${t == null ? "Play" : "Play again"}</span></a>
    <div class="drillgrid">${drills().map(drillCard).join("")}</div><p class="note">${window.Drills.LIST.some(d => d.from && !knows(d.from)) ? "A course number on a card shows which course teaches its ideas. " : ""}${seen} of ${sp.length} decisions seen so far.</p>`);
}
function drill(id, courseId) {
  const d = window.Drills.LIST.find(x => x.id === id); if (!d) return go("train"); const c = courseId && courseById[courseId]; light(c ? c.color : d.color, c ? c.color2 : "#17804a");
  const top = c ? back("course-" + c.id, c.title) : back("train", "Drills");
  view.innerHTML = room(`<div class="crumbs">${top}</div><header class="page-head slim"><h1>${esc(d.title)}</h1><p>${c ? esc("From the course " + c.title) : esc(d.sub)}</p>${d.from && id !== "words" && !knows(d.from) ? `<p class="note">New to this? The lesson <a class="plainlink" href="#lesson-${d.from}">${esc(byId[d.from].title)}</a> explains it.</p>` : ""}</header>${id === "spots" ? `<div class="st-chips" role="group" aria-label="Course">${[["", "All courses"], ...C.filter(x => (x.spots || []).length).map(x => [x.id, x.title])].map(([v, t]) => `<button type="button" data-c="${v}" aria-pressed="${v === (courseId || "")}">${esc(t)}</button>`).join("")}</div>` : ""}<div id="drill"></div>`, "page-room narrow");
  $$("[data-c]", view).forEach(b => b.onclick = () => { location.hash = b.dataset.c ? "decisions-" + b.dataset.c : "drill-spots"; }); chosen(); window.Drills.run($("#drill"), id, { course: courseId, exam: id === "review" ? retry : "", reach: reached() });
}
function daily() { light("#a71930", "#1f4fbf"); view.innerHTML = room(`<div class="crumbs">${back("home", "Home")}</div><header class="page-head slim"><h1>Today's five</h1><p>${new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</p></header><div id="drill"></div>`, "page-room narrow"); window.Drills.daily($("#drill")); }

/* ---------- library ---------- */
const TABS = [["formations", "Formations"], ["plays", "Plays"], ["coverages", "Defenses"], ["penalties", "Flags"], ["numbers", "Numbers"], ["tools", "Calculators"], ["glossary", "Glossary"], ["sources", "Sources"]];
const PERSON = { "11": "11 personnel", "12": "12 personnel", "21": "21 personnel", "22": "22 personnel", "10": "10 personnel" }, TYPE = { quick: "Quick passes", drop: "Dropback passes", pa: "Play action", rpo: "Run-pass options and screens", screen: "Run-pass options and screens", deep: "Dropback passes", in: "Inside runs", off: "Off-tackle runs", out: "Outside runs", opt: "Inside runs", sneak: "Inside runs", kneel: "Inside runs" };
const fieldCard = (spec, title, text, href) => `<${href ? `a href="#${href}"` : "div"} class="fcard"><span class="fc-pic">${window.Field.svg(spec)}</span><b>${esc(title)}</b><small>${esc(text)}</small></${href ? "a" : "div"}>`;
function library(tab) {
  tab = TABS.some(x => x[0] === tab) ? tab : "formations"; light("#1d6fa5", "#17804a"); const N = window.School.numbers || {};
  const body = {
    formations: () => `<p class="note">The first number of a personnel group counts running backs, the second counts tight ends. The rest of the five are wide receivers.</p><div class="fgrid">${Object.entries(PL.FORMS).map(([id, f]) => fieldCard({ form: id, view: { x0: -26.65, x1: 26.65, y0: -12, y1: 3 } }, f.name, `${PERSON[f.pers]}. ${f.say}.`)).join("")}</div>`,
    plays: () => { const G = {}; [...Object.entries(PL.RUN), ...Object.entries(PL.PASS)].forEach(([id, p]) => { const k = TYPE[p.type]; (G[k] = G[k] || []).push([id, p]); }); return `<p class="note">Open a play to run it against any defense.</p>` + Object.entries(G).map(([k, list]) => `<section class="stack"><h2 class="sub">${k}</h2><div class="fgrid">${list.map(([id, p]) => fieldCard({ play: id, view: p.routes ? { x0: -26.65, x1: 26.65, y0: -9, y1: 20 } : { x0: -20, x1: 20, y0: -9, y1: 9 } }, p.name, p.say, "playbook-" + id)).join("")}</div></section>`).join(""); },
    coverages: () => `<p class="note">Yellow marks short zones, blue marks deep zones, a dotted line is a man-to-man matchup and red arrows are extra rushers.</p><div class="fgrid">${Object.entries(PL.DEF).map(([id, d]) => fieldCard({ form: d.goal ? "goal" : "gun22", call: id, view: d.goal ? { x0: -20, x1: 20, y0: -9, y1: 9 } : id === "prevent" ? { x0: -26.65, x1: 26.65, y0: -8, y1: 28 } : { x0: -26.65, x1: 26.65, y0: -8, y1: 21 }, los: d.goal ? 97 : 35 }, d.name, d.say, "defense-" + id)).join("")}</div>`,
    penalties: () => `<div class="siggrid">${(window.Signals ? window.Signals.LIST : []).map(s => `<div class="sig">${window.Signals.draw(s.id)}<div><b>${esc(s.name)}</b><span class="st-pill">${esc(s.cost)}</span><p>${esc(s.what)}</p></div></div>`).join("")}</div>`,
    numbers: () => `<p class="note">League numbers from real NFL games. Every table says which seasons it covers.</p>${(N.tables || []).map(x => `<section><h2 class="sub">${esc(x.title)}</h2><div class="st-table"><table><thead><tr>${x.head.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${x.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div><p class="note">${esc(x.note)}</p></section>`).join("")}`,
    tools: () => `<section class="wide-tool" data-w="one-job"></section><div class="toolgrid">${[["fourth-down", "two-point", "ep-curve"], ["field-goal", "kneel", "final-drive"]].map(L => `<div>${L.map(w => `<section data-w="${w}"></section>`).join("")}</div>`).join("")}</div>`,
    glossary: () => `<label class="search" for="g-search"><span class="st-label">Find a word</span><input type="search" id="g-search" placeholder="Nickel, hot route, snap" autocomplete="off"></label><dl class="terms" id="g-list"></dl>`,
    sources: () => `<div class="stack">${(N.sources || []).map(x => `<section class="stack tight"><h2 class="sub">${esc(x.title)}</h2>${x.text.map(p => `<p class="body">${md(p)}</p>`).join("")}${x.links ? `<ul class="body">${x.links.map(([n, u]) => `<li><a class="plainlink" href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a></li>`).join("")}</ul>` : ""}</section>`).join("")}</div>`
  }[tab]();
  // the tools sit on glass, so that page is lit; the reading pages stay plain
  const page = tab === "tools" || tab === "penalties" ? x => room(x, "page-room lib-room") : plain;
  view.innerHTML = page(`<header class="page-head"><h1>Library</h1></header><nav class="st-chips" aria-label="Library sections">${TABS.map(([v, n]) => `<a href="#library-${v}" ${v === tab ? 'aria-current="page"' : ""}>${n}</a>`).join("")}</nav><div class="stack loose">${body}</div>`);
  chosen(); $$("[data-w]", view).forEach(el => window.Widgets.mount(el, el.dataset.w, {}));
  const s = $("#g-search"); if (s) { const G = window.School.glossary, named = (g, f) => [g.term.toLowerCase(), ...(g.also || [])].some(f), draw = () => { const q = s.value.trim().toLowerCase(), first = g => named(g, t => t.startsWith(q)), hit = G.filter(g => !q || named(g, t => t.includes(q)) || (q.length > 2 && g.def.toLowerCase().includes(q))).sort((a, b) => first(b) - first(a) || a.term.localeCompare(b.term)); $("#g-list").innerHTML = hit.map(g => `<div><dt>${esc(g.term)}</dt><dd>${md(g.def)}</dd></div>`).join("") || '<p class="note">No word matches that. Try a shorter one.</p>'; }; s.oninput = draw; draw(); }
}
// tap a man on the page of a play or a defense and read his job. He stays chosen when the call changes
let manAt = null;
function men(run, spec) { const A = window.Men.attach(run, spec, $("#pb-man"), { hint: "**Tap any man** to read what he does on this play.".replace(/\*\*(.+?)\*\*/, "<b>$1</b>"), onPick: i => { const q = A ? A.all[i] : null; if (q) manAt = [!!q.d, q.id, q.x < 0]; } }), i = manAt ? A.all.findIndex(q => !!q.d === manAt[0] && q.id === manAt[1] && (!["DE", "CB"].includes(q.id) || q.x < 0 === manAt[2])) : -1; A.pick(i); }
/* one play or one defense, large, against whatever the student picks */
function playbook(id) {
  const P = PL.play(id); if (!P) return go("library-plays"); manAt = null; light("#17804a", "#1d6fa5"); const FT = window.Fits.FIT[id] || {}, good = Object.entries(FT).filter(x => x[1][0] > 0).sort((a, b) => b[1][0] - a[1][0]), bad = Object.entries(FT).filter(x => x[1][0] < 0).sort((a, b) => a[1][0] - b[1][0]); let call = good.length ? good[0][0] : "c3";
  const side = (list, h) => list.length ? `<section class="st-glass st-panel"><h2>${h}</h2><ul class="whylist">${list.map(([d, x]) => `<li><b>${esc(PL.DEF[d].name)}</b><span>${esc(x[1])}</span></li>`).join("")}</ul></section>` : "";
  view.innerHTML = room(`<div class="crumbs">${back("library-plays", "Plays")}</div><header class="page-head slim"><h1>${esc(P.name)}</h1><p>${esc(P.say)}</p></header><div class="pb-grid"><div class="stack tight"><div id="pb-field"></div><div class="st-chips" role="group" aria-label="Defense">${window.Game.DLIST.filter(d => !PL.DEF[d].goal || P.form === "goal").map(d => `<button type="button" data-d="${d}">${esc(PL.DEF[d].name)}</button>`).join("")}</div><p class="note" id="pb-why" aria-live="polite"></p></div><div class="stack tight"><div class="man-card" id="pb-man" aria-live="polite"></div>${P.look ? `<section class="st-glass st-panel"><h2>What the quarterback looks at</h2><ol class="reads">${P.look.map(k => { const r = PL.route(P.routes[k], 12, -1.1); return `<li><b>${esc(PL.ROLE[k])}</b> ${esc(PL.ROUTE_NAMES[r.name].toLowerCase())}${r.depth ? ` at ${r.depth} yards` : ""}</li>`; }).join("")}</ol></section>` : ""}${side(good, "Good against")}${side(bad, "Hard against")}</div></div>`, "page-room");
  const draw = run => { $$("[data-d]", view).forEach(b => b.setAttribute("aria-pressed", b.dataset.d === call)); const f = FT[call]; $("#pb-why").textContent = `${PL.DEF[call].name}. ${PL.DEF[call].say} ${f ? f[1] : "Nothing special for this play, for or against it."}`; const spec = { play: id, call, los: P.form === "goal" ? 97 : 45 }, m = window.Field.mount($("#pb-field"), spec, {}); men(m, spec); if (run) m.play(); };
  $$("[data-d]", view).forEach(b => b.onclick = () => { call = b.dataset.d; draw(true); }); draw(); chosen();
}
function defensePage(id) {
  const D = PL.DEF[id]; if (!D) return go("library-coverages"); manAt = null; light("#6d28d9", "#0f766e"); const ids = Object.keys(window.Fits.FIT), list = s => ids.filter(p => (window.Fits.FIT[p][id] || [0])[0] * s > 0).sort((a, b) => s * (window.Fits.fit(b, id) - window.Fits.fit(a, id))), hurt = list(1), stop = list(-1); let play = hurt[0] || "stick";
  const row = p => `<li><button type="button" class="linkish" data-p="${p}">${esc(PL.play(p).name)}</button><span>${esc(window.Fits.why(p, id))}</span></li>`;
  view.innerHTML = room(`<div class="crumbs">${back("library-coverages", "Defenses")}</div><header class="page-head slim"><h1>${esc(D.name)}</h1><p>${esc(D.say)}</p></header><div class="pb-grid"><div class="stack tight"><div id="pb-field"></div><p class="note" id="pb-why" aria-live="polite"></p></div><div class="stack tight"><div class="man-card" id="pb-man" aria-live="polite"></div><section class="st-glass st-panel"><h2>At a glance</h2><div class="st-tiles"><div><b>${D.rush}</b><small>Rushers</small></div><div><b>${D.high > 2 ? 4 : D.high}</b><small>Deep safeties</small></div><div><b>${D.box}</b><small>In the box</small></div></div></section>${stop.length ? `<section class="st-glass st-panel"><h2>What it stops</h2><ul class="whylist">${stop.map(row).join("")}</ul></section>` : ""}${hurt.length ? `<section class="st-glass st-panel"><h2>What hurts it</h2><ul class="whylist">${hurt.map(row).join("")}</ul></section>` : ""}</div></div>`, "page-room");
  const draw = run => { $("#pb-why").textContent = `${PL.play(play).name}. ${window.Fits.why(play, id) || PL.play(play).say}`; const spec = { play, call: id, los: D.goal ? 97 : 45 }, m = window.Field.mount($("#pb-field"), spec, {}); men(m, spec); if (run) { m.play(); $("#pb-field").scrollIntoView({ block: "nearest", behavior: glide() }); } }; $$("[data-p]", view).forEach(b => b.onclick = () => { play = b.dataset.p; draw(true); }); draw();
}

/* ---------- you ---------- */
function you() {
  const lv = St.level(), S = St.s; light("#a71930", "#17804a"); const days = 35, today = St.dayKey(), dr = window.Drills.LIST.filter(d => S.drills[d.id] && S.drills[d.id].n), max = Math.max(20, ...Object.values(S.days)), done = C.filter(complete);
  view.innerHTML = room(`${window.Plan.chips("you")}<header class="you-head"><div><span class="st-label">Level ${lv.n}</span><h1>${lv.name}</h1><p>${lv.xp} XP${lv.next ? `. ${lv.next - lv.xp} more to reach ${lv.nextName}.` : ""}</p><span class="pbar"><i style="width:${lv.frac * 100}%"></i></span></div><span class="st-outline" aria-hidden="true">${lv.n}</span></header>
    <div class="you-grid"><div><section class="st-glass st-panel"><h2>Last five weeks</h2><div class="habit"><div class="heat" role="img" aria-label="${Object.keys(S.days).length} days with practice">${Array.from({ length: days }, (_, i) => { const k = St.shift(today, i - days + 1), v = S.days[k] || 0; return `<i style="--v:${v ? .25 + .75 * Math.min(1, v / max) : 0}" title="${k}: ${v} XP"></i>`; }).join("")}</div><div class="st-tiles"><div><b>${St.streak()}</b><small>Days in a row</small></div><div><b>${St.weekXp()}</b><small>XP this week</small></div><div><b>${S.calls.snaps}</b><small>Snaps called</small></div></div></div><a class="courserow wide" href="#habits"><span class="cr-text"><b>The report on you</b><small>${window.Habits.line()}</small></span><span class="st-btn glass">Read it</span></a></section>
    <section class="st-glass st-panel"><h2>Courses</h2><div class="st-meters">${C.map(c => meter(c.title, share(c), complete(c) ? "Done" : `${doneIn(c)}/${c.lessons.length}`)).join("")}</div></section>
    <section class="st-glass st-panel"><h2>Skills <small>right answers</small></h2>${dr.length ? `<div class="st-meters">${dr.map(d => meter(d.title, S.drills[d.id].right / S.drills[d.id].n, Math.round(S.drills[d.id].right / S.drills[d.id].n * 100) + "%")).join("")}</div>` : '<p class="note">Play a round of drills and your accuracy shows up here.</p>'}</section></div>
    <div><section class="st-glass st-panel"><h2>Certificates</h2>${done.length ? `<div class="certs">${done.map(c => `<button type="button" class="cert" style="--accent:${c.color}" data-cert="${c.id}"><span class="st-outline">${c.n}</span><b>${esc(c.title)}</b></button>`).join("")}</div>` : '<p class="note">Pass the final exam of a course to earn its certificate.</p>'}${S.job ? '<div class="st-actions"><a class="st-btn primary" href="#contract">${S.jobs.off[0] && S.jobs.def[0] ? "Your contracts" : "Your contract as coordinator"}</a></div>' : done.length ? `<p class="note">${ready() ? 'All ten are done. <a class="plainlink" href="#interview">The interview is waiting.</a>' : `Collect the first ${CORE.length} and you are invited to an interview.`}</p>` : ""}</section>
    <section class="st-glass st-panel"><h2>Your details</h2><label class="field" for="p-name"><span>Name on certificates</span><input type="text" id="p-name" maxlength="40" autocomplete="off" value="${esc(S.name)}"></label><p class="note">${St.cloud.state === "synced" ? "Your progress is saved to your account on this page. Only you can see it, apart from what the friends board shows if you join." : SAVED()}</p></section>
    <section class="st-glass st-panel"><h2>Move your progress</h2><p class="note">Use a progress code to take your progress to another device, such as from the browser to the Mac app.</p><div class="st-actions"><button type="button" class="st-btn glass small" id="code-copy">Copy my code</button></div><label class="field" for="code-in"><span>Paste a code</span><textarea id="code-in" rows="3" spellcheck="false"></textarea></label><div class="st-actions"><button type="button" class="st-btn glass small" id="code-use">Add this progress</button></div></section><section class="st-glass st-panel" id="app-card" hidden></section></div></div>
    <section id="board"></section><section class="danger"><div class="st-shelf-head"><h2>Start over</h2></div><p class="note">Clears your lessons, XP, certificates and saved mistakes${St.cloud.state === "synced" ? " on every device" : ""}.</p><div class="st-actions"><button type="button" class="st-btn glass small" id="wipe">Erase my progress</button></div></section>`, "page-room you-room");
  (window.Update || window.Desk).card($("#app-card")); $$("[data-cert]", view).forEach(b => b.onclick = () => certificate(courseById[b.dataset.cert])); $("#p-name").onchange = e => { St.name(e.target.value); toast("Name saved"); };
  $("#code-copy").onclick = async () => { const code = St.exportCode(); try { await navigator.clipboard.writeText(code); toast("Code copied"); } catch (e) { const t = $("#code-in"); if (!t) return; t.value = code; t.focus(); t.select(); toast("Copy the selected code"); } };
  $("#code-use").onclick = () => { try { St.importCode($("#code-in").value); toast("Progress added"); you(); } catch (e) { toast("That is not a progress code"); } };
  const w = $("#wipe"); w.onclick = () => { if (w.dataset.sure) { if (Date.now() - w.dataset.sure < 700) return; St.reset(); toast("Progress cleared"); you(); return; } w.dataset.sure = Date.now(); w.textContent = "Tap again to erase everything"; setTimeout(() => { if (document.body.contains(w)) { delete w.dataset.sure; w.textContent = "Erase my progress"; } }, 4000); }; drawBoard();
}

/* ---------- navigation ---------- */
const go = h => { location.replace("#" + h); };
// what the pages in other files share with this one. A page is { re, tab, run(match) }, kept in window.PAGES
window.Page = { view, C, CORE, LESSONS, byId, courseById, knows, ahead, nextStep, complete, room, plain, light, back, shelf, bindRails, chosen, go, glide, drawBoard, drills, drillCard, drill, tableChips: on => `<nav class="st-chips" aria-label="Play">${[["play", "Games"], ["train", "Drills"], ["watch", "Film room"], ["tools", "Playbook tools"]].map(([h, t]) => `<a href="#${h}" ${h === on ? 'aria-current="page"' : ""}>${t}</a>`).join("")}</nav>`, refresh: () => { const y = scrollY; route(true); scrollTo(0, y); }, get shown() { return shown; } };
let shown = null, quiet = false;
function route(keep) {
  let h = (location.hash || "").slice(1) || "home"; try { h = decodeURIComponent(h); } catch (e) {}
  if (!/^(drill-review$|exam-)/.test(h)) retry = "";
  const m = h.match(/^(lesson|course|exam|drill|decisions|library|playbook|defense)-(.+)$/); let tab = h; shown = h; window.UI.closeTip();
  if (closeCert) closeCert(); window.Field.stopAll(); window.Games.close(); window.Watch.close(); window.Listen.close(); const page = (window.PAGES || []).map(p => [p, h.match(p.re)]).find(x => x[1]);
  if (page) { tab = page[0].tab; page[0].run(page[1]); }
  else if (m) { tab = { lesson: "courses", course: "courses", exam: "courses", drill: "play", decisions: "play", library: "library", playbook: "library", defense: "library" }[m[1]]; ({ lesson, course, exam, drill, decisions: x => drill("spots", x), library, playbook, defense: defensePage })[m[1]](m[2]); }
  else if (h === "daily") { tab = "play"; daily(); } else if (h === "train") { tab = "play"; train(); } else if (h === "placement") { tab = "courses"; placement(); } else if ({ home, courses, library, you }[h]) ({ home, courses, library: () => library(), you })[h](); else { tab = "home"; home(); }
  $$("[data-tab]").forEach(a => { if (a.dataset.tab === tab) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  let was = 1; $$("h1, h2, h3, h4", view).forEach(x => { const n = +x.tagName[1]; was = Math.min(n, was + 1); if (was < n) x.setAttribute("aria-level", was); }); // no gaps between headings
  const t = $("h1", view); document.title = h === "home" || !t ? "Sideline School" : `${t.textContent} · Sideline School`;
  if (!keep) { window.scrollTo(0, 0); }
}
// going back brings you to the place on the page that you left: with the browser's button, or with the one at the top of a page
const left = new Map(); let where = location.hash, high = 0, byButton = false;
const been = () => { try { if (history.state && history.state.been) return true; history.replaceState({ been: 1 }, ""); } catch (e) {} return false; };
window.addEventListener("scroll", () => { if (location.hash === where) high = scrollY; }, { passive: true }); // the browser scrolls too, just before the page changes
document.addEventListener("click", e => {
  const a = e.target.closest && e.target.closest('a[href^="#"]'); byButton = !!a && a.classList.contains("back");
  if (a && a.closest(".bar, .phonebar") && a.getAttribute("href") === location.hash) window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
}, true);
window.addEventListener("hashchange", () => {
  const old = where, again = been() || byButton; left.set(old, high); where = location.hash; byButton = false; route();
  const h1 = $("h1", view); if (h1) h1.tabIndex = -1; let t = h1;
  if (again && left.has(where)) { scrollTo(0, left.get(where)); t = $$("a[href]", view).find(a => a.getAttribute("href") === old) || h1; }
  if (t) t.focus({ preventScroll: true });
});
$("#skip").onclick = () => { const t = $("h1", view); if (t) { t.tabIndex = -1; t.focus(); } };
// progress can arrive from another device: refresh only the pages that show it, never one in use
St.on(what => {
  if (what === "board") return void drawBoard(); if (what === "link" || what === "book") return;
  const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName), y = scrollY, rails = $$(".st-rail", view).map(r => r.scrollLeft), again = f => { f(); $$(".st-rail", view).forEach((r, i) => { r.scrollLeft = rails[i] || 0; }); scrollTo(0, y); };
  if (shown === "home") { if (what === "status") drawBoard(); else again(home); }
  else if (shown === "you") { if (what && !typing && !$("#code-in").value) again(you); else drawBoard(); }
  else if (what === "sync" && !typing) { if (shown === "courses" && !$("#l-search").value) again(courses); else if (shown === "train") again(train); else if (/^course-/.test(shown || "")) again(() => course(shown.slice(7))); }
});
// a page left open overnight moves on to the new day
let day = St.dayKey(); const newDay = () => { if (document.hidden || St.dayKey() === day) return; day = St.dayKey(); if (["home", "train", "you", "plan"].includes(shown)) { const y = scrollY; route(true); scrollTo(0, y); } };
document.addEventListener("visibilitychange", newDay); window.addEventListener("focus", newDay); setInterval(newDay, 60000);
// a double click or a held key counts once: the next button has only just appeared under the pointer
let pressed = -1e9; const inRound = e => !!e.target.closest && !!e.target.closest("#drill button, #check button");
document.addEventListener("click", e => { if (!e.detail || !inRound(e)) return; const t = performance.now(); if (t - pressed < 400) { e.preventDefault(); e.stopPropagation(); } else pressed = t; }, true);
document.addEventListener("keydown", e => { if (e.repeat && (e.key === "Enter" || e.key === " ") && inRound(e)) e.preventDefault(); }, true);
// number keys answer questions
document.addEventListener("keydown", e => { if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || /input|textarea|select/i.test(e.target.tagName)) return; const k = "123456789".indexOf(e.key); if (k < 0) return; const box = $("#drill") || $("#check"); if (!box) return; const o = $$(".opts [data-i]:not(:disabled), [data-act]", box)[k]; if (o) o.click(); });
window.addEventListener("scroll", () => document.body.classList.toggle("scrolled", scrollY > 24), { passive: true });
const start = d => { if (d && d.hash && !location.hash) history.replaceState(null, "", d.hash); where = location.hash; been(); route(); if (d && d.y) scrollTo(0, d.y); };
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ hash: location.hash, y: scrollY }));
if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
})();
