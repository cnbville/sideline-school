/* Turns course data into lesson pages: content blocks, pictures of the field, decisions and the end-of-lesson check. */
(function () {
"use strict";
const { $, $$, esc, md, score, gradePill, nameAnswers } = window.UI;

const cap = c => c ? `<p class="note">${md(c)}</p>` : "";
const TONE = { tip: ["good", "Tip"], warn: ["gold", "Common mistake"], rule: ["", "Remember"], example: ["", "Example"] };

// each block returns markup; interactive ones are filled in by mountBlocks
function block(b, i) {
  switch (b.t) {
    case "lead": return `<p class="lead">${md(b.text)}</p>`;
    case "p": return `<p class="body">${md(b.text)}</p>`;
    case "h": return `<h2 class="sub">${md(b.text)}</h2>`;
    case "list": return `<ul class="body">${b.items.map(x => `<li>${md(x)}</li>`).join("")}</ul>`;
    case "steps": return `<ol class="numbered">${b.items.map((x, k) => `<li><span class="st-outline" aria-hidden="true">${k + 1}</span><div><h3>${md(x.title)}</h3><p>${md(x.text)}</p></div></li>`).join("")}</ol>`;
    case "callout": return `<div class="st-glass callout"><span class="st-pill ${TONE[b.tone][0]}">${TONE[b.tone][1]}</span><h3>${md(b.title)}</h3><p>${md(b.text)}</p></div>`;
    case "field": case "pair": return `<figure class="${b.t === "pair" ? "pair" : ""}">${(b.t === "pair" ? b.fields : [b.field]).map((f, k) => `<div>${f.label ? `<span class="st-label">${esc(f.label)}</span>` : ""}<div class="fieldspot" data-b="${i}" data-k="${k}"></div>${b.t === "pair" && f.caption ? `<p class="note">${md(f.caption)}</p>` : ""}</div>`).join("")}${cap(b.caption)}</figure>`;
    case "bars": return `<figure class="st-glass st-panel bars">${window.Chart.bars(b)}${cap(b.caption)}</figure>`;
    case "score": return `<figure class="scoreline">${score(b.sit)}${cap(b.caption)}</figure>`;
    case "formula": return `<div class="st-glass formula"><span class="st-label">${esc(b.name)}</span><p class="expr">${md(b.expr)}</p><ol>${b.lines.map(x => `<li>${md(x)}</li>`).join("")}</ol></div>`;
    case "table": return `<figure><div class="st-table"><table><thead><tr>${b.head.map(x => x ? `<th>${md(x)}</th>` : "<td></td>").join("")}</tr></thead><tbody>${b.rows.map(r => `<tr>${r.map(x => `<td>${md(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${cap(b.caption)}</figure>`;
    case "terms": return `<dl class="terms">${b.items.map(x => `<div><dt>${esc(x.term)}</dt><dd>${md(x.def)}</dd></div>`).join("")}</dl>`;
    case "quiz": case "spot": case "widget": return `<section class="mount" data-b="${i}"></section>`;
  }
  return "";
}
// Words that the glossary knows open their meaning when tapped: bold ones always, others the first time a lesson uses them.
// Words with an everyday meaning ("your turn", "set a limit") only count when they are bold.
const EVERYDAY = new Set("alignment block box call center check catch clock contain corner cover cross down draw drive drop edge end field flag flat force formation front game gap go goal guard hole hook hot huddle key kick lane leverage level line look man mesh motion nose out over pass pistol play pocket post press pressure protection read release return rush route run safety sack screen script seam season series set shell shift side slant slot snap spot spread spy stack stem strength string stick swing switch tackle tag target tell tempo trap trips under wheel window wing zone".split(" ")), MOST = 7;
// These have a second meaning in plain English ("you will", "four quarters", "he pulls the safety away"). t is the word as written, b and a what stands before and after it.
const NAME = (t, b, a) => /^[A-Z]/.test(t) && !/^ ([A-Z]|(he|it|they|you|we|the|this|that|your|there|his|a)\b)/.test(a), CAPITAL = t => /^[A-Z]/.test(t);
const SENSE = { system: () => false, "man coverage": (t, b) => !/\bfrom $/.test(b), pitch: (t, b, a) => !/^ (count)\b/.test(a), scrape: t => !/s$/.test(t), texas: (t, b, a) => !/\b(at|of|in|from) $/.test(b) && !/^ (won|wins|ran|beat|had|and Oklahoma)\b/.test(a), power: (t, b, a) => !/^ sweep\b/.test(a), will: NAME, sam: NAME, mike: NAME, quarters: CAPITAL, kill: CAPITAL, empty: CAPITAL, split: t => t === "Splits", holding: (t, b, a) => !/^ (the|a|on|onto|his|it|them|this|up|back)\b/.test(a), toss: CAPITAL, technique: t => /s$/i.test(t), drag: (t, b, a) => !/^ (the|his|their|a)\b/.test(a), pull: (t, b, a) => !/^ (the|a|him|them|it|his|safeties|defenders|coverage|away|up|down|back)\b/.test(a) };
const meant = (g, t, b, a) => { const f = SENSE[g.term.toLowerCase()]; return !f || f(t, b, a); };
let known = null, finder = null;
function glossary() {
  if (known) return known; known = new Map();
  (window.School.glossary || []).forEach(g => { const t = g.term.toLowerCase(); [t, t.replace(/\s*\(.*?\)/, ""), ...(g.term.match(/\(([A-Z]{2,4})\)/) || []).slice(1).map(k => k.toLowerCase()), ...(g.also || [])].forEach(k => { if (k && !known.has(k)) known.set(k, g); }); });
  return known;
}
const lookUp = s => { const G = glossary(); s = s.toLowerCase().trim().replace(/[.,:;!?]+$/, ""); return [s, s.replace(/s$/, ""), s.replace(/es$/, ""), s.replace(/ies$/, "y")].map(k => G.get(k)).find(Boolean); };
function link(text, g, soft) {
  const x = document.createElement("button"); x.type = "button"; x.className = soft ? "gl soft" : "gl"; x.textContent = text;
  x.onclick = () => { window.UI.meaning(x, g); if (x.closest("#w-band")) window.Watch.hold(); }; // a film waits meanwhile
  x.onmousedown = e => e.preventDefault(); return x; // the mouse does not take the keyboard away from the page: space still goes on with a film or a game
}
// a line never starts with the comma or the period after a word: it moves into the word, without the dots under it
function hold(x) { const n = x.nextSibling, m = n && n.nodeType === 3 && n.data.match(/^[.,:;!?)]+/); if (!m) return; const i = document.createElement("i"); i.textContent = m[0]; n.data = n.data.slice(m[0].length); x.append(i); }
// links the first use of each known word in these passages; "seen" holds the words that need no link any more
function softLinks(parts, seen, left, skip) {
  const keys = finder ? [] : [...glossary().keys()].filter(k => !EVERYDAY.has(k)); if (!finder && !keys.length) return;
  if (!finder) finder = new RegExp("(^|[^\\w-])(" + keys.sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")(e?s)?(?![\\w-])", "i");
  for (const part of parts) {
    const walk = document.createTreeWalker(part, NodeFilter.SHOW_TEXT), nodes = []; while (walk.nextNode()) if (!walk.currentNode.parentElement.closest("button, a, label, summary, select, textarea")) nodes.push(walk.currentNode);
    for (let node of nodes) for (let from = 0; left && node;) {
      const m = finder.exec(node.data.slice(from)); if (!m) break;
      const at = from + m.index + m[1].length, text = m[2] + (m[3] || ""), g = lookUp(text), short = g && /^[A-Z]{2,4}$/.test(g.term);
      from = at + text.length;
      if (!g || seen.has(g) || (short && !text.startsWith(g.term)) || skip(g) || !meant(g, text, node.data.slice(0, at), node.data.slice(from))) continue;
      seen.add(g); left--; const rest = node.splitText(at); node = rest.splitText(text.length); const x = link(text, g, true); rest.replaceWith(x); hold(x); from = 0;
    }
  }
}
// downs and the end zone need no link any more once their lesson is done
const learned = g => g.tag === "basics" && (!g.lesson || window.Page.knows(g.lesson));
function linkWords(root, blocks, basics) {
  // no links for words that this very lesson explains
  const seen = new Set(blocks.filter(b => b.t === "terms").flatMap(b => b.items.map(x => lookUp(x.term))).filter(Boolean));
  $$(".lead b, .body b, .numbered p b, .callout p b, .note b", root).forEach(b => {
    if (b.closest(".mount")) return; const g = lookUp(b.textContent); if (!g || seen.has(g)) return; seen.add(g);
    const x = link(b.textContent, g); b.replaceWith(x); hold(x);
  });
  softLinks($$(".lead, p.body, ul.body li, .numbered p, .callout p, figure > .note", root).filter(x => !x.closest(".mount")), seen, MOST, basics ? () => false : learned);
}
// The same for everything that a page says to explain something: answers, the coach, films, tools, the library. Pages write those at any time, so this follows the
// page. Somebody who is still in the first course gets more words, and those of that course as well
const SAYS = ".feedback p, .verdict p, .verdicts p, .st-verdict span, .story, .lookline, .w-cap, .ds-list p, #ds-say, .sig p, .scout li > *, .sea-plan li p, p.body, p.note", QUIET = ".keys, .arg-key, .sheet-say, .go-online, .cl-gate", said = new WeakMap(), page = $("#view");
const isNew = () => !window.Page.C[0].lessons.every(l => window.Page.knows(l.id));
// A name in a table opens its meaning when it is marked: data-name is a play, a defense or a word of the glossary. What the glossary leaves out, the playbook knows
const TAUGHT = { fade: "read-beaters", yankee: "off-fakes", leak: "off-fakes", papop: "off-fakes", slip: "off-fakes", bubble: "off-fakes", blitz1: "def-pressure", drop8: "co-attack-coverage", goal: "def-fronts" };
const named = k => { const P = window.Plays, x = P.play(k) || P.DEF[k], n = x ? window.Coach.nameOf(k) : k; return lookUp(n) || x && { term: n, def: `${P.PLAIN[k] ? P.PLAIN[k] + ". " : ""}${x.say}`, lesson: TAUGHT[k] || "off-pass-concepts" }; };
function names(fresh) {
  const seen = new Map(); $$("[data-name]", page).forEach(e => {
    const g = named(e.dataset.name), t = e.closest("table") || page, L = seen.get(t) || seen.set(t, new Set()).get(t); e.removeAttribute("data-name"); if (!g || L.has(g.term) || !fresh && (!g.lesson || window.Page.knows(g.lesson))) return; L.add(g.term); e.replaceChildren(link(e.textContent, g, true));
  });
}
function explain() {
  if (!window.Page) return; const fresh = isNew(); names(fresh); const parts = $$(SAYS, page).filter(p => said.get(p) !== p.textContent), by = new Map(); if (!parts.length) return;
  parts.forEach(p => { said.set(p, p.textContent); if (p.closest(QUIET) || p.closest(".blocks") && !p.closest(".mount")) return; const g = p.closest(".feedback, .verdict, .w-cap, .ds-list, .sig, section") || p; by.set(g, [...(by.get(g) || []), p]); });
  by.forEach((list, g) => { const on = $$(".gl", g); softLinks(list, new Set(on.map(x => lookUp(x.textContent))), Math.max(0, (fresh ? 6 : 3) - on.length), fresh ? () => false : learned); });
}
new MutationObserver(explain).observe(page, { childList: true, subtree: true });
function mountBlocks(root, blocks, basics) {
  linkWords(root, blocks, basics);
  $$(".fieldspot", root).forEach(el => { const b = blocks[+el.dataset.b]; picture(el, b.t === "pair" ? b.fields[+el.dataset.k] : b.field); });
  // in the first courses every picture says who is who
  if (basics) $$("figure", root).forEach(f => { const pics = $$(".fieldspot svg.fd", f), who = pics.length ? window.Who.list(pics) : null, note = $(":scope > .note", f); if (who) f.insertBefore(who, note ? note.nextSibling : null); });
  $$(".mount", root).forEach(el => { const b = blocks[+el.dataset.b]; if (b.t === "widget") window.Widgets.mount(el, b.id, b); else if (b.t === "quiz") quiz(el, b); else spot(el, b); });
}

// a picture of the field; it can be run when a play is in it
function picture(el, f) { return window.Field.mount(el, f, { bare: !f.play || !!f.still, cls: f.view === "box" ? "small" : "" }); }
/* ---------- one question ---------- */
const quizArt = q => q.field ? '<div class="art"></div>' : q.sit ? score(q.sit) : "", drawArt = (el, q) => { const a = $(".art", el); if (a && q.field) picture(a, q.field); };
function quiz(el, q, opts) {
  opts = opts || {};
  el.classList.add("st-glass", "st-panel");
  const art = quizArt(q), text = `<p class="q">${md(q.q)}</p>`; el.innerHTML = `${opts.head || '<h2>Quick question</h2>'}<div class="qa-l">${art}${art ? "" : text}</div><div class="qa-r">${art ? text : ""}<div class="opts list">${q.options.map((o, i) => `<button type="button" class="st-btn glass" data-i="${i}"><span>${md(o)}</span></button>`).join("")}</div><div class="after" aria-live="polite"></div></div>`; drawArt(el, q); nameAnswers(el);
  $$("[data-i]", el).forEach(b => b.onclick = () => {
    const i = +b.dataset.i, ok = i === q.answer;
    $$("[data-i]", el).forEach(x => { x.disabled = true; x.classList.add(+x.dataset.i === q.answer ? "right" : x === b ? "wrong" : "rest"); });
    $(".after", el).innerHTML = `<div class="feedback"><p><b>${ok ? "Right." : "Not quite."}</b> ${md(q.why)}</p></div>${opts.next ? `<div class="st-actions"><button type="button" class="st-btn primary" data-next>${opts.nextLabel || "Next"}</button></div>` : ""}`;
    if (opts.done) opts.done(ok);
    if (opts.next) { const n = $("[data-next]", el); n.onclick = opts.next; n.focus({ preventScroll: true }); n.scrollIntoView({ block: "nearest" }); }
  });
}

/* ---------- a decision with graded answers ---------- */
const KIND = s => s.side === "def" ? "You call the defense" : s.side === "head" ? "You are the head coach" : "You call the offense";
function spot(el, s, opts) {
  opts = opts || {};
  el.classList.add("st-glass", "st-panel");
  el.innerHTML = `${opts.head || `<h2>Your decision <small>${KIND(s)}</small></h2>`}
    <div class="qa-l"><div class="spot-top"><h3>${esc(s.title)}</h3>${opts.head ? `<p class="seatline">${KIND(s)}</p>` : ""}</div>
    ${s.sit ? score({ ...s.sit, side: s.side === "def" ? "def" : s.sit.side }) : ""}${s.field ? '<div class="art"></div>' : ""}
    <p class="q story">${md(s.story)}</p></div>
    <div class="qa-r"><div class="opts list">${s.options.map((o, i) => `<button type="button" class="st-btn glass" data-i="${i}"><span>${esc(o.label)}</span></button>`).join("")}</div><div class="after" aria-live="polite"></div></div>`; drawArt(el, s); nameAnswers(el);
  $$("[data-i]", el).forEach(b => b.onclick = () => {
    const i = +b.dataset.i, g = s.options[i].grade, order = s.options.map((o, k) => k).sort((x, y) => (y === i) - (x === i));
    $$("[data-i]", el).forEach(x => { x.disabled = true; const gg = s.options[+x.dataset.i].grade; x.classList.add(gg === "best" ? "right" : x === b ? (gg === "ok" ? "fine" : "wrong") : "rest"); });
    $(".after", el).innerHTML = `<div class="feedback verdicts">${order.map(k => `<div class="${k === i ? "yours" : ""}">${gradePill(s.options[k].grade)}<p><b>${esc(s.options[k].label)}${k === i ? " (your choice)" : ""}.</b> ${md(s.options[k].why)}</p></div>`).join("")}</div>${opts.next ? `<div class="st-actions"><button type="button" class="st-btn primary" data-next>${opts.nextLabel || "Next"}</button></div>` : ""}`;
    window.Store.spot(s.id, g); if (g === "mistake") window.Store.missed("spot:" + s.id);
    if (opts.done) opts.done(g);
    if (opts.next) { const n = $("[data-next]", el); n.onclick = opts.next; n.focus({ preventScroll: true }); n.scrollIntoView({ block: "nearest" }); }
  });
}

/* ---------- end-of-lesson check ---------- */
function check(el, lesson, onDone) {
  const Q = lesson.check; let i = 0, right = 0; const marks = [], missed = [];
  const dots = () => `<span class="marks" aria-hidden="true">${Q.map((_, k) => `<i class="${k < marks.length ? (marks[k] ? "y" : "n") : k === i ? "on" : ""}"></i>`).join("")}</span>`;
  const show = () => quiz(el, Q[i], { head: `<h2>Lesson check <small>Question ${i + 1} of ${Q.length}</small></h2>${dots()}`, nextLabel: i + 1 < Q.length ? "Next question" : "See my result", done: ok => { marks.push(ok); if (ok) right++; else { missed.push(`Question ${i + 1}: ${Q[i].q}`); window.Store.missed(lesson.id + ":" + i); } const m = $(".marks", el); if (m) m.outerHTML = dots(); }, next: () => { i++; if (i < Q.length) { show(); const f = $("[data-i]", el); if (f) f.focus({ preventScroll: true }); } else onDone(Math.round(right / Q.length * 100), right, Q.length, missed); } });
  show();
}
// a word of the list as a button that explains it, or nothing when the list does not have it
const word = t => { const g = lookUp(t); return g ? link(g.term.replace(/\s*\(.*?\)/, ""), g) : null; };
window.Lesson = { word, block, mountBlocks, picture, quiz, spot, check, KIND };
})();
