/* The last two minutes, worked out backward from the final whistle. For a grid of spots, downs, distances, times and timeouts
   it finds the best way to go and the chance that it works. The networks in model.js are too smooth for the last seconds.
   The pace and the size of the gains are tuned to what teams managed in real final drives from 2021 to 2026. */
(function (root) {
"use strict";
const node = typeof module !== "undefined" && module.exports, M = node ? require("./model.js") : root.Model;
const { LO, N, clamp } = M, STEP = 5, TMAX = 27, YG = [1, 3, 5, 8, 12, 16, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 99], DG = [1, 3, 5, 8, 13], NY = YG.length, NS = 1 + 3 * DG.length, solved = {};
const TUNE = { gain: .86, inc: .06, bad: 1.25, run: 5 };
const MENU = [["stick", "hitches", "outs", "slants"], ["curlflat", "dagger", "levels", "flood", "smash"], ["verts", "mills"], ["hail"]], AGAINST = { c3: .2, c2: .2, c4: .2, m2: .15, c1: .15, prevent: .1 };
// where a yard line or a distance sits on the grid
const lineAt = (G, x) => { x = clamp(x, G[0], G[G.length - 1]); let a = 0; while (a < G.length - 2 && G[a + 1] <= x) a++; return [a, (x - G[a]) / (G[a + 1] - G[a])]; }, YI = [], DI = []; for (let y = 0; y <= 99; y++) YI[y] = lineAt(YG, y); for (let d = 0; d <= 40; d++) DI[d] = lineAt(DG, d);
let acts = null;
function actions() {
  if (acts) return acts; acts = {}; for (const z of [99, 20, 8]) acts[z] = MENU.map((ids, k) => { const g = new Float64Array(N); let inc = 0, bad = 0; ids.forEach(id => { for (const d in AGAINST) { const w = AGAINST[d] / ids.length, o = M.outcome(id, d, { yl: z, down: 1, dist: Math.min(10, z), gs: 60, hs: 60, diff: -4 }, {}); for (let i = 0; i < N; i++) g[i] += w * o.g[i]; inc += w * o.inc; bad += w * (o.fum + o.int.reduce((a, b) => a + b[1], 0)); } });
    let tot = 0; for (let i = 0; i < N; i++) tot += g[i]; const cuts = [.05, .13, .27, .45, .62, .78, .9, .97, 1], out = [], keep = 1 - TUNE.inc / tot - bad * (TUNE.bad - 1) / tot; let acc = 0, s = 0, m = 0, c = 0; for (let i = 0; i < N; i++) { s += g[i]; m += g[i] * (i + LO); acc += g[i]; if (acc / tot >= cuts[c] - 1e-9 || i === N - 1) { if (s > 0) { const y = m / s; out.push([Math.round(y > 0 && z > 20 ? y * TUNE.gain : y), s * keep]); } s = 0; m = 0; while (c < cuts.length - 1 && acc / tot >= cuts[c]) c++; } } return { k, out, inc: inc + TUNE.inc, bad: bad * TUNE.bad, oob: [.32, .28, .2, .1][k] }; }); return acts;
}
// what points are worth. A: only a touchdown helps, C: any points win, D: a field goal ties, E: level now
const PAY = { A: [1, 0, 0], C: [1, 1, 0], D: [1, .5, 0], E: [1, 1, .5] };
const answer = t => Math.min(.36, t * STEP / 60 * .22); // the other team strikes back in the time that is left
function solve(kind) {
  if (solved[kind]) return solved[kind]; const SZ = NY * NS, V = new Float32Array(TMAX * 4 * SZ), [TD, FG, NO] = PAY[kind], A = actions(); V.fill(NO, 0, 4 * SZ);
  const get = (yl, d, y, t, to) => { if (yl > 99) return 0; const [a, k] = YI[yl], b = (t * 4 + to) * SZ; if (d === 1) { const p = b + a; return V[p] * (1 - k) + V[p + 1] * k; } const [q, j] = DI[Math.min(40, y)], p = b + (1 + (d - 2) * DG.length + q) * NY + a, r = p + NY; return (V[p] * (1 - k) + V[p + 1] * k) * (1 - j) + (V[r] * (1 - k) + V[r + 1] * k) * j; };
  for (let t = 1; t < TMAX; t++) { const win = TD - (TD - NO) * answer(t - 1) * (kind === "D" ? .6 : 1), w3 = FG > NO ? FG - FG * answer(t - 1) * (kind === "D" ? .5 : 1) : 0, lostBall = NO * (1 - answer(t) * .8);
    for (let to = 0; to < 4; to++) for (let yi = 0; yi < NY; yi++) { const yl = YG[yi], act = A[yl <= 10 ? 8 : yl <= 25 ? 20 : 99], p3 = M.fgProb(yl), kick = FG > NO && yl <= 47 ? p3 * w3 + (1 - p3) * lostBall : 0;
      for (let s = 0; s < NS; s++) { const d = s ? 2 + Math.floor((s - 1) / DG.length) : 1, need = s ? DG[(s - 1) % DG.length] : Math.min(10, yl); if (s && need > yl && (s - 1) % DG.length) { V[(t * 4 + to) * SZ + s * NY + yi] = V[(t * 4 + to) * SZ + (s - 1) * NY + yi]; continue; }
        let best = kick; for (const a of act) { if (a.k === 3 && (yl > 66 || yl < 30 || t > 3)) continue; let v = a.bad * lostBall + a.inc * (d === 4 ? lostBall : get(yl, d + 1, need, t - 1, to));
          for (const [g, p] of a.out) { if (g >= yl) { v += p * win; continue; } const q = yl - g; if (q > 99) continue; const first = g >= need; if (d === 4 && !first) { v += p * lostBall; continue; } const nd = first ? 1 : d + 1, ny = first ? Math.min(10, q) : need - g, stop = get(q, nd, ny, t - 1, to), wait = get(q, nd, ny, Math.max(0, t - TUNE.run), to); let run = wait; if (to > 0) run = Math.max(run, get(q, nd, ny, t - 1, to - 1)); if (nd < 4) run = Math.max(run, get(q, nd + 1, ny, Math.max(0, t - 3), to)); v += p * (a.oob * stop + (1 - a.oob) * run); }
          if (v > best) best = v; }
        V[(t * 4 + to) * SZ + s * NY + yi] = best; } } }
  return solved[kind] = get;
}
function at(kind, yl, down, dist, sec, to) { if (sec <= 0) return PAY[kind][2]; const V = solve(kind), y = clamp(Math.round(yl), 1, 99), f = clamp(Math.max(1, sec / STEP), 0, TMAX - 1), a = Math.floor(f), b = Math.min(TMAX - 1, a + 1), k = f - a, T = clamp(to, 0, 3), D = Math.max(1, Math.round(dist)); return V(y, down, D, a, T) * (1 - k) + V(y, down, D, b, T) * k; }
// the chance to win for a team that is behind or level and has the ball
function chase(s) {
  const d = -s.diff, g = s.gs; if (g <= 0) return d > 0 ? 0 : .5; if (d === 0) return at("E", s.yl, s.down, s.dist, g, s.t1); if (d <= 2) return at("C", s.yl, s.down, s.dist, g, s.t1); if (d === 3) return at("D", s.yl, s.down, s.dist, g, s.t1);
  const td = at("A", s.yl, s.down, s.dist, g, s.t1); return td * (d <= 5 ? 1 : d === 6 ? .98 : d === 7 ? .5 : d === 8 ? .25 : d <= 16 ? .05 * clamp(g / 100, 0, 1) : 0);
}
// a team that leads and has the ball: how much time is gone before it has to kick, and what the others can do then
function protect(s) {
  let t = s.gs, to = s.t2; const plays = Math.max(0, 4 - s.down); for (let i = 0; i < plays && t > 0; i++) { t -= 5; if (to > 0) to--; else t -= 38; } if (t <= 0) return .996;
  const conv = s.dist <= 5 ? [0, .7, .62, .5, .44, .4][Math.max(1, Math.round(s.dist))] : s.dist <= 10 ? .3 : .16, c = s.down === 1 ? Math.max(.42, conv) : s.down === 2 ? Math.max(.36, conv) : s.down === 3 ? conv : 0; let v;
  if (s.yl <= 40) { const p = M.fgProb(s.yl), good = 1 - chase({ yl: 70, down: 1, dist: 10, gs: t - 5, diff: -(s.diff + 3), t1: to }), miss = 1 - chase({ yl: clamp(93 - s.yl, 1, 80), down: 1, dist: 10, gs: t - 5, diff: -s.diff, t1: to }); v = p * good + (1 - p) * miss; } else v = 1 - chase({ yl: s.yl > 60 ? clamp(100 - (s.yl - 44), 20, 90) : 88, down: 1, dist: 10, gs: t - 9, diff: -s.diff, t1: to });
  return clamp(c * .985 + (1 - c) * v, 0, .996);
}
// blend: the networks until about two minutes, this from about 80 seconds on
function wp(s, netWp) { const w = clamp((130 - s.gs) / 50, 0, 1); if (w <= 0) return netWp; const v = s.diff > 0 ? protect(s) : chase(s); return netWp * (1 - w) + v * w; }
const api = { wp, chase, protect, at, solve, TUNE };
if (node) module.exports = api; else root.Endgame = api; M.useEndgame(api);
})(typeof window === "undefined" ? globalThis : window);
