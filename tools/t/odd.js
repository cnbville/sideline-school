// Odd game situations: the coach, the computer teams and the rules always have an answer that makes sense.
// node tools/t/odd.js [seconds] [seed]     without a page
const path = require("path"), D = path.join(__dirname, "../../site/js/"), G = require(D + "game.js"), Co = require(D + "coach.js"), PL = require(D + "plays.js"), secs = +process.argv[2] || 25, r = G.rng(+process.argv[3] || 1);
const one = a => a[Math.floor(r() * a.length)], int = (a, b) => a + Math.floor(r() * (b - a + 1)), PLAYS = [...Object.keys(PL.PASS), ...Object.keys(PL.RUN)], DEF = Object.keys(PL.DEF), OF = Object.keys(G.OFFS), DF = Object.keys(G.DEFS), found = new Map(); let n = 0, snaps = 0, bad = 0;
const say = (k, s, x) => { bad++; const o = found.get(k) || { n: 0, ex: JSON.stringify({ q: s.q, clock: s.clock, down: s.down, dist: s.dist, yl: s.yl, score: s.score, to: s.to }) + " " + String(x).slice(0, 220) }; o.n++; found.set(k, o); };
const words = (o, s, k) => { const t = JSON.stringify(o); if (/undefined|NaN|null,|Infinity|\[object/.test(t || "undefined")) say(k + " text", s, t); }, run = (k, s, f) => { try { return f(); } catch (e) { say(k + " " + e.message.slice(0, 80), s, (e.stack || "").split("\n")[1]); } };

/* points on the last play of a quarter: who has the ball after that */
for (const q of [1, 2, 3, 4, 5]) for (const how of ["touchdown", "field goal", "kick return"]) for (let k = 0; k < 40; k++) {
  const s = G.create({ q, clock: how === "field goal" ? 4 : 0, score: q === 5 ? [7, 7] : [10, 3], down: 3, dist: 2, yl: 1, poss: 0, to: [2, 1], playoff: q === 5 }), ev = [], label = `${how} at the end of quarter ${q}`; s.ot = q === 5 ? 1 : 0; let by = 0;
  if (how === "touchdown") { s.need = "try"; s.tryBy = 0; s.score[0] += 6; G.doTry(s, "kick", r, ev); } else if (how === "field goal") { const x = G.fieldGoal(s, r); if (!x.ok) continue; } else { s.kicker = 0; s.need = "kick"; s.clock = 8; const was = s.score[1]; G.doKick(s, false, r, ev); if (s.score[1] === was || s.need !== "try") continue; by = 1; G.doTry(s, "kick", r, ev); if (!ev.some(e => e.k === "try")) say(label + ": no try", s, ""); }
  if (q === 1 || q === 3 || q === 5 && !s.done && s.clock > 0) { if (s.need !== "kick" || s.kicker !== by) say(label + ": no kickoff", s, s.need); } else if (q === 2 && (s.q !== 3 || s.need === "kick")) say(label + ": the second half", s, s.need); else if (q === 4 && !s.done && s.q !== 5) say(label + ": the end", s, s.need);
}

/* anything that can happen */
for (const end = Date.now() + secs * 1000; Date.now() < end;) {
  const q = one([1, 2, 2, 3, 4, 4, 4, 5]), yl = r() < .3 ? one([1, 2, 3, 97, 98, 99]) : int(1, 99), down = int(1, 4), dist = Math.min(yl, r() < .25 ? int(1, 2) : r() < .2 ? int(20, 45) : int(1, 12)), clock = r() < .4 ? int(1, 13) : int(1, q === 5 ? 600 : 900), a = int(0, 30), b = r() < .3 ? a : int(0, 45);
  const s = G.create({ q, clock, score: [a, b], down, dist, yl, to: [int(0, 3), int(0, 3)], poss: int(0, 1) }); s.run = r() < .5; n++; const S = G.sit(s), os = one(OF), ds = one(DF), bel = run("defenseMix", s, () => G.defenseMix(S, ds)), mix = run("offenseMix", s, () => G.offenseMix(S, os)); if (!bel || !mix) continue;
  const call = one(DEF), id = one(PLAYS), list = run("advice", s, () => Co.advice(s, bel)); words(list, s, "advice"); if (list && !list.length) say("no advice", s, ""); const g = run("offense", s, () => Co.offense({ s, id, bel, call, show: r() < .3 ? one(DEF) : call })); if (g) { words(g, s, "offense"); if (!["best", "ok", "mistake"].includes(g.grade)) say("grade", s, g.grade); }
  for (const k of ["fg", "punt", "spike"]) words(run("kick " + k, s, () => Co.kick({ s, id: k, bel })), s, "kick " + k); words(run("defense", s, () => Co.defense({ s, call, mix, off: Object.keys(mix).find(x => PL.play(x)) })), s, "defense"); words(run("adviceDef", s, () => Co.adviceDef(s, mix)), s, "adviceDef");
  const t = G.clone(s); for (let k = 0; k < 14 && !t.done; k++) {
    const was = JSON.stringify({ q: t.q, clock: t.clock, down: t.down, dist: t.dist, yl: t.yl, score: t.score, need: t.need }), x = run("play " + t.need, t, () => {
      if (t.need) { if (t.need === "try") G.doTry(t, G.computerTry(t), r, []); else G.doKick(t, G.wantsOnside(t), r, []); return 1; }
      const o = G.computerOffense(t, os, r); if (o.kick) { if (o.kick === "fg") G.fieldGoal(t, r, o.tempo); else if (o.kick === "punt") G.punt(t, r); else G.spike(t); return 1; }
      const res = G.snap(t, { off: o.off, def: G.computerDefense(t, ds, o.form, r).call, form: o.form, tempo: o.tempo }, r); snaps++; if (res.choice) G.decide(t, res, res.accept, r); return res;
    }); if (!x) break;
    if (!t.done && !t.need && !([t.yl, t.dist, t.clock, ...t.score, t.down].every(Number.isFinite) && t.clock > 0 && t.yl >= 1 && t.yl <= 99 && t.dist >= 1 && t.dist <= t.yl && t.down >= 1 && t.down <= 4)) { say("state", t, "before " + was); break; }
  }
}
for (const [k, o] of found) console.log(`BAD  ${o.n}x ${k} | ${o.ex}`); console.log(`${n} odd situations, ${snaps} snaps played on from them: ${bad ? bad + " wrong" : "all good"}`); process.exit(bad ? 1 : 0);
