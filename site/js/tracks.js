/* A play in motion. Takes the lined-up teams from plays.js and what is going to happen, and works out where all 22 players
   and the ball are, thirty times a second. The result is known before the play starts, so the players act it out:
   a caught ball is caught, a sack is a sack, and somebody is there to make the tackle. */
(function (root) {
"use strict";
const PL = typeof module !== "undefined" && module.exports ? require("./plays.js") : root.Plays;
const DT = 1 / 30, V = { WR: 8.3, TE: 7.4, RB: 8, QB: 6.4, OL: 5, DL: 5.4, LB: 7.4, DB: 8.4 };
const kind = q => q.ol ? "OL" : q.id === "QB" ? "QB" : q.id === "RB" || q.id === "FB" ? "RB" : q.id === "Y" || q.id === "U" ? "TE" : q.d ? (q.dl ? "DL" : ["CB", "N", "DB", "FS", "SS"].includes(q.id) ? "DB" : "LB") : "WR";
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// running along a path: distance after t seconds with a short start-up, and the way back
const RAMP = .42, run = (v, t) => t <= 0 ? 0 : v * (t - RAMP * (1 - Math.exp(-t / RAMP)));
function when(v, d) { let lo = 0, hi = d / v + 2; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (run(v, m) < d) lo = m; else hi = m; } return hi; }
const len = p => { let s = 0; for (let i = 1; i < p.length; i++) s += dist(p[i - 1], p[i]); return s; };
// corners are rounded a little, as real cuts are
function along(p, d) { for (let i = 1; i < p.length; i++) { const l = dist(p[i - 1], p[i]); if (d <= l || i === p.length - 1) return lerp(p[i - 1], p[i], l ? Math.min(1, d / l) : 1); d -= l; } return p[0]; }

/* o: { play, off, def, out }. out: { kind: "complete" | "incomplete" | "drop" | "int" | "sack" | "scramble" | "run" | "keep" | "kneel" | "away", to, gain, td, fumble, back } */
function tracks(o) {
  const P = o.P, off = o.off, def = o.def || [], out = o.out || {}, all = [...off, ...def], n = all.length, pos = all.map(q => [q.x, q.y]), vel = all.map(() => [0, 0]), K = all.map(q => V[kind(q)]), ix = {}; all.forEach((q, i) => { ix[(q.d ? "d" : "") + q.id + (ix[(q.d ? "d" : "") + q.id] == null ? "" : i)] = i; });
  const qb = off.findIndex(q => q.id === "QB"), pass = !!(P && P.routes), ev = {}, goal = o.goal == null ? 200 : o.goal; // yards to the end zone
  let gain = out.gain == null ? null : Math.max(-20, Math.min(out.gain, goal + 4)), carrier = -1, target = -1, catchAt = null, tThrow = 0, tCatch = 0, tEnd = 3, path = null, tSack = 0, tGo = 0;
  const kindOf = out.kind || (pass ? "complete" : "run");
  /* ---- the script ---- */
  if (pass) {
    const look = P.look || [], to = out.to || look[0], i = off.findIndex(q => q.id === to); target = i;
    if (kindOf === "sack") { tSack = out.t || Math.max(2, P.tt + .35); tEnd = tSack + .7; }
    else if (kindOf === "scramble") { tGo = Math.max(1.9, P.tt); const s = out.side || 1, g = gain == null ? 6 : gain; path = [null, [s * 5.5, -4.6], [s * 8.5, .4], [s * 10, g]]; }
    else if (i >= 0) {
      const q = off[i], r = q.route, pts = q.pts ? q.pts.slice() : [[q.x, q.y]]; let c = r && r.c ? r.c : len(pts); c = Math.min(c, len(pts));
      // a short gain on a deep route: the ball comes earlier or the route is run shorter
      let at = along(pts, c); if (kindOf === "complete" && gain != null && at[1] > gain - .4 && at[1] > 1) { const f = Math.max(.12, (gain - .4) / at[1]); q.pts = pts.map((p, k) => k && p[1] > 0 ? [p[0], p[1] * f] : p); c *= Math.max(.35, f * .9 + .1); c = Math.min(c, len(q.pts)); at = along(q.pts, c); if (at[1] > gain) at = [at[0], gain]; }
      if (at[1] > goal + 8) at = [at[0], goal + 8]; const start = r ? r.wait : 0; tCatch = start + when(K[i], c); const from = [off[qb].pts ? along(off[qb].pts, 99)[0] : off[qb].x, off[qb].pts ? along(off[qb].pts, 99)[1] : off[qb].y], fly = Math.max(.32, dist(from, at) / 21); tThrow = Math.max(P.type === "screen" || P.type === "rpo" || P.tt < 2 ? .75 : 1.15, tCatch - fly); tCatch = Math.max(tCatch, tThrow + fly); if (o.late) { tThrow += o.late; tCatch += o.late; } catchAt = at; q.c = c;
    }
    if (kindOf === "complete" && gain == null) gain = Math.round(catchAt[1] + 3);
  } else if (P) { const who = kindOf === "keep" ? qb : off.findIndex(q => q.ball); carrier = who; if (gain == null) gain = 5; }
  if (gain != null && goal < 150 && gain >= goal) { out.td = true; }
  const endY = gain == null ? 0 : out.td ? goal + 3.5 : gain;
  /* ---- the ball carrier from the moment he has it ---- */
  function finishPath(from) { // on to where he is brought down
    const s = from[0] >= 0 ? 1 : -1, d = endY - from[1]; if (Math.abs(d) < .3) return [from, [from[0], endY]]; if (d < 0) return [from, [from[0] + s * .5, endY]];
    const wide = Math.abs(from[0]) > 17, x1 = wide ? from[0] : from[0] + s * Math.min(3.5, d * .22), x2 = Math.max(-25, Math.min(25, x1 + (wide ? 0 : -s * Math.min(2.5, d * .08)))); return d > 8 ? [from, [x1, from[1] + d * .45], [x2, endY]] : [from, [x1, endY]];
  }
  const runPath = carrier >= 0 ? (() => { const q = off[carrier], p = (kindOf === "keep" ? q.keep : q.pts) || [[q.x, q.y]]; if (kindOf === "kneel") return p; const keep = [p[0]]; for (let i = 1; i < p.length; i++) { if (p[i][1] > endY - .2 && p[i][1] > -1) break; keep.push(p[i]); } const last = keep[keep.length - 1]; return keep.concat(finishPath(last).slice(1)); })() : null;
  const wait = carrier >= 0 ? off[carrier].wait || 0 : 0, tHand = carrier >= 0 ? (carrier === qb ? .25 : wait + Math.min(1, when(K[carrier], Math.max(1, dist(pos[carrier], [pos[qb][0], pos[qb][1] - .4]) - .6)))) : 0;
  if (carrier >= 0) tEnd = wait + when(K[carrier] * .82, len(runPath)) + .1;
  let yac = null; if (pass && catchAt) { if (kindOf === "complete") { yac = finishPath(catchAt); tEnd = tCatch + when(K[target] * .92, len(yac)) + .05; } else tEnd = tCatch + (kindOf === "int" ? 1.6 : .5); if (kindOf === "away") { tEnd = tThrow + 1; } }
  if (path) { tEnd = tGo + when(K[qb], dist(pos[qb], path[1]) + dist(path[1], path[2]) + dist(path[2], path[3])) + .1; }
  /* ---- step by step ---- */
  const steps = Math.min(400, Math.ceil((tEnd + .75) / DT)), F = new Float32Array(steps * (n + 1) * 2), H = new Float32Array(steps), who = new Int16Array(steps); let picker = -1, closers = null;
  const rushers = def.map((q, i) => q.rush ? i + off.length : -1).filter(i => i >= 0), hog = off.map((q, i) => q.ol || (pass && q.block && Math.abs(q.x) < 8) ? i : -1).filter(i => i >= 0), pair = {};
  // who blocks whom; a rusher who is left over comes free
  if (pass) PL.matchUp(off, def).out.forEach((r, h) => { pair[off.indexOf(h)] = def.indexOf(r) + off.length; });
  const held = new Set(Object.values(pair)); let sacker = -1; if (kindOf === "sack") { const fr = rushers.filter(r => !held.has(r)); sacker = fr.length ? fr[0] : rushers.length ? rushers[(o.seed || 0) % rushers.length] : -1; }
  const trail = {}; // where each man was a moment ago, for the men who follow them
  for (let s = 0; s < steps; s++) {
    const t = s * DT, over = t >= tEnd; let ball, h = 0, holder = -1; const g = new Array(n), v = new Array(n);
    // offense
    off.forEach((q, i) => {
      v[i] = K[i]; g[i] = pos[i]; if (over) return;
      if (i === carrier) { const d = run(K[i] * .82, t - wait); const p = along(runPath, d); pos[i] = p; g[i] = null; return; }
      if (path && i === qb && t >= tGo) { if (!path[0]) path[0] = pos[i].slice(); pos[i] = along(path, run(K[i], t - tGo)); g[i] = null; return; }
      if (pass && i === target && kindOf !== "sack" && kindOf !== "scramble") { if (t >= tCatch && yac) { pos[i] = along(yac, run(K[i] * .92, t - tCatch)); g[i] = null; return; } if (q.pts) { const w = q.route ? q.route.wait : 0, d = Math.min(run(K[i], t - w - (o.late || 0) * (t > 1 ? 1 : 0)), q.c || 99); if (t < tCatch) { pos[i] = along(q.pts, d); g[i] = null; return; } } return; }
      if (q.ol || pass && q.block && !(q.route && q.route.name === "stalk")) {
        if (pass && P.fake && t < 1.05) { const d = P.boot ? -1 : 1, wide = P.fake === "oz"; if (q.fake) { pos[i] = along(q.pts, run(K[i] * .78, t)); g[i] = null; return; } g[i] = [q.x + d * (wide ? 2.6 : 1) * Math.min(1, t / .9), wide ? -.5 : -.2]; v[i] = 4.2; return; }
        if (pass && !q.pull && !(P.screen && q.pts && t > .75)) { const r = pair[i]; if (r != null) { const a = pos[qb], b = pos[r], d = dist(a, b) || 1; g[i] = [b[0] + (a[0] - b[0]) / d * .95, Math.max(-7, b[1] + (a[1] - b[1]) / d * .95)]; v[i] = 4.6; } else { g[i] = [q.x * .98, -2.6]; v[i] = 2.6; } return; }
        if (q.pts) { const p = along(q.pts, run(4.6, t - (P.screen ? .75 : 0))); g[i] = p; v[i] = 5.6; if (t > .9 && !P.screen) { let m = -1, md = 2.6; def.forEach((e, k) => { const j = k + off.length, dd = dist(pos[j], pos[i]); if (dd < md) { md = dd; m = j; } }); if (m >= 0) g[i] = [pos[m][0], pos[m][1] - .95]; } return; } return;
      }
      if (q.pts) { const w = q.route ? q.route.wait : 0, vq = i === qb ? 4.8 : K[i], d = run(vq, t - w), p = along(q.pts, d); if (q.block) { let m = -1, md = 3; def.forEach((e, k) => { const j = k + off.length, dd = dist(pos[j], pos[i]); if (dd < md) { md = dd; m = j; } }); if (m >= 0 && t > .6) { g[i] = [pos[m][0], pos[m][1] - .95]; v[i] = 5; return; } } pos[i] = p; g[i] = null; }
    });
    // the ball
    if (carrier >= 0 && !over || carrier >= 0) { holder = t < tHand ? qb : carrier; ball = pos[holder]; }
    else if (kindOf === "sack" || path) { holder = qb; ball = pos[qb]; }
    else if (pass && target >= 0) {
      if (t < tThrow) { holder = qb; ball = pos[qb]; } else if (t < tCatch) { const f = (t - tThrow) / (tCatch - tThrow), a = ev.from || (ev.from = pos[qb].slice()), to = kindOf === "away" ? [Math.sign(catchAt[0] || 1) * 27, catchAt[1] + 4] : kindOf === "incomplete" ? [catchAt[0] + (catchAt[0] >= 0 ? 1.6 : -1.6), catchAt[1] + 1.4] : catchAt; ball = lerp(a, to, f); h = 4 * f * (1 - f) * Math.min(1, dist(a, to) / 24); }
      else if (kindOf === "complete") { holder = target; ball = pos[target]; } else if (kindOf === "int" && picker >= 0) { holder = picker; ball = pos[picker]; }
      else { const f = Math.min(1, (t - tCatch) / .4), a = kindOf === "away" ? [Math.sign(catchAt[0] || 1) * 27, catchAt[1] + 4] : kindOf === "incomplete" ? [catchAt[0] + (catchAt[0] >= 0 ? 1.6 : -1.6), catchAt[1] + 1.4] : catchAt; ball = [a[0] + f * .8, a[1] + f * .8]; }
    } else { holder = qb; ball = pos[qb]; }
    if (t >= tThrow && t < tCatch && pass && catchAt && kindOf === "int" && picker < 0) { let bd = 1e9; def.forEach((q, k) => { const d = dist(pos[k + off.length], catchAt) + (q.dl ? 30 : 0); if (d < bd) { bd = d; picker = k + off.length; } }); }
    const live = holder >= 0 && holder < off.length && (holder === carrier && t > tHand || holder === target && t >= tCatch || path && t > tGo), spot = live ? pos[holder] : null, thrown = pass && catchAt && t > tThrow + .22 && kindOf !== "sack" && !path;
    // defense
    if (thrown && kindOf === "complete" && !out.td && !closers) closers = def.map((q, k) => [dist(pos[k + off.length], [catchAt[0], endY]) + (q.dl ? 6 : 0), k + off.length]).sort((a, b) => a[0] - b[0]).slice(0, 2).map(x => x[1]);
    let close = null; if (live && !out.td) { close = def.map((q, k) => [dist(pos[k + off.length], along([pos[holder], [pos[holder][0], endY]], 99)), k + off.length]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]); }
    def.forEach((q, k) => {
      const i = k + off.length; v[i] = K[i]; g[i] = pos[i]; if (over) return; const late = kind(q) === "DB" ? .55 : .3;
      if (kindOf === "int" && i === picker && t > tThrow) { if (t < tCatch) { g[i] = catchAt; v[i] = Math.max(8.4, dist(pos[i], catchAt) / Math.max(.05, tCatch - t)); } else { g[i] = [catchAt[0] * .9, catchAt[1] - 12]; v[i] = 7; } return; }
      if (live && (t > tHand + late || pass)) { const left = tEnd - t, a = [pos[holder][0], pos[holder][1] + Math.min(3, Math.max(.4, (endY - pos[holder][1]) * .5))]; g[i] = a; v[i] = K[i] * (q.dl ? .8 : .96); if (close && close.includes(i)) { const e = [pos[holder][0] + (close.indexOf(i) - 1) * .8, endY + .5], d = dist(pos[i], e); if (left < 1.1) { g[i] = e; v[i] = Math.max(v[i], Math.min(11.5, d / Math.max(.08, left))); } } else if (hog.some(x => dist(pos[x], pos[i]) < 1.15)) v[i] *= .3; return; }
      if (thrown) { const d = dist(pos[i], catchAt); g[i] = d < 14 ? [catchAt[0], catchAt[1] + (kindOf === "complete" ? (d < 5 ? .9 : .5) : .3)] : [pos[i][0] + (catchAt[0] - pos[i][0]) * .5, pos[i][1] + (catchAt[1] - pos[i][1]) * .5]; if (kindOf === "complete" && d < 1.6) v[i] = 2; if (q.dl) v[i] *= .7; if (P.fake && kind(q) === "LB" && t < tCatch) v[i] *= .75; if (closers && closers.includes(i)) { const e = [yac[yac.length - 1][0] + (closers.indexOf(i) ? 1 : -1) * .7, endY + 1.6], de = dist(pos[i], e), need = de / Math.max(.2, tEnd - t - .15); if (need > K[i] * .8) { g[i] = e; v[i] = Math.min(12, need * 1.12); } } return; }
      if (q.rush) { const a = pos[qb]; g[i] = pass ? a : [spot ? spot[0] : a[0], .4]; if (t < (q.late || 0)) { v[i] = 0; return; } if (i === sacker) { const left = tSack - t; v[i] = left > .9 ? 2.6 : Math.min(9, dist(pos[i], a) / Math.max(.08, left)); if (t >= tSack - .02) g[i] = [a[0], a[1] + .7]; } else if (pass) { v[i] = held.has(i) && dist(pos[i], [q.x, q.y]) > .8 ? 1.35 : 5; if (!held.has(i)) v[i] = kindOf === "sack" ? 4 : Math.min(5.4, dist(pos[i], a) / Math.max(.2, (tThrow || P.tt) + .12 - t)); } else v[i] = 1.4; return; }
      if (!pass && P) { // read the run, fill, or stay home
        const flow = t > late ? 1 : 0; if (q.man && Math.abs(q.x) > 10) { const m = off.findIndex(x => x.id === q.man); g[i] = [pos[m][0] - Math.sign(pos[m][0]) * .8, pos[m][1] + 1.6]; v[i] = 6; return; } g[i] = flow ? [pos[i][0] + ((ball[0] - pos[i][0]) * .7), Math.max(kind(q) === "DB" ? 5 : 1.2, pos[i][1] - 3)] : pos[i]; v[i] = K[i] * .55; if (hog.some(x => dist(pos[x], pos[i]) < 1.15)) v[i] *= .35; return;
      }
      const bite = pass && P.fake && !q.dl && kind(q) === "LB" && t < 1.2 && !o.nobite;
      if (bite) { g[i] = [pos[i][0] + (P.fake === "oz" ? (P.boot ? -2 : 2) : 0), 2]; v[i] = t < .25 ? 1 : 4.6; return; }
      if (q.man) { const m = off.findIndex(x => x.id === q.man), T = trail[m] || [], back = T[Math.max(0, T.length - 6)] || pos[m], sd = Math.sign(off[m].x) || 1, cush = Math.max(0, q.y - 1.8 - Math.max(0, pos[m][1]) * .55); g[i] = [back[0] - sd * .75, Math.max(back[1] + .3, 0) + cush + (o.inFront ? 1 : 0)]; v[i] = K[i] * 1.01; return; }
      if (q.zone) {
        const z = q.zone; let G = [z.x, z.y], b = -1, bd = z.w + (z.deep ? 3 : 1.6); if (t > .9) off.forEach((x, j) => { if (x.ol || x.id === "QB" || x.block) return; const dx = Math.abs(pos[j][0] - z.x), dy = z.deep ? Math.max(0, 9 - pos[j][1]) : Math.max(0, Math.abs(pos[j][1] - z.y) - 3.5); if (dx + dy < bd) { bd = dx + dy; b = j; } });
        if (b >= 0) G = z.deep ? [z.x + (pos[b][0] - z.x) * .62, Math.max(z.y - 2, pos[b][1] + 2.6)] : [z.x + (pos[b][0] - z.x) * .5, z.y + Math.max(-2, Math.min(2.5, (pos[b][1] - z.y) * .35))]; if (t < .28 && !q.dl) { G = pos[i]; } g[i] = G; v[i] = K[i] * (z.deep ? .88 : .82) * (P && P.fake && pass && kind(q) === "LB" && t < 3.2 ? .55 : 1);
      }
    });
    // move, softly
    for (let i = 0; i < n; i++) { if (!g[i]) { vel[i] = [0, 0]; continue; } const dx = g[i][0] - pos[i][0], dy = g[i][1] - pos[i][1], d = Math.hypot(dx, dy), sp = Math.min(v[i], d * 7), w = d > .02 ? [dx / d * sp, dy / d * sp] : [0, 0], k = v[i] > 9 ? .5 : .2; vel[i] = [vel[i][0] + (w[0] - vel[i][0]) * k, vel[i][1] + (w[1] - vel[i][1]) * k]; if (over) vel[i] = [vel[i][0] * .8, vel[i][1] * .8]; pos[i] = [pos[i][0] + vel[i][0] * DT, pos[i][1] + vel[i][1] * DT]; }
    // nobody stands on somebody else
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const dx = pos[j][0] - pos[i][0], dy = pos[j][1] - pos[i][1], d = Math.hypot(dx, dy); if (d < 1.05 && d > .001) { const m = (1.05 - d) / 2 * .5, a = g[i] ? 1 : 0, b = g[j] ? 1 : 0; if (a) pos[i] = [pos[i][0] - dx / d * m * (b ? 1 : 2), pos[i][1] - dy / d * m * (b ? 1 : 2)]; if (b) pos[j] = [pos[j][0] + dx / d * m * (a ? 1 : 2), pos[j][1] + dy / d * m * (a ? 1 : 2)]; } }
    off.forEach((q, i) => { (trail[i] = trail[i] || []).push(pos[i].slice()); });
    if (kindOf === "sack" && t >= tSack - .35) pos[qb] = [pos[qb][0], pos[qb][1] + ((gain == null ? -7 : gain) - pos[qb][1]) * .16];
    if (holder >= 0) ball = pos[holder];
    const base = s * (n + 1) * 2; for (let i = 0; i < n; i++) { F[base + i * 2] = pos[i][0]; F[base + i * 2 + 1] = pos[i][1]; } F[base + n * 2] = ball[0] + (holder >= 0 ? .55 : 0); F[base + n * 2 + 1] = ball[1] + (holder >= 0 ? .1 : 0); H[s] = h; who[s] = holder;
  }
  return { dt: DT, steps, n, F, H, who, all, dur: (steps - 1) * DT, ev: { hand: tHand, throw: pass && !path && kindOf !== "sack" ? tThrow : 0, catch: tCatch, sack: tSack, end: tEnd }, kind: kindOf, to: target >= 0 && all[target] ? all[target].id : "", gain, td: !!out.td, at: catchAt };
}
// where everything is at t seconds
function at(T, t) { const f = Math.max(0, Math.min(T.steps - 1, t / T.dt)), a = Math.floor(f), b = Math.min(T.steps - 1, a + 1), k = f - a, w = (T.n + 1) * 2, r = new Array(T.n + 1); for (let i = 0; i <= T.n; i++) { const x = T.F[a * w + i * 2], y = T.F[a * w + i * 2 + 1]; r[i] = [x + (T.F[b * w + i * 2] - x) * k, y + (T.F[b * w + i * 2 + 1] - y) * k]; } r.high = T.H[a] + (T.H[b] - T.H[a]) * k; r.holder = T.who[a]; return r; }
const api = { tracks, at, DT };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Tracks = api;
})(typeof window === "undefined" ? globalThis : window);
