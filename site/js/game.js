/* A game: the state, the clock, the computer coaches, and the grading of every call. Pure logic, no page code. */
(function (root) {
"use strict";
const node = typeof module !== "undefined" && module.exports, PL = node ? require("./plays.js") : root.Plays, FT = node ? require("./fits.js") : root.Fits, M = node ? require("./model.js") : root.Model; if (node) require("./endgame.js");
const { LO, N, clamp } = M;
function rng(seed) { let a = seed >>> 0; const f = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.get = () => a; f.set = x => { a = x; }; return f; }
const pick = (w, r) => { const e = Array.isArray(w) ? w : Object.entries(w); let t = 0; e.forEach(x => { t += x[1]; }); let u = r() * t; for (const x of e) { u -= x[1]; if (u <= 0) return x[0]; } return e[e.length - 1][0]; };
const norm = w => { let t = 0; for (const k in w) t += w[k]; const o = {}; for (const k in w) if (w[k] / t > .0005) o[k] = w[k] / t; return o; };

/* ---------- the other teams ---------- */
const TEAMS = {
  gulls: { name: "Harbor Gulls", off: "balanced", def: "balanced", color: "#5aa2ff" }, hammers: { name: "Ironvale Hammers", off: "power", def: "blitz", color: "#ff6a3d" }, foxes: { name: "Northgate Foxes", off: "rpo", def: "disguise", color: "#ffb340" },
  moles: { name: "Millbrook Moles", off: "zone", def: "box", color: "#b18cff" }, herons: { name: "Bayview Herons", off: "balanced", def: "soft", color: "#4fd1c5" }, goats: { name: "Summit Goats", off: "shots", def: "man", color: "#ff5c8a" }, drifters: { name: "Dustwater Drifters", off: "air", def: "soft", color: "#e6d34a" }
};
const DEFS = {
  balanced: { name: "A bit of everything", say: "No strong habits. Read what you see before each snap.", w: {}, trick: .14 },
  blitz: { name: "Pressure", say: "They rush five or more far more often than most teams, most of all on third down.", w: { blitz1: 2.6, c0: 2.6, fire: 2.4 }, trick: .1 },
  disguise: { name: "Disguise", say: "They show one coverage and play another. Do not trust the safeties.", w: { sim: 5, c6: 1.6, t2: 1.6, c4: 1.3 }, trick: .5 },
  box: { name: "Stop the run first", say: "One safety deep and an extra man near the line on early downs.", w: { load: 3.2, c3: 1.4, c1: 1.3, c2: .4, c4: .4, c6: .4, m2: .4 }, trick: .08 },
  soft: { name: "Bend, don't break", say: "Two safeties deep and little blitzing. They want you to need twelve plays.", w: { c2: 1.7, t2: 2, c4: 2, c6: 1.7, drop8: 3, blitz1: .35, c0: .3, fire: .4 }, trick: .12 },
  man: { name: "Man to man", say: "Their cornerbacks follow your receivers everywhere.", w: { c1: 2.3, m2: 2.4, blitz1: 1.5, c0: 1.4, c3: .5, c2: .5, c4: .5, c6: .4, t2: .4 }, trick: .1 }
};
const OFFS = {
  balanced: { name: "A bit of everything", say: "They run and pass by the situation.", pass: 0, w: {} },
  air: { name: "Air raid", say: "They spread you out and throw, also on first down.", pass: .16, w: { mesh: 3, verts: 2, ycross: 2.4, stick: 2, slants: 1.4 } },
  zone: { name: "Outside zone and bootlegs", say: "The same picture every time: a run to the outside, or a fake of it.", pass: -.03, w: { oz: 3.6, boot: 4, leak: 3, yankee: 1.6, flood: 1.3 } },
  power: { name: "Power football", say: "Big bodies, pulling guards, and a pass when you fall asleep.", pass: -.13, w: { power: 3.5, duo: 2.6, counter: 3, iz: 1.2, papop: 1.6, yankee: 1.6 } },
  rpo: { name: "Options", say: "The quarterback decides after the snap. Watch who he reads.", pass: -.02, w: { glance: 3.6, read: 4, bubble: 2.4, iz: 1.4, jet: 2 } },
  shots: { name: "Deep shots", say: "Many short gains, and then one over your head.", pass: .04, w: { yankee: 3, verts: 2.2, dagger: 1.8, mills: 2.2, iz: 1.2 } }
};
/* A habit in one situation, on top of a style: "box+man3" is a team that stops the run first and plays man to man on third and medium.
   b: the situations (see bucket), w: calls they make more or less often there, pass: how much more they throw. short finishes "On 3rd & 3 to 6 they ..."
   to: where it ends, as a share of the calls: about as far as real teams went over four games in a row (tools/data/facts25.py) */
const TELLS = {
  man3: { d: 1, b: ["3m"], short: "play man to man", to: ["man", .9], w: { c1: 3.6, m2: 1.8, blitz1: 1.7, c0: 1.3, c3: .3, c2: .3, c4: .3, c6: .3, t2: .25, fire: .3, sim: .3, drop8: .3 } },
  zone3: { d: 1, b: ["3m"], short: "sit in zone", to: ["man", .27], w: { c1: .22, m2: .3, blitz1: .25, c0: .3, c3: 3, c2: 2.6, c4: 2.4, c6: 2.4, t2: 2.4, fire: 1.6, sim: 2 } },
  heat3: { d: 1, b: ["3l", "3x"], short: "send five or more", to: ["five", .8], w: { blitz1: 4, c0: 3.4, fire: 4, c1: .5, c2: .35, c3: .4, c4: .3, c6: .3, t2: .3, m2: .4, sim: .5, drop8: .2 } },
  rush3: { d: 1, b: ["3l", "3x"], short: "rush only three", to: ["three", .6], w: { drop8: 26, blitz1: .4, c0: .3, fire: .4 } },
  crowd1: { d: 1, b: ["1"], short: "put an eighth man near the line", to: ["box", .52], w: { load: 7, c1: 1.2, c3: .8, c2: .35, c4: .3, c6: .3, t2: .35, m2: .4, fire: .6, blitz1: .7 } },
  shell1: { d: 1, b: ["1"], short: "keep two safeties deep", to: ["two", .75], w: { c4: 3.4, c6: 3.2, c2: 3, t2: 2.4, m2: 1.4, c3: .35, c1: .35, load: .08, blitz1: .4, fire: .4 } },
  deep2: { d: 1, b: ["2l"], short: "keep two safeties deep", to: ["two", .83], w: { c2: 3.6, t2: 3.8, c6: 2.6, c4: 2.4, m2: 1.2, c1: .35, c3: .4, load: .1, blitz1: .3, fire: .4 } },
  red1: { d: 1, b: ["rz", "hz"], short: "play man to man", to: ["man", .9], w: { c1: 3, c0: 2.2, blitz1: 2.2, m2: 1.4, c3: .25, c2: .3, c4: .25, c6: .3, t2: .3, fire: .3, sim: .3, drop8: .2, load: .5 } },
  heat2: { d: 1, b: ["2m"], short: "send five or more", to: ["five", .8], w: { fire: 4, blitz1: 3.4, c0: 3, c1: .5, c3: .45, c2: .35, c4: .3, c6: .3, t2: .3, m2: .5, load: .5 } },
  pass1: { d: 0, b: ["1"], short: "throw", pass: .27, to: ["pass", .7], w: { stick: 2.4, slants: 2.4, hitches: 2, curlflat: 1.6 } },
  run1: { d: 0, b: ["1"], short: "run", pass: -.3, to: ["pass", .27], w: {} },
  run2: { d: 0, b: ["2l"], short: "run", pass: -.42, to: ["pass", .38], w: { draw: 7, iz: 1.4 } },
  shot2: { d: 0, b: ["2s"], short: "throw, and they throw deep", pass: .46, to: ["pass", .72], w: { yankee: 9, verts: 6, mills: 6, boot: 2, slants: .3, stick: .3, mesh: .3 } },
  cross3: { d: 0, b: ["3m"], short: "cross their receivers", w: { mesh: 7, levels: 3, texas: 1.6, slants: .6, stick: .4, snag: .3, smash: .3, curlflat: .3 } },
  corner3: { d: 0, b: ["3m"], short: "attack the corners", w: { smash: 6, flood: 5, outs: 2.4, mesh: .3, slants: .4, stick: .4, levels: .3 } },
  screen3: { d: 0, b: ["3l", "3x"], short: "throw screens", w: { slip: 11, bubble: 3, draw: 5, verts: .4, dagger: .4, ycross: .5, mills: .4 } },
  run3: { d: 0, b: ["3m"], short: "run", pass: -.45, to: ["pass", .52], w: { draw: 7, read: 2.4 } },
  redpass: { d: 0, b: ["rz", "hz"], short: "throw", pass: .32, to: ["pass", .78], w: { smash: 2.4, stick: 2, slants: 2, fade: 3 } }
};
const IN = { man: D => D.kind === "man", five: D => D.rush >= 5, three: D => D.rush <= 3, two: D => D.high === 2, box: D => D.box >= 8 };
// a share that went past its end is brought back to it, and the calls on both sides keep their order
function hold(w, [col, end], up) { let a = 0, all = 0; for (const d in w) { all += w[d]; if (IN[col](PL.DEF[d])) a += w[d]; } const x = a / all; if (x > 0 && x < 1 && (up ? x > end : x < end)) for (const d in w) w[d] *= IN[col](PL.DEF[d]) ? end / x : (1 - end) / (1 - x); }
// a style by name; one with habits is put together the first time it is asked for
const blends = new Map(), styleIn = (T, k) => { if (T[k]) return T[k]; if (typeof k !== "string" || !k.includes("+")) return T.balanced; const id = (T === DEFS ? "d " : "o ") + k; if (!blends.has(id)) { const [b, ...m] = k.split("+"), base = T[b] || T.balanced; blends.set(id, { ...base, tells: m.map(x => TELLS[x]).filter(t => t && !!t.d === (T === DEFS)) }); } return blends.get(id); };
const defOf = k => styleIn(DEFS, k), offOf = k => styleIn(OFFS, k), isStyle = k => typeof k === "string" && k.length < 40 && k.split("+").every((x, i) => i ? !!TELLS[x] : !!(DEFS[x] || OFFS[x]));

/* ---------- where are we ---------- */
const bucket = s => s.yl <= 5 ? "gl" : s.yl <= 10 ? "hz" : s.down <= 2 && s.yl <= 20 ? "rz" : s.down === 1 ? "1" : s.down === 2 ? (s.dist <= 3 ? "2s" : s.dist <= 7 ? "2m" : "2l") : s.dist <= 2 ? "3s" : s.dist <= 6 ? "3m" : s.dist <= 10 ? "3l" : "3x";
const need = s => Math.min(s.dist, s.yl);
// what the defense might be in before anybody lines up. s: situation, style, heavy: personnel on the field
const CODE = { C34: { c3: 1 }, C33: { drop8: 1 }, C35: { fire: 1 }, C36: { fire: .6, c0: .4 }, C13: { c1: 1 }, C14: { c1: 1 }, C15: { blitz1: 1 }, C16: { blitz1: .55, c0: .45 }, C23: { drop8: 1 }, C24: { c2: .56, t2: .26, sim: .18 }, C25: { fire: 1 }, C26: { fire: 1 }, C43: { drop8: 1 }, C44: { c4: 1 }, C45: { fire: 1 }, C46: { c0: 1 }, C63: { drop8: 1 }, C64: { c6: 1 }, C65: { fire: 1 }, "2M3": { m2: 1 }, "2M4": { m2: 1 }, "2M5": { m2: 1 }, C03: { c0: 1 }, C04: { c0: 1 }, C05: { c0: 1 }, C06: { c0: 1 } };
function defenseMix(s, style, form) {
  const st = defOf(style), m = M.League.mix[bucket(s)], w = {}, runP = 1 - M.passRate(s), heavy = form && ["iform", "offset", "ace", "goal", "wing"].includes(form), light = form && ["spread", "empty", "stack"].includes(form); for (const c in m) { const k = CODE[c]; if (k) for (const d in k) w[d] = (w[d] || 0) + m[c] * k[d]; }
  // eight in the box comes out of the single-high looks, more often when a run is likely
  const share = clamp((heavy ? .75 : light ? .06 : .32) * (.35 + runP * 1.3), 0, .9); w.load = ((w.c3 || 0) + (w.c1 || 0) * .35) * share; w.c3 = (w.c3 || 0) * (1 - share); w.c1 = (w.c1 || 0) * (1 - share * .35);
  if (s.yl <= 5) { const g = (w.c0 || 0) * .7 + (w.c1 || 0) * .35 + .06; w.goal = g * (heavy || s.yl <= 2 ? 1.5 : .8); w.c0 = (w.c0 || 0) * .3; w.c1 = (w.c1 || 0) * .65; }
  if (s.yl <= 12) { w.c4 = (w.c4 || 0) * .8; w.load *= 1.2; }
  const far = s.hs < 25 && s.yl > 40 && (s.gs > 1800 || s.diff < 0) || s.gs < 90 && s.diff <= -9 || s.down >= 3 && s.dist >= 18; if (far) { for (const d in w) w[d] *= .35; w.prevent = .5; w.drop8 = (w.drop8 || 0) + .1; } else if (s.gs < 120 && s.diff < 0 && s.diff >= -8) { w.prevent = .07; w.c0 = (w.c0 || 0) * .7; }
  if (s.gs < 150 && s.diff > 0 && s.gs > 0) { w.load = (w.load || 0) * 3 + .3; w.c0 = (w.c0 || 0) * 2 + .05; } // they must stop the run and get the ball back
  for (const d in st.w) if (w[d]) w[d] *= st.w[d]; if (st.tells && !far && s.gs > 150) st.tells.forEach(t => { if (t.b.includes(bucket(s))) { for (const d in t.w) if (w[d]) w[d] *= t.w[d]; if (t.to) hold(w, t.to, t.to[1] > .5); } }); return norm(w);
}
/* what the defense shows. Honest most of the time; otherwise the safeties stand somewhere else */
const HONEST = { c3: "c3", c1: "c1", blitz1: "c1", fire: "c3", load: "load", c2: "c2", t2: "c2", c4: "c4", c6: "c4", m2: "c2", sim: "c4", drop8: "c4", c0: "c0", goal: "goal", prevent: "prevent" };
const highOf = d => PL.DEF[d].high;
const FAKE = { 1: "c4", 2: "c3", 0: "c3" };
const SEE = 1; // how clearly the corners give away man or zone is settled in seen()
function showOf(call, trick, r) { if (call === "goal" || call === "prevent" || call === "load") return call; return r() < trick * (call === "c0" ? 1.4 : 1) ? FAKE[highOf(call)] : call; }
// what can be seen before the snap: safeties, men in the box, how the corners stand
function seen(call, show) { const D = PL.DEF[call], S = PL.DEF[show]; const high = S.high, box = call === "load" || call === "goal" ? D.box : high === 0 ? 8 : high === 1 ? 7 : D.box === 5 ? 5 : 6, tight = D.kind === "man" && call !== "m2" || call === "goal"; return { high: call === "prevent" ? 4 : high, box: call === "prevent" ? 4 : box, tight, squat: ["c2", "t2", "sim"].includes(call) && show === call }; }
const lookKey = v => `${v.high}|${v.box}|${v.tight ? 1 : 0}|${v.squat ? 1 : 0}`;
/* the chances of every defense once you have seen the look, and after a man in motion (which gives away man to man) */
function belief(mix, look, trick, motion) {
  const w = {}, k = lookKey(look); for (const c in mix) { const t = c === "goal" || c === "prevent" || c === "load" ? 0 : trick * (c === "c0" ? 1.4 : 1); let p = 0; if (lookKey(seen(c, c)) === k) p += 1 - t; if (t && lookKey(seen(c, FAKE[highOf(c)])) === k) p += t; if (motion != null) p *= (PL.DEF[c].kind === "man") === motion ? .95 : .05; if (p > 0) w[c] = mix[c] * p; } return Object.keys(w).length ? norm(w) : mix;
}

/* ---------- the offense of the computer ---------- */
const CALLS = { // how often a play is called: early downs, second and long or third and long, third and medium, short, near the goal line, hurry
  iz: [10, 2, 2, 7, 7, 1], oz: [9, 1.5, 1, 4, 3, .5], duo: [5, .6, .6, 6, 6, .3], power: [4, .5, .5, 6, 6, .2], counter: [4.4, 1, .8, 3, 4, .4], draw: [1.6, 3, 1.2, .2, .3, 1.4], toss: [2, .4, .5, 1.6, 2, .3], jet: [1.4, .3, .4, .8, 1.2, .1], read: [3, .8, 1, 3, 3, .4], sneak: [0, 0, 0, 9, 6, 0], trap: [1.4, .5, .3, .8, .5, .2],
  slants: [4, 2, 6, 5, 5, 5], stick: [4.6, 2.4, 6, 3, 3, 6], hitches: [4, 2, 3, 1, .6, 6], outs: [2.4, 1.2, 3, 1, .8, 6], snag: [2.6, 1.6, 4, 3, 5, 3], fade: [.4, .3, .5, .7, 4, .4], curlflat: [4, 4, 3.4, .8, .6, 4], mesh: [2.6, 4, 6, 4, 5, 3], smash: [2.4, 3.4, 3.4, .8, 2.6, 4], flood: [3, 4, 3.4, 1, 2.4, 3], levels: [2.6, 4, 3.2, .6, 1, 3.4], dagger: [3, 6, 2.6, .3, .2, 4], ycross: [3, 6, 3, .4, .5, 4], mills: [1.4, 3, 1, .2, .3, 1.6], verts: [2, 5, 1.6, .3, .4, 4], texas: [1.4, 2.4, 3.4, 1, 2, 2], hail: [0, 0, 0, 0, 0, 0],
  boot: [6, .8, .8, 4, 3, .4], yankee: [3.4, 1, .3, 1.4, .2, .3], leak: [1, .1, .1, .8, .6, 0], papop: [0, 0, 0, 1, 6, 0], glance: [4.4, .6, .8, 1.6, 2, .3], slip: [2.6, 4, 1.6, .3, .8, 1.6], bubble: [2.6, .8, .8, .8, .8, .6]
};
const col = s => s.gs < 130 && s.diff < 0 && s.yl > 6 || s.hs < 100 && s.gs > 1800 && s.yl > 8 && s.yl < 80 ? 5 : s.yl <= 5 ? 4 : s.down >= 3 && s.dist > 6 || s.down === 2 && s.dist > 10 ? 1 : s.down >= 3 && s.dist > 2 ? 2 : s.dist <= 2 && s.down >= 2 ? 3 : 0;
function offenseMix(s, style, go) {
  const st = offOf(style), c = col(s), w = {}, tl = st.tells && s.gs > 150 && !(s.hs < 100 && s.gs > 1800) ? st.tells.filter(t => t.b.includes(bucket(s))) : [], more = tl.reduce((x, t) => x + (t.pass || 0), 0); let pr = clamp(M.passRate(s) + st.pass * (s.down < 3 || s.dist < 3 ? 1 : .3) + more, .03, .98), a = 0, b = 0; tl.forEach(t => { if (t.to) pr = t.pass > 0 ? Math.min(pr, t.to[1]) : Math.max(pr, t.to[1]); }); if (s.gs < 60 && s.diff < 0) pr = s.yl <= 3 && s.gs > 15 ? .7 : .97;
  for (const id in CALLS) { let v = CALLS[id][c] * (st.w[id] || 1); tl.forEach(t => { v *= t.w[id] || 1; }); const P = PL.play(id); if (P.routes && s.yl < 12 && ["verts", "dagger", "yankee", "mills", "ycross"].includes(id)) v *= .1; if (v) { w[id] = v; if (PL.isPass(id)) a += v; else b += v; } } for (const id in w) w[id] *= PL.isPass(id) ? pr / a : (1 - pr) / b;
  if (s.gs < 12 && s.diff < 0 && s.diff >= -8 && s.yl > 35 && s.yl < 75 || s.hs < 7 && s.gs > 1800 && s.yl > 40 && s.yl < 70) return { hail: 1 }; return norm(w);
}
// formations a play can come from, so that the formation alone does not give the play away
const FROM = { gun22: ["gun22", "gun31"], gun31: ["gun31", "gun22"], single: ["single", "pistol"], ace: ["ace", "wing"], offset: ["offset", "iform"], iform: ["iform", "offset"], pistol: ["pistol", "gun22"], bunch: ["bunch", "gun31"], goal: ["goal"], victory: ["victory"], spread: ["spread"] }, OWN = .62;
// the long play-action shot is what makes the heavy sets more than a promise to run
const SHOT = [["ace", .36], ["iform", .3], ["offset", .24], ["wing", .1]];
const formsOf = id => { if (id === "yankee") return SHOT; const f = PL.play(id).form, l = PL.isRun(id) && id !== "sneak" && id !== "kneel" ? { iz: ["gun22", "gun31", "single", "ace", "pistol", "bunch"], oz: ["single", "ace", "gun22", "pistol"], duo: ["ace", "single", "gun22", "wing"], counter: ["gun22", "gun31", "single"], power: ["offset", "iform", "ace"], draw: ["gun22", "gun31"], toss: ["single", "ace"], jet: ["gun22"], read: ["gun22", "gun31", "pistol"], trap: ["iform", "single"] }[id] : FROM[f] || [f]; return l.map((x, i) => [x, l.length === 1 ? 1 : i === 0 ? OWN : (1 - OWN) / (l.length - 1)]); };
function formBelief(mix, form) { const w = {}; for (const id in mix) { const f = formsOf(id).find(x => x[0] === form); if (f) w[id] = mix[id] * f[1]; } return Object.keys(w).length ? norm(w) : mix; }

/* ---------- the state of a game ---------- */
/* side 0 is you, side 1 the other team. yl: yards to the end zone the offense attacks */
function create(o) {
  o = o || {}; const q = o.qlen || 900, s = { q: o.q || 1, clock: o.clock == null ? q : o.clock, qlen: q, score: o.score ? o.score.slice() : [0, 0], poss: o.poss || 0, yl: o.yl || 70, down: o.down || 1, dist: o.dist || 10, to: o.to ? o.to.slice() : [3, 3], run: !!o.run, half2: o.half2 == null ? 1 : o.half2, edge: o.edge ? o.edge.slice() : [0, 0], need: o.need || "", opp: o.opp || "gulls", playoff: !!o.playoff, ...(o.prac ? { prac: o.prac } : {}), over: 0, ot: 0, snaps: 0, used: [{}, {}], drive: 0, warned: (o.clock == null ? q : o.clock) <= 120 && (o.q === 2 || o.q === 4), done: 0 };
  s.dist = Math.min(s.dist, s.yl); return s;
}
const halfLeft = s => s.q === 5 ? s.clock : s.clock + (s.q === 1 || s.q === 3 ? s.qlen : 0), gameLeft = s => s.q === 5 ? s.clock : s.clock + Math.max(0, 4 - s.q) * s.qlen;
// the situation as the model wants it, for the team with the ball. Short quarters are stretched, so 6-minute quarters feel like a game
function sit(s) { const k = 900 / s.qlen, late = s.q === 4 || s.q === 5 || s.q === 2, hl = halfLeft(s), gl = gameLeft(s); return { yl: s.yl, down: s.down, dist: s.dist, hs: late ? hl : Math.min(1800, hl * k), gs: s.q === 5 ? s.clock : s.q === 4 ? gl : s.clock + Math.max(0, 4 - s.q) * 900 * (k > 1 ? .8 : 1) + (s.q === 2 ? 0 : 0), diff: s.score[s.poss] - s.score[1 - s.poss], t1: s.to[s.poss], t2: s.to[1 - s.poss], edge: s.edge ? s.edge[s.poss] : 0, ...(s.prac ? { prac: s.poss ? { d: s.prac.d } : { o: s.prac.o } } : {}), r2: s.q <= 2 && s.half2 === s.poss ? 1 : 0, ot: s.q === 5 ? (s.ot || 1) : 0 }; }
const other = p => 1 - p, clone = s => JSON.parse(JSON.stringify(s));
const isLate = s => s.q === 2 || s.q >= 4;

/* ---------- time ---------- */
// run the clock; stops at the two-minute warning. Returns true when the quarter is over
function burn(s, sec, ev, live) { if (s.done) return; const a = s.clock, b = Math.max(0, a - sec); if (isLate(s) && !s.warned && a > 120 && b <= 120) { s.warned = 1; s.run = false; s.clock = live ? b : 120; ev && ev.push({ k: "warning" }); return; } s.clock = b; }
function quarterEnd(s, ev, r) {
  if (s.clock > 0 || s.done) return; s.run = false;
  if (s.q === 1 || s.q === 3) { s.q++; s.clock = s.qlen; s.warned = 0; ev.push({ k: "quarter", q: s.q }); return; }
  if (s.q === 2) { s.q = 3; s.clock = s.qlen; s.warned = 0; s.to = [3, 3]; ev.push({ k: "half" }); s.need = ""; kickoff(s, other(s.half2), ev, r); return; }
  if (s.q === 4 && s.score[0] === s.score[1]) { s.q = 5; s.clock = s.playoff ? 900 : 600; s.ot = 1; s.otHad = 0; s.warned = 0; s.to = [2, 2]; const first = r() < .5 ? 0 : 1; s.otFirst = first; ev.push({ k: "overtime", first }); s.need = ""; kickoff(s, other(first), ev, r); return; }
  if (s.q === 5 && s.playoff && s.score[0] === s.score[1]) { s.clock = 900; ev.push({ k: "overtime", again: 1 }); return; } s.done = 1; s.need = ""; ev.push({ k: "final" });
}
function useTimeout(s, side) { if (s.to[side] <= 0) return false; s.to[side]--; s.run = false; return true; }

/* ---------- kicks and points ---------- */
const qdraw = (q, r) => { const x = r() * (q.length - 1), i = Math.min(q.length - 2, Math.floor(x)), u = i === q.length - 2 ? Math.pow(x - i, 3) : x - i; return q[i] + (q[i + 1] - q[i]) * u; };
function setBall(s, side, yl) { s.poss = side; s.yl = clamp(Math.round(yl), 1, 99); s.down = 1; s.dist = Math.min(10, s.yl); s.run = false; s.drive++; }
// side kicks off
function kickoff(s, side, ev, r, onside) {
  if (s.done) return; if (onside) { const got = r() < .09; ev.push({ k: "onside", side, got }); burn(s, 3, ev, 1); if (got) setBall(s, side, 54); else setBall(s, other(side), 46); return; }
  const own = Math.round(qdraw(M.League.ko, r)); if (own >= 99) { ev.push({ k: "kickoff", side, td: 1 }); burn(s, 12, ev, 1); points(s, other(side), 6, ev); s.need = "try"; s.tryBy = other(side); return; } const back = own !== 35 && own !== 20; ev.push({ k: "kickoff", side, own, back }); if (back) burn(s, 6, ev, 1); setBall(s, other(side), 100 - own);
}
function points(s, side, n, ev) { s.score[side] += n; ev.push({ k: "score", side, n }); }
// does the game end right here in overtime
function otCheck(s, ev, why) {
  if (s.q !== 5 || s.done) return; const d = s.score[0] !== s.score[1]; if (s.ot === 1) { if (why === "safety") { s.done = 1; ev.push({ k: "final" }); } return; } if (d) { s.done = 1; s.need = ""; ev.push({ k: "final" }); }
}
const otNext = s => { if (s.q === 5 && s.ot < 3) s.ot++; };
/* after a touchdown: one point by kick or two by a play. how: "kick", "two" */
function doTry(s, how, r, ev) {
  const side = s.tryBy, ok = r() < (how === "two" ? M.TWO : M.XP); if (ok) s.score[side] += how === "two" ? 2 : 1; ev.push({ k: "try", side, how, ok }); s.need = ""; if (s.q === 5 && s.ot !== 1) { otCheck(s, ev); if (s.done) return; } nextKick(s, side, ev, r);
}
// after points the other team gets the ball, also when a quarter ends on that play. A new half and overtime have a kickoff of their own
function nextKick(s, side, ev, r) { if (s.clock <= 0) { const q = s.q; quarterEnd(s, ev, r); if (s.done || q === 2 || q === 4) return; } otNext(s); s.kicker = side; s.need = "kick"; }
// the kickoff after points; the choice between deep and onside is the kicking coach's
function doKick(s, onside, r, ev) { s.need = ""; kickoff(s, s.kicker, ev, r, onside); if (s.need !== "try") quarterEnd(s, ev, r); } // a kick brought all the way back still gets its try
function turnover(s, ownYl, ev, r) { setBall(s, other(s.poss), 100 - ownYl); if (s.q === 5) { if (s.ot === 1) otNext(s); else { otCheck(s, ev); otNext(s); } } }

/* ---------- a snap ---------- */
/* c: { off, def, form, tempo, seen, goFor }. Returns the events and what happened, and changes the state */
function sample(d, r) {
  let u = r(); const list = d.parts, tot = list.reduce((a, b) => a + b.p, 0); u *= tot; let x = list[list.length - 1]; for (const q of list) { u -= q.p; if (u <= 0) { x = q; break; } } return x;
}
const drawPmf = (g, r) => { let t = 0; for (let i = 0; i < N; i++) t += g[i]; let u = r() * t; for (let i = 0; i < N; i++) { u -= g[i]; if (u <= 0) return i + LO; } return 0; };
function snap(s, c, r) {
  const ev = [], S = sit(s), before = clone(s), P = PL.play(c.off), pass = PL.isPass(c.off); s.snaps++; const side = s.poss, foe = other(side);
  // the wait before the snap
  if (s.run) { burn(s, M.RUNOFF[c.tempo || "normal"] + Math.round(r() * 4 - 2), ev); if (s.clock <= 0) { quarterEnd(s, ev, r); return { ev, none: 1, before }; } }
  const u = s.used[side]; const res = { off: c.off, def: c.def, side, down: before.down, dist: before.dist, yl: before.yl, q: before.q, clock: s.clock };
  // a flag before the snap
  const early = c.off === "kneel" || c.clean ? 1 : r(); if (early < .0165) { const n = Math.min(5, Math.floor((99 - s.yl) / (99 - s.yl > 9 ? 1 : 2))); s.yl += n; s.dist += n; s.run = false; return { ...res, ev, before, flag: "false start", on: side, kind: "flag", yards: -n, dead: 1 }; } if (early < .021) { const n = Math.min(5, s.yl > 10 ? 5 : Math.floor(s.yl / 2)); s.yl -= n; s.dist -= n; if (s.dist <= 0) { s.down = 1; s.dist = Math.min(10, s.yl); } s.run = false; return { ...res, ev, before, flag: "encroachment", on: foe, kind: "flag", yards: n, dead: 1 }; }
  const d = M.outcome(c.off, c.def, S, { form: c.form, seen: c.seen }), x = c.force || sample(d, r); let gain = 0, kind = "", to = "", t = 5 + r() * 2; res.hot = !!x.hot;
  if (x.k === "kneel") { kind = "kneel"; gain = -1; t = 3; } else if (x.k === "run") { kind = P.keep && r() < (["c1", "m2", "blitz1", "c0", "load"].includes(c.def) ? .42 : .22) ? "keep" : "run"; gain = drawPmf(c.off === "glance" ? M.outcome("iz", c.def, S, { form: "pistol" }).g : d.g, r); } else if (x.k === "sack") { kind = "sack"; gain = Math.min(-1, drawPmf(M.SACK, r)); } else if (x.k === "scramble") { kind = "scramble"; gain = drawPmf(M.SCR, r); }
  else if (x.k === "complete") { kind = "complete"; to = x.to; gain = drawPmf(x.y, r); } else if (x.k === "int") { kind = "int"; to = x.to; } else if (x.k === "away") { kind = "away"; t = 5; } else { kind = "incomplete"; to = x.to; t = 5; }
  gain = Math.min(gain, s.yl); if (s.yl - gain >= 100) gain = s.yl - 100; let lost = kind === "int" ? "int" : ""; const fp = kind === "sack" ? .07 : kind === "kneel" ? 0 : ["run", "keep", "scramble"].includes(kind) ? (c.off === "sneak" ? .006 : .008) : kind === "complete" ? .006 : 0; if (!lost && gain < s.yl && r() < fp) lost = "fumble";
  Object.assign(res, { kind, to, gain, lost, ev, before });
  // a flag during the play
  const f = r(); let flag = null; if (kind !== "kneel" && !c.clean) { if (f < .021) flag = { name: "holding", on: side, n: -10, redo: 1 }; else if (f < .0225 && pass) flag = { name: "offensive pass interference", on: side, n: -10, redo: 1 }; else if (f < .031 && pass && kind !== "complete") flag = { name: "pass interference", on: foe, n: clamp(x.air == null ? 12 : Math.round(x.air), 1, 45), first: 1, spot: 1 }; else if (f < .038 && pass) flag = { name: "defensive holding", on: foe, n: 5, first: 1 }; else if (f < .0415 && pass) flag = { name: "roughing the passer", on: foe, n: 15, first: 1, add: kind === "complete" }; else if (f < .0455) flag = { name: "unnecessary roughness", on: foe, n: 15, first: 1, add: !lost && !["int", "incomplete", "away"].includes(kind) }; else if (f < .049 && kind !== "sack") flag = { name: "face mask", on: foe, n: 15, first: 1, add: ["run", "complete", "keep", "scramble"].includes(kind) }; }
  const oob = !lost && gain < s.yl && (kind === "scramble" ? r() < .3 : kind === "complete" || kind === "run" || kind === "keep" ? r() < clamp(d.oob * (kind === "complete" ? 1.3 : 1) * (S.hs < 120 && S.diff <= 0 ? 1.5 : 1), 0, .7) : false); res.oob = oob; res.time = t; res.flag = flag ? flag.name : ""; res.flagOn = flag ? flag.on : -1; res.F = flag;
  if (flag) { // both versions of the play: with and without the penalty
    const a = clone(s), b = clone(s); enforce(a, res, flag, r, []); finish(b, res, rng(1 + Math.floor(r() * 1e9)), []); const team = other(flag.on), va = worthTo(a, team), vb = worthTo(b, team); res.accept = va >= vb; res.va = va; res.vb = vb; res.choice = 1; res.chooser = team; return res;
  }
  finish(s, res, r, ev); return res;
}
// what a state is worth to a team, on the scale of the grades
function worthTo(s, side) { if (s.done) return s.score[side] > s.score[1 - side] ? 1 : s.score[side] === s.score[1 - side] ? .5 : 0; const S = sit(s), win = 1; if (s.need === "try") return side === s.tryBy ? M.tdVal({ ...S, diff: s.score[s.tryBy] - s.score[1 - s.tryBy] - 6, t1: 3, t2: 3 }, S.hs, 1) : 1 - M.tdVal({ ...S, diff: s.score[s.tryBy] - s.score[1 - s.tryBy] - 6 }, S.hs, 1); if (s.need === "kick") { const v = M.wp({ ...S, yl: 70, down: 1, dist: 10, diff: s.score[1 - s.kicker] - s.score[s.kicker] }); return side === s.kicker ? 1 - v : v; } const v = M.base(S, win); return side === s.poss ? v : 1 - v; }
function enforce(s, res, F, r, ev) { // the penalty counts, the play may not
  burn(s, res.time, ev, 1); s.run = false; const base = F.add ? s.yl - Math.max(0, res.gain) : s.yl; let n = F.n; if (n > 0) { if (F.spot) n = Math.min(n, base - 1); else n = Math.min(n, base - n < 1 ? Math.floor(base / 2) : n); } else n = -Math.min(-n, Math.floor((99 - base) / (99 - base > 19 ? 1 : 2))); s.yl = clamp(base - n, 1, 99); if (F.first || res.dist - (res.yl - s.yl) <= 0) { s.down = 1; s.dist = Math.min(10, s.yl); } else s.dist = Math.min(s.yl, res.dist + (s.yl - res.yl)); quarterEnd(s, ev, r);
}
// the coach of the fouled team decides
function decide(s, res, accept, r) { const ev = res.ev; if (accept) { res.accepted = 1; enforce(s, res, res.F, r, ev); } else { res.accepted = 0; finish(s, res, r, ev); } res.choice = 0; return res; }
function finish(s, res, r, ev) {
  const { kind, gain } = res, side = s.poss, foe = other(side); burn(s, res.time, ev, 1); s.run = false; const u = s.used[side]; u[res.off] = [...(u[res.off] || []), s.snaps].slice(-4);
  if (kind === "int") { const air = (M.League.routes[PL.ROUTE_STAT[PL.route((PL.play(res.off).routes[res.to] || "hitch"), 14, 0).name]] || { air: 10 }).air, spot = s.yl - Math.max(-3, air), back = r() < .089; if (back) { res.picksix = 1; points(s, foe, 6, ev); s.need = "try"; s.tryBy = foe; return end(s, ev, r, 1); } const own = spot <= 0 ? 20 : clamp(spot + Math.round(r() * 18), 1, 97); turnover(s, own, ev, r); return end(s, ev, r); }
  if (res.lost === "fumble") { const spot = clamp(s.yl - gain, 1, 99); turnover(s, spot, ev, r); return end(s, ev, r); }
  if (gain >= s.yl) { res.td = 1; s.yl = 1; points(s, side, 6, ev); s.need = "try"; s.tryBy = side; if (s.q === 5 && s.ot !== 1 && s.score[side] > s.score[foe]) { s.done = 1; s.need = ""; ev.push({ k: "final" }); return; } return end(s, ev, r, 1); }
  if (s.yl - gain >= 100) { res.safety = 1; points(s, foe, 2, ev); if (s.q === 5) { s.done = 1; ev.push({ k: "final" }); return; } s.need = ""; ev.push({ k: "freekick" }); setBall(s, foe, 62); return end(s, ev, r); }
  s.yl -= gain; if (kind === "incomplete" || kind === "away") { s.down++; } else { s.run = !(res.oob && isLate(s) && (s.q === 2 && s.clock <= 120 || s.q >= 4 && s.clock <= 300)); if (gain >= s.dist) { s.down = 1; s.dist = Math.min(10, s.yl); res.first = 1; } else { s.down++; s.dist -= gain; } if (s.warnedNow) s.run = false; if (ev.some(e => e.k === "warning")) s.run = false; }
  if (s.down > 4) { res.downs = 1; turnover(s, s.yl, ev, r); } return end(s, ev, r);
}
function end(s, ev, r, hold) { if (hold && s.need === "try") return; quarterEnd(s, ev, r); if (s.q === 5 && !s.done && s.ot > 2 && s.score[0] !== s.score[1]) { s.done = 1; ev.push({ k: "final" }); } }
function punt(s, r) { const ev = [], before = clone(s), side = s.poss; if (s.run) burn(s, 30, ev); if (s.clock <= 0) { quarterEnd(s, ev, r); return { ev, none: 1, before }; } const own = Math.round(qdraw(M.puntQ(s.yl), r)); burn(s, 9, ev, 1); const res = { kind: "punt", side, before, ev, own }; if (own >= 96 && s.yl > 60) { points(s, other(side), 6, ev); res.back = 1; s.need = "try"; s.tryBy = other(side); return res; } res.net = 100 - own - (100 - s.yl); turnover(s, clamp(own, 1, 90), ev, r); quarterEnd(s, ev, r); return res; }
function fieldGoal(s, r, tempo) { const ev = [], before = clone(s), side = s.poss; if (s.run) burn(s, tempo === "wait" ? Math.max(0, Math.min(38, s.clock - 3)) : 25, ev); const p = M.fgProb(s.yl), ok = r() < p; burn(s, 5, ev, 1); const res = { kind: "fg", side, before, ev, ok, p, dist: M.fgDist(s.yl) }; if (ok) { points(s, side, 3, ev); if (s.q === 5 && s.ot !== 1) { otCheck(s, ev); if (s.done) return res; } nextKick(s, side, ev, r); } else { turnover(s, clamp(s.yl + 7, 20, 99), ev, r); quarterEnd(s, ev, r); } return res; }
function spike(s) { const ev = [], before = clone(s); burn(s, 6, ev); s.run = false; s.down++; s.dist = s.dist; const res = { kind: "spike", side: s.poss, before, ev }; if (s.clock <= 0) quarterEnd(s, ev, rng(7)); else if (s.down > 4) turnover(s, s.yl, ev, rng(7)); return res; }

/* ---------- grading ---------- */
/* A call is best when it is close to the top, fine when it costs little, a mistake when it costs a lot for what is at stake.
   stake: the difference between making the yards and gaining nothing */
const LIMIT = { pts: [.05, .18, .045, .15], win: [.006, .02, .05, .17] };
const limits = (win, stake) => { const L = win ? LIMIT.win : LIMIT.pts; return [Math.max(L[0], L[2] * (stake || 0)), Math.max(L[1], L[3] * (stake || 0))]; };
const DEFENSE = .4; // coverages differ less from each other than plays do, so the limits are tighter
const gradeOf = (loss, win, stake) => { const L = limits(win, stake); return loss <= L[0] ? "best" : loss <= L[1] ? "ok" : "mistake"; };
const stakeOf = (T, S) => { const n = Math.min(S.dist, S.yl); return Math.max(0, T.v[n - LO] - T.v[-LO]); };
const SHEET = [...Object.keys(PL.RUN), ...Object.keys(PL.PASS)];
const seenLately = (s, id) => Math.max(0, (s.used[s.poss][id] || []).filter(n => s.snaps - n < 12).length - 1);
// every option the offense has here with its value. bel: chances of each defense
// also: one more play to weigh, for plays the student drew
function rankOff(s, bel, tempo, also) {
  const S = sit(s), win = M.late(S), T = M.table(S, { win, tempo: s.run || 1 ? tempo || "normal" : "normal" }), out = []; (also && PL.OWN[also] ? [...SHEET, also] : SHEET).forEach(id => { let v = 0; for (const d in bel) { const o = M.outcome(id, d, S, { seen: seenLately(s, id) }), w = bel[d]; v += w * M.worth(o, T); } out.push({ id, v }); });
  if (s.down === 4) { if (S.yl <= 50) out.push({ id: "fg", v: M.fgWorth(S, win) }); if (S.yl >= 35) out.push({ id: "punt", v: M.puntWorth(S, win) }); }
  if (s.run && s.down < 4 && isLate(s) && s.clock < 120 && S.diff <= 0) out.push({ id: "spike", v: M.base({ ...S, down: s.down + 1, hs: Math.max(0, S.hs - 6), gs: Math.max(0, S.gs - 6) }, win) }); if (s.down < 4 && S.yl <= 45 && s.clock < 40 && isLate(s)) out.push({ id: "fg", v: M.fgWorth(S, win) });
  out.sort((a, b) => b.v - a.v); return { list: out, win, S, stake: stakeOf(T, S) };
}
// chances of one play against a belief
function odds(s, id, bel) { const S = sit(s), a = { conv: 0, mean: 0, big: 0, neg: 0, lost: 0, inc: 0, sack: 0, td: 0, int: 0 }; if (!PL.play(id)) return a; for (const d in bel) { const c = M.chances(M.outcome(id, d, S, { seen: seenLately(s, id) }), S); for (const k in a) a[k] += bel[d] * c[k]; } return a; }
// the defense: every call against what the offense may do
const DLIST = ["c3", "c1", "c2", "t2", "c4", "c6", "m2", "blitz1", "c0", "fire", "sim", "load", "drop8", "goal", "prevent"];
function rankDef(s, mix, form) { const S = sit(s), win = M.late(S), T = M.table(S, { win }), out = DLIST.map(d => { let v = 0; for (const id in mix) v += mix[id] * M.worth(M.outcome(id, d, S, { form }), T); return { id: d, v: win ? 1 - v : -v }; }); out.sort((a, b) => b.v - a.v); return { list: out, win, S, stake: stakeOf(T, S) }; }
const oddsDef = (s, d, mix, form) => { const S = sit(s), a = { conv: 0, mean: 0, big: 0, sack: 0, td: 0, lost: 0 }; for (const id in mix) { const c = M.chances(M.outcome(id, d, S, { form }), S); for (const k in a) a[k] += mix[id] * c[k]; } return a; };

/* ---------- decisions of the computer coach ---------- */
function computerOffense(s, style, r) {
  const S = sit(s), mix = offenseMix(S, style); const lead = S.diff > 0, g = gameLeft(s); if (s.q === 4 && lead && canKneel(s)) return { off: "kneel", form: "victory", tempo: "slow", mix: { kneel: 1 } };
  // real coaches want a clear gain before they go for it, above all in their own half, and they rarely try kicks of 57 yards and more
  if (s.down === 4) { const win = M.late(S), bel = defenseMix(S, "balanced"), best = rankOff(s, bel).list, go = best.find(x => PL.play(x.id)), far = S.yl > 60 ? 1.6 : S.yl > 42 ? 1.15 : .22, k = (win ? .02 * (.6 + far) : far) * (.6 + .8 * r()), long = S.yl > (r() < .3 ? 42 : 38) && !(S.hs < 40 || win && S.gs < 120 && S.diff >= -3 && S.diff <= 0), fg = best.find(x => x.id === "fg"), pu = best.find(x => x.id === "punt"), kick = [long && pu ? null : fg, pu].filter(Boolean).sort((a, b) => b.v - a.v)[0]; const must = s.q >= 4 && S.diff < 0 && (S.gs < 120 && S.diff < -3 || S.gs < 45 && (!fg || M.fgProb(S.yl) < .2)); if (kick && !must && kick.v + k > go.v) return { kick: kick.id }; }
  if (isLate(s) && s.clock <= 6 && S.yl <= 45 && (s.q === 2 || S.diff >= -3 && S.diff <= 0)) return { kick: "fg" }; if (s.q === 4 && s.clock <= 25 && S.yl <= 35 && S.diff >= -2 && S.diff <= 0 && s.down >= 2) return { kick: "fg", tempo: "wait" };
  const id = pick(mix, r), form = pick(formsOf(id), r), tempo = tempoFor(s, S); return { off: id, form, tempo, mix };
}
function tempoFor(s, S) { const g = gameLeft(s); if (s.q === 4 && S.diff > 0 && g < 360) return "slow"; if (s.q === 4 && S.diff < 0 && (g < 150 || S.diff < -8 && g < 420) || s.q === 4 && S.diff === 0 && g < 90 && S.yl > 25 || s.q === 2 && s.clock < 110 && S.yl < 80) return "hurry"; if (s.q === 5) return "normal"; return "normal"; }
// can the leader run out the clock with kneel-downs alone
function canKneel(s) { const S = sit(s); if (S.diff <= 0 || s.q < 4) return false; let left = s.clock, t = S.t2, downs = 4 - s.down + (s.down <= 4 ? 1 : 0), warn = !s.warned && s.clock > 120; if (s.run) { left -= 38; if (warn && left < 120) { left = 120; warn = false; } } for (let i = 0; i < downs && left > 0; i++) { left -= 3; if (i === downs - 1) break; if (t > 0) { t--; continue; } if (warn && left - 40 < 120) { left = Math.min(left, 120); warn = false; continue; } left -= 40; } return left <= 0; }
function computerDefense(s, style, form, r) { const S = sit(s), st = defOf(style), mix = defenseMix(S, style, form), call = pick(mix, r), show = showOf(call, st.trick, r); return { call, show, mix, look: seen(call, show), trick: st.trick }; }
// does the computer stop the clock now
function wantsTimeout(s, side) { if (!s.run || s.to[side] <= 0 || s.done || s.need) return false; const S = sit(s), mine = s.poss === side, d = mine ? S.diff : -S.diff; if (s.q === 4 && d < 0 && d >= -16) { if (mine) return s.clock < 75 && (s.clock > 8 || S.yl > 45); return s.clock < 200 && s.clock > 20 && !(s.clock > 120 && s.clock < 135); } if (s.q === 2 && mine && s.clock < 60 && S.yl < 60) return true; if (s.q === 4 && d === 0 && mine && s.clock < 40 && S.yl < 60) return true; return false; }
function computerTry(s) { const side = s.tryBy, d = s.score[side] - s.score[1 - side]; if (s.q < 4 && !(s.q === 3 && s.clock < 300)) return "kick"; const S = { ...sit(s), diff: d - 6, t1: 3, t2: 3 }, hs = halfLeft(s), one = M.XP * M.scored(S, 7, hs, 1) + (1 - M.XP) * M.scored(S, 6, hs, 1), two = M.TWO * M.scored(S, 8, hs, 1) + (1 - M.TWO) * M.scored(S, 6, hs, 1); return two > one + .002 ? "two" : "kick"; }
const wantsOnside = s => { const d = s.score[s.kicker] - s.score[1 - s.kicker]; return s.q === 4 && d < 0 && (s.clock < 130 && s.to[s.kicker] < 2 || s.clock < 70 || d < -8 && s.clock < 240); };

/* ---------- the numbers behind the calculators and the printed cards ---------- */
// one fourth down for an average offense that mixes its plays the normal way
function fourth(yl, d, o) {
  const s = create({ q: o.q, clock: o.clock, score: o.score, down: 4, dist: d, yl, to: [3, 3] }), S = sit(s), dm = defenseMix(S, "balanced"), om = offenseMix(S, "balanced"), R = rankOff(s, dm), L = new Map(R.list.map(x => [x.id, x.v])); let v = 0, w = 0, cv = 0;
  for (const id in om) if (PL.play(id) && L.has(id)) { v += om[id] * L.get(id); w += om[id]; cv += om[id] * odds(s, id, dm).conv; }
  const hs = S.hs, win = R.win, go = v / w, conv = cv / w, no = win ? 1 - M.wp({ yl: 100 - yl, down: 1, dist: Math.min(10, 100 - yl), hs, gs: S.gs, diff: -S.diff, t1: S.t2, t2: S.t1, r2: 0 }) : -M.ep(100 - yl, 1, Math.min(10, 100 - yl), hs);
  // yes: what a play that makes it is worth on average, which is more than the spot at the line
  return { go, conv, fg: M.fgDist(yl) <= 64 ? M.fgWorth(S, win) : null, punt: yl >= 34 ? M.puntWorth(S, win) : null, win, yes: no + (go - no) / Math.max(.01, conv), no };
}
// they lead, run three times and punt: how much is left when you get the ball, with n0 timeouts used on defense. Five seconds for a play, 40 between two, 10 for the punt, a free stop at 2:00
function threeRuns(t0, n0) { let t = t0, warn = t0 > 120, k = n0; const L = []; for (let i = 1; i <= 3 && t > 0; i++) { t = Math.max(0, t - 5); L.push([`They run on ${["", "1st", "2nd", "3rd"][i]} down`, t]); if (k > 0) { k--; L.push(["You call a timeout", t]); } else if (warn && t - 40 < 120) { t = Math.min(t, 120); warn = false; L.push(["Two-minute warning", t]); } else { t = Math.max(0, t - 40); L.push(["The clock runs", t]); } if (t <= 120) warn = false; } if (t > 0) { t = Math.max(0, t - 10); L.push(["They punt", t]); } return { t, L }; }

/* ---------- a drive of the computer that is not shown ---------- */
function simDrive(s, offStyle, defStyle, r, log) { const d0 = s.drive, side = s.poss; let n = 0; const start = s.yl; while (!s.done && !s.need && s.drive === d0 && s.poss === side && n++ < 40) { if (wantsTimeout(s, side)) useTimeout(s, side); else if (wantsTimeout(s, 1 - side)) useTimeout(s, 1 - side); const o = computerOffense(s, offStyle, r); let x; if (o.kick === "fg") x = fieldGoal(s, r, o.tempo); else if (o.kick === "punt") x = punt(s, r); else { const D = computerDefense(s, defStyle, o.form, r); x = snap(s, { off: o.off, form: o.form, def: D.call, tempo: o.tempo, seen: seenLately(s, o.off) }, r); if (x.choice) decide(s, x, x.accept, r); } log && log.push(x); } return { side, start, n }; }

[TEAMS, DEFS, OFFS].forEach(o => Object.setPrototypeOf(o, null));
/* Your own double: a team that calls what you call. It is not in the lists of teams and styles; its habits come from your record (see scout.js) */
const hide = (o, v) => Object.defineProperty(o, "me", { value: v, enumerable: false, configurable: true, writable: true }), LIKE_ME = { name: "What you call", say: "They call what you would call. Nobody should know them better than you.", pass: 0, w: {}, trick: .15 };
hide(TEAMS, { name: "Mirrors", off: "me", def: "me", color: "#d7dbe6" }); hide(OFFS, LIKE_ME); hide(DEFS, LIKE_ME); const setMe = (off, def) => { OFFS.me = { ...LIKE_ME, ...off }; DEFS.me = { ...LIKE_ME, ...def }; };
const api = { rng, pick, norm, TEAMS, DEFS, OFFS, TELLS, defOf, offOf, isStyle, setMe, bucket, need, defenseMix, offenseMix, belief, seen, lookKey, showOf, formsOf, formBelief, create, sit, halfLeft, gameLeft, clone, burn, quarterEnd, useTimeout, kickoff, doTry, doKick, snap, decide, punt, fieldGoal, spike, gradeOf, DEFENSE, limits, stakeOf, LIMIT, SHEET, DLIST, rankOff, rankDef, odds, oddsDef, seenLately, computerOffense, computerDefense, computerTry, wantsOnside, wantsTimeout, tempoFor, canKneel, fourth, threeRuns, simDrive, worthTo, isLate, other, setBall };
if (node) module.exports = api; else root.Game = api;
})(typeof window === "undefined" ? globalThis : window);
