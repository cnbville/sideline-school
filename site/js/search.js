/* Search: lessons, words, plays, drills, tools and films of the school, found while you type. */
(function () {
"use strict";
const { $, $$, esc, icon, say } = window.UI, pages = window.PAGES = window.PAGES || [], pg = () => window.Page;
// pages that are neither a lesson nor a drill, a game or a tool: [address, name, what is there, other words for it]
const PLACES = [
  ["season", "Your season", "Seven weeks as the coordinator of a small team, then the playoffs", "career league coordinator practice monday report"], ["play", "All games", "Drives, quarters, full games and a playoff run against computer coaches", "start call plays"], ["interview", "The job interview", "Seven questions from the owner, after the ten exams", "contract coordinator hired"],
  ["plan", "This week", "A few tasks that fit the days you have", "weekly plan goals schedule"], ["habits", "The report on you", "How often they guess your next call, what gives you away, and your answers", "habits tendencies tendency predictable scouting report opponent guess"], ["notebook", "Notebook", "Calls and notes that you kept", "saved"], ["class", "Class", "Calls from your friends, the weekly challenge and the live game", "vote share"], ["watch", "Film room", "Whole drives, explained by a voice", "stories listen films"],
  ["library-formations", "Formations", "How the offense lines up, with the names", "personnel shotgun trips bunch i formation wing empty"], ["library-plays", "All plays", "Every pass and run in the playbook, against any defense", "playbook routes concepts"], ["library-coverages", "All defenses", "Every coverage and pressure in the playbook", "coverages blitz zone man"], ["library-penalties", "Flags", "What the referee's arms mean, and what each foul costs", "penalties signals fouls holding offside"], ["library-numbers", "Numbers", "League numbers from real NFL games", "stats statistics tables average percent"], ["library-glossary", "Glossary", "Every football word in the school", "terms meaning"], ["library-sources", "Sources", "Where the numbers and rules come from", "data"], ["library-tools", "One man's job", "Any man on any play against any defense", "tap player assignment role who blocks"],
  ["daily", "Today's five", "Five questions a day about what you have learned", "daily quiz"], ["placement", "Find my starting point", "For anyone who already watches football", "test level"], ["train", "All drills", "Fourteen short drills", "practice training"], ["you", "You", "Level, certificates, your name and your progress code", "profile settings backup"]
];
const ALSO = { cards: "print pdf paper cheat sheet chart poster fourth down two point tv", sheet: "print pdf paper", designer: "draw own play" };
const TRY = ["Cover 2", "Play action", "Red zone", "Blitz", "Fourth down", "Nickel", "Mesh", "Field goal"], KINDS = ["Words", "Lessons", "Plays and defenses", "Practice", "Film room"];

/* ---------- what can be found ---------- */
// what a lesson says, in the order of the page. The parts that only steer the drawing are left out
const SAID = new Set(["text", "caption", "title", "items", "q", "options", "why", "head", "rows", "name", "expr", "lines", "label", "term", "def", "story", "note", "steps", "cards", "left", "right", "a", "b", "s"]), DRAWN = new Set(["field", "f", "widget"]);
const texts = (x, k) => typeof x === "string" ? [x.replace(/\*\*/g, "")] : Array.isArray(x) ? x.flatMap(y => texts(y, k)) : x && typeof x === "object" ? Object.keys(x).filter(j => SAID.has(j) && !(DRAWN.has(x.t) && j !== "caption" && j !== "text")).flatMap(j => texts(x[j], j)) : [];
const low = s => s.toLowerCase().replace(/\u2019/g, "'"), entry = (kind, title, sub, go, more, parts) => ({ kind, title, sub, go, t: low(title), h: low(`${sub} ${more || ""}`), parts: parts || [], b: low((parts || []).join("\n")) });
let index = null, last = "", timer = 0; const full = new Set(); // full: the groups that show all they have
function build() {
  const S = window.School, G = window.Games.GAMES, PL = window.Plays, T = window.Bench, own = k => !(PL.OWN && PL.OWN[k]);
  return [...S.glossary.map(g => entry("Words", g.term, g.def.replace(/\*\*/g, ""), "", (g.also || []).join(" "))), ...pg().LESSONS.map(l => entry("Lessons", l.title, `Course ${l.course.n}, lesson ${l.n}`, "lesson-" + l.id, [l.summary, ...l.goals].join(" "), [l.summary, ...texts(l.blocks)])),
    ...[...Object.entries(PL.PASS).map(x => [...x, "pass"]), ...Object.entries(PL.RUN).map(x => [...x, "run"])].filter(x => own(x[0])).map(([id, p, kind]) => entry("Plays and defenses", p.name, p.say, "playbook-" + id, `${kind} play offense ${(PL.FORMS[p.form] || {}).name || ""}`)), ...Object.entries(PL.DEF).map(([id, d]) => entry("Plays and defenses", d.name, d.say, "defense-" + id, `defense coverage ${d.rush > 4 ? "blitz pressure" : ""}`)),
    ...Object.keys(G).filter(k => k !== "season").map(k => entry("Practice", G[k].title, G[k].sub, k === "live" ? k : "call-" + k, "game play call")), ...window.Drills.LIST.map(d => entry("Practice", d.title, d.sub, "drill-" + d.id, "drill")), ...T.BENCH.map(x => entry("Practice", x[1], x[2], x[0], `tool ${ALSO[x[0]] || ""}`)), ...T.CALC.map(x => entry("Practice", x[1], x[2], "tool-" + x[0], "tool calculator")), ...T.BOARD.map(x => entry("Practice", x[1], x[2], "tool-" + x[0], "tool board")), ...PLACES.filter(x => there(x[0])).map(([go, name, sub, more]) => entry("Practice", name, sub, go, more)),
    ...S.numbers.tables.map(t => entry("Practice", `Numbers: ${t.title[0].toLowerCase()}${t.title.slice(1)}`, t.note || "", "library-numbers", `${t.head.join(" ")} stats`)), ...S.watch.map(w => entry("Film room", w.title, w.line, "watch-" + w.id, `film story ${w.keep.join(" ")}`))];
}
// a page that is not in this version of the school is not offered
const there = h => /^(library|playbook|defense|course|drill|lesson)-/.test(h) || ["you", "train", "daily", "placement", "courses"].includes(h) || pages.some(p => p.re.test(h));
// "blitzing" finds "blitz" as well. Numbers and very short words count only as whole words
const stem = x => x.length < 5 ? x : x.replace(/([^aeiou])\1ing$/, "$1").replace(/(ing|ies|es|s|ed)$/, ""), short = x => x.length < 3 || /^\d/.test(x), safe = x => x.replace(/[^a-z0-9]/g, "\\$&");
// where a word begins in a text, or -1. "end" is not in "defend"
const seek = x => { const re = new RegExp(`(^|[^a-z0-9])${safe(x)}${short(x) ? "(?![a-z0-9])" : ""}`); return s => { const m = re.exec(s); return m ? m.index + m[1].length : -1; }; };
function find(q) {
  if (!index) index = build(); const whole = low(q).trim(), w = [...new Set(whole.split(/[\s,?!]+/).filter(Boolean).map(stem))].slice(0, 6), has = w.map(seek);
  const score = e => { let n = e.t === whole ? 30 : e.t.startsWith(whole) ? 12 : e.t.includes(whole) ? 6 : 0; for (const f of has) { const p = f(e.t) >= 0 ? 8 : f(e.h) >= 0 ? 3 : f(e.b) >= 0 ? 1 : 0; if (!p) return 0; n += p; } return n; };
  return { w, has, list: w.length ? index.map(e => [score(e), e]).filter(x => x[0]).sort((a, b) => b[0] - a[0]) : [] };
}

/* ---------- the page ---------- */
// a text with the words that were looked for marked
function glow(s, w) {
  const L = w.filter(x => x !== "a").map(x => safe(x) + (short(x) ? "(?![a-z0-9])" : "")); if (!L.length) return esc(s); let out = "", at = 0;
  for (const m of s.matchAll(new RegExp(`(^|[^a-z0-9])(${L.join("|")})`, "gi"))) { const i = m.index + m[1].length; out += `${esc(s.slice(at, i))}<mark>${esc(m[2])}</mark>`; at = i + m[2].length; } return out + esc(s.slice(at));
}
// the passage of a lesson that has the most of these words, cut to a line or two
function passage(e, w, has) {
  let best = e.parts[0] || "", top = 0; for (const p of e.parts) { const l = low(p), n = has.filter(f => f(l) >= 0).length; if (n > top) { top = n; best = p; } } if (best.length < 160) return best;
  const l = low(best), hits = has.map(f => f(l)).filter(i => i >= 0), at = Math.max(0, (hits.length ? Math.min(...hits) : 0) - 50), from = at && at < best.length - 60 ? best.indexOf(" ", at) + 1 : 0, cut = best.slice(from, from + 150); return `${from ? "\u2026" : ""}${from + 150 < best.length ? cut.replace(/\s\S*$/, "\u2026") : cut}`;
}
const row = (e, w, has) => { const inner = `<b>${glow(e.title, w)}</b><small>${e.kind === "Lessons" ? `<i>${esc(e.sub)}.</i> ${glow(passage(e, w, has), w)}` : glow(e.sub, w)}</small>`; return e.go ? `<a class="find" href="#${e.go}">${inner}${icon("right")}</a>` : `<div class="find">${inner}</div>`; };
function draw() {
  const box = $("#find-list"), q = last.trim(); if (!box) return; clearTimeout(timer);
  if (!q) { box.innerHTML = `<div class="st-chips wrap" role="group" aria-label="Examples">${TRY.map(t => `<button type="button" data-try="${t}">${t}</button>`).join("")}</div>`; $$("[data-try]", box).forEach(b => b.onclick = () => { const i = $("#find"); i.value = last = b.dataset.try; i.focus(); draw(); }); return; }
  const { w, has, list } = find(q), groups = KINDS.map(k => [k, list.filter(x => x[1].kind === k)]).filter(g => g[1].length).sort((a, b) => b[1][0][0] - a[1][0][0]);
  box.innerHTML = groups.map(([k, L]) => { const n = full.has(k) ? L.length : k === "Words" ? 3 : k === "Lessons" ? 6 : 5; return `<section class="stack tight"><h2 class="sub">${k}</h2><div>${L.slice(0, n).map(x => row(x[1], w, has)).join("")}</div>${L.length > n ? `<div class="st-actions"><button type="button" class="st-btn glass small" data-full="${k}">Show all ${L.length}</button></div>` : ""}</section>`; }).join("") || '<p class="note">Nothing in the school matches that. Try a single word, such as "blitz" or "kicker".</p>';
  $$("[data-full]", box).forEach(b => b.onclick = () => { full.add(b.dataset.full); draw(); }); timer = setTimeout(() => say(`${list.length} results`), 700);
}
function page() {
  const { view, plain, light } = pg(); light("#1d6fa5", "#17804a");
  view.innerHTML = plain(`<header class="page-head"><h1>Search</h1></header><label class="search" for="find"><span class="st-label">Find anything in the school</span><input type="search" id="find" placeholder="Cover 2, red zone, mesh" autocomplete="off" enterkeyhint="search"></label><div id="find-list" class="stack loose"></div>`);
  const i = $("#find"); i.value = last; i.oninput = () => { last = i.value; full.clear(); draw(); }; i.onkeydown = e => { const a = $("a.find"); if (e.key === "Enter" && a) a.click(); }; draw(); setTimeout(() => { if (i.isConnected) { i.focus({ preventScroll: true }); i.select(); } }, 30);
}
// "/" or Cmd K opens the search from everywhere, and the arrow keys go through the results
document.addEventListener("keydown", e => {
  if (!e.key || $("dialog[open]")) return; const t = e.target, typing = /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName), i = $("#find");
  if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey || e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); if (i) i.focus(); else location.hash = "search"; return; }
  if (!i || e.key !== "ArrowDown" && e.key !== "ArrowUp") return; const L = [i, ...$$("a.find")], k = L.indexOf(t), x = k < 0 ? null : L[k + (e.key === "ArrowDown" ? 1 : -1)]; if (x) { e.preventDefault(); x.focus(); }
});
pages.push({ re: /^search$/, tab: "search", run: page });
window.Search = { find, PLACES };
})();
