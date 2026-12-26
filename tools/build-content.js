/* Turns the lesson texts in content/*.txt into the files the site loads (site/content/*.js), and checks them on the way.
   Run: node tools/build-content.js            The text format is described in tools/FORMAT.md. */
"use strict";
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), src = path.join(root, "content"), out = path.join(root, "site/content");
const PL = require(path.join(root, "site/js/plays.js")), UN = require(path.join(root, "site/js/units.js"));
const errors = [], notes = []; let where = "";
const bad = m => errors.push(`${where}: ${m}`);
const js = s => { try { return new Function("return (" + s + ")")(); } catch (e) { bad(`cannot read ${s.slice(0, 80)} (${e.message})`); return {}; } };
const cut = (s, by) => { const i = s.indexOf(by); return i < 0 ? [s.trim(), ""] : [s.slice(0, i).trim(), s.slice(i + by.length).trim()]; };
const bar = s => s.split("|").map(x => x.trim());
// "2 7:00 7-7 3&4 @45 to 3-3": quarter, clock, score (you-them), down and distance, yards to the end zone, timeouts
function sit(s) {
  const m = s.match(/^(\d|OT)\s+(\d+):(\d\d)\s+(\d+)-(\d+)(?:\s+(?:(\d)&(\d+)|(try)))?(?:\s+@(\d+))?(?:\s+to\s+(\d)-(\d))?(?:\s+(def))?\s*$/); if (!m) { bad("situation not understood: " + s); return {}; }
  const o = { q: m[1] === "OT" ? 5 : +m[1], clock: +m[2] * 60 + +m[3], score: [+m[4], +m[5]] }; if (m[6]) { o.down = +m[6]; o.dist = +m[7]; } if (m[8]) o.try = 1; if (m[9]) o.yl = +m[9]; o.to = m[10] ? [+m[10], +m[11]] : [3, 3]; if (m[12]) o.side = "def"; if (o.dist > o.yl) bad("distance is longer than the field: " + s); return o;
}
function field(s) { const f = js(s); checkField(f); return f; }
function checkField(f) {
  if (f.unit) { UN.check(f).forEach(bad); return; }
  if (f.play && !PL.drawn(f.play)) bad("unknown play " + f.play); if (f.form && !PL.form(f.form)) bad("unknown formation " + f.form); if (f.call && !PL.front(f.call)) bad("unknown defense " + f.call); if (f.show && !PL.DEF[f.show]) bad("unknown look " + f.show);
  if (!f.play && !f.form && !f.call && !f.nooff) bad("picture without play or formation"); if (f.los != null && f.togo != null && f.los + f.togo > 100) bad("line to gain behind the goal line");
}
// Q: [sit or field {…}] question | wrong | *right | wrong :: why
function quiz(s) {
  const q = {}; s = s.trim(); if (s[0] === "[") { const e = s.indexOf("]"); q.sit = sit(s.slice(1, e)); s = s.slice(e + 1).trim(); } if (s[0] === "{") { const e = close(s); q.field = field(s.slice(0, e + 1)); s = s.slice(e + 1).trim(); }
  const [a, why] = cut(s, "::"), p = bar(a); q.q = p.shift(); q.options = p.map(x => x.replace(/^\*(?!\*)/, "").trim()); q.answer = p.findIndex(x => /^\*(?!\*)/.test(x)); q.why = why;
  if (q.answer < 0) bad("no right answer: " + q.q); if (p.filter(x => /^\*(?!\*)/.test(x)).length > 1) bad("two right answers: " + q.q); if (q.options.length < 2 || q.options.length > 4) bad("options: " + q.q); if (!why) bad("no reason: " + q.q); if (new Set(q.options).size !== q.options.length) bad("same option twice: " + q.q); return shuffle(q);
}
// the right answer moves around; numbers and downs stay in their natural order
const fixed = q => q.answer < 0 || q.options.every(o => /^[^a-z]*\d/i.test(o) || /^(own|their|your|on|the|about|only) \d/i.test(o)); // numbers stay in their order
function place(q, to) { const right = q.options[q.answer], rest = q.options.filter(o => o !== right); rest.splice(to, 0, right); q.options = rest; q.answer = to; return q; }
function shuffle(q) { if (fixed(q)) return q; let h = 7; for (const c of q.q) h = (h * 33 + c.charCodeAt(0)) >>> 0; return place(q, (h >>> 3) % q.options.length); }
function close(s) { let d = 0, str = ""; for (let i = 0; i < s.length; i++) { const c = s[i]; if (str) { if (c === "\\") i++; else if (c === str) str = ""; } else if (c === '"' || c === "'") str = c; else if (c === "{" || c === "[") d++; else if (c === "}" || c === "]") { d--; if (!d) return i; } } bad("brackets do not close: " + s.slice(0, 60)); return s.length; }
const TONES = { tip: "tip", warn: "warn", rule: "rule", ex: "example" }, KINDS = "lead p h list steps callout field pair bars score formula table terms quiz spot widget".split(" ");
function spotOf(lines, k, id) { // lines from k on: sit:, field:, story:, + ~ - options
  const s = { ...id }; let i = k; for (; i < lines.length; i++) { const l = lines[i].trim(); if (!l) { if (s.options && s.options.length) break; continue; } let m; if ((m = l.match(/^sit:\s*(.*)/))) s.sit = sit(m[1]); else if ((m = l.match(/^field:\s*(.*)/))) s.field = field(m[1]); else if ((m = l.match(/^story:\s*(.*)/))) s.story = m[1]; else if ((m = l.match(/^([+~-])\s+(.*)/))) { const [label, why] = cut(m[2], "::"); (s.options = s.options || []).push({ label, grade: { "+": "best", "~": "ok", "-": "mistake" }[m[1]], why }); if (!why) bad("no reason for " + label); } else break; }
  if (!s.story) bad("decision without a story: " + s.title); if (!s.options || s.options.length < 2 || s.options.length > 4) bad("decision options: " + s.title); else if (s.options.filter(o => o.grade === "best").length !== 1) bad("needs one best answer: " + s.title);
  // the best answer does not always stand first
  if (s.options) { let h = 0; for (const c of s.id + s.title) h = (h * 31 + c.charCodeAt(0)) >>> 0; const n = s.options.length; s.options = s.options.map((o, j) => [((h >>> (j * 5)) % 97) + j / 10, o]).sort((a, b) => a[0] - b[0]).map(x => x[1]).slice(0, n); } return [s, i];
}
function parse(text, file) {
  const C = [], lines = text.split("\n"); let c = null, l = null; const B = () => l.blocks;
  const last = t => { const b = B()[B().length - 1]; return b && b.t === t && b.open ? b : null; };
  for (let i = 0; i < lines.length; i++) {
    const L = lines[i].replace(/\s+$/, ""); where = `${file}:${i + 1}`; let m; if (!L.trim()) { if (l && B().length) delete B()[B().length - 1].open; continue; } if (L.startsWith("//")) continue;
    if ((m = L.match(/^# (.*)/))) { const [id, title, level] = bar(m[1]); c = { id, title, level, tagline: "", about: "", lessons: [], spots: [] }; C.push(c); l = null; continue; }
    if ((m = L.match(/^## (.*)/))) { const [id, title, min] = bar(m[1]); l = { id, title, summary: "", minutes: +min, goals: [], blocks: [], check: [] }; c.lessons.push(l); continue; }
    if ((m = L.match(/^S: (.*)/))) { const [id, title, side, d] = bar(m[1]); const [s, k] = spotOf(lines, i + 1, { id, title, side, difficulty: +d || 2 }); c.spots.push(s); i = k - 1; l = null; continue; }
    if (!l) { if ((m = L.match(/^tagline: (.*)/))) c.tagline = m[1]; else if ((m = L.match(/^about: (.*)/))) c.about = m[1]; else if (L === "extra") c.extra = true; else bad("text outside a lesson: " + L.slice(0, 60)); continue; }
    if ((m = L.match(/^sum: (.*)/))) l.summary = m[1];
    else if ((m = L.match(/^goals: (.*)/))) l.goals = bar(m[1]);
    else if ((m = L.match(/^L: (.*)/))) B().push({ t: "lead", text: m[1] });
    else if ((m = L.match(/^H: (.*)/))) B().push({ t: "h", text: m[1] });
    else if ((m = L.match(/^- (.*)/))) { const b = last("list"); if (b) b.items.push(m[1]); else B().push({ t: "list", items: [m[1]], open: 1 }); }
    else if ((m = L.match(/^\d+\. (.*)/))) { const [title, text] = cut(m[1], "::"), b = last("steps"); if (!text) bad("step without text"); if (b) b.items.push({ title, text }); else B().push({ t: "steps", items: [{ title, text }], open: 1 }); }
    else if ((m = L.match(/^T\((\w+)\) (.*)/))) { const [title, text] = cut(m[2], "::"); if (!TONES[m[1]]) bad("tone " + m[1]); if (!text) bad("box without text"); B().push({ t: "callout", tone: TONES[m[1]], title, text }); }
    else if ((m = L.match(/^D: (.*)/))) { const [term, def] = cut(m[1], "="), b = last("terms"); if (!def) bad("term without meaning"); if (b) b.items.push({ term, def }); else B().push({ t: "terms", items: [{ term, def }], open: 1 }); }
    else if ((m = L.match(/^TABLE: (.*)/))) B().push({ t: "table", head: bar(m[1]), rows: [], open: 1 });
    else if (/^\|/.test(L)) { const b = last("table"); if (!b) bad("table row without a table"); else { const r = bar(L.replace(/^\|\s?/, "").replace(/\s*\|$/, "")); if (r.length !== b.head.length) bad(`row has ${r.length} cells, head has ${b.head.length}`); b.rows.push(r); } }
    else if ((m = L.match(/^cap: (.*)/))) { const b = B()[B().length - 1]; if (!b) bad("caption without a block"); else b.caption = m[1]; }
    else if ((m = L.match(/^F: (.*)/))) { const e = close(m[1]), [, c1] = cut(m[1].slice(e + 1), "::"); B().push({ t: "field", field: field(m[1].slice(0, e + 1)), ...(c1 ? { caption: c1 } : {}) }); }
    else if ((m = L.match(/^FF: (.*)/))) { const e = close(m[1]), [lab, c1] = cut(m[1].slice(e + 1), "::"), f = { ...field(m[1].slice(0, e + 1)), label: lab.trim(), ...(c1 ? { caption: c1 } : {}) }, b = last("pair"); if (b) b.fields.push(f); else B().push({ t: "pair", fields: [f], open: 1 }); }
    else if ((m = L.match(/^W: (\S+)\s*(.*)/))) B().push({ t: "widget", id: m[1], ...(m[2] ? js(m[2]) : {}) });
    else if ((m = L.match(/^B: (.*)/))) { const p = bar(m[1]), b = { t: "bars", title: p[0], unit: p[1] || "", rows: [] }; p.slice(2).forEach(x => { const k = x.lastIndexOf("="); const [v, n] = cut(x.slice(k + 1), ";"); b.rows.push({ label: x.slice(0, k).trim(), v: +v, ...(n ? { note: n } : {}) }); if (!isFinite(+v)) bad("bar value " + x); }); B().push(b); }
    else if ((m = L.match(/^SIT: (.*)/))) { const [a, c1] = cut(m[1], "::"); B().push({ t: "score", sit: sit(a), ...(c1 ? { caption: c1 } : {}) }); }
    else if ((m = L.match(/^X: (.*)/))) { const [a, b] = cut(m[1], "::"), [name, expr] = cut(a, "="); if (/[\d)] ?\*(?!\*)| \/ |\d-\d.*[×÷]/.test(m[1])) bad("write ×, ÷ and − in a formula: " + m[1].slice(0, 60)); B().push({ t: "formula", name, expr, lines: b.split(";;").map(x => x.trim()).filter(Boolean) }); }
    else if ((m = L.match(/^Q: (.*)/))) B().push({ t: "quiz", ...quiz(m[1]) });
    else if ((m = L.match(/^C: (.*)/))) l.check.push(quiz(m[1]));
    else if ((m = L.match(/^SPOT: (.*)/))) { const [title, side] = bar(m[1]); const [s, k] = spotOf(lines, i + 1, { id: `${l.id}-in${B().filter(b => b.t === "spot").length + 1}`, title, side }); B().push({ t: "spot", ...s }); i = k - 1; }
    else if (/^[A-Z]{1,5}: |^\w+: /.test(L) && /^(sum|goals|[A-Z]+):/.test(L)) bad("unknown line " + L.slice(0, 50));
    else B().push({ t: "p", text: L.trim() });
  }
  C.forEach(c => c.lessons.forEach(l => l.blocks.forEach(b => delete b.open))); return C;
}
/* ---------- checks on the whole school ---------- */
function texts(x, f) { if (typeof x === "string") f(x); else if (Array.isArray(x)) x.forEach(y => texts(y, f)); else if (x && typeof x === "object") for (const k in x) if (!["id", "t", "field", "sit", "play", "call", "form"].includes(k)) texts(x[k], f); }
const files = fs.readdirSync(src).filter(f => /^\d\d.*\.txt$/.test(f)).sort(), ids = new Set(), order = {}; let all = [], words = 0;
fs.mkdirSync(out, { recursive: true });
files.forEach(f => { const key = f.replace(/\.txt$/, "").replace(/-part\d$/, ""); (order[key] = order[key] || []).push(f); });
for (const key in order) {
  const cs = parse(order[key].map(f => fs.readFileSync(path.join(src, f), "utf8")).join("\n\n"), key); const c = cs[0]; if (cs.length !== 1) { where = key; bad(`${cs.length} courses in one file`); } all.push(c);
  c.lessons.forEach(l => { where = l.id; if (ids.has(l.id)) bad("id used twice"); ids.add(l.id); if (!l.summary) bad("no summary"); if (l.goals.length < 2 || l.goals.length > 4) bad(`${l.goals.length} goals`); if (l.blocks.length < 6) bad(`only ${l.blocks.length} blocks`); if (l.check.length < 3 || l.check.length > 6) bad(`${l.check.length} check questions`); if (!l.minutes) bad("no minutes"); if (!l.blocks.some(b => ["field", "pair", "widget", "score", "bars", "table"].includes(b.t))) bad("no picture, table or tool"); if (l.check.length >= 4 && new Set(l.check.map(q => q.answer)).size === 1) { const free = l.check.filter(q => !fixed(q)); if (free.length) free.slice(0, 2).forEach((q, i) => place(q, (q.answer + 1 + i) % q.options.length)); else notes.push(`${l.id}: the right answer always has the same place`); } });
  c.spots.forEach(s => { where = s.id; if (ids.has(s.id)) bad("id used twice"); ids.add(s.id); }); where = c.id; if (c.spots.length < 5) bad(`only ${c.spots.length} decisions`);
  texts(c, t => { words += t.split(/\s+/).length; if (/[\u2014]| - /.test(t)) bad("dash in: " + t.slice(0, 70)); if (/\bnot (just|only)\b.*\bbut\b/i.test(t)) notes.push(`${c.id}: "not only, but" in: ${t.slice(0, 80)}`); if ((t.match(/\*\*/g) || []).length % 2) bad("bold does not close: " + t.slice(0, 70)); if (/[\u201c\u201d\u2018\u2019]/.test(t)) bad("curly quotes in: " + t.slice(0, 60)); });
  fs.writeFileSync(path.join(out, key + ".js"), `/* Made from content/${order[key].join(", content/")} by tools/build-content.js. Change it there, not here. */\n(window.School = window.School || {}).courses = window.School.courses || [];\nwindow.School.courses.push(${JSON.stringify(c)});\n`);
}
// words. "lesson" is where a word is taught: as the glossary says (@id at the end of a line), otherwise the first lesson that has it in a list of words, in bold or as its title
function taught(G) {
  const find = s => { s = s.toLowerCase().trim().replace(/[.,:;!?]+$/, ""); return [s, s.replace(/s$/, ""), s.replace(/es$/, ""), s.replace(/ies$/, "y")].map(k => names.get(k)).find(Boolean); }, names = new Map(), LS = all.flatMap(c => c.lessons), give = (s, l) => { const g = find(s); if (g && !g.lesson) g.lesson = l.id; };
  G.forEach(g => { const t = g.term.toLowerCase(); [t, t.replace(/\s*\(.*?\)/, ""), ...(g.term.match(/\(([A-Z]{2,4})\)/) || []).slice(1).map(k => k.toLowerCase()), ...(g.also || [])].forEach(k => { if (k && !names.has(k)) names.set(k, g); }); });
  LS.forEach(l => l.blocks.forEach(b => { if (b.t === "terms") b.items.forEach(x => give(x.term, l)); })); LS.forEach(l => texts(l.blocks, t => (t.match(/\*\*(.+?)\*\*/g) || []).forEach(m => give(m.slice(2, -2), l)))); LS.forEach(l => give(l.title, l));
}
const gf = path.join(src, "glossary.txt"); if (fs.existsSync(gf)) { const G = []; let tag = "basics"; fs.readFileSync(gf, "utf8").split("\n").forEach((L, i) => { where = "glossary:" + (i + 1); L = L.trim(); if (!L || L.startsWith("//")) return; if (L[0] === "#") { tag = L.slice(1).trim(); return; } const at = L.match(/^(.*\S)\s+@([\w-]+)$/), [left, def] = cut(at ? at[1] : L, "="), [term, ...also] = left.split("|").map(s => s.trim()); if (at && !ids.has(at[2])) bad("unknown lesson " + at[2]); if (!def) bad("no meaning"); [term, ...also].forEach(n => { if (G.some(g => [g.term, ...(g.also || [])].some(k => k.toLowerCase() === n.toLowerCase()))) bad("twice: " + n); }); if (/[\u2014]/.test(def)) bad("dash"); G.push({ term, ...(also.length ? { also } : {}), def, tag, ...(at ? { lesson: at[2] } : {}) }); }); taught(G); G.sort((a, b) => a.term.localeCompare(b.term)); fs.writeFileSync(path.join(out, "glossary.js"), `/* Made from content/glossary.txt by tools/build-content.js. Change it there, not here. */\n(window.School = window.School || {}).glossary = ${JSON.stringify(G)};\n`); notes.push(`${G.length} glossary words`); }
["watch", "numbers", "interview", "season"].forEach(n => fs.writeFileSync(path.join(out, n + ".js"), `/* A copy of content/${n}.js. Change it there, not here. */\n` + fs.readFileSync(path.join(src, n + ".js"), "utf8")));
// lessons that the code links to
"zero-downs watch-where-to-look watch-flags watch-enforcement off-personnel off-route-tree off-pass-concepts def-gaps read-safeties read-box read-beaters sit-first-down sit-third-short sit-third-long sit-red-zone sit-two-minute num-fourth-down num-two-point co-call-sheet co-sequencing cd-third-down run-kneel run-interview".split(" ").forEach(id => { if (!ids.has(id)) notes.push("still missing: " + id); });
const LS = all.flatMap(c => c.lessons); { const n = [0, 0, 0, 0]; LS.forEach(l => [...l.check, ...l.blocks.filter(b => b.t === "quiz")].forEach(q => n[q.answer]++)); console.log("right answers by place", n.join(" ")); }
console.log(`${all.length} courses, ${LS.length} lessons, ${all.reduce((a, c) => a + c.spots.length, 0)} decisions, ${LS.reduce((a, l) => a + l.check.length + l.blocks.filter(b => b.t === "quiz").length, 0)} questions, ${words} words`);
all.forEach(c => console.log(`  ${c.id}: ${c.lessons.length} lessons, ${c.spots.length} decisions, widgets ${c.lessons.flatMap(l => l.blocks.filter(b => b.t === "widget").map(b => b.id)).join(" ")}`));
notes.forEach(n => console.log("note", n)); errors.forEach(e => console.log("ERROR", e)); process.exit(errors.length ? 1 : 0);
