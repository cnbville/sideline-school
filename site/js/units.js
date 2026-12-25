/* Special teams. Lines up the kicking and the receiving team the way the rules of 2026 ask for it, and works out where all 22
   players and the ball are while the kick is on its way, is blocked or is returned.
   The kicking team is always "off" (the light circles) and kicks up the screen. y = 0 is the spot of the kick on a kickoff and
   the line of scrimmage on a punt or a field goal. The end is known before the play starts, as in tracks.js. */
(function (root) {
"use strict";
const DT = 1 / 30, SIDE = 26.65, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const len = p => { let s = 0; for (let i = 1; i < p.length; i++) s += dist(p[i - 1], p[i]); return s; };
function along(p, d) { for (let i = 1; i < p.length; i++) { const l = dist(p[i - 1], p[i]); if (d <= l || i === p.length - 1) return lerp(p[i - 1], p[i], l ? Math.min(1, d / l) : 1); d -= l; } return p[0]; }

/* ---------- lining up ---------- */
const o = (id, x, y, more) => ({ id, x, y, ...(more || {}) }), d = (id, x, y, more) => ({ id, x, y, d: true, ...(more || {}) });
/* spec: { unit: "kickoff" | "punt" | "fg" | "onside",
   vs:   punt "return" (both gunners doubled), "single" (one man each, eight on the line), "block" (ten come), "safe" (the normal defense stays out)
         fg "block" | "safe"
   at:   where the kick comes down: yards from the spot of the kick (punt) or the yard line of the receiving team (kickoff), x: how far to the side
   ret:  "mid" | "left" | "right" | "fair" | "touchback" | "down" | "none" (left and right as seen on the screen)
   gain: yards of the return, hang: seconds in the air, out: "blocked" | "good" | "wide" | "run" | "pass" | "caught", roll: true for a kick that bounces first } */
const KINDS = { kickoff: "Kickoff", punt: "Punt", fg: "Field goal", onside: "Onside kick" };
function lineup(s) {
  if (s.unit === "kickoff") {
    const X = [-23.5, -18.5, -13.5, -8.5, -3.5], off = [o("K", -2.4, -7)]; X.forEach((x, i) => off.push(o("L" + (i + 1), x, 25, { n: i + 1 }))); X.slice().reverse().forEach((x, i) => off.push(o("R" + (5 - i), -x, 25, { n: 5 - i })));
    const def = [[-21, 30.2], [-11, 30.2], [0, 30.2], [11, 30.2], [21, 30.2], [-16, 34.4], [-5.5, 34.4], [5.5, 34.4], [16, 34.4]].map((p, i) => d((i < 5 ? "F" : "B") + (i < 5 ? i + 1 : i - 4), p[0], p[1], { bl: true }));
    const y = 65 - (s.at == null ? 3 : s.at), x = s.x || 0, side = x > 0 ? 1 : -1; def.push(d("R", x + (s.roll ? 0 : side * -.5), Math.min(62, y + (s.roll ? 4 : -1.5)), { ret: true }), d("R2", x ? -side * 9 : 9, 60, { lead: true })); return { off, def };
  }
  if (s.unit === "punt") {
    const off = [o("LS", 0, -.9, { ol: true }), o("LG", -2.05, -1.2, { ol: true }), o("RG", 2.05, -1.2, { ol: true }), o("LT", -4.1, -1.7, { ol: true }), o("RT", 4.1, -1.7, { ol: true }), o("LW", -6.1, -3), o("RW", 6.1, -3), o("PP", 1.8, -6), o("P", 0, -14.3), o("GL", -22, -.6), o("GR", 22, -.6)];
    const R = d("R", (s.x || 0) * .6, (s.at == null ? 45 : s.at) - 1.5, { ret: true }), box = xs => xs.map((x, i) => d("P" + (i + 1), x, 1, { dl: true }));
    let def; if (s.vs === "single") def = [...box([-8, -5.6, -3.4, -1.3, 1.3, 3.4, 5.6, 8]), d("JL1", -21.4, 1.2), d("JR1", 21.4, 1.2), R]; else if (s.vs === "block") def = [...box([-9.6, -7.4, -5.3, -3.3, -1.3, 1.3, 3.3, 5.3, 7.4]), d("JL1", -21.6, 1.6), d("JR1", 21.6, 1.6)]; else if (s.vs === "safe") def = [...box([-5, -2.4, 1.2, 4.6]), d("L1", -5.5, 4.6), d("L2", 0, 4.8), d("L3", 5.5, 4.6), d("JL1", -21.6, 5.5), d("JR1", 21.6, 5.5), d("S", 3, 12), R];
    else def = [...box([-7.2, -4.4, -1.6, 1.6, 4.4, 7.2]), d("JL1", -22.9, 1.1), d("JL2", -20.7, 1.3), d("JR1", 22.9, 1.1), d("JR2", 20.7, 1.3), R]; return { off, def };
  }
  if (s.unit === "onside") {
    const off = [o("K", 1.5, -4.6)]; [-20, -16, -10.5, -5.5, -2.5, 4, 7, 11, 16, 20].forEach((x, i) => off.push(o("C" + (i + 1), x, -.9))); const def = [[-19, 11], [-11.5, 10.6], [-4, 10.6], [4, 10.6], [10, 10.6], [15.5, 10.6], [20.5, 11]].map((p, i) => d("H" + (i + 1), p[0], p[1])).concat([d("B1", -6, 17), d("B2", 8, 16), d("B3", 17, 17.5), d("R", 3, 32)]); return { off, def };
  }
  const off = [o("LS", 0, -.9, { ol: true }), o("LG", -1.6, -1.05, { ol: true }), o("RG", 1.6, -1.05, { ol: true }), o("LT", -3.2, -1.2, { ol: true }), o("RT", 3.2, -1.2, { ol: true }), o("LE", -4.8, -1.35, { ol: true }), o("RE", 4.8, -1.35, { ol: true }), o("LW", -6.2, -2.5), o("RW", 6.2, -2.5), o("H", .55, -7.6), o("K", -2.3, -10.7)];
  const def = (s.vs === "safe" ? [[-7.4, 1], [-3.4, 1], [-1.2, 1], [1.2, 1], [3.4, 1], [7.4, 1]] : [[-7.8, .9], [-5.7, .9], [-4.1, .9], [-2.6, .9], [-1.15, .9], [1.15, .9], [2.6, .9], [4.1, .9], [7.8, .9]]).map((p, i) => d("P" + (i + 1), p[0], p[1], { dl: true })); (s.vs === "safe" ? [["L1", -4, 4.5], ["L2", 4, 4.5], ["C1", -11, 4], ["C2", 11, 4], ["S", 0, 11]] : [["L1", 5.9, 3.2], ["S", 0, 9]]).forEach(p => def.push(d(p[0], p[1], p[2]))); return { off, def };
}

/* ---------- the script of one kick ---------- */
function build(s) {
  const L = lineup(s), b = { off: L.off, def: L.def, unit: s.unit, P: null, k: s.k || (s.unit === "kickoff" ? 1.3 : s.unit === "punt" ? (s.out ? 1 : 1.2) : s.unit === "fg" ? .82 : 1.1) }, sg = s.ret === "left" ? -1 : 1, x = s.x || 0;
  if (s.unit === "kickoff") {
    const y = 65 - (s.at == null ? 3 : s.at), out = s.ret === "touchback"; b.spot = [x, out ? 69 : y]; b.t = { kick: .7, land: 3.3 }; b.high = 4.2;
    if (s.roll) { b.spot = [x, y]; b.pick = [x + 1.2, Math.min(64, y + 6)]; b.t.pick = 4.4; } const from = b.pick || b.spot, g = s.gain == null ? 27 : s.gain, e = from[1] - g;
    if (!out && s.ret !== "none") b.path = s.ret === "left" || s.ret === "right" ? [from, [from[0] + sg * 5, from[1] - 6], [from[0] + sg * 13, from[1] - 15], [clamp(from[0] + sg * 15.5, -23.5, 23.5), Math.max(e, from[1] - 24)]].concat(g > 24 ? [[clamp(from[0] + sg * 14, -23.5, 23.5), e]] : []).filter((p, i, a) => i < 2 || p[1] >= e - .01 || i === a.length - 1) : [from, [from[0] * .75 + (x > 0 ? 1 : -1), from[1] - 10], [from[0] * .45 + (x > 0 ? -2.4 : 2.4), Math.max(e, from[1] - 23)]].concat(g > 23 ? [[from[0] * .4 + (x > 0 ? -4 : 4), e]] : []); if (b.path && b.path[b.path.length - 1][1] !== e) b.path[b.path.length - 1][1] = e;
  } else if (s.unit === "punt") {
    const at = s.at == null ? 45 : s.at, hang = s.hang || 4.5; b.spot = [x, at]; b.high = 5; b.t = { snap: .3, get: 1.02, kick: 2.15, land: 2.15 + hang }; const g = s.gain == null ? 9 : s.gain;
    if (s.out === "blocked") { b.t.land = b.t.kick + .16; b.spot = [-1.2, -9.6]; b.loose = [[-1.2, -9.6], [-4.4, -13], [-6.4, -14.6]]; } else if (s.out === "run" || s.out === "pass") { b.t.kick = 99; b.t.land = 99; b.fake = s.out; b.gain = s.gain == null ? 8 : s.gain; }
    else if (s.ret === "down") b.roll = [[x, at], [x + (x ? Math.sign(x) * 1.2 : .8), at + (s.bounce == null ? 5 : s.bounce)]];
    else if (s.ret !== "fair" && s.ret !== "touchback" && s.ret !== "none") { const e = at - g; b.path = s.ret === "mid" || !s.ret ? [[x, at], [x * .8 + 2.2, at - g * .45], [x * .7, e]] : [[x, at], [x + sg * 6, at - 1], [clamp(x + sg * 16, -22.5, 22.5), at - Math.min(9, g * .4)], [clamp(x + sg * 18, -23, 23), e]]; }
  } else if (s.unit === "onside") { b.spot = [9, 12.5]; b.t = { kick: .9, land: 2.6 }; b.high = 1.5; }
  else { const goal = 100 - (s.los == null ? 75 : s.los), len = goal + 10; b.t = { snap: .3, get: .68, kick: 1.58, land: 1.58 + (len + 7.5) / 20 }; b.high = 3.2; b.goal = goal; b.spot = [s.out === "wide" ? 5.2 : .6, len + 2]; if (s.out === "blocked") { b.t.land = b.t.kick + .22; b.spot = [-.75, -1.9]; b.loose = [[-.75, -1.9], [-3.4, -5.4], [-8, -4], [-11, 6]]; } if (s.out === "run" || s.out === "pass") { b.t.kick = 99; b.t.land = 99; b.fake = s.out; b.gain = s.gain == null ? 5 : s.gain; } }
  return b;
}

/* ---------- running it ---------- */
function tracks(b, s) {
  const all = [...b.off, ...b.def], n = all.length, N = b.off.length, pos = all.map(q => [q.x, q.y]), vel = all.map(() => [0, 0]), ix = {}, t0 = b.t, free = new Set(); all.forEach((q, i) => { ix[(q.d ? "d" : "o") + q.id] = i; }); const at = (id, side) => ix[(side || "o") + id];
  const R = at("R", "d"), kicker = b.unit === "punt" ? at("P") : at("K"), pathLen = b.path ? len(b.path) : 0, vR = 7.7, got = t0.pick || t0.land, runs = t => { const u = t - got - .15; return u <= 0 ? 0 : vR * (u - .35 * (1 - Math.exp(-u / .35))); };
  let tEnd; if (b.path) { let u = got; while (runs(u) < pathLen && u < 20) u += DT; tEnd = u; } else if (b.loose) tEnd = t0.land + 2.4; else if (b.fake) tEnd = b.unit === "fg" ? 3.6 : 3.9; else tEnd = t0.land + (b.unit === "fg" ? .5 : b.roll ? 1.1 : .6);
  const steps = Math.min(400, Math.ceil((tEnd + .8) / DT)), F = new Float32Array(steps * (n + 1) * 2), H = new Float32Array(steps), who = new Int16Array(steps), end = b.path ? b.path[b.path.length - 1] : b.spot;
  // who blocks whom: every blocker takes the coverage man nearest to his place, seen from the side the return goes to
  const covers = b.off.map((q, i) => i).filter(i => i !== kicker && !(b.unit === "punt" && b.off[i].id === "PP")), job = {}; if (b.unit === "kickoff" && b.path) { const free = new Set(covers), sg = Math.sign(end[0] - b.path[0][0]) || 1, B = b.def.map((q, i) => N + i).filter(i => all[i].bl).sort((p, q) => all[p].x - all[q].x); const order = covers.slice().sort((p, q) => all[p].x - all[q].x), skip = sg > 0 ? order[0] : order[order.length - 1], left = order.filter(i => i !== skip); B.forEach((i, k) => { job[i] = left[Math.min(k, left.length - 1)]; free.delete(job[i]); }); }
  if (b.unit === "punt" && !b.loose && !b.fake) { const line = b.def.map((q, i) => N + i).filter(i => all[i].dl).sort((p, q) => all[p].x - all[q].x), men = ["LW", "LT", "LG", "LS", "RG", "RT", "RW"].map(id => at(id)); line.forEach((i, k) => { job[i] = men[Math.round(k * (men.length - 1) / Math.max(1, line.length - 1))]; }); }
  // the men who make the tackle: those with the shortest way who are not on the far side
  const chase = covers.slice().map(i => [i, Math.abs((b.unit === "punt" ? all[i].x : all[i].x) - end[0]) + (b.unit === "punt" && !/^G/.test(all[i].id) ? 9 : 0)]).sort((p, q) => p[1] - q[1]).slice(0, 3).map(p => p[0]), slot = new Map(chase.map((i, k) => [i, k]));
  const meet = (p, t, sp) => { if (!b.path) return b.spot; for (let u = .1; u < 3; u += .1) { const q = along(b.path, runs(t + u)); if (dist(p, q) <= sp * u) return q; } return end; };
  let ball = b.unit === "kickoff" || b.unit === "onside" ? [0, 0] : [0, -.4], holder = -1;
  const lead = at("R2", "d"), wall = []; if (b.unit === "punt" && b.path && Math.abs(end[0] - b.path[0][0]) > 8) { const sg = Math.sign(end[0]); for (let k = 0; k < 6; k++) wall.push([end[0] - sg * 5, b.spot[1] - 6 - k * 5.2]); }
  for (let step = 0; step < steps; step++) {
    const t = step * DT, g = new Array(n), v = new Array(n).fill(0), over = t >= tEnd; let h = 0;
    const live = t >= t0.land, carry = b.path && t >= got, run = b.path ? along(b.path, runs(t)) : null, go = (i, p, sp) => { g[i] = p; v[i] = sp; };
    /* the ball */
    const fly = (a, c, from, to, hi) => { const u = clamp((t - from) / (to - from), 0, 1); ball = lerp(a, c, u); h = hi * 4 * u * (1 - u); };
    if (b.unit === "kickoff" || b.unit === "onside") {
      holder = -1; if (t < t0.kick) ball = [0, 0]; else if (t < t0.land) fly([0, 0], b.spot, t0.kick, t0.land, b.high); else if (b.pick && t < t0.pick) { const u = (t - t0.land) / (t0.pick - t0.land); ball = lerp(b.spot, b.pick, u); h = .9 * Math.abs(Math.sin(u * Math.PI * 2)) * (1 - u); } else if (carry) holder = R; else ball = b.spot.slice(); if (b.unit === "onside" && t >= t0.kick && t < t0.land) { const u = (t - t0.kick) / (t0.land - t0.kick); h = u < .3 ? .25 * Math.sin(u / .3 * Math.PI) : 1.7 * Math.sin((u - .3) / .7 * Math.PI); }
    } else if (b.unit === "punt") {
      if (t < t0.snap) ball = [0, -.4]; else if (t < t0.get) fly([0, -.6], [0, -13.7], t0.snap, t0.get, .25); else if (t < t0.kick) holder = b.fake === "run" && t > 1.2 ? at("PP") : at("P"); else if (t < t0.land) { holder = -1; fly([0, -12.4], b.spot, t0.kick, t0.land, b.loose ? .2 : b.high); }
      else if (b.loose) { holder = -1; const u = Math.min(1, (t - t0.land) / 1.2); ball = along(b.loose, len(b.loose) * u); h = .7 * Math.abs(Math.sin(u * 7)) * (1 - u); } else if (carry) holder = R; else if (b.roll) { holder = -1; const u = Math.min(1, (t - t0.land) / 1); ball = lerp(b.roll[0], b.roll[1], u); h = .8 * Math.abs(Math.sin(u * 8)) * (1 - u); } else if (s.ret === "fair") holder = R; else ball = b.spot.slice();
      if (b.fake === "run" && t > .3 && t < .95) { holder = -1; fly([0, -.6], [1.4, -5.2], .3, .7, .1); if (t > .7) holder = at("PP"); } else if (b.fake === "run" && t >= .95) holder = at("PP");
      if (b.fake === "pass" && t > 1.9) { const to = [18.5, 5]; if (t < 2.7) { holder = -1; fly([.8, -13], to, 1.9, 2.7, 1); } else holder = at("GR"); }
    } else {
      if (t < t0.snap) ball = [0, -.4]; else if (t < t0.get) fly([0, -.6], [.1, -7.4], t0.snap, t0.get, .15); else if (t < t0.kick) { ball = [.1, -7.4]; if (b.fake) holder = at("H"); } else if (t < t0.land) fly([.1, -7.4], b.spot, t0.kick, t0.land, b.loose ? .25 : b.high); else if (b.loose) { const u = Math.min(1, (t - t0.land) / 1.5); ball = along(b.loose, len(b.loose) * u); h = .8 * Math.abs(Math.sin(u * 8)) * (1 - u); } else ball = b.spot.slice();
      if (b.fake === "pass" && t > 1.75) { const to = [8.5, 3]; if (t < 2.4) { holder = -1; fly([1.6, -7.4], to, 1.75, 2.4, .8); } else holder = at("RW"); }
    }
    /* the kicking team */
    for (let i = 0; i < N; i++) {
      const q = all[i]; let p = null, sp = 0;
      if (b.unit === "kickoff") {
        if (i === kicker) { if (t < t0.kick) { const u = t / t0.kick; pos[i] = lerp([q.x, q.y], [-.3, -.5], u * u * (2 - u)); continue; } p = live ? [ball[0] * .5, clamp(ball[1] - 17, 15.5, 40)] : [0, 14.2]; sp = live ? 6.4 : 5.4; }
        else if (live && !(s.ret === "touchback")) { const m = Object.keys(job).find(k => job[k] === i), aim = meet(pos[i], t, 8.3), k = clamp((t - t0.land) / 1.6, 0, 1); p = [q.x * (1 - k) * .9 + aim[0] * k + q.x * k * .12, carry ? aim[1] : pos[i][1] + 6]; sp = m && dist(pos[m], pos[i]) < 1.9 ? 2.2 : 8.2; if (dist(pos[i], ball) < (slot.has(i) ? 5 : 3.6) && t < tEnd - (slot.has(i) ? 1.1 : .25)) sp = 1.4; }
        else if (live) { p = [q.x, 30]; sp = 3; }
      } else if (b.unit === "onside") {
        if (i === kicker) { if (t < t0.kick) { const u = t / t0.kick; pos[i] = lerp([q.x, q.y], [.4, -.6], u * u * (2 - u)); continue; } p = [4, 9]; sp = 5; } else { if (t < t0.kick - .12) { p = [q.x, q.y]; sp = 0; } else { p = q.x > -4 ? [b.spot[0] + (i - 7) * .9, b.spot[1] + ((i % 3) - 1) * .8] : [q.x * .5, 8]; sp = 7.6; } }
      } else if (b.unit === "punt") {
        const kicked = t >= t0.kick; if (q.id === "P") { p = t < t0.get + .25 ? [q.x, q.y] : !kicked ? [b.fake === "pass" ? .8 : 0, -12.7] : [ball[0] * .4, clamp(ball[1] - 30, -10, 8)]; sp = !kicked ? 3 : 4.6; if (b.loose && kicked) { p = [-3.4, -13.4]; sp = 6; } }
        else if (/^G/.test(q.id)) { const s1 = Math.sign(q.x), beat = b.def.filter(m => m.id.startsWith("J" + (s1 < 0 ? "L" : "R"))).length; if (t < t0.snap) continue; if (b.fake === "pass" && q.id === "GR") { p = t < 2.7 ? [18.5, 5] : [20.5, 5 + (b.gain - 5) + 1]; sp = t < 2.7 ? 5 : 7; } else { const away = ball[1] - pos[i][1]; p = away > 11 ? [lerp([q.x, 0], [b.spot[0] + s1 * 5, 0], clamp(pos[i][1] / Math.max(12, b.spot[1]), 0, 1))[0], b.spot[1] - 1] : live ? [ball[0], ball[1]] : beat > 1 ? [b.spot[0] + s1 * 4.6, b.spot[1] - 3] : [b.spot[0] + s1 * 1.6, b.spot[1] - 2]; sp = beat > 1 ? (t < 2.4 ? 4.4 : 7.2) : 8.3; if (live && b.path && !slot.has(i) && dist(pos[i], ball) < 3.4) sp = 1.6; if (live && dist(pos[i], ball) < 2 && !b.path) sp = 2; } }
        else if (q.id === "PP" && b.fake === "run") { p = [t < 1.1 ? 1.4 : 3.2, t < .9 ? -4.8 : b.gain]; sp = t < .75 ? .5 : 6.8; }
        else if (!kicked || b.fake) { p = t < t0.snap ? [q.x, q.y] : q.id === "PP" ? [q.x, q.y + .3] : [q.x * 1.06, q.y - (q.ol ? 1.1 : .5)]; sp = 2.4; }
        else if (b.loose) { p = [ball[0] + (i - 4), ball[1] + 1.5]; sp = 6; }
        else { const lane = q.id === "PP" ? 0 : q.x * 3.1, k = clamp((ball[1] - pos[i][1]) / 40, .1, 1), near = live && dist(pos[i], ball) < 9; p = near ? [ball[0], ball[1] - .4] : [b.spot[0] * (1 - k) + lane * k + (live ? (ball[0] - b.spot[0]) * .5 : 0), Math.min(ball[1] - (live ? 0 : 2.5), Math.max(pos[i][1] + 5, b.spot[1] - 2.5))]; sp = q.id === "PP" ? 7.1 : q.ol ? 6.7 : 7.6; if (live && b.path) { const m = Object.keys(job).find(j => job[j] === i); if (m && dist(pos[m], pos[i]) < 1.8) sp = 3.4; if (dist(pos[i], ball) < (slot.has(i) ? 5 : 3.6) && t < tEnd - (slot.has(i) ? 1.1 : .25)) sp = 1.4; } }
      } else {
        if (q.id === "K") { const u = clamp((t - .75) / (t0.kick - .75), 0, 1); if (b.fake) { p = [-6, -6]; sp = 4; } else { pos[i] = t <= t0.kick ? lerp([q.x, q.y], [-.45, -8], u * u * (3 - 2 * u)) : lerp([-.45, -8], [.7, -5.6], Math.min(1, (t - t0.kick) * 1.8)); continue; } } else if (q.id === "H") { if (b.fake === "run" && t > .85) { p = t < 1.7 ? [6.2, -5.5] : [9.5, b.gain]; sp = 6.3; } else if (b.fake === "pass" && t > .85) { p = [2.6, -7.8]; sp = 3; } else continue; }
        else if (t < t0.snap) continue; else if (b.fake === "pass" && q.id === "RW") { p = t < 2.4 ? [8.5, 3] : [10, b.gain]; sp = 5.8; } else { p = [q.x * 1.03, q.y - (q.ol ? .55 : .35)]; sp = 2; if (b.loose && t > t0.land + .3) { p = [ball[0] + (i - 4) * 1.2, ball[1]]; sp = 5; } }
      }
      if (b.path && slot.has(i) && t > tEnd - 1.5) { const k = slot.get(i), left = Math.max(.05, tEnd - t + k * .16), to = [end[0] + [-.5, .75, .1][k], end[1] - [.75, .45, -1][k]], need = dist(pos[i], to) / left; p = to; sp = clamp(need * 1.12, 3, 9.4); }
      if (p) go(i, p, over ? 1.4 : sp);
    }
    /* the receiving team */
    for (let i = N; i < n; i++) {
      const q = all[i]; let p = null, sp = 0;
      if (q.ret) { if (carry) { pos[i] = run; continue; } const w = b.pick || b.spot; if (b.unit === "onside") { p = [b.spot[0] * .6, 22]; sp = t > t0.kick ? 5 : 0; } else if (s.ret === "down") { p = [w[0] - 6, w[1] - 3]; sp = 4; } else if (t > t0.kick) { p = s.ret === "touchback" ? [w[0], w[1] - 1] : [w[0], w[1] + (b.unit === "kickoff" && !live && !b.pick ? .4 : 0)]; sp = 4.5; } else { p = [q.x, q.y]; sp = 0; } if (b.loose || b.fake) { p = [ball[0], 30]; sp = 3; } }
      else if (b.unit === "kickoff") {
        if (i === lead && b.path) { if (t > t0.kick + .8) { const a = along(b.path, 7), side = Math.sign(q.x - b.path[0][0]) || 1; p = carry ? along(b.path, Math.min(pathLen - 1.5, runs(t) + 6.5)) : [a[0] + side * 1.2, a[1]]; sp = carry ? 7.8 : 5; } }
        else if (live && b.path) { const m = job[i], w = pos[m], a = Math.atan2(run[1] - w[1], run[0] - w[0]), c = dist(w, pos[i]) < 2 ? .95 : 1.3; p = [w[0] + Math.cos(a) * c, w[1] + Math.sin(a) * c]; sp = 6.6; if (slot.has(m) && t > tEnd - .9) { sp = 2; } }
      } else if (b.unit === "onside") { if (t > t0.kick + .15) { p = q.x > -5 ? [b.spot[0] + (i - N - 4) * 1.1, b.spot[1] + 1 + ((i % 2) ? .8 : -.4)] : [q.x * .6, 11]; sp = 6.2; } }
      else if (b.unit === "punt") {
        const kicked = t >= t0.kick, jam = /^J/.test(q.id); if (t < t0.snap) continue;
        if (jam) { const s1 = Math.sign(q.x), G = pos[at(s1 < 0 ? "GL" : "GR")], inside = q.id.endsWith("2"); if (s.vs === "block" || b.loose) { p = [G[0] - s1 * .8, G[1] + 1.2]; sp = 7; } else { p = [G[0] + (inside ? -s1 * .95 : s1 * .55), G[1] + (live ? .2 : .75)]; sp = 8.2; } }
        else if (s.vs === "safe" && !q.dl) { p = kicked ? [q.x * 1.6, 16] : [q.x, q.y - .5]; sp = 4; }
        else if (!kicked) { const deep = s.vs === "block" ? -7.6 : s.vs === "safe" ? -.2 : -1.6, hot = b.loose && q.id === "P6"; p = hot ? [-.9, -11.2] : [q.x * (s.vs === "block" ? .5 : .85), deep]; sp = hot ? 7.7 : s.vs === "block" ? (Math.abs(q.x) > 6 ? 5.8 : 2.6) : 2.2; }
        else if (b.loose) { p = [ball[0] + ((i % 3) - 1), ball[1] + (i % 2)]; sp = 6.4; }
        else if (wall.length) { const k = [...b.def.filter(z => z.dl)].indexOf(q); p = wall[Math.min(k, wall.length - 1)]; sp = 7.3; const m = pos[job[i]]; if (dist(pos[i], p) < 1.2 && dist(m, pos[i]) < 5) p = [m[0] + Math.sign(end[0]) * .9, m[1] + .4]; }
        else if (job[i] != null) { const w = pos[job[i]], T = carry ? run : b.spot, a = Math.atan2(T[1] - w[1], T[0] - w[0]); p = live ? [w[0] + Math.cos(a) * 1.2, w[1] + Math.sin(a) * 1.2] : [w[0] - (Math.sign(w[0] - T[0]) || 1) * 1.45, w[1] - .3]; sp = t < t0.kick + .55 ? 2 : live ? 7.4 : 7; if (s.vs === "block") sp = Math.min(sp, 6); }
        if (b.fake && t > 1) { const c = holder >= 0 ? pos[holder] : ball; p = [c[0], c[1] + .4]; sp = q.dl ? 3.6 : 5.4; if (t > tEnd - .6 && dist(pos[i], c) < 7) sp = 7.5; }
      } else {
        if (t < t0.snap + .05) continue; const edge = q.dl && Math.abs(q.x) > 6; if (q.dl) { const hot = b.loose && q.id === "P5"; p = edge ? [Math.sign(q.x) * 1.4, -5.6] : hot ? [-.75, -2.1] : [q.x * .94, -1.0]; sp = edge ? 7 : hot ? 3.4 : 1.9; } else if (q.id === "S" || q.id[0] === "C" || q.id[0] === "L") { p = [q.x, q.y - .3]; sp = 1; }
        if (b.loose && t > t0.land + .15) { p = [ball[0] + ((i % 3) - 1) * 1.1, ball[1] + (i % 2) - .4]; sp = 6.6; } if (b.fake && t > 1.3) { const c = holder >= 0 ? pos[holder] : ball; p = [c[0], c[1] + .4]; sp = q.dl ? 3.4 : 5.2; if (t > tEnd - .5 && dist(pos[i], c) < 6) sp = 7.5; }
      }
      if (p) go(i, p, over ? 1.4 : sp);
    }
    /* move, softly, and nobody stands on somebody else */
    for (let i = 0; i < n; i++) { if (!g[i]) { vel[i] = [0, 0]; continue; } const dx = g[i][0] - pos[i][0], dy = g[i][1] - pos[i][1], e = Math.hypot(dx, dy), sp = Math.min(v[i], e * 7), w = e > .02 ? [dx / e * sp, dy / e * sp] : [0, 0], k = .17; vel[i] = [vel[i][0] + (w[0] - vel[i][0]) * k, vel[i][1] + (w[1] - vel[i][1]) * k]; if (over) vel[i] = [vel[i][0] * .8, vel[i][1] * .8]; pos[i] = [clamp(pos[i][0] + vel[i][0] * DT, -26.2, 26.2), pos[i][1] + vel[i][1] * DT]; }
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const dx = pos[j][0] - pos[i][0], dy = pos[j][1] - pos[i][1], e = Math.hypot(dx, dy), min = b.unit === "fg" ? 1 : b.k > 1.1 ? 1.4 : 1.1; if (e < min && e > .001) { const m = (min - e) / 2 * .5, A = g[i] ? 1 : 0, B = g[j] ? 1 : 0; if (A) pos[i] = [pos[i][0] - dx / e * m * (B ? 1 : 2), pos[i][1] - dy / e * m * (B ? 1 : 2)]; if (B) pos[j] = [pos[j][0] + dx / e * m * (A ? 1 : 2), pos[j][1] + dy / e * m * (A ? 1 : 2)]; } }
    if (holder >= 0) { ball = pos[holder].slice(); h = 0; }
    const base = step * (n + 1) * 2; for (let i = 0; i < n; i++) { F[base + i * 2] = pos[i][0]; F[base + i * 2 + 1] = pos[i][1]; } F[base + n * 2] = ball[0] + (holder >= 0 ? .55 : 0); F[base + n * 2 + 1] = ball[1] + (holder >= 0 ? .1 : 0); H[step] = h; who[step] = holder;
  }
  return { dt: DT, steps, n, F, H, who, all, dur: (steps - 1) * DT, ev: { kick: t0.kick, land: t0.land, end: tEnd }, kind: b.unit, to: "", gain: null, td: false, at: b.spot };
}
// the picture in words
function tell(s) {
  const a = s.at, w = { left: "to the left", right: "to the right", mid: "up the middle" }[s.ret || "mid"];
  if (s.unit === "kickoff") return `Kickoff. Ten men of the kicking team wait on the 40 of the receiving team, nine blockers face them between the 35 and the 30, two returners stand in front of the goal line. ${s.ret === "touchback" ? "The kick goes into the end zone." : s.ret === "none" ? "" : `The kick comes down at the ${a == null ? 3 : a}${s.roll ? " and bounces" : ""}, the return goes ${w}.`}`;
  if (s.unit === "punt") return `Punt. Five men on the line, two wings, a personal protector, the punter 14 yards deep and a gunner on each side. ${{ block: "Nine men rush", single: "One man on each gunner, eight on the line", safe: "The normal defense stays on the field", return: "Two men on each gunner, six on the line" }[s.vs || "return"]}. ${s.out === "blocked" ? "The punt is blocked." : s.out === "run" ? "It is a fake: the personal protector runs." : s.out === "pass" ? "It is a fake: the punter throws." : s.ret === "fair" ? "The returner makes a fair catch." : s.ret === "down" ? "The kicking team stops the ball." : s.ret === "none" ? "" : `The return goes ${w}.`}`;
  if (s.unit === "onside") return "Onside kick. The kicking team stands in one line behind the ball, the receiving team ten yards away. The ball bounces high just past ten yards and both teams jump for it.";
  return `Field goal. Seven men on the line, a wing on each side, the holder seven and a half yards back and the kicker behind. ${s.vs === "safe" ? "Six men rush, five watch for a fake." : "Nine men rush."} ${s.out === "blocked" ? "The kick is blocked in the middle." : s.out === "run" ? "It is a fake: the holder runs." : s.out === "pass" ? "It is a fake: the holder throws." : s.out === "wide" ? "The kick misses to the right." : "The kick is good."}`;
}
const VS = { punt: ["return", "single", "block", "safe"], fg: ["block", "safe"] }, RET = ["mid", "left", "right", "fair", "touchback", "down", "none"], OUT = ["blocked", "good", "wide", "run", "pass"];
// what is wrong with a picture, for the tool that checks the lessons
function check(s) { const e = []; if (!KINDS[s.unit]) e.push("unknown unit " + s.unit); if (s.vs && !(VS[s.unit] || []).includes(s.vs)) e.push("unknown look " + s.vs); if (s.ret && !RET.includes(s.ret)) e.push("unknown return " + s.ret); if (s.out && !OUT.includes(s.out)) e.push("unknown end " + s.out); return e; }
const api = { build, tracks, tell, check, KINDS, SIDE };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Units = api;
})(typeof window === "undefined" ? globalThis : window);
