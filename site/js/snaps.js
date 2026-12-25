/* One snap as a small record that can be kept, shared and played back: the situation, both calls and what happened.
   r: { v: 1, me: "off" | "def" (the side that was called by the student), s: { q, clock, score: [mine, theirs], down, dist, yl, to: [mine, theirs], run },
        o: play, f: formation, d: defense, w: what the defense showed, m: motion used, st: style of the other team, k: kind, t: target, y: gain, x: ["td", "fumble", ...] } */
(function () {
"use strict";
const PL = window.Plays, FT = window.Fits, M = window.Model, G = window.Game, Co = window.Coach, { esc, plural, score, spotText, downText, clockText, ORD } = window.UI;
const KINDS = ["complete", "incomplete", "away", "int", "sack", "scramble", "run", "keep", "kneel", "punt", "fg", "spike", "flag"], KICKS = ["punt", "fg", "spike"];
const num = (x, a, b) => Number.isFinite(x) ? Math.max(a, Math.min(b, Math.round(x))) : null, cap = s => s.charAt(0).toUpperCase() + s.slice(1);
// a record from the outside: everything is checked, and what does not fit makes the whole record void
function check(r) {
  if (!r || typeof r !== "object" || !r.s || typeof r.s !== "object") return null; if (r.P && typeof r.o === "string" && !PL.play(r.o)) window.Own.add(r.P); const s = r.s, two = (a, lo, hi) => Array.isArray(a) && a.length === 2 && a.every(x => num(x, lo, hi) === x), off = r.o, kick = KICKS.includes(off);
  if (!["off", "def"].includes(r.me) || !KINDS.includes(r.k) || !(PL.play(off) || kick)) return null; if (![1, 2, 3, 4, 5].includes(s.q) || num(s.clock, 0, 900) !== s.clock || !two(s.score, 0, 99) || !two(s.to, 0, 3) || ![1, 2, 3, 4].includes(s.down) || num(s.dist, 1, 99) !== s.dist || num(s.yl, 1, 99) !== s.yl) return null;
  if (r.d && !PL.DEF[r.d] || r.w && !PL.DEF[r.w] || r.f && !PL.FORMS[r.f] || !kick && r.k !== "flag" && !r.d) return null; const y = num(r.y == null ? 0 : r.y, -99, 99);
  return { v: 1, me: r.me, s: { q: s.q, clock: s.clock, score: s.score.slice(), down: s.down, dist: s.dist, yl: s.yl, to: s.to.slice(), run: !!s.run }, o: off, f: r.f || "", d: r.d || "", w: r.w || "", m: r.m ? 1 : 0, st: G.isStyle(r.st) ? r.st : "balanced", k: r.k, t: PL.ROLE[r.t] ? r.t : "", y, x: Array.isArray(r.x) ? r.x.filter(k => ["td", "fumble", "first", "safety", "picksix", "ok", "downs", "oob"].includes(k)) : [], fl: typeof r.fl === "string" ? r.fl.slice(0, 40) : "", ...(PL.OWN[off] ? { P: PL.OWN[off].r } : {}) };
}
// the state the engine works with. The student is side 0
function state(r) { const s = r.s; return G.create({ q: s.q, clock: s.clock, score: s.score, yl: s.yl, down: s.down, dist: s.dist, to: s.to, run: s.run, poss: r.me === "off" ? 0 : 1 }); }
const styleOf = r => r.st || "balanced", trickOf = r => G.defOf(styleOf(r)).trick;
// what an offense could expect before the huddle breaks, and after it has seen the defense line up
function beliefs(r, s) { s = s || state(r); const mix = G.defenseMix(G.sit(s), styleOf(r), r.f), bel = r.d ? G.belief(mix, G.seen(r.d, r.w || r.d), trickOf(r), r.m ? PL.DEF[r.d].kind === "man" : null) : mix; return { mix, bel }; }
const mixOff = (r, s) => G.formBelief(G.offenseMix(G.sit(s || state(r)), styleOf(r)), r.f || "gun22");

/* ---------- at the line: keep the play or change it ---------- */
const reach = (form, id) => (PL.OWN[id] ? [id, ...G.SHEET] : G.SHEET).filter(k => k === id || k !== "kneel" && k !== "hail" && G.formsOf(k).some(f => f[0] === form));
function atLine(s, id, form, bel, tempo) {
  const R = G.rankOff(s, bel, tempo, id), can = new Set(reach(form, id)), list = R.list.filter(x => can.has(x.id)), mine = list.find(x => x.id === id) || list[list.length - 1], loss = Math.max(0, list[0].v - mine.v), grade = G.gradeOf(loss, R.win, R.stake), top = Object.entries(bel).sort((a, b) => b[1] - a[1])[0], n = Math.round(top[1] * 100), D = PL.DEF[top[0]], best = list[0].id, why = d => { const f = FT.fit(d, top[0]); return f > 0 ? " " + FT.why(d, top[0]) : ""; };
  const sure = n >= 90 ? `It had to be ${D.name}.` : `That look is ${D.name} about ${n}% of the time.`; return { grade, best, loss, text: grade === "best" ? `${sure} ${Co.nameOf(id)} was worth keeping.${why(id)}` : `${sure} From this formation ${Co.nameOf(best)} was the better answer.${why(best)}` };
}
// the coach's words on a record, worked out again from the situation
function explain(r) {
  const s = state(r); if (KICKS.includes(r.o)) return Co.kick({ s, id: r.o, bel: beliefs(r, s).mix });
  if (r.me === "def") return Co.defense({ s, call: r.d, mix: mixOff(r, s), form: r.f, off: r.o }); const b = beliefs(r, s), c = Co.offense({ s, id: r.o, bel: b.mix, call: r.d, show: r.w, seed: s.clock }); if (r.o !== "kneel" && r.d) c.line = atLine(s, r.o, r.f, b.bel); return c;
}

/* ---------- in words ---------- */
const yd = n => plural(Math.abs(n), "yard");
function result(r) {
  const mine = r.me === "off", you = mine ? "You" : "They", x = r.x || [], role = r.t ? PL.ROLE[r.t].toLowerCase() : "", y = r.y; let h = "", p = "";
  if (r.k === "flag") return { h: cap(r.fl || "Flag"), p: "The play did not count.", good: false }; if (r.k === "punt") return { h: `${you} punt`, p: r.p || "", good: true }; if (r.k === "fg") return { h: x.includes("ok") ? "The kick is good" : "No good", p: `From ${M.fgDist(r.s.yl)} yards.`, good: x.includes("ok") === mine }; if (r.k === "spike") return { h: "Spiked", p: "The clock stands still.", good: true };
  if (r.k === "complete") { h = y > 0 ? `Complete for ${yd(y)}` : y === 0 ? "Complete for no gain" : `Complete, but ${yd(y)} back`; p = `Caught by the ${role}.`; } else if (r.k === "incomplete") { h = "Incomplete"; p = role ? `Thrown to the ${role}.` : ""; } else if (r.k === "away") { h = "Thrown away"; p = "Nobody was open in time."; } else if (r.k === "int") { h = "Intercepted"; p = role ? `It was meant for the ${role}.` : ""; } else if (r.k === "sack") { h = `Sacked, ${yd(y)} lost`; p = "The rush got there first."; }
  else if (r.k === "scramble") { h = y > 0 ? `Scramble for ${yd(y)}` : "Scramble for nothing"; p = "The quarterback ran."; } else if (r.k === "kneel") { h = "Knee down"; p = "The clock runs."; } else { h = y > 0 ? `${r.k === "keep" ? "The quarterback keeps it: " + yd(y) : "Run for " + yd(y)}` : y === 0 ? "Stopped for no gain" : `Stopped, ${yd(y)} lost`; }
  if (x.includes("fumble")) { h = "Fumble, ball lost"; p = `After ${y > 0 ? yd(y) : "no gain"}.`; } if (x.includes("picksix")) { h = "Intercepted and run back for a touchdown"; } if (x.includes("safety")) { h = "Safety"; p = "Brought down in the own end zone. Two points."; } if (x.includes("td")) { p = `${h}. ${p}`; h = "Touchdown"; }
  const bad = r.k === "int" || x.includes("fumble") || x.includes("safety") || r.k === "sack", up = !bad && (x.includes("td") || x.includes("first") || y >= Math.min(r.s.dist, r.s.down === 1 ? 4 : r.s.down === 2 ? Math.ceil(r.s.dist * .6) : r.s.dist)); return { h, p, good: up === mine, worked: up };
}
// the snap told to Claude
function text(r) {
  const s = r.s, mine = r.me === "off", c = explain(r), res = result(r), S = state(r); return `Situation: ${ORD[s.q] || "overtime"} quarter, ${clockText(s.clock)} left, the student's team has ${s.score[0]} points, the other team ${s.score[1]}. ${mine ? "The student's team" : "The other team"} has the ball: ${downText(s)} at ${spotText(s.yl)} (${s.yl} yards from the end zone). Timeouts: student ${s.to[0]}, opponent ${s.to[1]}.\nThe student called the ${mine ? "offense" : "defense"}. Offense: ${Co.nameOf(r.o)}${PL.OWN[r.o] ? " (drawn by a student)" : ""}${r.f ? ` from ${PL.FORMS[r.f].name}` : ""}.${r.d ? ` Defense: ${PL.DEF[r.d].name}${r.w && r.w !== r.d ? `, showing ${PL.DEF[r.w].name} before the snap` : ""}.` : ""}\nResult: ${res.h}. ${res.p}\nThe school's coach rates the call "${c.grade}": ${c.lines.join(" ")}${c.line ? ` At the line: "${c.line.grade}". ${c.line.text}` : ""}`;
}
// a picture of it that can be run
function spec(r, more) { const s = r.s, kick = KICKS.includes(r.o) || r.k === "flag"; return { play: PL.play(r.o) ? r.o : undefined, form: r.f || (PL.play(r.o) || {}).form || "gun22", call: r.d || undefined, show: r.w || undefined, press: r.d === "c1" || undefined, los: 100 - s.yl, togo: s.dist < s.yl ? s.dist : 0, ...(kick ? {} : { to: r.t || undefined, out: { kind: r.k, to: r.t || undefined, gain: r.y, td: (r.x || []).includes("td"), fumble: (r.x || []).includes("fumble") } }), ...more }; }
const board = (r, us, them) => score({ ...r.s, side: r.me === "def" ? "def" : "", us, them });
window.Snaps = { KICKS, check, state, beliefs, mixOff, reach, atLine, explain, result, text, spec, board, trickOf };
})();
