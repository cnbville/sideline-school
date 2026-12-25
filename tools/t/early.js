// Nobody is asked about something before it was taught: questions and decisions with a football word that no lesson up to there has mentioned.
//   node early.js            a new one has to be explained first, or said in plain words. FINE holds the ones that stay
const fs = require("fs"), path = require("path"), dir = path.join(__dirname, "../../site/content"); global.window = global; global.School = {};
fs.readdirSync(dir).sort().filter(f => /^(\d\d-.*|glossary)\.js$/.test(f)).forEach(f => require(path.join(dir, f)));
const { courses, glossary } = global.School;
// plain English as often as football
const PLAIN = new Set("will sam mike score position action empty kill split toss pull go down drag power half drive flat contact run pass kick play snap field line back end center guard tackle safety".split(" "));
// wrong answers that nobody has to know, and words that the sentence around them explains
const FINE = { "zero-clock": ["trick play"], "off-formations": ["trips"], "off-zone-runs": ["quarterback sneak"], "def-fronts": ["prevent"], "def-two-high": ["zero blitz"], "def-disguise": ["hail mary"], "read-corners": ["fake punt"], "po-cb": ["free safety", "bail technique"], "sy-sweep": ["run to daylight"], "sy-short": ["yards after the catch"], "off-s2": ["zone coverage"], "off-s6": ["draw"], "cd-s8": ["goal-line stand"], "run-s1": ["pocket"] };
const terms = new Map(); glossary.forEach(g => { const t = g.term.toLowerCase().replace(/\s*\(.*?\)/, ""); [t, ...(g.also || []).map(a => a.toLowerCase())].forEach(k => terms.set(k, t)); });
const find = new RegExp("(^|[^\\w-])(" + [...terms.keys()].filter(k => !PLAIN.has(k)).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")(e?s)?(?![\\w-])", "gi");
const words = s => [...s.matchAll(find)].map(m => terms.get(m[2].toLowerCase())), SKIP = ["id", "field", "fields", "t", "art", "opts", "sit", "tool"];
const texts = x => typeof x === "string" ? [x] : Array.isArray(x) ? x.flatMap(texts) : x && typeof x === "object" ? Object.keys(x).filter(k => !SKIP.includes(k)).flatMap(k => texts(x[k])) : [];
const met = new Set(), meet = x => texts(x).forEach(t => words(t).forEach(w => met.add(w))), bad = []; let n = 0;
const ask = (id, text) => { n++; const w = [...new Set(words(text))].filter(w => !met.has(w) && !(FINE[id] || []).includes(w)); if (w.length) bad.push(`${id}: ${w.join(", ")} in "${text.slice(0, 140)}"`); };
courses.forEach(c => {
  c.lessons.forEach(l => { const quiz = l.blocks.filter(b => b.t === "quiz").concat(l.check); meet([l.title, l.blocks.filter(b => b.t !== "quiz" && b.t !== "spot")]); quiz.forEach(q => ask(l.id, [q.q, ...q.options].join(" | "))); meet(quiz); });
  (c.spots || []).forEach(s => ask(s.id, [s.title, s.story, ...s.options.map(o => o.label)].join(" | ")));
});
bad.forEach(b => console.log("BAD ", b)); console.log(`${n} questions and decisions, ${bad.length} ask too early`); process.exit(bad.length ? 1 : 0);
