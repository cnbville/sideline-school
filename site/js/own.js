/* Plays the student draws: checked, studied the way a coach would, and registered so that the games can run them.
   r: { v: 1, n: name, f: formation, r: { X: "slant@3", RB: "swing:L", ... }, l: the first read, a: the faked run or "" }
   What a drawing does to each defense comes from the combinations of routes in it, with the same table the playbook uses. */
(function (root) {
"use strict";
const node = typeof module !== "undefined" && module.exports, PL = node ? require("./plays.js") : root.Plays, FT = node ? require("./fits.js") : root.Fits, E = node ? require("./data.js") : root.League;
const WIDE = "go fade post corner dig cross out sail curl comeback hitch slant drag snag whip flat".split(" "), INSIDE = "seam post corner dig cross out sail curl hitch stick sit slant drag whip snag flat wheel".split(" "), BACK = "check swing arrow angle wheel seam protect".split(" ");
// how deep each route may be cut: least, most, usual
const DEPTH = { slant: [2, 6, 3], hitch: [4, 9, 6], curl: [9, 16, 12], comeback: [12, 18, 15], stick: [4, 8, 6], out: [3, 9, 5], sail: [10, 18, 13], dig: [8, 18, 12], post: [8, 20, 13], corner: [7, 16, 11], drag: [2, 8, 4], cross: [10, 20, 15], whip: [3, 7, 4], flat: [1, 5, 3], arrow: [1, 4, 2], snag: [3, 7, 5], sit: [4, 9, 7] };
const OPEN = Object.keys(PL.FORMS).filter(f => f !== "victory"), men = f => Object.keys(PL.FORMS[f].at).filter(k => k !== "QB"), isBack = (f, k) => PL.FORMS[f].at[k][1] < -3.5, inside = (f, k) => { const at = PL.FORMS[f].at, x = at[k][0]; return !isBack(f, k) && men(f).some(m => m !== k && !isBack(f, m) && Math.sign(at[m][0]) === Math.sign(x) && Math.abs(at[m][0]) > Math.abs(x) + .5) || Math.abs(x) < 9; };
// the routes a man may be given from this formation
const menu = (f, k) => isBack(f, k) ? BACK : inside(f, k) ? [...INSIDE, ...(Math.abs(PL.FORMS[f].at[k][0]) < 9 ? ["protect"] : [])] : WIDE;
const write = (n, side, d) => n + (side ? ":" + side : "") + (d && DEPTH[n] ? "@" + d : "");
function read(f, k, t) { const m = String(t || "").match(/^([a-z]+)(?::([LR]))?(?:@(\d{1,2}))?$/); if (!m || !menu(f, k).includes(m[1])) return null; const D = DEPTH[m[1]], d = D ? Math.max(D[0], Math.min(D[1], m[3] ? +m[3] : D[2])) : 0, side = isBack(f, k) && m[1] !== "protect" ? m[2] || (PL.FORMS[f].at[k][0] < 0 ? "L" : "R") : ""; return { n: m[1], side, d, t: write(m[1], side, d) }; }
// a first drawing to start from: everybody has something to do
const blank = f => { const r = {}; men(f).forEach(k => { r[k] = isBack(f, k) ? read(f, k, k === "FB" ? "protect" : "check").t : inside(f, k) ? "seam" : "go"; }); return { v: 1, n: "", f, r, l: "", a: "" }; };
// a drawing from outside: everything is checked, and what does not fit makes the whole drawing void
function check(r) {
  if (!r || typeof r !== "object" || !OPEN.includes(r.f) || !r.r || typeof r.r !== "object") return null; const out = {}; for (const k of men(r.f)) { const t = read(r.f, k, r.r[k]); if (!t) return null; out[k] = t.t; }
  return { v: 1, n: String(r.n || "").replace(/\s+/g, " ").trim().slice(0, 32), f: r.f, r: out, l: men(r.f).includes(r.l) && !out[r.l].startsWith("protect") ? r.l : "", a: ["iz", "oz"].includes(r.a) ? r.a : "" };
}
const idOf = r => { let h = 5381; for (const c of [r.f, ...men(r.f).map(k => k + r.r[k]), r.l, r.a].join("|")) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return "my" + h.toString(36); };

/* ---------- the combinations a coach looks for ---------- */
const COMBO = {
  slants: ["Slant and flat", "One defender has to choose between the slant behind him and the flat in front of him."], stick: ["Stick", "The flat route pulls one defender outside and the man behind it turns around in the space."], snag: ["Snag", "Three receivers make a triangle around two defenders."], curlflat: ["Curl and flat", "The defender in the flat cannot cover the curl behind him and the flat in front of him."],
  smash: ["Smash", "The cornerback has to choose: the short route in front of him or the corner route behind him."], flood: ["Flood", "Three receivers at three depths on one side, against two defenders."], verts: ["Four verticals", "Four men run deep and the safeties cannot each take two."], dagger: ["Dagger", "The inside man clears the safety out, and the dig comes in underneath."], mills: ["Mills", "The safety has to choose between the post over his head and the dig in front of him."],
  levels: ["Levels", "Two routes break inside at two depths, one behind the other."], outs: ["Quick out", "The inside man runs deep and holds the help away from the out."], hitches: ["Hitches", "Everybody turns around at once and the quarterback takes the softest corner."], fade: ["Fade and flat", "The outside man takes the corner deep and the inside man slips under him."], mesh: ["Mesh", "Two shallow crossers rub past each other and the men chasing them collide."],
  ycross: ["Deep cross", "One man runs all the way across the field, under a teammate who clears the deep part."], yankee: ["Yankee", "Two deep routes cross, with extra men to protect the quarterback."], texas: ["Texas", "The back breaks back inside, into the space a teammate has cleared."], wheel: ["Wheel under a rub", "The outside man breaks in, right through the path of whoever follows the wheel."], scissors: ["Scissors", "A post and a corner route cross right in front of the deep defenders."], three: ["Three verticals", "Three men run deep. One safety has to take two of them, if there is only one."]
};
const NEW = {
  wheel: { c1: [1, "The man on the wheel has to fight through the receiver who breaks in."], c0: [1, "One on one against a deep wheel, with nobody behind it."], blitz1: [0, "The wheel wins its duel, if the blocking holds long enough."], c3: [1, "The cornerback follows the inside break, and the wheel runs into the space he left."], load: [1, "The cornerback follows the inside break, and the wheel runs into the space he left."], fire: [1, "Three men underneath, and none of them can run with a wheel."], c4: [-1, "Two deep defenders on that side for two deep routes. They sort it out."], m2: [-1, "A safety waits over the top of the wheel."], t2: [-1, "The cornerback stays in the flat and passes the wheel on to a safety."], drop8: [-1, "Too many people are waiting."], prevent: [-1, "Nothing gets behind this defense."], goal: [1, "Man to man near the goal line, with a rub. That is hard to cover."] },
  scissors: { c4: [1, "Two receivers cross in front of the deep defenders, and each has to guess which one is his."], c2: [1, "The safety cannot help on the post and on the corner route at the same time."], c3: [1, "The deep cornerback carries the post inside, and the corner route opens behind him."], c6: [1, "The safeties have to sort out two crossing deep routes."], sim: [1, "Behind the disguise two safeties have to sort out two crossing deep routes."], load: [1, "With an extra man near the line there is only one safety to sort it out."], c1: [0, "Good separation at the crossing, but both throws take time."], m2: [0, "The crossing shakes a man loose, the safeties are there to clean up."], blitz1: [-1, "Both routes need more time than the rush gives."], c0: [-1, "Both routes need more time than six rushers give."], fire: [-1, "Both routes need more time than the rush gives."], t2: [-1, "The middle linebacker runs with the post and the safeties stay wide."], drop8: [-1, "There are too many deep defenders."], prevent: [-2, "Deep routes into a defense that only defends deep."] }
};
const row = (k, d) => k === "three" ? [Math.max(-2, FT.fit("verts", d) - .5), FT.why("verts", d)] : NEW[k] ? NEW[k][d] || [0, ""] : [FT.fit(k, d), FT.why(k, d)];
const USUAL = { c3: .33, c1: .22, c4: .15, c2: .1, c6: .09, t2: .02, m2: .04, c0: .05 }, worth = k => Object.keys(USUAL).reduce((a, d) => a + USUAL[d] * row(k, d)[0], 0);
const len = p => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
function along(p, d) { for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (d <= l || i === p.length - 1) { const k = l ? Math.min(1, d / l) : 0; return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k]; } d -= l; } return p[p.length - 1]; }
const SPEED = { RB: 8, FB: 7.4, Y: 7.4, U: 7.4 };
// every man with his route, where he gets the ball and after how many seconds
function squad(r) {
  return PL.offense({ form: r.f, routes: r.r }).filter(q => q.route).map(q => { const T = q.route, c = T.c || len(T.pts), v = SPEED[q.id] || 8.3, back = isBack(r.f, q.id); return { id: q.id, n: T.name, d: T.depth || 0, x: q.x, back, side: back ? (T.side < 0 ? "L" : "R") : q.x < 0 ? "L" : "R", c, pts: T.pts, t: T.wait + .35 + c / v, at: along(T.pts, c), out: T.block ? 0 : 1, when: s => along(T.pts, Math.max(0, (s - T.wait - .35) * v)) }; });
}
function combos(M) {
  const go = m => ["go", "fade", "seam"].includes(m.n), flat = m => ["flat", "arrow", "swing"].includes(m.n) || m.n === "out" && m.d <= 6 || m.n === "whip", turn = m => ["hitch", "stick", "sit", "snag"].includes(m.n) || m.n === "curl" && m.d <= 9, found = [];
  const add = (k, who, side, name) => { if (who.every(Boolean) && new Set(who).size === who.length && !found.some(c => c.k === k && c.side === side || who.every(w => c.who.includes(w)))) found.push({ k, who, side, name: name || COMBO[k][0], say: COMBO[k][1] }); };
  const all = M.filter(m => m.out);
  // over the whole field
  const D = all.filter(m => m.n === "drag"), dl = D.find(m => m.x < 0), dr = D.find(m => m.x > 0); add("mesh", [dl, dr], ""); const V = all.filter(go); if (V.length >= 4) add("verts", V.sort((a, b) => Math.abs(a.x) - Math.abs(b.x)).slice(0, 5), "");
  all.filter(m => m.n === "cross" && m.d >= 11).forEach(m => { const clear = all.find(q => q !== m && q.side !== m.side && ["go", "fade", "post", "seam"].includes(q.n)); add(M.filter(q => !q.out).length >= 2 ? "yankee" : "ycross", [m, clear], ""); });
  ["L", "R"].forEach(s => {
    const a = all.filter(m => m.side === s).sort((x, y) => (x.back - y.back) || Math.abs(y.x) - Math.abs(x.x)), F = (t, no) => a.find(m => t(m) && !(no || []).includes(m)), after = (m, q) => m && q && (q.back || Math.abs(q.x) < Math.abs(m.x));
    const fl = m => F(flat, [m]), corner = F(m => m.n === "corner"), post = F(m => m.n === "post"), dig = F(m => m.n === "dig" && m.d >= 9), up = no => F(m => go(m) || m.n === "post", no);
    const snag = F(m => m.n === "snag"); if (snag && corner && fl(snag)) add("snag", [snag, corner, fl(snag)], s);
    const sail = F(m => m.n === "sail" || m.n === "out" && m.d >= 8 || m.n === "corner" && F(go) && fl(m)); if (sail && fl(sail)) add("flood", [sail, F(m => flat(m) && m !== sail), up([sail])], s);
    const curl = F(m => m.n === "curl" || m.n === "hitch" && m.d >= 8 || m.n === "comeback"); if (curl) add("curlflat", [curl, fl(curl)], s);
    if (corner && post) add("scissors", [corner, post], s);
    if (corner) { const low = F(m => turn(m) && m !== corner) || fl(corner); add("smash", [corner, low], s, low && !turn(low) ? "Corner over the flat" : ""); }
    if (dig) { const v = F(m => go(m) && after(dig, m)); if (dig.d >= 12 && v) add("dagger", [dig, v], s); if (post) add("mills", [post, dig], s); }
    const wheel = F(m => m.n === "wheel"); if (wheel) add("wheel", [wheel, F(m => ["post", "slant", "drag", "dig", "cross"].includes(m.n) && after(m, wheel))], s);
    const angle = F(m => m.n === "angle"); if (angle) add("texas", [angle, F(m => ["corner", "go", "seam", "sail", "out", "dig", "post", "fade"].includes(m.n))], s);
    const high = F(m => (m.n === "dig" || m.n === "cross") && m.d >= 9), low = F(m => m.n === "drag" || m.n === "slant" || m.n === "snag"); if (high && low && high !== low) add("levels", [high, low], s, low.n === "drag" && after(low, high) ? "Drive" : "");
    const sl = a.filter(m => m.n === "slant"); if (sl.length) add("slants", [sl[0], fl(sl[0])], s); if (sl.length > 1) add("slants", sl.slice(0, 2), s, "Double slants");
    const st = F(m => ["stick", "sit", "snag"].includes(m.n) || m.n === "hitch" && m.d <= 7 && m !== a[0]); if (st) add("stick", [st, fl(st)], s);
    const o = F(m => m.n === "out" && m.d <= 6 && m === a[0]); if (o) add("outs", [o, F(m => go(m) && m !== o)], s);
    const fd = F(m => (m.n === "fade" || m.n === "go") && m === a[0]); if (fd) add("fade", [fd, fl(fd)], s);
    const h = a.filter(turn); if (h.length > 1) add("hitches", h.slice(0, 3), s);
  });
  if (V.length === 3) add("three", V, ""); if (dl && !dr || dr && !dl) { /* one crosser alone is no combination */ }
  if (!found.some(c => c.k === "mills")) { const p = all.find(m => m.n === "post"), g = all.find(m => m.n === "dig" && m.d >= 9 && p && m.side !== p.side); if (p && g) add("mills", [p, g], "", "Post over a dig"); }
  return found.sort((a, b) => worth(b.k) - worth(a.k));
}

/* ---------- what a coach would say about it ---------- */
const ROLE = PL.ROLE, NAMES = PL.ROUTE_NAMES, low = s => s.toLowerCase(), round = v => Math.round(v * 2) / 2, SIDE = { L: "on the left", R: "on the right", "": "across the field" }, list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
function study(raw) {
  const r = check(raw); if (!r) return null; const M = squad(r), by = Object.fromEntries(M.map(m => [m.id, m])), C = combos(M), out = M.filter(m => m.out), pro = 5 + M.filter(m => !m.out || m.n === "check").length, order = [];
  const put = m => { if (m && m.out && !order.includes(m.id)) order.push(m.id); }; put(by[r.l]); C.forEach(c => c.who.forEach(put)); out.slice().sort((a, b) => (a.n === "check") - (b.n === "check") || a.t - b.t).forEach(put);
  const first = by[order[0]], tt = first ? Math.max(1.5, Math.min(3.4, 1.35 + .068 * first.c + (first.n === "check" || first.n === "angle" ? .2 : 0) + (r.a ? .3 : 0))) : 2.5, type = r.a ? "pa" : tt <= 2.2 ? "quick" : "drop", notes = [], hot = out.filter(m => m.t <= 1.75 && m.n !== "check").sort((a, b) => a.t - b.t)[0];
  // two men in one place, when the ball should leave
  let clash = null; for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) { const a = out[i], b = out[j]; if (a.n === "check" || b.n === "check") continue; const s = Math.max(tt, 1.7), p = a.when(Math.min(s, a.t + .1)), q = b.when(Math.min(s, b.t + .1)), d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < 4 && Math.abs(a.t - b.t) < .8 && !(a.n === "drag" && b.n === "drag") && (!clash || d < clash.d)) clash = { a, b, d }; }
  const stops = out.filter(m => ["hitch", "curl", "comeback", "stick", "sit", "snag"].includes(m.n)).length, breaks = out.filter(m => ["slant", "out", "drag", "whip", "dig", "post", "corner", "cross", "angle", "sail", "wheel"].includes(m.n)).length, fits = {};
  for (const d in PL.DEF) {
    const D = PL.DEF[d], S = C.map(c => ({ c, v: row(c.k, d)[0], w: row(c.k, d)[1] })).sort((a, b) => b.v - a.v); let v, why, from = S[0] && S[0].c;
    if (S.length) { v = S[0].v; why = S[0].w; if (v > 0 && S.some(x => x.v < v && x.c.side !== from.side)) v -= .25; if (clash && D.kind !== "man" && v > 0 && (from.who.includes(clash.a) || from.who.includes(clash.b))) v -= .5; }
    else if (D.kind === "man") { v = breaks >= 3 ? 0 : -1; why = breaks >= 3 ? "Routes that break away can win one on one, without help from the design." : stops > 1 ? "Routes that stop are easy to cover for a man who stands next to them." : "Nobody breaks away from his man."; }
    else { v = -1; why = "No defender has to choose between two receivers, so everybody covers his own part of the field."; }
    if (D.rush > pro && !hot && tt > 2.3) { v -= .5; why = `${D.rush} rush, ${pro} block, and nobody is open early.`; } fits[d] = { v: Math.max(-2, Math.min(2, v)), why, from: from ? from.name : "" };
  }
  const say = (ok, t, p) => notes.push({ ok, t, p }), who = m => ROLE[m.id];
  C.length ? C.slice(0, 3).forEach(c => say(1, `${c.name} ${SIDE[c.side]}`, c.say)) : say(0, "No combination yet", "Every route stands alone. A good play puts two receivers around one defender: one in front of him, one behind him. Try a flat route under a curl.");
  if (clash) say(0, "Two men in one place", `When the ball should leave, the ${low(who(clash.a))} and the ${low(who(clash.b))} are about ${Math.max(1, Math.round(clash.d))} yard${Math.round(clash.d) > 1 ? "s" : ""} apart. One defender covers both.`);
  const deep = out.filter(m => m.at[1] >= 14), short = out.filter(m => m.at[1] <= 7), L = out.filter(m => m.at[0] < -4).length, R = out.filter(m => m.at[0] > 4).length;
  if (!deep.length) say(0, "Nobody goes deep", "The safeties can come forward, because nothing threatens them. Send one man deep, even if he never gets the ball."); if (!short.length) say(0, "No short answer", "If the rush wins, the quarterback has nobody to throw to. Keep one short route."); if (!L || !R) say(0, "One half of the field is empty", `Nobody ends up on the ${L ? "right" : "left"}. The defense can lean to the other side.`);
  if (deep.length && short.length && L && R && !clash) say(1, "Well spread", "Short and deep, left and right: the defense has to cover the whole field.");
  if (hot) say(1, "An answer to a blitz", `The ${low(who(hot))} is ready after about ${hot.t.toFixed(1)} seconds with the ${low(NAMES[hot.n])}.`); else say(0, "No quick answer to a blitz", "Nobody is ready within about 1.7 seconds. A slant, a flat route or a short drag would help.");
  say(tt <= 2.9 || pro >= 7 ? 1 : 0, `${pro} men block, ${out.length} run routes`, tt > 2.9 && pro < 7 ? `The first read needs about ${tt.toFixed(1)} seconds. That is long for ${pro} blockers. Keep one more man in, or cut the route shorter.` : `The first read is ready after about ${tt.toFixed(1)} seconds.${pro <= 5 ? " Five blockers are enough as long as no more than five rush." : ""}`);
  const base = C[0] && !NEW[C[0].k] ? C[0].k === "three" ? "verts" : C[0].k : ""; const auto = C.length ? (C[1] && C[1].side !== C[0].side && C[1].name !== C[0].name ? `${C[0].name}, ${low(C[1].name)}` : C[0].name) : "Drawing";
  return { r, id: idOf(r), men: M, combos: C, fits, notes, tt, type, pro, look: order.slice(0, 5), base, auto: auto.slice(0, 32), hot: hot ? hot.id : "" };
}
// makes the drawing a play like any other. Returns its id
function add(raw) {
  const S = study(raw); if (!S || !S.look.length) return ""; const { r, id } = S; PL.OWN[id] = { name: r.n || S.auto, type: S.type, form: r.f, tt: S.tt, pro: S.pro, routes: r.r, look: S.look, own: 1, r, say: S.combos.length ? `Your own play. ${list(S.combos.slice(0, 2).map((c, i) => `${i ? low(c.name) : c.name} ${SIDE[c.side]}`))}.` : "Your own play.", ...(r.a ? { fake: r.a } : {}) };
  FT.OWN[id] = Object.fromEntries(Object.entries(S.fits).map(([d, x]) => [d, [x.v, x.why]])); if (E.bias) E.bias[id] = E.bias[S.base] || 0; return id;
}
// a play from the playbook as a drawing to start from
function from(p) { const P = PL.PASS[p]; if (!P) return null; const r = blank(P.form); men(P.form).forEach(k => { const t = read(P.form, k, P.routes[k]) || read(P.form, k, String(P.routes[k]).replace(/^arrow/, "flat")) || read(P.form, k, { glance: "slant@6", bubble: "flat@1", stalk: "hitch@5", leak: "wheel", slip: "check" }[(P.routes[k] || "").split(/[:@]/)[0]]); if (t) r.r[k] = t.t; }); r.l = P.look[0]; r.a = ["iz", "oz"].includes(P.fake) ? P.fake : ""; r.n = ""; return check(r); }
const api = { check, study, add, from, blank, menu, read, write, men, isBack, DEPTH, FORMS: OPEN, COMBO, idOf, SIDE, round };
if (node) module.exports = api; else root.Own = api;
})(typeof window === "undefined" ? globalThis : window);
