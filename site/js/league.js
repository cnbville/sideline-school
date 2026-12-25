/* A season with the Dunmore Geese: eight teams, seven weeks, two semifinals and a final. Only the logic, no page.
   S: { v, no, at, seed, role: "off" | "def" | "both", len: "q4" | "half" | "full", teams: { id: { off, def, o, d, fresh } }, order: [7 ids],
        w: 0 to 6 for the weeks, 7 semifinal, 8 final, step: "report" | "practice" | "game" | "monday" | "over",
        quiz: [points of this week's questions], prac: [practiced plays and defenses], res: { week: [[a, b, points a, points b]] }, mine: [{ w, opp, us, them, pc, n }], end: { place, title } } */
(function (root) {
"use strict";
const node = typeof module !== "undefined" && module.exports, PL = node ? require("./plays.js") : root.Plays, G = node ? require("./game.js") : root.Game, FT = node ? require("./fits.js") : root.Fits, Co = node ? require("./coach.js") : root.Coach;
const US = "geese", WEEKS = 7, SEMI = 7, FINAL = 8, nameOf = id => id === US ? "Dunmore Geese" : (G.TEAMS[id] || G.TEAMS.gulls).name;
const mix = (...a) => { let h = 2166136261; a.forEach(x => { String(x).split("").forEach(c => { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }); h ^= h >>> 13; h = Math.imul(h, 16777619); }); return h >>> 0; };
const shuffled = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* ---------- the situations of a scouting report ---------- */
// key, name, where the ball usually is then, down, distance, how many snaps in four games of film
const SITS = [["1", "1st & 10", [75, 66, 52, 38], 1, 10, 104], ["2s", "2nd & 1 to 3", [60, 45, 34], 2, 2, 18], ["2m", "2nd & 4 to 7", [64, 50, 36], 2, 6, 34], ["2l", "2nd & 8 or more", [72, 58, 42], 2, 9, 40], ["3s", "3rd & 1 or 2", [60, 44, 32], 3, 1, 14], ["3m", "3rd & 3 to 6", [62, 48, 34], 3, 5, 24], ["3l", "3rd & 7 or more", [68, 54, 40], 3, 8, 28], ["rz", "Red zone, 1st and 2nd down", [18, 15, 12], 1, 10, 26]];
const sitName = k => (SITS.find(x => x[0] === k) || SITS[0])[1], stateAt = (k, i) => { const x = SITS.find(y => y[0] === k), yl = x[2][(i || 0) % x[2].length]; return { yl, down: x[3], dist: Math.min(yl, x[4]), hs: 1250, gs: 2500, diff: 0, t1: 3, t2: 3, edge: 0, r2: 0, ot: 0 }; };
const gameAt = k => { const s = stateAt(k, 1); return G.create({ q: 2, clock: 700, yl: s.yl, down: s.down, dist: s.dist, score: [7, 7] }); };
// what the columns of the report count
const COLS = [["man", "Man to man", D => D.kind === "man"], ["five", "Five or more rush", D => D.rush >= 5], ["two", "Two safeties deep", D => D.high === 2], ["box", "Eight near the line", D => D.box >= 8]];
const measure = m => { const o = {}; COLS.forEach(([k, , f]) => { o[k] = 0; for (const d in m) if (f(PL.DEF[d])) o[k] += m[d]; }); return o; };
const passOf = m => { let p = 0; for (const k in m) if (PL.isPass(k)) p += m[k]; return p; };
const average = (k, f) => { const n = SITS.find(x => x[0] === k)[2].length; let o = null; for (let i = 0; i < n; i++) { const m = f(stateAt(k, i)); if (!o) o = {}; for (const x in m) o[x] = (o[x] || 0) + m[x] / n; } return o; };
const defAt = (k, style) => average(k, s => G.defenseMix(s, style)), offAt = (k, style) => average(k, s => G.offenseMix(s, style));
const cache = {}, league = (k, side) => cache[side + k] = cache[side + k] || (side === "d" ? defAt(k, "balanced") : offAt(k, "balanced"));
// how far a line of the report is from the league. defense: the column that differs most; offense: runs and passes, or the favorite call
function gapD(got, k) { const a = got, b = measure(league(k, "d")); let best = COLS[0][0], v = 0; COLS.forEach(([c]) => { const x = Math.abs(a[c] - b[c]); if (x > v) { v = x; best = c; } }); return { v, c: best }; }
function gapO(pass, top, k) { const b = league(k, "o"), p = Math.abs(pass - passOf(b)), t = top ? top[1] - (b[top[0]] || 0) : 0; return p >= t ? { v: p, c: "pass" } : { v: t, c: "top" }; }
const topOf = m => Object.entries(m).sort((a, b) => b[1] - a[1]);

/* ---------- the league ---------- */
// a habit that stands out from everything else this team does
function habitFor(side, base, r, used) {
  const own = side === "d" ? k => gapD(measure(defAt(k, base)), k).v : k => { const m = offAt(k, base); return gapO(passOf(m), topOf(m)[0], k).v; };
  const L = shuffled(Object.keys(G.TELLS).filter(t => !!G.TELLS[t].d === (side === "d")), r); let best = L[0], bv = -9;
  for (const t of L) { const k = rowOf(t), m = side === "d" ? defAt(k, `${base}+${t}`) : offAt(k, `${base}+${t}`), v = side === "d" ? gapD(measure(m), k).v : gapO(passOf(m), topOf(m)[0], k).v, rest = Math.max(...SITS.map(x => x[0]).filter(x => x !== k).map(own)), d = v - rest - (used[t] || 0) * .4; if (d > .12) { used[t] = (used[t] || 0) + 1; return t; } if (d > bv) { bv = d; best = t; } } used[best] = (used[best] || 0) + 1; return best;
}
const rowOf = t => { const b = G.TELLS[t].b[0]; return b === "hz" ? "rz" : b === "3x" ? "3l" : b; }, tellOf = style => (style || "").split("+")[1] || "";
function create(o) {
  const seed = o.seed == null ? (Math.random() * 4294967296) >>> 0 : o.seed, no = o.no || 1, r = G.rng(mix(seed, "league")), ids = Object.keys(G.TEAMS), teams = {}, up = Math.min(.42, (no - 1) * .14);
  const ranks = shuffled([-.42, -.28, -.14, 0, .14, .28, .42], r), fresh = no > 1 ? shuffled(ids, r).slice(0, 2) : [], used = {};
  ids.forEach((id, i) => {
    const t = G.TEAMS[id], lean = (r() - .5) * .3, was = o.teams && o.teams[id], base = (x, k) => (x || t[k]).split("+")[0]; let off = base(was && was.off, "off"), def = base(was && was.def, "def");
    if (fresh.includes(id)) { off = shuffled(Object.keys(G.OFFS).filter(k => k !== off), r)[0]; def = shuffled(Object.keys(G.DEFS).filter(k => k !== def), r)[0]; }
    teams[id] = { off: `${off}+${habitFor("o", off, r, used)}`, def: `${def}+${habitFor("d", def, r, used)}`, o: Math.round((ranks[i] + up + lean) * 100) / 100, d: Math.round((ranks[i] + up - lean) * 100) / 100, ...(fresh.includes(id) ? { fresh: 1 } : {}) };
  });
  // the first opponents are a little easier than the last ones, but never exactly in order
  const order = ids.map(id => [id, teams[id].o + teams[id].d + r() * .7]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  return { v: 1, no, at: Date.now(), seed, role: o.role || "both", len: o.len || "q4", teams, order, w: 0, step: "report", quiz: [], prac: [], res: {}, mine: [], end: null };
}
// everybody plays everybody once. The Geese meet order[w] in week w
function pairs(S, w) {
  if (w < WEEKS) { const wheel = []; for (let i = 0; i < 7; i++) wheel[(6 + i) % 7] = S.order[i]; const row = [US, ...wheel.map((_, i) => wheel[(i + w) % 7])]; return [[0, 7], [1, 6], [2, 5], [3, 4]].map(([a, b], i) => (w + i) % 2 ? [row[b], row[a]] : [row[a], row[b]]); }
  const t = S.seeds || []; if (w === SEMI) return t.length < 4 ? [] : [[t[0], t[3]], [t[1], t[2]]]; if (w === FINAL) return S.last2 ? [S.last2] : []; return [];
}
const mineIn = (S, w) => pairs(S, w).find(p => p.includes(US)) || null, foe = (S, w) => { const p = mineIn(S, w == null ? S.w : w); return p ? p[0] === US ? p[1] : p[0] : ""; }, atHome = (S, w) => { const p = mineIn(S, w == null ? S.w : w); return !!p && p[0] === US; };
const others = S => pairs(S, S.w).filter(p => !p.includes(US));
const styleFor = (S, id, k) => id === US ? "balanced" : S.teams[id][k], rate = (S, id, k) => id === US ? 0 : S.teams[id][k];
// a whole game between two computer teams
function simulate(S, a, b, w) {
  const r = G.rng(mix(S.seed, w, a, b)), first = r() < .5 ? 0 : 1, s = G.create({ qlen: 900, half2: 1 - first, playoff: w >= WEEKS, edge: [rate(S, a, "o") - rate(S, b, "d") + .08, rate(S, b, "o") - rate(S, a, "d")] }); let n = 0; G.kickoff(s, 1 - first, [], r); s.half2 = 1 - first;
  while (!s.done && n++ < 500) { if (s.need === "try") G.doTry(s, G.computerTry(s), r, []); else if (s.need === "kick") G.doKick(s, G.wantsOnside(s), r, []); else { const x = s.poss ? b : a, y = s.poss ? a : b; G.simDrive(s, styleFor(S, x, "off"), styleFor(S, y, "def"), r); } } return [a, b, s.score[0], s.score[1]];
}
// wins, losses, ties, points; level teams are separated by their own game, then by points
function table(S) {
  const T = {}; [US, ...S.order].forEach(id => { T[id] = { id, w: 0, l: 0, t: 0, pf: 0, pa: 0, last: "" }; }); const beat = {}; for (let w = 0; w < WEEKS; w++) (S.res[w] || []).forEach(([a, b, x, y]) => { const A = T[a], B = T[b]; if (!A || !B) return; A.pf += x; A.pa += y; B.pf += y; B.pa += x; if (x === y) { A.t++; B.t++; A.last = B.last = "T"; } else { const [win, lose] = x > y ? [A, B] : [B, A]; win.w++; lose.l++; win.last = "W"; lose.last = "L"; beat[win.id + lose.id] = 1; } });
  const pt = x => x.w + x.t / 2; return Object.values(T).sort((a, b) => pt(b) - pt(a) || (beat[b.id + a.id] || 0) - (beat[a.id + b.id] || 0) || b.pf - b.pa - (a.pf - a.pa) || b.pf - a.pf || (a.id < b.id ? -1 : 1));
}
const record = (S, id) => { const x = table(S).find(t => t.id === id); return x ? `${x.w}\u2013${x.l}${x.t ? `\u2013${x.t}` : ""}` : ""; };

/* ---------- the film: four games of one opponent, counted ---------- */
// how far the habit is ahead of every other line. Below zero, something else looks stranger than what this team is known for
const CLEAR = .07, ahead = (rows, style, c) => { const t = tellOf(style); if (!G.TELLS[t]) return 1; const row = rows.find(x => x.k === rowOf(t)); return row.gap.v - Math.max(...rows.filter(x => x !== row).map(x => x.gap.v)) - (row.gap.c === c ? 0 : 1); };
// what the habit changes most, if there were no luck in it
const known = (side, style) => { const t = tellOf(style); if (!G.TELLS[t]) return ""; const k = rowOf(t); if (side === "d") return gapD(measure(defAt(k, style)), k).c; const m = offAt(k, style); return gapO(passOf(m), topOf(m)[0], k).c; };
function film(S, id) {
  const T = S.teams[id], mixes = SITS.map(([k, , yls]) => yls.map((_, i) => { const s = stateAt(k, i); return [G.defenseMix(s, T.def), G.offenseMix(s, T.off)]; }));
  const reel = go => {
    const r = G.rng(mix(S.seed, "film", id, S.w, ...(go ? [go] : []))), out = { def: [], off: [], plays: {}, calls: {} };
    SITS.forEach(([k, name, , , , n0], j) => {
      const n = Math.max(8, Math.round(n0 * (.86 + r() * .28))), D = {}, O = {}; for (let i = 0; i < n; i++) { const [dm, om] = mixes[j][i % mixes[j].length], d = G.pick(dm, r), o = G.pick(om, r); D[d] = (D[d] || 0) + 1; O[o] = (O[o] || 0) + 1; out.calls[d] = (out.calls[d] || 0) + 1; out.plays[o] = (out.plays[o] || 0) + 1; }
      const f = m => { const o = {}; for (const x in m) o[x] = m[x] / n; return o; }, dm = f(D), om = f(O), m = measure(dm), top = topOf(om).slice(0, 2), pass = passOf(om), L = measure(league(k, "d")), lo = league(k, "o");
      out.def.push({ k, name, n, ...m, lg: L, top: topOf(dm)[0], gap: gapD(m, k) }); out.off.push({ k, name, n, pass, lg: passOf(lo), top, lgTop: top[0] ? lo[top[0][0]] || 0 : 0, gap: gapO(pass, top[0], k) });
    }); return out;
  };
  // 14 snaps can look strange by pure luck. The report asks what stands out, so it takes four games in which the habit does
  const clear = (side, rows, style) => { const c = known(side, style); let best = null, lead = -9; for (let go = 0; go < 40 && lead < CLEAR; go++) { const f = reel(go), x = ahead(f[rows], style, c); if (x > lead) { lead = x; best = f; } } return best; }, d = clear("d", "def", T.def), o = clear("o", "off", T.off);
  return { id, trick: G.defOf(T.def).trick, def: d.def, calls: d.calls, off: o.off, plays: o.plays };
}

/* ---------- three questions about the report ---------- */
const pct = x => Math.round(x * 100) + "%", low = t => t.charAt(0).toLowerCase() + t.slice(1), where = k => k === "rz" ? "in the red zone" : `on ${sitName(k)}`;
// a team play or call that is clearly good and two that are clearly bad here. Everything comes from the same numbers the coach uses in the games
const fine = (L, r) => { const M = L.length > 1 ? L.filter(x => x.id !== "fade") : L; return M[Math.floor(r() * M.length)]; };
function choices(S, id, side, k, r, want) {
  const s = gameAt(k), T = S.teams[id], off = side === "o"; let R, bel; if (off) { bel = G.defenseMix(G.sit(s), T.def); R = G.rankOff(s, bel); } else { s.poss = 1; bel = G.offenseMix(G.sit(s), T.off); R = G.rankDef(s, bel); }
  const unit = off ? 1 : G.DEFENSE, lim = G.limits(R.win, R.stake), L = R.list.filter(x => off ? PL.play(x.id) && !["kneel", "hail", "sneak"].includes(x.id) : !["prevent", "goal"].includes(x.id)), good = L.slice(0, off ? 5 : 3), top = L[0].v, low2 = L.filter((x, i) => i > L.length * .45 && (top - x.v) / unit > lim[0] * 1.3), bad = low2.length > 2 ? low2 : L.slice(-3), use = off ? G.offenseMix(G.sit(s), "balanced") : G.defenseMix({ ...G.sit(s), diff: 0 }, "balanced"), byUse = (a, b) => (use[b.id] || 0) - (use[a.id] || 0);
  const badOnes = shuffled(bad.sort(byUse).slice(0, 5), r); return want === "one bad" ? { bad: badOnes[0], good: shuffled(good.sort(byUse).slice(0, 3), r).slice(0, 2), bel } : { good: fine(good.filter(x => (top - x.v) / unit <= lim[0]), r) || good[0], bad: badOnes.slice(0, 2), bel };
}
const whyO = (id, bel) => { const w = Co.whyAgainst(id, bel); return w ? w.text : PL.play(id).say; };
function whyD(d, bel, good) { let b = "", v = 0; topOf(bel).slice(0, 5).forEach(([p, x]) => { const f = -FT.fit(p, d) * x; if (good ? f > v : f < v) { v = f; b = p; } }); return b ? `${PL.DEF[d].say} ${good ? "That is hard on" : "It has little against"} ${Co.nameOf(b)}, which they like here. ${FT.whyDef(b, d)}`.trim() : good ? PL.DEF[d].say : `${PL.DEF[d].say} It takes nothing away from what they like here.`; }
function questions(S, id) {
  id = id || foe(S); if (!id) return []; const f = film(S, id), T = S.teams[id], out = [], nm = nameOf(id), add = (kind, side) => {
    const r = G.rng(mix(S.seed, "q", S.w, id, kind, side)), t = tellOf(side === "o" ? T.def : T.off), rows = side === "o" ? f.def : f.off, k = rowOf(t), row = rows.find(x => x.k === k), tell = G.TELLS[t];
    if (kind === "tell") {
      const rest = rows.filter(x => x !== row).sort((a, b) => b.gap.v - a.gap.v), calm = rest.filter(x => x.gap.v < row.gap.v - CLEAR), near = shuffled(calm.length > 1 ? calm.slice(0, 4) : rest.slice(-2), r).slice(0, 2), opts = shuffled([row, ...near], r), c = row.gap.c, got = side === "o" ? row[c] : c === "pass" ? row.pass : row.top[0][1], lg = side === "o" ? row.lg[c] : c === "pass" ? row.lg : row.lgTop;
      const what = side === "o" ? low((COLS.find(x => x[0] === c) || COLS[0])[1]) : c === "pass" ? "" : Co.nameOf(row.top[0][0]); return out.push({ kind, side, q: `Read the ${side === "o" ? "defense" : "offense"} table. Where do the ${nm.split(" ").pop()} give themselves away?`, options: opts.map(x => x.name), answer: opts.indexOf(row), row: k, why: `${cap(where(k))} they ${tell.short}. ${c === "pass" ? `Passes on ${pct(got)} of ${row.n} snaps` : `${cap(what)}: ${pct(got)} of ${row.n} snaps`}, and the league is at ${pct(lg)}.${rest[0].gap.v < row.gap.v ? " No other line is that far from normal." : ""}` });
    }
    if (kind === "answer") { const c = choices(S, id, side, k, r); if (!c.good || c.bad.length < 2) return; const o = shuffled([c.good, ...c.bad], r); return out.push({ kind, side, q: side === "o" ? `${cap(where(k))} against them: which play do you want ready?` : `They have the ball, ${low(sitName(k))}. Which defense do you want ready?`, plays: o.map(x => x.id), options: o.map(x => Co.nameOf(x.id)), answer: o.indexOf(c.good), row: k, why: side === "o" ? whyO(c.good.id, c.bel) : whyD(c.good.id, c.bel, true) }); }
    const c = choices(S, id, side, "1", r, "one bad"); if (!c.bad || c.good.length < 2) return; const o = shuffled([c.bad, ...c.good], r); out.push({ kind, side, q: side === "o" ? "And on 1st & 10: which of these three stays at home this week?" : "And on 1st & 10: which of these three calls stays at home this week?", plays: o.map(x => x.id), options: o.map(x => Co.nameOf(x.id)), answer: o.indexOf(c.bad), row: "1", why: side === "o" ? whyO(c.bad.id, c.bel) : whyD(c.bad.id, c.bel, false) });
  };
  if (S.role !== "def") { add("tell", "o"); add("answer", "o"); if (S.role === "off") add("home", "o"); } if (S.role !== "off") { add("tell", "d"); add("answer", "d"); if (S.role === "def") add("home", "d"); } return out;
}
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);

/* ---------- practice ---------- */
const SPOTS = { off: { o: 4, d: 0 }, def: { o: 0, d: 3 }, both: { o: 3, d: 2 } }; // how many plays and defenses fit into a week
// what every play is worth against this team, over all situations of the report: { id: [share of the best, best situation] }
function fits(S, id, side) {
  const T = S.teams[id], out = {}; SITS.forEach(([k, , , , , n]) => { const s = gameAt(k); let R; if (side === "o") R = G.rankOff(s, G.defenseMix(G.sit(s), T.def)); else { s.poss = 1; R = G.rankDef(s, G.offenseMix(G.sit(s), T.off)); } const L = R.list.filter(x => side === "d" || PL.play(x.id)), mid = L[Math.floor(L.length * .4)].v, top = L[0].v - mid || 1; L.forEach(x => { const v = Math.max(0, (x.v - mid) / top) * Math.sqrt(n), y = out[x.id] = out[x.id] || { v: 0, k: "", b: 0 }; y.v += v; if (v > y.b) { y.b = v; y.k = k; } }); }); return out;
}
// the coach on the practice plan: [{ id, g, text }]
function plan(S, id, picks) {
  return picks.map(p => { const d = !!PL.DEF[p], F = fits(S, id, d ? "d" : "o"), L = Object.entries(F).sort((a, b) => b[1].v - a[1].v), i = L.findIndex(x => x[0] === p), n = L.length, g = i < n * .28 ? "best" : i < n * .6 ? "ok" : "mistake", k = F[p] && F[p].k || "1", T = S.teams[id], s = gameAt(k), bel = d ? G.offenseMix(G.sit(s), T.off) : G.defenseMix(G.sit(s), T.def), why = d ? whyD(p, bel, g !== "mistake") : whyO(p, bel); return { id: p, g, k, text: `${g === "mistake" ? "Hard to use this week." : `Best ${where(k)}.`} ${why}` }; });
}
const maxPrep = S => S.role === "both" ? 4 : 3, prep = S => S.quiz.reduce((a, b) => a + b, 0) / maxPrep(S);

/* ---------- game day ---------- */
function setup(S) {
  const id = foe(S), T = S.teams[id], p = prep(S) * .16, home = atHome(S) ? .06 : -.02; const edge = [clamp(-T.d + p + home, -.9, .9), clamp(T.o - p - (home > 0 ? .02 : -.04), -.9, .9)]; return { opp: id, style: { off: T.off, def: T.def }, edge, prac: { o: S.prac.filter(x => PL.play(x)), d: S.prac.filter(x => PL.DEF[x]) }, playoff: S.w >= WEEKS, home: atHome(S), who: S.role, len: S.len, week: S.w, no: S.no, seed: mix(S.seed, "game", S.w) };
}
// the student's game is over. x: { us, them, pc, n }
function played(S, x) { const p = mineIn(S, S.w), row = p[0] === US ? [US, p[1], x.us, x.them] : [p[0], US, x.them, x.us]; S.res[S.w] = [row, ...(S.res[S.w] || []).filter(y => !y.includes(US))]; S.mine = [...S.mine.filter(y => y.w !== S.w), { w: S.w, opp: foe(S), us: x.us, them: x.them, pc: x.pc, n: x.n }]; S.step = "monday"; S.at = Date.now(); return S; }
const done = S => (S.res[S.w] || []).length >= pairs(S, S.w).length;
// Monday is over: the next week, the playoffs, or the end
function next(S) {
  const won = p => p[2] >= p[3] ? p[0] : p[1], place = () => table(S).findIndex(x => x.id === US) + 1; S.quiz = []; S.prac = []; S.seen = 0; S.at = Date.now();
  if (S.w < WEEKS - 1) { S.w++; S.step = "report"; return S; }
  if (S.w === WEEKS - 1) { S.seeds = table(S).slice(0, 4).map(x => x.id); if (!S.seeds.includes(US)) return finish(S, place(), 0); S.w = SEMI; S.step = "report"; return S; }
  if (S.w === SEMI) { S.last2 = S.res[SEMI].map(won); if (!S.last2.includes(US)) return finish(S, 3, 0); S.w = FINAL; S.step = "report"; return S; }
  const ch = won(S.res[FINAL][0]); return finish(S, ch === US ? 1 : 2, ch === US ? 1 : 0);
}
// a season that ends early still gets a champion: the rest is played without the Geese
function finish(S, place, title) {
  const won = p => p[2] >= p[3] ? p[0] : p[1]; if (S.w === WEEKS - 1) { S.res[SEMI] = [[S.seeds[0], S.seeds[3]], [S.seeds[1], S.seeds[2]]].map(p => simulate(S, p[0], p[1], SEMI)); S.last2 = S.res[SEMI].map(won); } if (!S.res[FINAL]) S.res[FINAL] = [simulate(S, S.last2[0], S.last2[1], FINAL)];
  const M = S.mine, n = M.reduce((a, x) => a + x.n, 0), wins = M.filter(x => x.us > x.them).length, losses = M.filter(x => x.us < x.them).length; S.step = "over"; S.end = { place, title, w: wins, l: losses, t: M.length - wins - losses, pc: n ? Math.round(M.reduce((a, x) => a + x.pc * x.n, 0) / n) : 0, champ: won(S.res[FINAL][0]), at: Date.now() }; S.at = Date.now(); return S;
}
const weekName = w => w < WEEKS ? `Week ${w + 1}` : w === SEMI ? "Semifinal" : "The final";

// a season from outside this browser: whatever does not fit makes it void
const STEPS = ["report", "practice", "game", "monday", "over"], sound = S => { try { return !!S && S.v === 1 && Number.isFinite(S.seed) && ["off", "def", "both"].includes(S.role) && ["q4", "half", "full"].includes(S.len) && STEPS.includes(S.step) && Number.isInteger(S.w) && S.w >= 0 && S.w <= FINAL && Array.isArray(S.order) && S.order.length === 7 && new Set(S.order).size === 7 && S.order.every(id => G.TEAMS[id] && S.teams[id] && G.isStyle(S.teams[id].off) && G.isStyle(S.teams[id].def)) && Array.isArray(S.quiz) && Array.isArray(S.prac) && S.prac.every(p => PL.play(p) || PL.DEF[p]) && Array.isArray(S.mine) && !!S.res && (S.step === "over" ? !!S.end : !!foe(S)); } catch (e) { return false; } };

const api = { sound, US, WEEKS, SEMI, FINAL, SITS, COLS, SPOTS, sitName, nameOf, create, pairs, foe, atHome, others, simulate, table, record, film, questions, fits, plan, prep, maxPrep, setup, played, done, next, weekName, tellOf, rowOf, where, league, measure, passOf, pct, stateAt, mix };
if (node) module.exports = api; else root.SeasonEngine = api;
})(typeof window === "undefined" ? globalThis : window);
