/* What a play does and what that is worth. Base rates come from real games (data.js). How much a concept helps or hurts against
   a coverage is coaching judgment (fits.js). Values are expected points, or the chance to win once the game gets late. */
(function (root) {
"use strict";
const node = typeof module !== "undefined" && module.exports, PL = node ? require("./plays.js") : root.Plays, FT = node ? require("./fits.js") : root.Fits, E = node ? require("./data.js") : root.League, DR = node ? require("./drives.js") : root.Drives;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), logit = p => Math.log(p / (1 - p)), expit = x => 1 / (1 + Math.exp(-x));

/* ---------- the three small networks ---------- */
function net(k, x) { const n = E.nets[k]; let a = x.map((v, i) => (v - n.mu[i]) / n.sd[i]); for (let l = 0; l < n.W.length; l++) { const W = n.W[l], B = n.B[l], o = B.slice(); for (let i = 0; i < a.length; i++) { const v = a[i], w = W[i]; for (let j = 0; j < o.length; j++) o[j] += v * w[j]; } a = l === n.W.length - 1 ? o : o.map(Math.tanh); } return n.sig ? expit(a[0]) : a[0]; }
// expected points for the offense: yards to the end zone, down, distance, seconds left in the half
function ep(yl, down, dist, hs) { yl = clamp(yl, 1, 99); dist = Math.min(dist, 25); hs = clamp(hs, 0, 1800); return net("ep", [yl / 100, Math.log(yl) / 4.6, +(down === 1), +(down === 2), +(down === 3), +(down === 4), dist / 15, Math.log(dist) / 3.2, +(dist >= yl), Math.exp(-hs / 60), Math.exp(-hs / 200), hs / 1800]); }
// chance to win for the team with the ball. s: { diff, gs, hs, yl, down, dist, t1, t2, r2 }
let END = null; const useEndgame = x => { END = x; };
function wp(s) { const v = wpNet(s); return END && s.gs < 130 && !s.ot && s.gs > 0 ? END.wp(s, v) : v; }
function wpNet(s) {
  const gs = Math.max(0, s.gs); if (gs <= 0) return s.diff > 0 ? 1 : s.diff < 0 ? 0 : .5; const e = ep(s.yl, s.down, s.dist, s.hs), diff = s.diff, sq = Math.sqrt(gs / 3600 + .0008), lead = diff + e * clamp(gs / 120, .15, 1);
  return net("wp", [lead / sq / 20, diff / sq / 20, diff / 14, Math.tanh(diff / 4) * Math.exp(-gs / 300), Math.tanh((diff + 3) / 2) * Math.exp(-gs / 240), Math.tanh((diff - 3.5) / 2) * Math.exp(-gs / 240), e / 5, Math.exp(-gs / 90), Math.exp(-gs / 400), gs / 3600, Math.exp(-s.hs / 120) * (gs > 1800 ? 1 : 0), s.t1 / 3 * Math.exp(-gs / 400), s.t2 / 3 * Math.exp(-gs / 400), s.r2 ? 1 : 0, s.yl / 100, +(s.down === 4), Math.min(s.dist, 20) / 20, s.yl / 100 * Math.exp(-gs / 150)]);
}
// how often teams pass here
function passRate(s) { const y = s.dist, z = s.yl, df = s.diff, gs = s.gs, hs = s.hs, dn = Math.min(3, s.down); return net("xp", [+(dn === 1), +(dn === 2), +(dn === 3), Math.log(Math.min(y, 25)), Math.min(y, 20) / 20 * (dn === 2), Math.min(y, 20) / 20 * (dn >= 3), +(y <= 2), z / 100, +(z <= 5), Math.tanh(df / 10), Math.tanh(df / 10) * Math.exp(-gs / 900), Math.exp(-gs / 300) * (df < 0), Math.exp(-gs / 300) * (df > 0), Math.exp(-hs / 100), Math.exp(-hs / 100) * (gs > 1800), gs / 3600]); }

/* ---------- distributions of yards: one number per yard from -30 to 100 ---------- */
const LO = -30, N = 131, cache = new Map();
// quantiles to a distribution; tail: how quickly the last stretch thins out; f: yards multiplied, sh: yards added
function pmf(q, tail, f, sh) {
  const o = new Float64Array(N), m = q.length - 1, put = (v, p) => { v = clamp(v, LO, 100); const a = Math.floor(v), k = v - a; o[a - LO] += p * (1 - k); if (k > 0) o[a - LO + 1] += p * k; };
  for (let i = 0; i < m; i++) { const a = q[i], b = q[i + 1], last = i === m - 1, first = i === 0, n = a === b ? 1 : last || first ? 12 : Math.min(6, Math.max(2, b - a)); for (let j = 0; j < n; j++) { let u = (j + .5) / n; if (last) u = Math.pow(u, tail || 3); if (first) u = 1 - Math.pow(1 - u, 3); const v = a + (b - a) * u; put((v > 0 ? v * f : v) + sh, 1 / m / n); } } return o;
}
function memo(key, make) { let v = cache.get(key); if (!v) { if (cache.size > 6000) cache.clear(); cache.set(key, v = make()); } return v; }
const r2 = x => Math.round(x * 50) / 50;
const routePmf = (k, f) => { f = r2(f); return memo("r" + k + f, () => pmf(E.routes[k].q, k === "go" || k === "post" || k === "corner" ? 4 : 5, f, 0)); };
const runPmf = (k, sh) => { sh = Math.round(sh * 20) / 20; return memo("u" + k + sh, () => pmf(E.runs[k], 2.4, 1, sh)); };
// near the goal line the safeties have no deep field to guard, so the long runs disappear: what goes beyond 2 yards is squeezed by k
const squeeze = (q, k) => { const o = new Float64Array(N); for (let i = 0; i < N; i++) { const p = q[i], y = i + LO; if (!p) continue; if (y <= 2) { o[i] += p; continue; } const v = 2 + (y - 2) * k, a = Math.floor(v), u = v - a; o[a - LO] += p * (1 - u); if (u) o[a - LO + 1] += p * u; } return o; };
// yards added and the squeeze for each yard line from 1 to 25, fitted to 28,000 real runs from 2021 to 2026
const NEAR = E.near, near = yl => yl <= 25 && NEAR ? [NEAR.sh[yl], NEAR.k[yl]] : [0, 1];
// passes from each of the last ten yards: harder to complete, picked off more often, and the ball is gone before the sack
const TIGHT = [0, .36, .5, .72, .56, .52, .56, .52, .46, .44, .42];
const SACK = pmf(E.sack, 1, 1, 0), SCR = pmf(E.scr, 3, 1, 0);

/* ---------- what happens when this play meets this defense ---------- */
const PRESS = { drop: [.26, .335, .42, .51], pa: [.29, .315, .42, .52], quick: [.12, .15, .22, .29], screen: [.09, .15, .25, .25], deep: [.36, .44, .54, .62], rpo: [.09, .12, .17, .23] };
const SACKED = { drop: .225, pa: .225, quick: .17, screen: .12, deep: .24, rpo: .12 }, PRO = { drop: 5.7, pa: 6.6, quick: 5.7, screen: 5, deep: 6, rpo: 6 };
const WIDE = { go: .22, deepout: .42, corner: .3, out: .34, swing: .22, wheel: .25, hitch: .12, slant: .02, dig: .03, drag: .06, post: .02, screen: .1, angle: .03 };
// the average help a defense gets or gives over all plays is already in the league numbers, so only the difference counts
const AVG = {}, reset = () => cache.clear(); Object.keys(PL.DEF).forEach(d => { const m = ids => ids.reduce((a, p) => a + FT.fit(p, d), 0) / ids.length; AVG[d] = { p: m(Object.keys(PL.PASS)), r: m(Object.keys(PL.RUN).filter(k => k !== "kneel")) }; });
const fitOf = (id, d) => FT.fit(id, d) - AVG[d][PL.isPass(id) ? "p" : "r"] * .8;
// is a run believable here? Play action works on early downs with a manageable distance and a game that is still open
const believable = s => { const late = s.gs < 240 && s.diff < -3 || s.hs < 45 ? .15 : 1; return late * (s.down >= 3 && s.dist > 3 ? .2 : s.down === 2 && s.dist > 10 ? .55 : s.dist > 14 ? .4 : 1); };
const boxOf = (D, s, form) => clamp(D.box + (form && ["iform", "offset", "ace", "goal"].includes(form) ? 1 : form === "spread" || form === "empty" ? -1 : 0), 5, 9);

/* s: { yl, down, dist, gs, hs, diff, ... }, o: { form, seen (how often they saw this play lately), motion }.
   Returns { g: yards with the ball kept, inc, int: [[spot beyond the line, chance]], fum, sack, scr, parts } */
const PRACTICE = .5;
function outcome(id, call, s, o) {
  // what your team practiced this week works a little better, on either side of the ball
  const P = s.prac, up = P ? (P.o && P.o.includes(id) ? PRACTICE : 0) - (P.d && P.d.includes(call) ? PRACTICE : 0) : 0; if (up) s = { ...s, edge: (s.edge || 0) + up };
  o = o || {}; const seen = Math.min(3, o.seen || 0), ed = s.edge || 0, key = `${id}|${call}|${ed}|${s.yl <= 25 ? s.yl : 99}|${s.down}|${Math.min(s.dist, 12)}|${o.form || ""}|${seen}|${believable(s)}|${id === "draw" ? Math.round(passRate(s) * 10) : 0}|${s.gs < 40 ? 1 : 0}`;
  return memo(key, () => PL.isPass(id) ? pass(id, call, s, o, seen) : run(id, call, s, o, seen));
}
function run(id, call, s, o, seen) {
  const P = PL.RUN[id], D = PL.DEF[call], form = o.form || P.form, box = boxOf(D, s, form), g = new Float64Array(N);
  if (id === "kneel") { g[-1 - LO] = 1; return { g, inc: 0, int: [], fum: 0, sack: 0, scr: 0, oob: 0, parts: [{ k: "kneel", p: 1 }] }; }
  if (id === "sneak") { const k = s.yl <= 1 ? .2 : 0, hard = box >= 9 ? .03 : -.01, p = [[-1, .006], [0, .155 + k + hard], [1, .29], [2, .385], [3, .115], [4, .02], [7, .012]], t = p.reduce((a, b) => a + b[1], 0); p.forEach(([y, w]) => { g[y - LO] += w / t; }); return { g, inc: 0, int: [], fum: .006, sack: 0, scr: 0, oob: 0, box, parts: [{ k: "run", p: 1 }] }; }
  let sh = fitOf(id, call) * .7 - seen * .3 - .2 + .4 * (s.edge || 0); const [add, tight] = near(s.yl); if (box < 6) sh += .5; sh += add; if (s.yl > 5) { if (s.dist <= 2 && s.down >= 3) sh -= 1.05; else if (s.dist <= 1) sh -= .5; else if (s.dist <= 5 && s.down >= 2 && s.yl > 10) sh -= s.down === 2 ? .35 : .55; } if (s.down >= 3 && s.dist >= 7) sh += .9; if (s.down === 2 && s.dist >= 9) sh += .3; if (id === "draw") sh += clamp((passRate({ ...s, diff: s.diff || 0 }) - .5) * 1.8, -1.2, .8) - (s.dist <= 3 ? .5 : 0); sh += (E.bias || {})[id] || 0; if (call === "goal" && s.yl > 10) sh -= .5;
  const q = tight < 1 ? memo("z" + P.stat + clamp(box, 6, 9) + Math.round(sh * 20) + "/" + tight, () => squeeze(runPmf(P.stat + clamp(box, 6, 9), sh), tight)) : runPmf(P.stat + clamp(box, 6, 9), sh); for (let i = 0; i < N; i++) g[i] = q[i]; if (D.high === 0 && s.yl > 15) { let m = 0; for (let i = 8 - LO; i < N; i++) { const k = g[i] * .4; g[i] -= k; m += k; } for (let j = 0; j < 8; j++) g[Math.min(N - 1, 14 + j * 6 - LO)] += m / 8; } return { g, inc: 0, int: [], fum: .007, sack: 0, scr: 0, oob: P.type === "out" ? .16 : .03, box, parts: [{ k: "run", p: 1 }] };
}
function pass(id, call, s, o, seen) {
  const P = PL.play(id), D = PL.DEF[call], cls = P.type, g = new Float64Array(N), int = [], parts = [], fam = D.family, look = P.look, bel = cls === "pa" ? believable(s) : 1, fitv = clamp(fitOf(id, call) - seen * .5 - (cls === "pa" ? (1 - bel) * 1.4 : 0), -3, 2.6), off = ((E.bias || {})[id] || 0) + ((E.dbias || {})[call] || 0) + (D.goal && s.yl > 10 ? 1.25 : 0); let inc = 0, sack = 0, scr = 0, fum = 0, oob = 0;
  let pr = PRESS[cls][clamp(D.rush, 3, 6) - 3] * (1 - .09 * (P.pro - PRO[cls])); if (D.rush > P.pro) pr += .16; if (D.sim) pr += .035; if (P.boot) pr *= D.blitz ? 1.15 : .86; if (cls === "pa") pr += (1 - bel) * .08; if (s.down >= 3 && s.dist >= 7 && cls !== "quick" && cls !== "screen") pr += .035; if (fitv > 0 && cls === "drop") pr -= .02 * fitv; pr = clamp(pr - .025 * (s.edge || 0), .05, .8);
  // the run part of a run-pass option
  let throws = 1; if (cls === "rpo") { const hand = D.box <= 6 ? .72 : D.box === 7 ? .45 : .2, r = run("iz", call, s, { form: P.form }, seen); throws = 1 - hand; for (let i = 0; i < N; i++) g[i] += r.g[i] * hand; fum += .007 * hand; parts.push({ k: "run", p: hand, box: D.box }); }
  const rz = s.yl <= 20 ? 1 : 0;
  [[1 - pr, 0], [pr, 1]].forEach(([w, hot]) => {
    w *= throws; const sk = hot ? SACKED[cls] * (1 + .1 * Math.max(0, D.rush - P.pro)) * (s.yl <= 3 ? .5 : s.yl <= 5 ? .8 : 1) : .004, sc = cls === "screen" || cls === "quick" || cls === "rpo" ? .012 : hot ? .085 : D.kind === "man" ? .078 : .05, away = hot ? .1 : .022;
    for (let i = 0; i < N; i++) g[i] += w * (sk * .93 * SACK[i] + sc * .99 * SCR[i]); sack += w * sk; scr += w * sc; fum += w * (sk * .07 + sc * .01); if (sk) parts.push({ k: "sack", p: w * sk, hot }); if (sc) parts.push({ k: "scramble", p: w * sc, hot }); inc += w * away; parts.push({ k: "away", p: w * away, hot });
    const left = 1 - sk - sc - away, t = []; let sum = 0;
    look.forEach((who, j) => {
      const r = PL.route(P.routes[who], 14, -1.1), k = PL.ROUTE_STAT[r.name] || "hitch", R = E.routes[k], air = Math.max(R.air, r.depth || 0); if (air > s.yl + 9) return; let v = [.44, .27, .16, .09, .05][j] || .04; v *= Math.exp(.12 * fitv * (j === 0 ? 1 : j === 1 ? .5 : 0)); if (hot) v *= Math.exp(-Math.max(0, air) / 16); if (s.down >= 3 && s.dist > 2 && cls !== "screen") v *= air >= s.dist - 1 ? 1.25 : .7; if (o.to === who) v *= 40; t.push({ who, j, k, R, air, v }); sum += v; });
    if (!t.length) { inc += w * left; parts.push({ k: "away", p: w * left, hot }); return; }
    t.forEach(x => {
      const p = w * left * x.v / sum, cv = (x.R.cv || {})[fam] || [0, 1, 1]; let L = logit(clamp(x.R.c, .02, .98)) + cv[0] + fitv * .28 * (x.j < 2 ? 1 : .5) + (hot ? -.74 : .235) + .14 * (s.edge || 0) + off; if (cls === "pa") L += .1 * bel - .16 * (1 - bel); if (rz) L -= x.air > 6 ? .3 : .12; if (s.yl <= 10) L -= TIGHT[s.yl]; if (s.down === 1 && !rz) L += .05; if (s.down === 2) L -= .1; if (s.down >= 3) L -= s.dist >= 7 ? .06 : s.dist >= 3 ? .22 : .14; if (id === "hail") L -= 1.5;
      const c = expit(L), f = clamp(cv[1], .85, 1.12) * (1 + .06 * fitv) * (D.high === 0 && s.yl > 15 ? 1.18 : 1) * (cls === "pa" ? 1 + .05 * bel : 1) * (rz ? .9 : .965), y = routePmf(x.k, f), i = clamp(x.R.i * clamp(cv[2], .75, 1.3) * (hot ? 1.3 : .87) * (1 - .13 * fitv) * (rz && x.air > 6 ? 1.15 : 1) * (s.yl <= 5 ? 1.6 : s.yl <= 10 ? 1.3 : 1) * (id === "hail" ? 3 : 1), .001, .3); const k = Math.max(0, 1 - c - i);
      for (let n = 0; n < N; n++) g[n] += p * c * .994 * y[n]; fum += p * c * .006; inc += p * k; int.push([x.air, p * i]); oob += p * c * (WIDE[x.k] || .05); parts.push({ k: "complete", p: p * c, to: x.who, hot, y }, { k: "incomplete", p: p * k, to: x.who, hot }, { k: "int", p: p * i, to: x.who, hot, air: x.air });
    });
  });
  return { g, inc, int, fum, sack, scr, oob, pr, box: D.box, parts };
}

/* ---------- values ---------- */
/* A situation for the values: { yl, down, dist, hs, gs, diff (lead of the offense), t1, t2 (timeouts), r2, ot }.
   val(s) is what it is worth to the offense: points, or the chance to win (0 to 1) when o.win */
const late = s => s.gs <= 600 || Math.abs(s.diff) >= 17 && s.gs <= 1800 || !!s.ot;
const flipS = (s, yl, hs) => { const d = s.hs - hs; return { ...s, yl, down: 1, dist: Math.min(10, yl), hs: Math.max(0, hs), gs: Math.max(0, s.gs - d), diff: -s.diff, t1: s.t2, t2: s.t1, r2: s.gs > 1800 ? !s.r2 : 0 }; };
function base(s, win) { if (!win) return s.hs <= 0 ? 0 : ep(s.yl, s.down, s.dist, s.hs); if (s.ot) return otWp(s); return wp(s); }
// overtime: both teams get the ball once, then the next points win
function otWp(s) { const e = ep(s.yl, s.down, s.dist, Math.max(400, s.gs)); if (s.ot === 1) return clamp(.47 + .062 * (e - 1.2), .03, .97); if (s.diff === 0) return clamp(.5 + .085 * (e - .2), .03, .97); return clamp(wp({ ...s, gs: 200, hs: 200, t1: 2, t2: 2 }), .02, .98); }
// after points: the other team gets the ball around its own 30
function scored(s, pts, hs, win) { if (!win) return pts; const d = s.hs - hs, gs = Math.max(0, s.gs - d); if (s.ot) { if (s.ot !== 1) return s.diff + pts > 0 ? .985 : s.diff + pts === 0 ? .42 : .02; return pts >= 6 ? .88 : .66; } if (gs <= 0) return s.diff + pts > 0 ? 1 : s.diff + pts === 0 ? .5 : 0; if (gs >= 130 && gs <= 1800) return DR.lead(s.diff + pts, gs); return 1 - wp({ yl: 70, down: 1, dist: 10, hs: Math.max(0, hs - 3), gs: Math.max(0, gs - 3), diff: -(s.diff + pts), t1: s.t2, t2: s.t1, r2: s.gs > 1800 ? !s.r2 : 0 }); }
const XP = .955, TWO = .485;
const tdVal = (s, hs, win) => { if (!win) return 6.97; const six = scored(s, 6, hs, 1), sev = scored(s, 7, hs, 1), eig = scored(s, 8, hs, 1); return Math.max(XP * sev + (1 - XP) * six, TWO * eig + (1 - TWO) * six); };
// the clock after a play: the play itself, then the wait if it keeps running. It stops at two minutes
function tick(hs, play, wait) { const a = hs - play; if (hs > 120 && a <= 120) return Math.max(0, a); const b = a - (wait || 0); return a > 120 && b < 120 ? 120 : Math.max(0, b); }
const RUNOFF = { normal: 32, hurry: 13, slow: 38 };
// the value of every possible gain, for one situation. tempo: how fast the next play starts
function table(s, o) {
  o = o || {}; const win = o.win == null ? late(s) : o.win, wait = RUNOFF[o.tempo || "normal"], v = new Float64Array(N), hsIn = tick(s.hs, 6, wait), hsOut = tick(s.hs, 6, 0), at = (g, hs) => {
    if (g >= s.yl) return tdVal(s, tick(s.hs, 7, 0), win); if (s.yl - g >= 100) return win ? 1 - clamp(wp({ ...flipS(s, 62, hs), diff: -(s.diff - 2) }), 0, 1) : -2 - 1; const yl = s.yl - g, d = s.hs - hs;
    if (g >= s.dist) return base({ ...s, yl, down: 1, dist: Math.min(10, yl), hs, gs: Math.max(0, s.gs - d) }, win); if (s.down === 4) return turn(100 - yl, tick(s.hs, 6, 0)); return base({ ...s, yl, down: s.down + 1, dist: s.dist - g, hs, gs: Math.max(0, s.gs - d) }, win); }, turn = (yl, hs) => { const f = flipS(s, clamp(yl, 1, 99), hs); if (s.ot === 1) f.ot = 2; return win ? 1 - base(f, 1) : -base(f, 0); };
  for (let i = 0; i < N; i++) { const g = i + LO; v[i] = g > s.yl + 3 ? v[i - 1] : at(g, hsIn); } const inc = s.down === 4 ? turn(100 - s.yl, hsOut) : base({ ...s, down: s.down + 1, hs: hsOut, gs: Math.max(0, s.gs - (s.hs - hsOut)) }, win);
  const pick = air => { const spot = s.yl - air, hs = tick(s.hs, 8, 0), yl = spot <= 0 ? 80 : clamp(100 - spot - 9, 2, 98); return .089 * (win ? 1 - tdVal(flipS(s, 50, hs), hs, 1) : -6.97) + .911 * turn(yl, hs); };
  return { v, inc, pick, fum: turn(clamp(100 - s.yl + 1, 1, 99), hsOut), win, turn, wait, outside: g => at(g, hsOut) };
}
function worth(d, t) { let x = d.inc * t.inc + d.fum * t.fum; const g = d.g, v = t.v; for (let i = 0; i < N; i++) if (g[i]) x += g[i] * v[i] * 1; let lost = 0; d.int.forEach(([a, p]) => { x += p * t.pick(a); lost += p; }); return x; }
// chances worth telling: getting the yards, losing the ball, a big gain
function chances(d, s) { let conv = 0, mean = 0, big = 0, neg = 0, mass = 0; const need = Math.min(s.dist, s.yl); for (let i = 0; i < N; i++) { const p = d.g[i], g = Math.min(i + LO, s.yl); if (!p) continue; mass += p; mean += p * g; if (i + LO >= need) conv += p; if (i + LO >= 20) big += p; if (i + LO <= 0) neg += p; } const int = d.int.reduce((a, b) => a + b[1], 0); return { conv, mean, big, neg, int, lost: int + d.fum, inc: d.inc, sack: d.sack, td: (() => { let t = 0; for (let i = s.yl - LO; i < N; i++) t += d.g[i]; return t; })() }; }

/* ---------- kicks ---------- */
const fgDist = yl => yl + 17; const fgProb = yl => { const d = fgDist(yl), [a, b, c] = E.fg; return clamp(expit(a + b * d + c * Math.max(0, d - 50) - Math.max(0, d - 59) * .2), 0, .995); };
function fgWorth(s, win) { const p = fgProb(s.yl), hs = tick(s.hs, 5, 0), f = flipS(s, clamp(100 - s.yl - 7, 1, 80), hs); if (s.ot === 1) f.ot = 2; return p * scored(s, 3, hs, win) + (1 - p) * (win ? 1 - base(f, 1) : -base(f, 0)); }
const puntQ = yl => { const a = clamp(Math.floor(yl / 5) * 5, 35, 95), b = Math.min(95, a + 5), k = clamp((yl - a) / 5, 0, 1); return E.punt[a].map((x, i) => x + (E.punt[b][i] - x) * k); };
function puntWorth(s, win) { const q = puntQ(s.yl), hs = tick(s.hs, 9, 0); let v = 0; for (let i = 0; i < 10; i++) { const own = clamp((q[i] + q[i + 1]) / 2, 1, 99), f = flipS(s, 100 - own, hs); if (s.ot === 1) f.ot = 2; v += (win ? 1 - base(f, 1) : -base(f, 0)) / 10; } return v; }

const api = { net, ep, wp, passRate, pmf, LO, N, outcome, worth, table, chances, late, tick, RUNOFF, fgProb, fgDist, fgWorth, puntWorth, puntQ, scored, tdVal, XP, TWO, believable, boxOf, fitOf, clamp, base, flipS, reset, useEndgame, wpNet, SACK, SCR, League: E };
if (node) module.exports = api; else root.Model = api;
})(typeof window === "undefined" ? globalThis : window);
