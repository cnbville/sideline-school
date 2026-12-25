/* The drill "Know the words": a meaning from the word list and four words, which one is it? The same file is in the poker and the football school. */
(function () {
"use strict";
const { esc, md } = window.UI, D = window.Drills, POKER = !!window.Poker;
const cut = t => t.toLowerCase().split(/[\s/,.;:()-]+/).map(w => w.replace(/[^a-z0-9]/g, "").slice(0, 5)).filter(w => w.length > 3), COMMON = new Set(cut("with from that this have when then they them your than more less into only same very also after before other every which while there their where what each does most must between because without until"));
const names = (term, def) => { const d = cut(def); return cut(term).some(w => d.includes(w)); };
// how much two meanings have in common: 1 is the same words
const alike = (a, b) => { const A = new Set(cut(a).filter(w => !COMMON.has(w))), B = new Set(cut(b).filter(w => !COMMON.has(w))); let n = 0; A.forEach(w => { if (B.has(w)) n++; }); return n / Math.max(1, Math.min(A.size, B.size)); };
const start = t => t.toLowerCase().slice(0, 3);
// two words that could both be right, or where one gives the other away
const clash = (a, b) => start(a.term) === start(b.term) || cut(a.term).some(w => cut(b.term).includes(w)) || names(a.term, b.def) || names(b.term, a.def) || alike(a.def, b.def) >= .5;
// a meaning that names its own word is no question
const fair = g => !names(g.term, g.def);
// what somebody new meets first: the first words of the game, more after 8 lessons, and the whole list after 30
const EASY = POKER ? ["basics", "hands", "cards", "table talk", "betting"] : ["basics", "positions", "talk", "penalties", "clock", "offense", "defense"], FIRST = POKER ? ["basics", "hands", "cards"] : ["basics", "positions"], done = () => { const S = window.Store; return S && S.passed ? window.School.courses.flatMap(c => c.lessons).filter(l => S.passed(l.id)).length : 99; };
const asked = [];
function question(r) {
  const all = window.School.glossary, n = done(), G = n < 30 ? all.filter(x => (n < 8 ? FIRST : EASY).includes(x.tag)) : all, any = a => a[Math.floor(r() * a.length)], mix = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  // what was asked lately waits, but never more than half of the words there are: the short list of a beginner would run dry
  const good = G.filter(fair), late = asked.slice(-Math.min(60, good.length >> 1)), g = any(good.filter(x => !late.includes(x.term))); asked.push(g.term); if (asked.length > 60) asked.shift();
  const wrong = []; for (const x of mix(G.filter(x => x !== g && x.tag === g.tag))) if (wrong.length < 3 && !clash(x, g) && !wrong.some(w => start(w.term) === start(x.term))) wrong.push(x);
  const four = mix([g, ...wrong]);
  return { q: "Which word is this?", art: `<blockquote class="word-q">${md(g.def)}</blockquote>`, options: four.map(x => x.term), answer: four.indexOf(g), why: `This is **${g.term}**.`, after: `<dl class="word-more">${wrong.map(x => `<div><dt>${esc(x.term)}</dt><dd>${md(x.def)}</dd></div>`).join("")}</dl>` };
}
D.make.words = question;
D.LIST.push({ id: "words", title: "Know the words", sub: "One meaning, four words. Which one is it?", art: POKER ? ["Qc", "Jc"] : "stick", color: "#9d174d", n: 10, from: POKER ? "home-house-rules" : "watch-season" });
window.Vocab = { fair, clash };
})();
