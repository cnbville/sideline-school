/* Ask the coach: questions to Claude, who works with the school's own numbers, playbook, lessons and play-calling coach.
   Where Claude is not available (the Mac app, or signed out) the same tools answer the usual questions, and the lessons and the word list do the rest. */
(function () {
"use strict";
const { $, $$, esc, icon, say, clockText, spotText, downText, ORD } = window.UI, PL = window.Plays, FT = window.Fits, M = window.Model, G = window.Game, DR = window.Drives, Co = window.Coach, St = window.Store;
let sample = null, state = "wait", box = null, talk = [], about = null, ctrl = null, follow = true;
const ready = (async () => { try { sample = window.claude && window.claude.use ? await window.claude.use("sample") : null; } catch (e) { sample = null; } state = sample ? "on" : "off"; if (box) frame(); return sample; })();
const pct = x => Math.round(x * 100) + "%", pct1 = x => (x * 100).toFixed(1) + "%", pts = x => `${x >= 0 ? "+" : "-"}${Math.abs(x).toFixed(1)} points`;

/* ---------- the school as an index ---------- */
const STOP = new Set("the and for you your are what when how why who does did with that this from can could should would have has had not but its it's was were will than then them they there about into out over use mean means football team teams play plays explain tell give more offense defense good best call is it do be to of in on at an as by if or so no we my me he us am up any all some there their many much often happens happen work works really".split(" "));
let shelf = null;
const plainText = x => typeof x === "string" ? x : Array.isArray(x) ? x.map(plainText).join(" ") : x && typeof x === "object" ? Object.entries(x).filter(([k]) => !["t", "id", "w", "g", "grade", "tag", "spec", "field", "sit", "params"].includes(k)).map(([, v]) => plainText(v)).join(" ") : "";
const words = t => (t.toLowerCase().match(/[a-z0-9][a-z0-9'-]*/g) || []).filter(w => w.length > 1 && !STOP.has(w)), stem = w => w.replace(/(ing|ed|es|s)$/, "") || w;
function index() { return shelf || (shelf = window.School.courses.flatMap(c => c.lessons.map(l => ({ id: l.id, title: l.title, course: c.title, sum: l.summary || "", parts: [plainText(l.goals), ...l.blocks.map(plainText)].map(t => t.replace(/\*\*/g, "")).filter(t => t.length > 30) })))); }
function search(q, n) {
  const asked = [...new Set(words(q))], w = [...new Set(asked.map(stem))]; if (!w.length) return { lessons: [], terms: [] }; const safe = x => x.replace(/[^a-z0-9]/g, "\\$&"), like = new Map(w.map(x => [x, [new RegExp("(^|[^a-z0-9])" + safe(x), "i"), new RegExp("(^|[^a-z0-9])(" + asked.filter(a => stem(a) === x).map(safe).join("|") + ")(s|es)?($|[^a-z0-9])", "i")]])), has = (t, x) => like.get(x)[1].test(t) ? 1 : like.get(x)[0].test(t) ? .55 : 0; // the word itself counts more than one that only begins like it
  const lessons = index().map(l => { let s = 0, top = 0, best = ""; w.forEach(x => { s += 7 * has(l.title, x) + 3 * has(l.sum, x); }); l.parts.forEach(t => { const k = w.reduce((a, x) => a + has(t, x), 0); if (k > top || k === top && k && t.length < best.length && t.length > 120) { top = k; best = t; } if (k) s += Math.min(1, .35 * k); }); return { id: l.id, title: l.title, course: l.course, summary: l.sum, text: best, s: s + top * 2.5 }; }).filter(l => l.s > 3).sort((a, b) => b.s - a.s).slice(0, n || 4);
  const low = q.toLowerCase(), terms = window.School.glossary.map(g => { const s = [g.term.toLowerCase().replace(/\s*\(.*?\)/g, "").trim(), ...(g.also || [])].map(t => { const k = words(t).map(stem); return norm(low).includes(norm(t).trimEnd()) ? 10 + t.length : k.length && k.every(x => w.includes(x)) ? 6 : 0; }); return { ...g, s: Math.max(...s) }; }).filter(g => g.s).sort((a, b) => b.s - a.s).slice(0, 3);
  return { lessons, terms };
}

/* ---------- names of plays, coverages and formations as people say them ---------- */
const SAY = {
  iz: "inside zone|zone run|inside run", oz: "outside zone|wide zone|stretch", duo: "duo", power: "power o|power", counter: "counter trey|gt counter|counter", draw: "draw", toss: "toss|pitch|sweep", jet: "jet sweep|fly sweep|end around|jet", read: "zone read|read option|option run", sneak: "quarterback sneak|qb sneak|tush push|sneak", trap: "trap", kneel: "kneel down|take a knee|kneel|victory formation",
  slants: "slant flat|slants|slant", stick: "stick", hitches: "all hitches|hitches|hitch", outs: "quick outs|quick out|outs", snag: "snag", fade: "fade", curlflat: "curl flat|curls|curl", mesh: "mesh", smash: "smash", flood: "flood|sail", levels: "levels", dagger: "dagger", ycross: "y cross", mills: "mills", verts: "four verticals|4 verticals|four verts|4 verts|verticals|verts", texas: "texas|angle route", hail: "hail mary", boot: "bootleg|naked boot|rollout|boot", yankee: "play action shot|deep shot|yankee|play action", leak: "leak", papop: "goal line pass|pop pass", glance: "run pass option|rpo|glance", slip: "running back screen|back screen|screen pass|screen", bubble: "bubble screen|wide receiver screen|bubble",
  c3: "cover 3|cover three|cov 3|three deep", c1: "cover 1|cover one|man free|man to man|man coverage", c2: "cover 2|cover two", t2: "tampa 2|tampa two|tampa", c4: "quarters|cover 4|cover four", c6: "cover 6|cover six", m2: "2 man|two man|cover 2 man", blitz1: "man blitz|blitz", c0: "zero blitz|cover 0|cover zero|zero coverage", fire: "fire zone|zone blitz", sim: "simulated pressure|sim pressure|creeper", load: "loaded box|stacked box|eight in the box|eight man box|8 man box", drop8: "drop eight|drop 8", goal: "goal line front|goal line defense", prevent: "prevent",
  fg: "field goal|kick a field goal|kick", punt: "punt"
};
const norm = t => ` ${String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `, NAMES = Object.entries(SAY).flatMap(([id, v]) => [...v.split("|"), norm((PL.play(id) || PL.DEF[id] || {}).name || "").trim()].filter(Boolean).map(n => [n, id])).sort((a, b) => b[0].length - a[0].length);
const isDef = id => !!PL.DEF[id], sideOf = id => isDef(id) ? "defense" : PL.play(id) ? "offense" : "kick";
// every play and coverage in a text, longest names first, each word used once
function named(text) { let t = norm(text); const out = []; NAMES.forEach(([n, id]) => { const k = ` ${n} `; let i = t.indexOf(k); if (i < 0) i = t.indexOf(` ${n}s `); if (i < 0 || out.some(x => x.id === id)) return; out.push({ id, i }); t = t.slice(0, i + 1) + t.slice(i + 1, i + 1 + n.length).replace(/[a-z0-9]/g, "#") + t.slice(i + 1 + n.length); }); return out.sort((a, b) => a.i - b.i).map(x => x.id); }
const listOf = side => (side === "defense" ? Object.keys(PL.DEF) : [...Object.keys(PL.RUN), ...Object.keys(PL.PASS)]).map(Co.nameOf).join(", ");
function one(text, side) { const id = named(text).find(x => !side || sideOf(x) === side || side === "offense" && sideOf(x) === "kick"); if (!id) throw new Error(`"${text}" is not in the playbook. ${side === "defense" ? "Defenses" : side === "offense" ? "Plays" : "Plays and defenses"}: ${side ? listOf(side) : listOf("offense") + ", " + listOf("defense")}`); return id; }
const formOf = t => { if (!t) return ""; const n = norm(t), hit = Object.entries(PL.FORMS).filter(([k, f]) => n.includes(norm(f.name)) || n.trim() === k || norm(f.name).includes(n)); return hit.length ? hit[0][0] : ""; };

/* ---------- a situation from words ---------- */
const whole = (x, lo, hi, d) => { const n = Math.round(+x); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
// "own 35", "their 40", "midfield": yards to the end zone the offense attacks
function yards(t) { const s = String(t == null ? "" : t).toLowerCase(), n = +(s.match(/\d+/) || [0])[0]; if (/mid|fifty/.test(s) || n === 50) return 50; if (!n || n > 99) return null; if (/own|their own|my|our/.test(s)) return 100 - Math.min(99, n); if (/their|opp|enemy|the other|yards? (to|from)/.test(s)) return n; return n > 50 ? 100 - (n - 50) : n; }
const seconds = t => { const m = String(t == null ? "" : t).match(/(\d+)\s*:\s*(\d\d)/); if (m) return +m[1] * 60 + +m[2]; const n = parseFloat(t); return Number.isFinite(n) ? Math.round(n < 16 ? n * 60 : n) : null; };
function situation(i) {
  const yl = yards(i.ball_on), def = /^d/i.test(i.side || ""); if (yl == null) throw new Error('ball_on is needed, such as "own 35", "their 40" or "midfield", seen from the team with the ball'); const q = whole(i.quarter, 1, 5, 1), cl = seconds(i.clock), down = whole(i.down, 1, 4, 1), dist = Math.min(yl, whole(i.distance, 1, 40, Math.min(10, yl)));
  return G.create({ q, clock: Math.max(1, Math.min(q === 5 ? 600 : 900, cl == null ? 600 : cl)), score: [whole(i.my_score, 0, 99, 0), whole(i.their_score, 0, 99, 0)], poss: def ? 1 : 0, yl, down, dist, to: [whole(i.my_timeouts, 0, 3, 3), whole(i.their_timeouts, 0, 3, 3)], run: !!i.clock_running });
}
const inWords = s => `${ORD[s.q] || "Overtime"}${s.q < 5 ? " quarter" : ""}, ${clockText(s.clock)} left, ${s.score[0]} to ${s.score[1]}, ${downText(s)} with ${s.yl} yards to the end zone`;
const worth = (v, win) => win ? pct1(v) + " to win" : pts(v);
function decide(i) {
  const s = situation(i), own = s.poss === 0, S = G.sit(s), out = { situation: inWords(s) + (own ? ", your ball" : ", their ball"), win_chance_now: pct(own ? M.wp(S) : 1 - M.wp(S)) };
  if (own) {
    const d = i.against ? one(i.against, "defense") : "", bel = d ? { [d]: 1 } : G.defenseMix(S, "balanced"), R = G.rankOff(s, bel); out.counted_in = R.win ? "chance to win" : "expected points"; if (G.canKneel(s)) out.kneel = "The defense cannot stop the clock often enough. Three kneel-downs end the game.";
    out.best_calls = Co.advice(s, bel).map(a => ({ call: Co.nameOf(a.id), value: worth((R.list.find(x => x.id === a.id) || R.list[0]).v, R.win), makes_the_yards: PL.play(a.id) ? pct(G.odds(s, a.id, bel).conv) : undefined, why: a.why }));
    if (s.down === 4) { const f = window.Game.fourth(s.yl, s.dist, { q: s.q, clock: s.clock, score: s.score }), k = Math.max(f.fg == null ? -99 : f.fg, f.punt == null ? -99 : f.punt); out.fourth_down = { go: worth(f.go, f.win), works: pct(f.conv), field_goal: f.fg == null ? "out of range" : `${worth(f.fg, f.win)}, ${M.fgDist(s.yl)} yards, good ${pct(M.fgProb(s.yl))}`, punt: f.punt == null ? "too close to punt" : worth(f.punt, f.win), going_pays_above: pct(Math.max(0, Math.min(1, (k - f.no) / Math.max(.01, f.yes - f.no)))) }; }
    if (i.call) { const id = one(i.call, "offense"), c = id === "fg" || id === "punt" ? Co.kick({ s, id, bel }) : Co.offense({ s, id, bel, call: d || undefined }); out.your_call = { call: Co.nameOf(id), grade: c.grade, costs: c.grade === "best" ? undefined : c.cost, notes: c.lines.join(" ") }; }
  } else {
    const form = formOf(i.formation), all = G.offenseMix(S, "balanced"), mix = form ? G.formBelief(all, form) : all; let p = 0; for (const k in mix) if (PL.isPass(k)) p += mix[k]; out.they_pass = pct(p);
    out.best_calls = Co.adviceDef(s, mix, form || undefined).map(a => ({ call: Co.nameOf(a.id), gives_up_the_yards: pct(G.oddsDef(s, a.id, mix, form || undefined).conv), why: a.why }));
    if (i.call) { const id = one(i.call, "defense"), c = Co.defense({ s, call: id, mix, form: form || undefined }); out.your_call = { call: Co.nameOf(id), grade: c.grade, costs: c.grade === "best" ? undefined : c.cost, notes: c.lines.join(" ") }; }
  } return out;
}
function numbers(i) {
  const s = situation(i), S = G.sit(s), own = s.poss === 0, w = M.wp(S), out = { situation: inWords(s) + (own ? ", your ball" : ", their ball"), your_win_chance: pct(own ? w : 1 - w), expected_points_for_the_offense: M.ep(s.yl, s.down, s.dist, S.hs).toFixed(1), nfl_teams_pass_here: pct(M.passRate(S)) };
  if (M.fgDist(s.yl) <= 68) out.field_goal = `${M.fgDist(s.yl)} yards, good about ${pct(M.fgProb(s.yl))}`; if (own && s.q >= 4 && s.score[0] > s.score[1]) out.can_kneel_it_out = G.canKneel(s) ? "yes" : "no"; return out;
}
const best = (list, f, n) => list.map(id => [id, f(id)]).sort((a, b) => b[1] - a[1]).slice(0, n), OFF = () => [...Object.keys(PL.RUN), ...Object.keys(PL.PASS)].filter(k => !["kneel", "hail", "sneak"].includes(k)), DEFS = () => Object.keys(PL.DEF).filter(k => !["goal", "prevent"].includes(k));
// what a play or a coverage is, what it is good against, and what hurts it
function playbook(i) {
  const ids = named(i.name); if (!ids.length) throw new Error(`"${i.name}" is not in the playbook. Plays: ${listOf("offense")}. Defenses: ${listOf("defense")}`); const id = ids.find(x => sideOf(x) !== "kick") || ids[0], other = i.against ? named(i.against).find(x => isDef(x) !== isDef(id)) : ids.find(x => sideOf(x) !== "kick" && isDef(x) !== isDef(id)); if (sideOf(id) === "kick") return { name: Co.nameOf(id) };
  if (other) { const o = isDef(id) ? other : id, d = isDef(id) ? id : other, s = situation({ ball_on: "own 40", down: 1, distance: 10, ...(i.down ? { down: i.down, distance: i.distance, ball_on: i.ball_on || "own 40" } : {}) }), a = G.odds(s, o, { [d]: 1 }), f = FT.fit(o, d); return { play: Co.nameOf(o), defense: Co.nameOf(d), verdict: f >= 2 ? "very good for the offense" : f === 1 ? "good for the offense" : f === 0 ? "even" : f === -1 ? "good for the defense" : "very good for the defense", why: FT.why(o, d) || undefined, average_yards: a.mean.toFixed(1), makes_the_yards: `${pct(a.conv)} on ${downText(s)}` }; }
  if (isDef(id)) { const D = PL.DEF[id]; return { name: D.name, what: D.say, kind: D.kind, rushers: D.rush, safeties_deep: D.high, men_in_the_box: D.box, beaten_by: best(OFF(), o => FT.fit(o, id), 5).filter(x => x[1] > 0).map(x => ({ play: Co.nameOf(x[0]), why: FT.why(x[0], id) })), strong_against: best(OFF(), o => -FT.fit(o, id), 4).filter(x => x[1] > 0).map(x => ({ play: Co.nameOf(x[0]), why: FT.why(x[0], id) })) }; }
  const P = PL.play(id), F = PL.FORMS[P.form]; return { name: P.name, what: P.say, formation: F && F.name, quarterback_looks_at: P.look && P.look.length ? P.look.map(x => PL.ROLE[x] || x).join(", then ") : undefined, good_against: best(DEFS(), d => FT.fit(id, d), 4).filter(x => x[1] > 0).map(x => ({ defense: Co.nameOf(x[0]), why: FT.why(id, x[0]) })), bad_against: best(DEFS(), d => -FT.fit(id, d), 3).filter(x => x[1] > 0).map(x => ({ defense: Co.nameOf(x[0]), why: FT.why(id, x[0]) })) };
}
function twoPoints(i) { const d = whole(i.lead_after_touchdown, -40, 40, 0), t = whole(i.minutes_left, 0, 60, 6) * 60, r = DR.tries(d, Math.max(20, t)); return { kick: pct1(r.kick) + " to win", two_points: pct1(r.two) + " to win", better: Math.abs(r.two - r.kick) < .003 ? "no real difference" : r.two > r.kick ? "two points" : "the kick", kick_is_good: pct(M.XP), two_point_try_works: pct(M.TWO) }; }

/* ---------- the tools Claude can call ---------- */
const text = d => ({ type: "string", description: d }), num = d => ({ type: "number", description: d }), yes = d => ({ type: "boolean", description: d }), form = (props, need) => ({ type: "object", properties: props, required: need });
const SIT = { side: { type: "string", enum: ["offense", "defense"], description: "What the student calls. Usually offense" }, quarter: num("1 to 4, or 5 for overtime. 1 if not said"), clock: text('Time left in the quarter, such as "2:15"'), my_score: num("Points of the student's team"), their_score: num("Points of the other team"), down: num("1 to 4"), distance: num("Yards to go for a first down"), ball_on: text('Where the ball is, seen from the team that has it: "own 35", "their 40" or "midfield"'), my_timeouts: num("Timeouts the student has left"), their_timeouts: num("Timeouts the other team has left"), clock_running: yes("Is the clock running before this snap?") };
const TOOLS = [
  { name: "call", description: "What the school's coach would call in a concrete situation, on offense or defense, with the value of the options, and on fourth down the numbers for going, kicking and punting. It also grades a call that somebody made. Use it whenever somebody asks what to call, whether to go for it, or whether a decision was right.", inputSchema: form({ ...SIT, call: text("A play or defense to grade, by name"), against: text("Only if known: the defense they face, such as Cover 3"), formation: text("Only on defense and if known: the formation of the offense, such as Shotgun trips or I formation") }, ["down", "distance", "ball_on"]), execute: decide },
  { name: "numbers", description: "The numbers of a situation: win chance, expected points, how often NFL teams pass, the field goal chance, and whether a leader can kneel the clock out.", inputSchema: form(SIT, ["down", "distance", "ball_on"]), execute: numbers },
  { name: "playbook", description: "What a play or a coverage is, what beats it and what it is good against, with reasons. With a play and a defense together: how the play does against it.", inputSchema: form({ name: text("A play or a defense, such as Mesh, Outside zone, Cover 2 or Zero blitz"), against: text("The other side, if the question is about both"), down: num("Only if a down is given"), distance: num("Yards to go"), ball_on: text("Such as own 35") }, ["name"]), execute: playbook },
  { name: "two_points", description: "One point or two after a touchdown: the chance to win for both choices.", inputSchema: form({ lead_after_touchdown: num("The lead right after the touchdown, before the try. Negative when behind"), minutes_left: num("Minutes left in the game") }, ["lead_after_touchdown", "minutes_left"]), execute: twoPoints },
  { name: "search_school", description: "Finds lessons and word explanations of the school on a subject. Returns lesson ids for links.", inputSchema: form({ query: text("A few key words, such as 'beat cover 2' or 'intentional grounding'") }, ["query"]), execute: i => { const r = search(String(i.query), 4); return { lessons: r.lessons.map(l => ({ id: l.id, title: l.title, course: l.course, text: l.text.slice(0, 420) })), words: r.terms.map(g => ({ term: g.term, meaning: g.def })) }; } }
];

const RULES = `You are the coach of Sideline School, a private online school for American football, made for a group of friends. Many of them had never watched a game before. The running joke is that they finish by getting hired as a coordinator. You answer questions about NFL football: rules, tactics, play calling, numbers and watching games.

How you answer:
- Start with the answer, then the reason. Two to five short sentences unless they ask for more. Write the way a good coach talks to somebody next to them: plain, warm, concrete, sometimes funny. No headings, no lists, no Markdown, no emojis.
- Explain a football word the first time you use it if a beginner may not know it.
- Never make up numbers. For win chances, expected points, conversion rates, field goals and what to call, use the tools and their figures. If a tool fails, say that you are estimating.
- When somebody asks what to call, or whether a decision was right, use the tool "call" first. It is the school's own coach. Explain its advice in your own words. If you see it differently, say both views.
- For a question about a play, a coverage, or what beats what, use the tool "playbook".
- When a lesson covers the question, find it with search_school and end the answer with its id in double square brackets, such as [[read-beaters]]. Two at most. The page turns them into links. Never invent an id.
- If something about the situation is missing, take the usual case and say so instead of asking back: a close game in the second quarter, midfield, all timeouts.
- Answer in the language of the question. Keep the English names of plays and coverages.
- The school knows the rules of the 2026 season. You have no live scores, injuries, trades or standings. Say so when somebody asks for them.
- No tips for bets. If somebody writes about losing money they need, or not being able to stop betting, be kind and direct, and tell them that free and confidential help exists where they live. If somebody got hit on the head or is hurt, tell them to stop playing and see a doctor.

What the lessons teach. Stay with it:
- Every play needs 40% of the yards on first down, 60% on second, and all of them on third and fourth. That is success.
- Passing gains more than running on average. Running keeps the defense honest, is better with 1 or 2 yards to go, and burns the clock with a lead. Play action works even without a good running game.
- Read the defense from deep to short: safeties first, then the box, then the corners, then motion. One safety deep usually means Cover 1 or Cover 3, two mean Cover 2, Quarters or 2-Man, none means a blitz.
- Quarterbacks read one defender who cannot be right, and throw where he is not.
- Four verticals and corner-flat combinations hurt zones, crossing routes and picks hurt man to man, quick throws and screens hurt the blitz.
- Fourth and 1: go almost everywhere. Around midfield: go with 5 or fewer. Between their 35 and their 10: kick, unless it is 1 yard.
- On defense: win first down, blitz on 3rd and 3 to 6 rather than on very long downs, and in the red zone a field goal is a win.
- A timeout is worth about 40 seconds. Use them first on defense, when a leader burns the clock.
- Two-point tries: go for two when behind by 8, 5, 4 or 2 right after a touchdown late in the game, and when ahead by 1 or 5.`;

/* ---------- what the question is about ---------- */
// the page the student is on, unless a button said something more exact
function here() {
  const h = location.hash.slice(1), pg = window.Page, m = h.match(/^lesson-(.+)$/); if (m && pg.byId[m[1]]) { const l = pg.byId[m[1]], x = index().find(y => y.id === l.id); return { kind: "lesson", name: `Lesson: ${l.title}`, text: `The student is reading the lesson "${l.title}" (id ${l.id}). Its text:\n${x.parts.join("\n").slice(0, 5200)}`, ask: ["Explain this in other words", "Give me one more example", "Ask me a question about this lesson"] }; }
  if (/^call-/.test(h)) { if (Ask.item && Ask.item.kind === "session") return Ask.item; const X = window.Games.live && window.Games.X; if (X) return { kind: "game", name: window.Games.GAMES[X.kind].title, now: () => window.Games.story(), ask: X.ph === "call" || X.ph === "line" ? ["What should I think about here?", "What will they expect?"] : ["Was there a better call?", "What did the defense do there?"] }; }
  if (/^(snap|watch|live|designer|sheet|gamelog|game-|interview|season)/.test(h) && Ask.item) return Ask.item; return null;
}
function progress() { const s = St.s, pg = window.Page, done = pg.LESSONS.filter(l => pg.knows(l.id)).length, next = pg.nextStep(), rows = window.Games ? window.Games.topicRows(s.calls.topics).filter(r => r.n >= 5) : []; return `About the student: ${done} of ${pg.LESSONS.length} lessons passed${next && next.l ? `, next lesson "${next.l.title}" (${next.l.id})` : ""}. ${s.calls.snaps} snaps called in the games${rows.length ? `; weakest subjects there: ${rows.slice(0, 2).map(r => `${r.name} ${pct(r.share)}`).join(", ")}` : ""}.`; }
const GENERAL = ["What beats Cover 3?", "When should a team go for it on fourth down?", "How do I spot a blitz before the snap?", "What should I learn next?"], EASY = ["What beats Cover 3?", "4th & 2 at their 40?", "Down 8 after a touchdown: one or two?"];

/* ---------- without Claude: the usual questions, answered by the same tools ---------- */
const DN = { first: 1, "1st": 1, second: 2, "2nd": 2, third: 3, "3rd": 3, fourth: 4, "4th": 4 }, SMALL = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, inches: 1, short: 2, long: 9 };
function quick(q) {
  const t = " " + q.toLowerCase().replace(/[–—]/g, "-") + " ", out = [], dn = t.match(/\b(first|second|third|fourth|1st|2nd|3rd|4th)\s*(?:and|&|-)\s*(\d+|goal|inches|short|long|one|two|three|four|five|six|seven|eight|nine|ten)\b/), sp = t.match(/\b(?:(?:my|our|their|your|his) )?own\s+(?:goal|\d{1,2})\b|\b(?:their|opponent'?s?|opp|the)\s+\d{1,2}\b|\bmidfield\b|\b(?:my|our)\s+\d{1,2}\b/), lead = t.match(/\b(down|up|behind|trailing|trail|ahead|leading|lead)(?: by)? (\d{1,2})\b/), tm = t.match(/(\d{1,2}):(\d\d)/), mn = t.match(/(\d{1,2}) min/), L = lead ? (/down|behind|trail/.test(lead[1]) ? -1 : 1) * +lead[2] : null, ids = named(q), left = tm ? +tm[1] * 60 + +tm[2] : mn ? +mn[1] * 60 : null;
  if (/two.?point|2.?point|for two|for 2|one or two|1 or 2|extra point/.test(t) && L != null) { const r = twoPoints({ lead_after_touchdown: L, minutes_left: left ? Math.max(1, left / 60) : 6 }); out.push(`**${r.better === "two points" ? "Go for two." : r.better === "the kick" ? "Kick." : "It makes no real difference."}** ${L < 0 ? `Behind by ${-L}` : L ? `Ahead by ${L}` : "Level"} after the touchdown with ${left ? Math.max(1, Math.round(left / 60)) : 6} minutes left, the kick wins ${r.kick.replace(" to win", "")} of the time and two points ${r.two_points.replace(" to win", "")}.`); out.lesson = "num-two-point"; return out; }
  if (dn) {
    const yl = sp ? yards(sp[0].replace(/^ ?the /, "their ")) || 50 : dn[2] === "goal" ? 5 : 50, dist = dn[2] === "goal" ? yl : Math.min(yl, SMALL[dn[2]] || +dn[2] || 10), down = DN[dn[1]], base = { side: "offense", quarter: left != null || L != null ? 4 : 2, clock: left != null ? clockText(left) : "8:00", my_score: L > 0 ? 20 + L : 20, their_score: L < 0 ? 20 - L : 20, down, distance: dist, ball_on: yl >= 50 ? `own ${100 - yl}` : `their ${yl}` }, d = ids.find(isDef), r = decide({ ...base, against: d ? Co.nameOf(d) : "" }), where = `${ORD[down]} & ${dist >= yl ? "goal" : dist} ${yl === 50 ? "at midfield" : `on ${spotText(yl).replace("your own", "your own")}`}${L != null ? L < 0 ? `, down ${-L}` : L ? `, up ${L}` : "" : ""}${left != null ? `, ${clockText(left)} left` : ""}`;
    if (r.fourth_down) { const f = r.fourth_down; out.push(`**${where}.** Going for it is worth ${f.go} and works ${f.works} of the time. The field goal: ${f.field_goal}. The punt: ${f.punt}. Going pays when it works more than ${f.going_pays_above} of the time.`); }
    out.push(`${r.fourth_down ? "The coach's list" : `**${where}.** The coach's list`}${d ? ` against ${Co.nameOf(d)}` : ""}: ${r.best_calls.map(c => `${c.call}${c.makes_the_yards ? ` (makes it ${c.makes_the_yards})` : ""}`).join(", ")}. ${r.best_calls[0].why}`); out.lesson = left != null && left <= 120 && L != null && L < 0 ? "sit-two-minute" : down === 4 ? "num-fourth-down" : yl <= 20 ? "sit-red-zone" : yl >= 96 ? "sit-backed-up" : down === 3 ? dist <= 3 ? "sit-third-short" : "sit-third-long" : down === 2 ? "sit-second-down" : "sit-first-down"; return out;
  }
  const real = /\b(spot|see|recogni[sz]e|tell|know|notice|pick up|before the snap|referee|signal|flag|penalt|rules?)\b/.test(t) && !/\b(beat|beats|against|vs|versus|stop|stops)\b/.test(t) ? [] : ids.filter(x => sideOf(x) !== "kick"); if (real.length > 1 && real.some(isDef) && real.some(x => !isDef(x))) { const r = playbook({ name: q }); out.push(`**${r.play} against ${r.defense}** is ${r.verdict}.${r.why ? " " + r.why : ""} It gains ${r.average_yards} yards on average.`); out.lesson = "read-beaters"; return out; }
  if (real.length) { const r = playbook({ name: Co.nameOf(real[0]) }), L1 = r.beaten_by || r.good_against, L2 = r.strong_against || r.bad_against; out.push(`**${r.name}.** ${r.what}`); if (L1 && L1.length) out.push(`${r.beaten_by ? "What beats it" : "Good against"}: ${L1.slice(0, 3).map(x => `**${x.play || x.defense}**. ${x.why}`).join(" ")}`); if (L2 && L2.length) out.push(`${r.beaten_by ? "What it stops" : "Hard against"}: ${L2.slice(0, 2).map(x => `**${x.play || x.defense}**. ${x.why}`).join(" ")}`); const P = PL.play(real[0]); out.lesson = r.beaten_by ? "read-beaters" : ["pa", "screen", "rpo"].includes(P.type) ? "off-fakes" : PL.isPass(real[0]) ? "off-pass-concepts" : ["iz", "oz", "read", "duo"].includes(real[0]) ? "off-zone-runs" : "off-gap-runs"; }
  return out;
}

/* ---------- the window ---------- */
function open(ctx, first) {
  if (window.Watch) window.Watch.hold(); if (window.Listen) window.Listen.hold();
  about = ctx || here(); if (!box) build(); const key = about ? about.name : ""; if (box.key !== key && talk.length) talk.push({ role: "mark", text: key || "Back to general questions" }); box.key = key; frame(); if (!box.open) box.showModal(); if (first && state !== "off") send(first); else $("#ask-in", box).focus({ preventScroll: true });
}
function build() {
  box = document.createElement("dialog"); box.className = "ask"; box.setAttribute("aria-labelledby", "ask-t");
  box.innerHTML = `<div class="ask-in"><header><h2 id="ask-t">Ask the coach</h2><button type="button" class="st-icon-btn sm" data-x aria-label="Close">${icon("x")}</button></header><div class="ask-about"></div><div class="ask-log" tabindex="0" aria-label="Conversation"></div><div class="ask-foot"><div class="st-chips wrap"></div><form><textarea id="ask-in" rows="1" maxlength="1200" aria-label="Your question" placeholder="Ask anything about football"></textarea><button type="submit" class="st-icon-btn send" aria-label="Send">${icon("send")}</button></form><p class="note"></p></div></div>`;
  document.body.append(box); $("[data-x]", box).onclick = () => box.close(); box.addEventListener("click", e => { if (e.target === box) box.close(); }); box.addEventListener("close", () => { if (ctrl) ctrl.abort(); });
  const t = $("#ask-in", box), fit = () => { t.style.height = "auto"; t.style.height = Math.min(140, t.scrollHeight) + "px"; }; t.oninput = fit; t.onkeydown = e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); $("form", box).requestSubmit(); } }; $("form", box).onsubmit = e => { e.preventDefault(); if (ctrl) return ctrl.abort(); const v = t.value.trim(); if (v) { t.value = ""; fit(); send(v); } };
  const log = $(".ask-log", box); log.addEventListener("scroll", () => { follow = log.scrollHeight - log.scrollTop - log.clientHeight < 60; }, { passive: true });
}
function frame() {
  if (!box) return; const off = state === "off", chips = $(".st-chips", box), list = off ? talk.length ? [] : EASY : talk.some(t => t.role === "user" && t.about === (about ? about.name : "")) ? [] : about && about.ask || GENERAL;
  $(".ask-about", box).innerHTML = about && !off ? `<span class="st-pill">About</span><b></b>` : ""; if (about && !off) $(".ask-about b", box).textContent = about.name;
  chips.innerHTML = ""; list.forEach(q => { const b = document.createElement("button"); b.type = "button"; b.textContent = q; b.onclick = () => send(q); chips.append(b); }); chips.hidden = !list.length;
  $(".note", box).textContent = off ? "In the online school, Claude answers your questions. Here the coach answers from the playbook, the numbers and the lessons." : "Claude answers, and can be wrong. Numbers come from the school's own models."; paint();
}
const lessonLink = id => { const l = window.Page.byId[id]; if (!l) return null; const a = document.createElement("a"); a.className = "ask-lesson"; a.href = "#lesson-" + id; a.innerHTML = `<small>Lesson</small><b></b>${icon("right")}`; $("b", a).textContent = l.title; a.onclick = () => box.close(); return a; };
// text only: paragraphs, and links to lessons that exist
function write(el, t, done) {
  el.textContent = ""; const ids = [...new Set([...t.matchAll(/\[\[([a-z0-9-]+)\]\]/g)].map(m => m[1]))]; t = t.replace(/\s*\[\[[^\]]*\]\]/g, "").replace(done ? /$^/ : /\s*\[\[?[^\]]*$/, "").replace(/\*\*|__|^#+ /gm, "");
  t.split(/\n+/).map(x => x.trim()).filter(Boolean).forEach(line => { const p = document.createElement("p"); p.textContent = line; el.append(p); }); if (done) ids.map(lessonLink).filter(Boolean).slice(0, 3).forEach(a => el.append(a));
}
function paint() {
  const log = $(".ask-log", box); if (!talk.length) { log.innerHTML = `<div class="ask-hello"><span class="st-outline" aria-hidden="true">?</span><p>${state === "off" ? "Ask about a play, a coverage or a situation such as 3rd & 7 on their 30. Or type a word to find the lesson on it." : about ? "Ask about this, or anything else you wonder about." : "Ask about a rule, a play, a word, or the call you argued about on Sunday."}</p></div>`; return; }
  log.innerHTML = ""; talk.forEach(m => { const d = document.createElement("div"); d.className = "msg " + m.role + (m.bad ? " bad" : ""); if (m.role === "mark") d.textContent = m.text; else if (m.role === "user") d.textContent = m.text; else if (m.found) d.append(m.found()); else if (!m.text) { d.innerHTML = `<p class="think"><i></i><i></i><i></i><span></span></p>`; $("span", d).textContent = m.doing || "Thinking"; } else write(d, m.text, m.done); if (m.end) { const n = document.createElement("p"); n.className = "note"; n.textContent = m.end; d.append(n); } log.append(d); }); if (follow) log.scrollTop = log.scrollHeight;
}
const WHY = { usage: "Your own Claude usage is used up for now. Ask again once it is renewed. The lessons, the drills and the games need no Claude.", rate_limited: "Too many questions at once. Wait a minute, then ask again.", session_expired: "You are signed out. Reload the page and sign in to go on.", refused: "The coach cannot answer that one. Try asking in another way.", empty_completion: "No answer came back. Try asking in another way.", overloaded: "The coach is busy right now. Try again in a minute." }, GONE = /^(not_granted|sampling_disabled|not_declared|capability_)/, DOING = { call: "Drawing it up", numbers: "Running the numbers", playbook: "Opening the playbook", two_points: "Doing the math", search_school: "Looking through the lessons" };
// what the school has on the subject by itself
function lookUp(q, note) {
  let direct = []; try { direct = quick(q); } catch (e) {} const r = search(q, direct.length ? 2 : 4), md = window.UI.md;
  return { role: "assistant", done: true, found() { const f = document.createDocumentFragment(), add = h => { const p = document.createElement("p"); p.innerHTML = h; f.append(p); }; if (note) add(esc(note)); direct.forEach(x => add(md(x))); if (!direct.length) { if (!note) add(r.lessons.length || r.terms.length ? "This is what the school has on it:" : "Nothing found. Try another word, such as blitz, fumble or Cover 2."); r.terms.forEach(g => add(`<b>${esc(g.term)}:</b> ${md(g.def)}`)); } [...new Set([direct.lesson, ...r.lessons.map(l => l.id)].filter(Boolean))].slice(0, direct.length ? 2 : 4).forEach(id => { const a = lessonLink(id); if (a) f.append(a); }); return f; } };
}
async function send(q) {
  if (ctrl) return; const key = about ? about.name : ""; follow = true; talk.push({ role: "user", text: q, about: key }); if (state === "wait") { const m = { role: "assistant", text: "", doing: "Calling the coach" }; talk.push(m); frame(); await Promise.race([ready, new Promise(r => setTimeout(r, 7000))]); talk.pop(); }
  if (!sample) { talk.push(lookUp(q, state === "wait" ? "The coach is not reachable at the moment. This is what the school has on it:" : "")); return frame(); }
  // the conversation so far: rules and subject first, the newest turns after them
  const m = { role: "assistant", text: "" }, past = []; talk.forEach(x => { if (x.role === "user") past.push({ role: "user", content: x.text }); else if (x.role === "assistant" && x.text && past.length && past[past.length - 1].role === "user") past.push({ role: "assistant", content: x.text }); }); let turns = []; past.forEach(t => { if (turns.length && turns[turns.length - 1].role === t.role) turns[turns.length - 1] = { role: t.role, content: turns[turns.length - 1].content + "\n\n" + t.content }; else turns.push(t); }); turns = turns.slice(-11); if (turns[0].role !== "user") turns.shift();
  const subject = about ? about.now ? about.now() : about.text : "", first = turns[0].content, intro = k => `${RULES}\n\n${progress()}${subject ? `\n\nWhat the student is looking at now:\n${subject}` : ""}${k ? "" : "\n\nThe tools cannot be used in this view. Where a number would need one, say so and do not guess it."}\n\nThe conversation starts here.\n\n`;
  talk.push(m); ctrl = new AbortController(); const btn = $(".send", box), mine = ctrl; btn.innerHTML = icon("pause"); btn.classList.add("stop"); btn.setAttribute("aria-label", "Stop"); frame();
  const tools = TOOLS.map(t => ({ ...t, execute: i => { m.doing = DOING[t.name]; if (!m.text) paint(); return t.execute(i || {}); } }));
  try {
    // some views run no tools, or only so many: the first in the list are the ones that matter most
    let most = tools.length, r; try { const l = await sample.limits(); if (l) most = l.tools ? l.tools.maxCount || most : 0; } catch (e) {}
    const go = k => { turns[0] = { role: "user", content: intro(k) + first }; return sample(turns, { signal: ctrl.signal, cache: false, ...(k ? { tools: tools.slice(0, k) } : {}), onText: ({ text }) => { m.text = text; paint(); } }); };
    try { r = await go(most); } catch (e) { if (!most || !e || e.code !== "tools_unavailable") throw e; r = await go(0); }
    m.text = r.text || m.text; m.done = true; if (r.truncated) m.end = "The answer was cut short. Ask to go on."; say(m.text.replace(/\[\[.*?\]\]/g, ""));
  } catch (e) {
    const c = e && e.code || "", stopped = mine.signal.aborted; if (e && e.text) m.text = e.text; m.done = true;
    if (stopped) { if (m.text) m.end = "Stopped."; else talk.splice(talk.indexOf(m), 1); } else if (GONE.test(c)) { state = "off"; sample = null; talk.splice(talk.indexOf(m), 1, lookUp(q, "The coach cannot be reached in this view. This is what the school has on it:")); } else { m.bad = true; if (c === "refused") m.text = ""; const t = WHY[c === "rate_limited" && e.reason === "usage_limit" ? "usage" : c] || "The answer did not come through. Ask again in a moment."; if (m.text) m.end = t; else m.text = t; }
  }
  ctrl = null; btn.innerHTML = icon("send"); btn.classList.remove("stop"); btn.setAttribute("aria-label", "Send"); frame();
}

document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-ask]"); if (!b) return; e.preventDefault(); open(null, b.dataset.ask || ""); });
const Ask = window.Ask = { open, search, named, quick, TOOLS, item: null, get state() { return state; }, ready }; void $$;
})();
