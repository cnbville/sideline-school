/* The rules of a game between two people: whose move it is, what a move does, and what everybody may see. Nothing here knows about screens or the network.
   Side 0 and side 1 are the two people. The one with the ball picks a play, the other answers the formation with a defense, the offense may change the play at
   the line, and the ball is snapped. H is the whole truth and lives on one device. view(H) is what the others get to see. */
(function () {
"use strict";
const PL = window.Plays, M = window.Model, G = window.Game, Co = window.Coach, Sn = window.Snaps, Own = window.Own;
const LEN = {
  q4: { name: "The last five minutes", say: "It is 17 to 17 in the 4th quarter. About 15 snaps.", make: first => G.create({ q: 4, clock: 300, score: [17, 17], yl: 75, poss: first }) },
  short: { name: "Short game", say: "Four quarters of two minutes. About 30 snaps.", make: first => G.create({ qlen: 120, half2: 1 - first }) },
  full: { name: "Long game", say: "Four quarters of five minutes. About 60 snaps.", make: first => G.create({ qlen: 300, half2: 1 - first }) }
};
const TEMPO = ["hurry", "normal", "slow"], KICKS = ["punt", "fg", "spike"], PH = ["off", "def", "line", "flag", "try", "kick", "end"], KEEP = 8, plain = x => JSON.parse(JSON.stringify(x));

/* ---------- the truth ---------- */
function create(o) { o = o || {}; return { v: 1, len: LEN[o.len] ? o.len : "short", help: o.help !== false, line: o.line !== false, s: null, n: 0, no: 0, ph: "", turn: -1, toss: 0, res: null, log: [], sum: [[0, 0], [0, 0]], dr: [], d: null, o: "", t: "normal", form: "", c: "", w: "", look: null, mo: 0, ch: 0, fl: null, au: [0, 0], hp: [0, 0] }; }
const ask = (H, ph, turn) => { H.ph = ph; H.turn = turn; H.n++; return true; };
function start(H, r) {
  const first = r() < .5 ? 0 : 1; H.toss = first; H.s = LEN[H.len].make(first); H.res = { no: 0, side: first, r: null, g: ["", ""], a: [0, 0], ev: [{ k: "toss", side: first }], on: -1 }; if (H.len !== "q4") { G.kickoff(H.s, 1 - first, H.res.ev, r); H.s.half2 = 1 - first; } H.s.used = [{}, {}]; openDrive(H); return next(H, r);
}
// a team that is behind late may want the ball back right away
const choice = s => s.q >= 4 && s.score[s.kicker] < s.score[1 - s.kicker] && s.clock < 300;
function next(H, r) {
  const s = H.s; Object.assign(H, { o: "", t: "normal", form: "", c: "", w: "", look: null, mo: 0, ch: 0, fl: null, au: [0, 0], hp: [0, 0] });
  for (let i = 0; i < 12; i++) {
    if (s.done) { if (H.d) closeDrive(H); return ask(H, "end", -1); } if (s.need === "try") return ask(H, "try", s.tryBy);
    if (s.need === "kick") { if (choice(s)) return ask(H, "kick", s.kicker); G.doKick(s, false, r, H.res.ev); continue; }
    if (!H.d || H.d.id !== s.drive) { if (H.d) closeDrive(H); openDrive(H); } return ask(H, "off", s.poss);
  } return ask(H, "off", s.poss);
}

/* ---------- drives, for the chart at the end ---------- */
function openDrive(H) { const s = H.s; H.d = { id: s.drive, side: s.poss, yl: s.yl, n: 0, y: 0, q: s.q, c: Math.round(s.clock), a: s.score.slice() }; }
function closeDrive(H, how) { const d = H.d; if (d && (d.n || how)) H.dr.push({ side: d.side, yl: d.yl, n: d.n, y: d.y, q: d.q, c: d.c, how: how || "End of the half", pts: Math.max(0, H.s.score[d.side] - d.a[d.side]) }); H.d = null; }
function endOf(r) { const k = r.x || []; return k.includes("td") ? "Touchdown" : k.includes("picksix") ? "Interception returned" : r.k === "int" ? "Interception" : k.includes("fumble") ? "Fumble" : k.includes("safety") ? "Safety" : k.includes("downs") ? "Stopped on downs" : r.k === "punt" ? "Punt" : r.k === "fg" ? (k.includes("ok") ? "Field goal" : "Missed field goal") : ""; }
function track(H, r) { if (!H.d) openDrive(H); H.d.n += ["punt", "fg", "flag"].includes(r.k) ? 0 : 1; H.d.y += ["complete", "run", "keep", "scramble", "sack", "kneel"].includes(r.k) ? r.y : 0; const how = endOf(r); if (how) closeDrive(H, how); }

/* ---------- one snap ---------- */
// the record is written from the side of the offense
function record(b, res, H) {
  const x = [], f = b.poss, p = a => [a[f], a[1 - f]]; if (res.td) x.push("td"); if (res.lost === "fumble") x.push("fumble"); if (res.first) x.push("first"); if (res.safety) x.push("safety"); if (res.picksix) x.push("picksix"); if (res.downs) x.push("downs"); if (res.oob) x.push("oob"); if (res.ok) x.push("ok");
  return { v: 1, me: "off", s: { q: b.q, clock: Math.round(b.clock), score: p(b.score), down: b.down, dist: b.dist, yl: b.yl, to: p(b.to), run: !!b.run }, o: res.off || res.kind, f: res.def ? H.form : "", d: res.def || "", w: res.def ? H.w || res.def : "", m: H.mo ? 1 : 0, st: "balanced", k: res.kind, t: res.to || "", y: res.kind === "sack" || Number.isFinite(res.gain) ? res.gain : 0, x, fl: res.flag || "", ...(PL.OWN[res.off] ? { P: PL.OWN[res.off].r } : {}) };
}
const turned = r => ({ ...r, me: r.me === "off" ? "def" : "off", s: { ...r.s, score: [r.s.score[1], r.s.score[0]], to: [r.s.to[1], r.s.to[0]] } });
// calls with help from the coach, and calls of the computer, do not count
const count = (H, side, g) => { if (!g || H.au[side] || H.hp[side]) return; H.sum[side][0]++; H.sum[side][1] += g === "best" ? 1 : g === "ok" ? .5 : 0; };
const push = (H, e) => { H.res = e; if (e.r) { H.log.push(e); if (H.log.length > 160) H.log.shift(); } };
function late(H, side, ev, r) { push(H, { no: ++H.no, side, r: null, g: ["", ""], a: H.au.slice(), ev: [{ k: "late" }, ...ev], on: -1 }); return next(H, r); }
function snap(H, r) {
  const s = H.s, side = s.poss, b = G.clone(s), res = G.snap(s, { off: H.o, def: H.c, form: H.form, tempo: H.t, seen: G.seenLately(s, H.o) }, r); if (res.none) return late(H, side, res.ev, r);
  const x = record(b, res, H), e = { no: ++H.no, side, r: x, g: ["", ""], l: "", a: H.au.slice(), h: H.hp.slice(), ev: res.ev, on: -1, ch: H.ch };
  if (res.dead) { x.k = "flag"; x.y = res.yards; e.on = res.on; } else { const c = Sn.explain(x), d = Sn.explain(turned(x)); if (H.o !== "kneel") { e.g[side] = c.grade; e.l = c.line ? c.line.grade : ""; e.g[1 - side] = d.grade; count(H, side, c.grade); if (c.line && H.line) count(H, side, c.line.grade); count(H, 1 - side, d.grade); } else e.g[side] = c.grade; }
  push(H, e); if (res.choice) { H.fl = res; e.on = res.flagOn; e.pend = 1; return ask(H, "flag", res.chooser); } track(H, x); return next(H, r);
}
function flag(H, take, r) {
  const res = H.fl, e = H.res, side = H.turn, g = Co.flag(res, take).grade; count(H, side, g); G.decide(H.s, res, take, r); e.pend = 0; e.ev = res.ev; if (res.accepted) { e.fa = 1; e.r.x = e.r.x.filter(k => k === "oob"); if (H.d) H.d.n++; } else { const y = record({ ...res.before }, res, H); e.r.x = y.x; track(H, e.r); } return next(H, r);
}
function kick(H, id, r) {
  const s = H.s, side = s.poss, b = G.clone(s), c = Co.kick({ s: b, id, bel: G.defenseMix(G.sit(s), "balanced", "gun22") }), res = id === "fg" ? G.fieldGoal(s, r) : id === "punt" ? G.punt(s, r) : G.spike(s); if (res.none) return late(H, side, res.ev, r);
  const x = record(b, res, H), e = { no: ++H.no, side, r: x, g: ["", ""], l: "", a: H.au.slice(), h: H.hp.slice(), ev: res.ev, on: -1 }; e.g[side] = c.grade; count(H, side, c.grade); if (id === "punt") e.pt = { net: Math.round(res.net || 0), own: res.own, back: res.back ? 1 : 0 }; push(H, e); track(H, x); return next(H, r);
}

/* ---------- a move ---------- */
const kicks = s => { const o = [], S = G.sit(s); if ((s.down === 4 || G.isLate(s) && s.clock < 45) && M.fgDist(s.yl) <= 64) o.push("fg"); if (s.down === 4 && s.yl >= 34) o.push("punt"); if (s.q === 4 && S.diff > 0 && s.clock < 150 || s.q === 2 && s.clock < 40) o.push("kneel"); if (s.run && G.isLate(s) && s.clock < 120 && S.diff <= 0) o.push("spike"); return o; };
// what the defense shows, as a pair that looks the same and gives nothing away: the first call in the book with this look
function lookOf(call, show) { const k = G.lookKey(G.seen(call, show)); for (const c of G.DLIST) for (const w of [c, G.showOf(c, 9, () => 0)]) if (G.lookKey(G.seen(c, w)) === k) return [c, w]; return [call, show]; }
function act(H, side, m, r) {
  const s = H.s; if (!m || typeof m !== "object" || !s || H.ph === "end" || side !== H.turn) return false; if (m.k === "auto") return auto(H, r); if (m.h) H.hp[side] = 1; if (TEMPO.includes(m.t) && (H.ph === "off" || H.ph === "line")) H.t = m.t;
  if (H.ph === "off") {
    if (m.k === "kick") return KICKS.includes(m.o) && kicks(s).includes(m.o) ? kick(H, m.o, r) : false; if (m.k !== "play") return false; const id = m.P ? Own.add(m.P) : m.o;
    if (id === "kneel") { if (!kicks(s).includes("kneel")) return false; H.o = id; H.form = "victory"; H.c = H.w = "c3"; return snap(H, r); }
    if (!PL.play(id) || !G.SHEET.includes(id) && !PL.OWN[id]) return false; H.o = id; H.form = PL.play(id).form; return ask(H, "def", 1 - side);
  }
  if (H.ph === "def") { if (m.k !== "def" || !PL.DEF[m.d]) return false; H.c = m.d; H.w = m.w ? G.showOf(m.d, 9, () => 0) : m.d; H.look = lookOf(H.c, H.w); H.mo = 0; return H.line ? ask(H, "line", s.poss) : snap(H, r); }
  if (H.ph === "line") {
    if (m.k === "motion") { if (H.mo) return false; H.mo = PL.DEF[H.c].kind === "man" ? 1 : 2; H.n++; return true; } if (m.k !== "snap") return false; const id = m.P ? Own.add(m.P) : m.o || H.o; if (id !== H.o && !Sn.reach(H.form, H.o).includes(id)) return false; H.ch = id !== H.o ? 1 : 0; H.o = id; return snap(H, r);
  }
  if (H.ph === "flag") return m.k === "flag" ? flag(H, !!m.a, r) : false;
  if (H.ph === "try") { if (m.k !== "try" || !["kick", "two"].includes(m.a)) return false; count(H, side, Co.tryCall(G.clone(s), m.a).grade); G.doTry(s, m.a, r, H.res.ev); return next(H, r); }
  if (H.ph === "kick") { if (m.k !== "onside") return false; count(H, side, G.wantsOnside(s) === !!m.a ? "best" : m.a && s.clock > 150 ? "mistake" : "ok"); G.doKick(s, !!m.a, r, H.res.ev); return next(H, r); } return false;
}
// somebody is away or out of time: the computer makes the move, and it does not count for anybody
function auto(H, r) {
  const s = H.s, side = H.turn; if (H.ph === "end" || side < 0) return false; H.au[side] = 1; let m;
  if (H.ph === "off") { const o = G.computerOffense(s, "balanced", r); m = o.kick ? { k: "kick", o: o.kick } : { k: "play", o: o.off, t: o.tempo }; if (o.kick && !kicks(s).includes(o.kick) || !o.kick && o.off !== "kneel" && !G.SHEET.includes(o.off)) m = { k: "play", o: "stick", t: "normal" }; if (o.off === "kneel" && !kicks(s).includes("kneel")) m = { k: "play", o: "iz", t: "slow" }; }
  else if (H.ph === "def") { const D = G.computerDefense(s, "balanced", H.form, r); m = { k: "def", d: D.call, w: D.show !== D.call }; } else m = H.ph === "line" ? { k: "snap", o: H.o } : H.ph === "flag" ? { k: "flag", a: H.fl.accept } : H.ph === "try" ? { k: "try", a: G.computerTry(s) } : { k: "onside", a: G.wantsOnside(s) };
  return act(H, side, m, r);
}
// a timeout stops the clock before the next snap. It does not change whose move it is
function timeout(H, side) { const s = H.s; if (!s || !["off", "def", "line"].includes(H.ph) || !s.run || !G.useTimeout(s, side)) return false; H.res.ev.push({ k: "timeout", side }); return true; }

/* ---------- what everybody may see ---------- */
function view(H, all) {
  const f = H.fl && H.ph === "flag" ? { name: H.fl.flag, on: H.fl.flagOn, n: H.fl.F.n, first: H.fl.F.first ? 1 : 0, spot: H.fl.F.spot ? 1 : 0, add: H.fl.F.add ? 1 : 0 } : null, short = e => { const { ev, ...x } = e; return x; };
  return plain({ v: 1, len: H.len, help: H.help, line: H.line, s: H.s, n: H.n, no: H.no, ph: H.ph, turn: H.turn, toss: H.toss, form: ["def", "line"].includes(H.ph) ? H.form : "", look: H.ph === "line" ? H.look : null, mo: H.ph === "line" ? H.mo : 0, fl: f, res: H.res, log: (all || H.ph === "end" ? H.log : H.log.slice(-KEEP)).map(short), sum: H.sum, dr: H.dr });
}
/* a view from outside is rebuilt field by field, and what does not fit makes the whole view void */
const int = (x, lo, hi, d) => Number.isInteger(x) && x >= lo && x <= hi ? x : d == null ? lo : d, two = (a, f) => [0, 1].map(i => f(Array.isArray(a) ? a[i] : undefined)), isObj = x => !!x && typeof x === "object" && !Array.isArray(x), GR = ["best", "ok", "mistake"], EV = ["toss", "late", "warning", "quarter", "half", "overtime", "final", "kickoff", "onside", "try", "freekick", "score", "timeout"], HOW = ["Touchdown", "Interception returned", "Interception", "Fumble", "Safety", "Stopped on downs", "Punt", "Field goal", "Missed field goal", "End of the half"];
function safeEvent(e) { if (!isObj(e) || !EV.includes(e.k)) return null; return { k: e.k, side: int(e.side, 0, 1), own: int(e.own, 0, 100), back: e.back === true, td: !!e.td, q: int(e.q, 1, 5), first: int(e.first, 0, 1), again: !!e.again, got: e.got === true, ok: e.ok === true, how: e.how === "two" ? "two" : "kick", n: int(e.n, 0, 8) }; }
function safeEntry(e) {
  if (!isObj(e)) return null; const r = e.r == null ? null : Sn.check({ ...e.r, me: "off" }); if (e.r != null && !r) return null; const g = x => GR.includes(x) ? x : "";
  return { no: int(e.no, 0, 999), side: int(e.side, 0, 1), r, g: two(e.g, g), l: g(e.l), a: two(e.a, x => int(x, 0, 1)), h: two(e.h, x => int(x, 0, 1)), ev: (Array.isArray(e.ev) ? e.ev : []).slice(0, 14).map(safeEvent).filter(Boolean), on: int(e.on, -1, 1), fa: int(e.fa, 0, 1), pend: int(e.pend, 0, 1), ch: int(e.ch, 0, 1), ...(isObj(e.pt) ? { pt: { net: int(e.pt.net, -99, 99, 0), own: int(e.pt.own, 0, 100), back: int(e.pt.back, 0, 1) } } : {}) };
}
function safeState(s) {
  if (!isObj(s)) return null; const num = (x, lo, hi) => typeof x === "number" && x >= lo && x <= hi, ok = [1, 2, 3, 4, 5].includes(s.q) && num(s.clock, 0, 900) && num(s.qlen, 60, 900) && num(s.yl, 1, 99) && [1, 2, 3, 4, 5].includes(s.down) && num(s.dist, 0, 99) && [0, 1].includes(s.poss) && Array.isArray(s.score) && s.score.length === 2 && s.score.every(x => Number.isInteger(x) && num(x, 0, 150)); if (!ok) return null;
  const used = two(s.used, u => { const o = {}; if (isObj(u)) Object.keys(u).slice(0, 60).forEach(k => { if (/^\w{2,16}$/.test(k) && k !== "__proto__" && Array.isArray(u[k])) o[k] = u[k].filter(n => Number.isInteger(n)).slice(-4); }); return o; });
  return { q: s.q, clock: s.clock, qlen: s.qlen, score: s.score.slice(), poss: s.poss, yl: Math.round(s.yl), down: Math.min(4, s.down), dist: Math.max(1, Math.round(s.dist)), to: two(s.to, x => int(x, 0, 3)), run: s.run === true, half2: int(s.half2, 0, 1), edge: [0, 0], need: ["try", "kick"].includes(s.need) ? s.need : "", opp: "gulls", playoff: false, over: 0, ot: int(s.ot, 0, 9), otHad: int(s.otHad, 0, 9), otFirst: int(s.otFirst, 0, 1), snaps: int(s.snaps, 0, 999), used, drive: int(s.drive, 0, 999), warned: !!s.warned, done: s.done ? 1 : 0, tryBy: int(s.tryBy, 0, 1), kicker: int(s.kicker, 0, 1) };
}
function safe(t) {
  if (!isObj(t) || t.v !== 1 || !PH.includes(t.ph)) return null; const s = safeState(t.s), res = safeEntry(t.res); if (!s || !res) return null; const pair = isObj(t.look) || !Array.isArray(t.look) ? null : t.look.length === 2 && t.look.every(d => typeof d === "string" && PL.DEF[d]) ? t.look.slice() : null;
  if (t.ph === "line" && !pair || ["def", "line"].includes(t.ph) && !PL.FORMS[t.form]) return null; const f = t.ph === "flag" && isObj(t.fl) ? { name: typeof t.fl.name === "string" ? t.fl.name.slice(0, 40) : "Flag", on: int(t.fl.on, 0, 1), n: int(t.fl.n, -50, 50, 5), first: int(t.fl.first, 0, 1), spot: int(t.fl.spot, 0, 1), add: int(t.fl.add, 0, 1) } : null; if (t.ph === "flag" && (!f || !res.r)) return null;
  return { v: 1, len: LEN[t.len] ? t.len : "short", help: t.help !== false, line: t.line !== false, s, n: int(t.n, 0, 9999), no: int(t.no, 0, 999), ph: t.ph, turn: int(t.turn, -1, 1), toss: int(t.toss, 0, 1), form: PL.FORMS[t.form] ? t.form : "", look: pair, mo: int(t.mo, 0, 2), fl: f, res, log: (Array.isArray(t.log) ? t.log : []).slice(-160).map(safeEntry).filter(e => e && e.r),
    sum: two(t.sum, a => [int(Array.isArray(a) ? a[0] : 0, 0, 999), Array.isArray(a) && typeof a[1] === "number" && a[1] >= 0 && a[1] <= 999 ? a[1] : 0]), dr: (Array.isArray(t.dr) ? t.dr : []).slice(-60).filter(isObj).map(d => ({ side: int(d.side, 0, 1), yl: int(d.yl, 1, 99), n: int(d.n, 0, 99), y: int(d.y, -99, 99, 0), q: int(d.q, 1, 5), c: int(d.c, 0, 900), how: HOW.includes(d.how) ? d.how : "End of the half", pts: int(d.pts, 0, 9) })) };
}
// somebody else goes on with a game from what everybody could see. A down that was not finished is played again
function restore(T, log) {
  const H = create(T); H.line = T.line; Object.assign(H, { s: plain(T.s), n: T.n + 1, no: T.no, toss: T.toss, res: plain(T.res), log: plain(log && log.length ? log : T.log), sum: plain(T.sum), dr: plain(T.dr) }); H.s.used = plain(T.s.used); H.res.pend = 0; openDrive(H); if (T.ph === "end") { H.ph = "end"; H.turn = -1; return H; } if (T.ph === "try" || T.ph === "kick") { H.ph = T.ph; H.turn = T.turn; } else { H.ph = "off"; H.turn = H.s.poss; } return H;
}

/* ---------- for the screens ---------- */
// the situation from the seat of one person: they are always side 0 there
const from = (s, me) => me === 1 ? { ...s, score: [s.score[1], s.score[0]], to: [s.to[1], s.to[0]], poss: 1 - s.poss } : { ...s };
const rec = (e, me) => me === 1 - e.side ? turned(e.r) : e.r;
// what the new down would be if the penalty is taken
function after(T) { const f = T.fl, r = T.res.r, base = r.s.yl; let y = f.n > 0 ? base - Math.min(f.n, f.spot ? base - 1 : f.n) : base - f.n; y = Math.max(1, Math.min(99, f.add ? y - Math.max(0, r.y) : y)); const first = f.first || r.s.dist - (base - y) <= 0; return { down: first ? 1 : r.s.down, dist: first ? Math.min(10, y) : Math.min(y, r.s.dist + (y - base)), yl: y }; }
// everything a person has shown so far, the way a coaching staff writes it down before the next game
function habits(log, side) {
  const R = { off: [], fav: [], n: 0, pass: 0, ch: 0, def: null, m: 0 }, S = [["1st down", s => s.down === 1], ["2nd and 6 or less", s => s.down === 2 && s.dist <= 6], ["2nd and 7 or more", s => s.down === 2 && s.dist > 6], ["3rd and short", s => s.down > 2 && s.dist <= 3], ["3rd and 4 or more", s => s.down > 2 && s.dist > 3]].map(x => ({ name: x[0], f: x[1], n: 0, p: 0 })), fav = {}, D = { n: 0, man: 0, two: 0, one: 0, none: 0, hot: 0, fake: 0 };
  log.forEach(e => { const r = e.r; if (!r || !PL.play(r.o) || r.k === "flag" || r.o === "kneel") return; if (e.side === side) { if (e.a[side]) return; const b = S.find(x => x.f(r.s)); R.n++; if (b) { b.n++; if (PL.isPass(r.o)) b.p++; } if (PL.isPass(r.o)) R.pass++; if (e.ch) R.ch++; fav[r.o] = (fav[r.o] || 0) + 1; } else { if (e.a[side] || !r.d) return; const d = PL.DEF[r.d]; D.n++; if (d.kind === "man") D.man++; if (d.high === 1) D.one++; else if (d.high === 0) D.none++; else D.two++; if (d.rush >= 5) D.hot++; if (r.w && r.w !== r.d) D.fake++; } });
  R.off = S.filter(x => x.n).map(x => ({ name: x.name, n: x.n, p: x.p })); R.fav = Object.entries(fav).sort((a, b) => b[1] - a[1]).filter(x => x[1] > 1).slice(0, 3).map(([id, n]) => ({ id, n })); R.def = D.n ? D : null; return R;
}
window.Duel = { LEN, create, start, act, auto, timeout, view, safe, restore, from, rec, turned, after, habits, kicks, lookOf, endOf, KEEP };
})();
