/* The field: draws formations, routes, coverages and whole plays, and lets them run. Ten units of the drawing are one yard.
   The offense is always the light circles and moves up the screen, the defense is the dark squares. */
(function () {
"use strict";
const PL = window.Plays, TR = window.Tracks, UN = window.Units, U = 10, f1 = x => Math.round(x * 10) / 10;
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const SIDE = 26.65, X = x => f1(x * U), Y = y => f1(-y * U), pt = p => X(p[0]) + " " + Y(p[1]);
let uid = 0;

/* ---------- lines ---------- */
// a path whose corners are cut round, the way players run them
function smooth(p, r) {
  if (p.length < 2) return ""; let d = "M" + pt(p[0]); r = r == null ? 1.1 : r;
  for (let i = 1; i < p.length - 1; i++) { const a = p[i - 1], b = p[i], c = p[i + 1], la = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, k = Math.min(r, la / 2, lc / 2), s = [b[0] - (b[0] - a[0]) / la * k, b[1] - (b[1] - a[1]) / la * k], e = [b[0] + (c[0] - b[0]) / lc * k, b[1] + (c[1] - b[1]) / lc * k]; d += `L${pt(s)}Q${pt(b)} ${pt(e)}`; }
  return d + "L" + pt(p[p.length - 1]);
}
const end = p => { const b = p[p.length - 1]; let a = p[p.length - 2]; for (let i = p.length - 2; i >= 0 && Math.hypot(b[0] - a[0], b[1] - a[1]) < .3; i--) a = p[i]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { b, u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; };
function arrow(p, cls, s) { const { b, u } = end(p), k = s || 1.25, n = [-u[1], u[0]], q = [b[0] - u[0] * k, b[1] - u[1] * k]; return `<path class="${cls}" d="M${pt([b[0] + u[0] * .5, b[1] + u[1] * .5])}L${pt([q[0] + n[0] * k * .62, q[1] + n[1] * k * .62])}L${pt([q[0] - n[0] * k * .62, q[1] - n[1] * k * .62])}Z"/>`; }
function bar(p, cls, w) { const { b, u } = end(p), n = [-u[1], u[0]], k = w || .85; return `<path class="${cls}" d="M${pt([b[0] + n[0] * k, b[1] + n[1] * k])}L${pt([b[0] - n[0] * k, b[1] - n[1] * k])}"/>`; }
// a long route is drawn up to the edge of the picture
function crop(p, top, side) { const o = [p[0]]; for (let i = 1; i < p.length; i++) { const a = o[o.length - 1], b = p[i]; let k = 1; if (b[1] > top) k = Math.min(k, (top - a[1]) / (b[1] - a[1])); if (Math.abs(b[0]) > side) k = Math.min(k, (Math.sign(b[0]) * side - a[0]) / (b[0] - a[0])); if (k <= 0) break; o.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); if (k < 1) break; } return o.length > 1 ? o : p.slice(0, 2); }

/* ---------- the grass ---------- */
// los: yards from the own goal line; v: { x0, x1, y0, y1 } the part of the field in the picture
function turf(v, los, o) {
  const id = "tf" + ++uid, w = v.x1 - v.x0, h = v.y1 - v.y0; let s = `<defs><radialGradient id="${id}" cx="50%" cy="34%" r="78%"><stop offset="0" stop-color="#fff" stop-opacity=".13"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient></defs><rect class="tf" x="${X(v.x0)}" y="${Y(v.y1)}" width="${X(w)}" height="${X(h)}"/>`;
  for (let a = Math.floor((los + v.y0) / 5) * 5; a < los + v.y1; a += 5) if ((a / 5) % 2 === 0) s += `<rect class="tf-b" x="${X(v.x0)}" y="${Y(a + 5 - los)}" width="${X(w)}" height="50"/>`;
  const zone = (from, to, t, turn) => { const a = Math.max(from - los, v.y0), b = Math.min(to - los, v.y1); if (b <= a) return; s += `<rect class="tf-z" x="${X(v.x0)}" y="${Y(b)}" width="${X(w)}" height="${X(b - a)}"/>`; if (b - a > 5) s += `<text class="tf-e" x="0" y="${Y((from + to) / 2 - los) + 17}"${turn ? ` transform="rotate(180 0 ${Y((from + to) / 2 - los)})"` : ""}>END ZONE</text>`; };
  zone(100, 110, "", 0); zone(-10, 0, "", 1);
  const lo = Math.max(0, Math.ceil(los + v.y0)), hi = Math.min(100, Math.floor(los + v.y1)), H = 3.08; let l5 = "", l1 = "";
  for (let a = lo; a <= hi; a++) { const y = Y(a - los); if (a % 5 === 0) l5 += `M${X(v.x0)} ${y}H${X(v.x1)}`; else if (a > 0 && a < 100) l1 += [-26.2, -H, H, 26.2].map(x => `M${X(x - .33)} ${y}h6.6`).join(""); if (a % 5 === 0 && a > 0 && a < 100) l1 += [-H, H].map(x => `M${X(x)} ${y - 3.3}v6.6`).join(""); }
  s += `<path class="tf-1" d="${l1}"/><path class="tf-5" d="${l5}"/>`; [0, 100].forEach(g => { if (g >= los + v.y0 && g <= los + v.y1) s += `<path class="tf-g" d="M${X(v.x0)} ${Y(g - los)}H${X(v.x1)}"/>`; });
  for (let a = Math.ceil((los + v.y0) / 10) * 10; a <= los + v.y1; a += 10) if (a > 0 && a < 100) { const n = a <= 50 ? a : 100 - a, y = Y(a - los); [[-13.6, 90], [13.6, -90]].forEach(([x, r]) => { if (x > v.x0 + 1 && x < v.x1 - 1) s += `<g class="tf-n" transform="translate(${X(x)} ${y}) rotate(${r})"><text x="-9" y="8">${String(n)[0]}</text><text x="9" y="8">${String(n)[1]}</text></g>`; }); }
  if (v.x0 < -26.6) s += `<path class="tf-s" d="M${X(-26.65)} ${Y(v.y1)}V${Y(v.y0)}M${X(26.65)} ${Y(v.y1)}V${Y(v.y0)}"/>`;
  s += `<rect x="${X(v.x0)}" y="${Y(v.y1)}" width="${X(w)}" height="${X(h)}" fill="url(#${id})"/>`;
  if (!o || o.lines !== false) { s += `<path class="tf-los" d="M${X(v.x0)} 0H${X(v.x1)}"/>`; if (o && o.togo && los + o.togo < 100) s += `<path class="tf-fd" d="M${X(v.x0)} ${Y(o.togo)}H${X(v.x1)}"/>`; } return s;
}

/* ---------- players ---------- */
const LABEL = { QB: "QB", RB: "RB", FB: "FB", NT: "T", DT: "T", DE: "E", CB: "C", FS: "FS", SS: "SS", LB: "L" };
// special teams: only the men with a name of their own get letters, the coverage men their number from outside in
const unitTag = q => q.n ? String(q.n) : /^G[LR]$/.test(q.id) ? "G" : /^J/.test(q.id) ? "" : /^(LS|PP|P|K|H|R)$/.test(q.id) ? q.id : q.id === "LW" || q.id === "RW" ? "W" : q.id === "R2" ? "R" : "";
function token(q, i, o) {
  const cls = `pl ${q.d ? "df" : "of"} ${q.ol ? "ol" : ""} ${o.mark && (o.mark.includes(q.id) || o.mark.includes(q.id + (q.x < 0 ? ":L" : ":R"))) && !(o.markSide && (o.markSide === "d") !== !!q.d) ? "mk" : ""} ${o.dim && o.dim.includes(q.d ? "d" : "o") ? "dm" : ""}`, t = o.tags && q.id in o.tags ? o.tags[q.id] : o.unit ? unitTag(q) : q.ol ? "" : LABEL[q.id] || q.id;
  const shape = q.d ? '<rect class="pl-b" x="-9" y="-9" width="18" height="18" rx="5"/>' : q.id === "C" ? '<rect class="pl-b" x="-8.4" y="-8.4" width="16.8" height="16.8" rx="2.5"/>' : `<circle class="pl-b" r="${q.ol ? 8.8 : 9.8}"/>`;
  return `<g class="${cls}" data-p="${i}" data-id="${q.d ? "d" : "o"}:${q.id}" transform="translate(${X(q.x)} ${Y(q.y)})${o.k && o.k !== 1 ? ` scale(${o.k})` : ""}">${shape}${t ? `<text y="${t.length > 1 ? 3.6 : 4.3}" class="${t.length > 1 ? "two" : ""}">${t}</text>` : ""}</g>`;
}
const BALL = '<g class="bl"><ellipse class="bl-s" rx="4.4" ry="3"/><g class="bl-i"><ellipse rx="4" ry="6"/><path d="M0-2.600V2.600M-1.300-1.200H1.300M-1.300.2H1.300M-1.300 1.600H1.300"/></g></g>';

/* ---------- what a picture shows ---------- */
/* spec: { play | form, call (defense), show (what the defense pretends), base, press, flip, to (first target), los, togo, mark, dim, routes, at,
   view: "wide" | "near" | "box", hide: ["zones", "man", "routes"] } */
function build(s) {
  if (s.unit) return UN.build(s);
  const off = s.nooff ? [] : PL.offense({ play: s.play, form: s.form, routes: s.routes, at: s.at, flip: s.flip }), P = s.play ? PL.drawn(s.play) : null;
  let def = []; if (s.call) { const base = off.length ? off : PL.offense({ form: s.form || "gun22" }), raw = s.flip ? PL.offense({ play: s.play, form: s.form, routes: s.routes, at: s.at }) : base; def = PL.defense({ call: s.call, show: s.show, base: s.base, press: s.press, odd: s.odd }, raw); if (s.flip) def.forEach(PL.mirror); }
  if (s.nodef) def = [];
  return { off, def, P };
}
const UV = { kickoff: { x0: -26.65, x1: 26.65, y0: 12.5, y1: 74.5 }, punt: { x0: -26.65, x1: 26.65, y0: -17, y1: 53 }, fg: { x0: -14.5, x1: 14.5, y0: -12.5, y1: 12 }, onside: { x0: -26.65, x1: 26.65, y0: -7, y1: 25 } };
function viewOf(s, b) {
  if (s.unit) { const u = s.unit === "punt" && s.out ? { ...UV.punt, y1: 15 } : UV[s.unit]; return typeof s.view === "object" && s.view ? { ...u, ...s.view } : u; }
  if (s.view === "box") return { x0: -13, x1: 13, y0: -8.6, y1: 6.8 }; const pass = b.P && b.P.routes;
  if (s.view === "near" || !s.view && b.P && !pass) return { x0: -20, x1: 20, y0: -9, y1: 13 }; if (!s.view && !b.P && !s.call) return { x0: -26.65, x1: 26.65, y0: -9.6, y1: 8.5 }; if (typeof s.view === "object" && s.view) return s.view; return { x0: -26.65, x1: 26.65, y0: -9.6, y1: 22.5 };
}
const words = (n, one) => n;
// the picture in words, for people who cannot see it
function tell(s, b) {
  if (s.unit) return UN.tell(s);
  const P = b.P, F = PL.form(s.form || P && P.form || "gun22"), D = s.call && PL.front(s.show || s.call), t = []; if (P) t.push(`${P.name} from ${F.name.toLowerCase()}`); else if (!s.nooff) t.push(F.name); if (D && !s.quiz) t.push(`against ${D.name}`);
  if (P && P.routes && !s.quiz) t.push(b.off.filter(q => q.route && !q.block).map(q => `${PL.ROLE[q.id] || q.id} ${PL.ROUTE_NAMES[q.route.name].toLowerCase()}${q.route.depth ? ` at ${q.route.depth} yards` : ""}`).join(", ")); return t.join(". ") + ".";
}
// special teams: the zones of a kickoff, the way of the ball and of the returner
function unitLayers(s, b, v) {
  const hide = s.hide || []; let z = "", r = "", m = "";
  if (s.unit === "kickoff" && !hide.includes("zones")) { const band = (a, c, cls, word, wx) => { z += `<rect class="uz ${cls}" x="${X(-SIDE)}" y="${Y(c)}" width="${X(2 * SIDE)}" height="${X(c - a)}"/>`; if (!hide.includes("words")) m += `<text class="nm" x="${X(wx || 0)}" y="${Y((a + c) / 2) + 5}">${word}</text>`; }; band(30, 35, "set", "", 0); band(45, 65, "land", "", 0); if (!hide.includes("words")) m += `<text class="nm l" x="${X(-25.6)}" y="${Y(36.6)}">Setup zone</text><text class="nm l" x="${X(-25.6)}" y="${Y(46.6)}">Landing zone</text>`; }
  if (s.unit === "fg") m += `<path class="up" d="M${X(-3.08)} ${Y(b.goal + 10)}H${X(3.08)}"/><circle class="up-p" cx="${X(-3.08)}" cy="${Y(b.goal + 10)}" r="3.4"/><circle class="up-p" cx="${X(3.08)}" cy="${Y(b.goal + 10)}" r="3.4"/>`;
  if (b.path && !hide.includes("routes")) r += `<path class="rt rn" d="${smooth(b.path, 2)}"/>${arrow(b.path, "rt rn hd", 1.7)}`;
  if (!hide.includes("ball") && !b.fake) { const from = s.unit === "punt" ? [0, -12.4] : s.unit === "fg" ? [.1, -7.4] : [0, 0], p = [from, b.spot]; r += `<path class="uf" d="M${pt(from)}L${pt(b.spot)}"/>`; if (b.pick || b.roll) r += `<path class="uf" d="M${pt(b.spot)}L${pt(b.pick || b.roll[1])}"/>`; if (!b.loose && s.unit !== "fg") r += `<circle class="uf-x" cx="${X(b.spot[0])}" cy="${Y(b.spot[1])}" r="7"/>`; }
  (s.text || []).forEach(t => { m += `<text class="nm ${t[3] || ""}" x="${X(t[0])}" y="${Y(t[1])}">${esc(t[2])}</text>`; });
  (s.lines || []).forEach(l => { m += `<path class="ex ${l[1] || ""}" d="${smooth(l[0])}"/>${l[2] ? arrow(l[0], "ex hd " + (l[1] || "")) : ""}`; });
  return { z, r, m };
}
function layers(s, b, v) {
  if (s.unit) return unitLayers(s, b, v);
  const hide = s.hide || [], top = v.y1 - .6, side = Math.min(26, v.x1 - .5), P = b.P, first = s.to || (P && P.look && P.look[0]); let z = "", r = "", m = "";
  if (b.def.length && !hide.includes("zones")) b.def.forEach((q, i) => { if (q.zone) { const w = q.zone, y = Math.min(w.y, top - 2), h = w.deep ? 4.6 : 2.5; z += `<g class="zn ${w.deep ? "dp" : "un"}"><ellipse cx="${X(w.x)}" cy="${Y(y)}" rx="${X(Math.min(w.w, 11))}" ry="${X(h)}"/><path d="M${pt([q.x, q.y])}L${pt([w.x, y])}"/></g>`; } });
  if (b.def.length && !hide.includes("man")) b.def.forEach(q => { if (q.man) { const o = b.off.find(k => k.id === q.man); if (o) z += `<path class="mn" d="M${pt([q.x, q.y])}L${pt([o.x, o.y])}"/>`; } if (q.rush && !s.norush) { const e = [q.x * .45, Math.max(v.y0 + 3, -3.4)], p = [[q.x, q.y], [q.x * .8, -.2], e]; z += `<path class="rs ${q.dl ? "" : "bz"}" d="${smooth(p)}"/>${arrow(p, "rs-a " + (q.dl ? "" : "bz"), 1)}`; } });
  if (!hide.includes("routes")) b.off.forEach(q => {
    if (q.keep && !q.pts && !hide.includes("keep")) { const k = crop(q.keep, top, side); r += `<g class="rg"><path class="rt ds" d="${smooth(k)}"/>${arrow(k, "rt ds hd")}</g>`; }
    if (!q.pts || q.id === "QB" && !(P && (P.boot || P.who === "QB"))) return; const block = q.block, p = crop(q.pts, top, side), c = q.fake ? "rt fk" : block ? "rt bk" : q.ball ? "rt rn" : q.id === first && !s.even ? "rt on" : "rt"; r += `<g class="rg" data-r="${q.id}"><path class="${c}" d="${smooth(p, q.ol ? .5 : 1.1)}"/>`; r += q.fake ? arrow(p, c + " hd") : block ? bar(p, c, .7) : q.route && q.route.stop ? `<circle class="${c} dot" cx="${X(p[p.length - 1][0])}" cy="${Y(p[p.length - 1][1])}" r="3.4"/>` : arrow(p, c + " hd"); r += "</g>"; if (q.keep && !hide.includes("keep")) { const k = crop(q.keep, top, side); r += `<g class="rg"><path class="rt ds" d="${smooth(k)}"/>${arrow(k, "rt ds hd")}</g>`; }
  });
  if (s.names) b.off.forEach(q => { if (!q.route || q.block) return; const p = crop(q.pts, top, side), e = p[p.length - 1], x = Math.max(v.x0 + 3.4, Math.min(v.x1 - 3.4, e[0])); m += `<text class="nm" x="${X(x)}" y="${Y(Math.min(top - 1, e[1] + 1.5))}">${PL.ROUTE_NAMES[q.route.name]}</text>`; });
  (s.text || []).forEach(t => { m += `<text class="nm ${t[3] || ""}" x="${X(t[0])}" y="${Y(t[1])}">${esc(t[2])}</text>`; });
  (s.lines || []).forEach(l => { m += `<path class="ex ${l[1] || ""}" d="${smooth(l[0])}"/>${l[2] ? arrow(l[0], "ex hd " + (l[1] || "")) : ""}`; });
  return { z, r, m };
}
// where the ball lies: a kickoff comes from the 35, a field goal picture stands on the other 25 unless the lesson says so
const losOf = s => s.los != null ? s.los : s.unit === "fg" ? 75 : 35;
function svg(s, o) {
  o = o || {}; const b = o.b || build(s), v = viewOf(s, b), L = layers(s, b, v), los = losOf(s), opts = { mark: s.mark, markSide: s.markSide, dim: s.dim, tags: s.tags, unit: s.unit, k: b.k };
  const all = [...b.off, ...b.def]; return `<svg class="fd ${o.cls || ""}${s.unit ? " un" : ""}" viewBox="${X(v.x0)} ${Y(v.y1)} ${X(v.x1 - v.x0)} ${X(v.y1 - v.y0)}" ${s.unit ? `data-unit="${s.unit}" ` : ""}role="img" aria-label="${esc(s.alt || tell(s, b))}">${turf(v, los, { togo: s.togo, lines: s.nolos ? false : undefined })}<g class="ly-z">${L.z}</g><g class="ly-r">${L.r}</g><g class="ly-p">${all.map((q, i) => token(q, i, opts)).join("")}</g><g class="ly-b" ${b.off.length ? "" : "hidden"} transform="translate(0 0)">${BALL}</g><g class="ly-m">${L.m}</g></svg>`;
}

/* ---------- running it ---------- */
/* mount(el, spec, o): the picture with a play button. o: { auto, bare, onEnd, out, speed, keep }. Returns { play, stop, seek, el } */
// a picture in its frame. The ratio of width to height lets the styles fit it to the height of the window
const framed = pic => { const v = pic.match(/viewBox="\S+ \S+ (\S+) (\S+)"/); return `<div class="fd-pic" style="--fr:${(v[1] / v[2]).toFixed(3)}">${pic}</div>`; };
const ICON = { play: '<path d="M8 5v14l11-7z"/>', pause: '<path d="M7 5h4v14H7zm6 0h4v14h-4z"/>', again: '<path d="M12 5a7 7 0 1 0 6.700 5h-2.700a4.500 4.500 0 1 1-4-2.500V11l5-4.500-5-4.500z"/>' }, ic = n => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICON[n]}</svg>`;
const live = new Set();
function mount(el, s, o) {
  o = o || {}; const b = build(s), wrap = document.createElement("div"); wrap.className = "field " + (o.cls || "") + (s.unit ? " unit" : ""); wrap.innerHTML = `${framed(svg(s, { b }))}${o.bare ? "" : `<div class="fd-bar"><button type="button" class="st-icon-btn sm" data-f="play" aria-label="Run the play">${ic("play")}</button><input type="range" min="0" max="1000" value="0" step="1" aria-label="Moment of the play"><button type="button" class="st-btn glass small" data-f="slow" aria-pressed="false" aria-label="½× slow motion">½×</button></div>`}`; el.replaceChildren(wrap);
  const pic = wrap.querySelector("svg.fd"), tokens = [...pic.querySelectorAll(".pl")], ball = pic.querySelector(".ly-b"), inner = ball && ball.querySelector(".bl-i"), range = wrap.querySelector('input[type="range"]'), btn = wrap.querySelector('[data-f="play"]'), slow = wrap.querySelector('[data-f="slow"]');
  let T = null, t = 0, on = false, raf = 0, last = 0, rate = o.speed || .85, v = viewOf(s, b), camera = 0; const y0 = v.y0, y1 = v.y1;
  const size = b.k && b.k !== 1 ? ` scale(${b.k})` : "", ready = () => T || (T = s.unit ? UN.tracks(b, s) : TR.tracks({ P: b.P, off: b.off, def: b.def, out: { ...(s.to ? { to: s.to } : {}), ...(s.out || {}), ...(o.out || {}) }, goal: 100 - (s.los == null ? 35 : s.los), late: s.late })), top = () => { let m = 0; for (let q = 0; q < T.steps; q++) m = Math.max(m, T.F[q * (T.n + 1) * 2 + T.n * 2 + 1]); return m; };
  function draw() {
    const F = TR.at(ready(), t); tokens.forEach((g, i) => g.setAttribute("transform", `translate(${X(F[i][0])} ${Y(F[i][1])})${size}`)); const p = F[T.n], k = 1 + F.high * .22; ball.setAttribute("transform", `translate(${X(p[0])} ${Y(p[1])})`); inner.setAttribute("transform", `translate(0 ${f1(-F.high * 5)}) scale(${f1(k * 10) / 10})`);
    // the picture follows a long gain
    const over = s.unit && s.unit !== "fg" ? 0 : Math.max(0, p[1] - (y1 - 5)), c = over; if (Math.abs(c - camera) > .05) { camera = c; pic.setAttribute("viewBox", `${X(v.x0)} ${Y(y1 + c)} ${X(v.x1 - v.x0)} ${X(y1 - y0)}`); if (c > 0 && !pic.dataset.long) { pic.dataset.long = 1; const los = losOf(s), big = document.createElementNS("http://www.w3.org/2000/svg", "g"); big.innerHTML = turf({ ...v, y1: Math.min(112 - los, Math.max(y1 + 5, top() + 6)) }, los, { togo: s.togo }); pic.insertBefore(big, pic.querySelector(".ly-z")); } }
    pic.classList.toggle("moving", t > .05); if (range) window.UI.slideTo(range, Math.round(t / T.dur * 1000));
  }
  const paint = () => { pic.classList.toggle("on", on); if (btn) { const done = T && t >= T.dur - .01; btn.innerHTML = ic(on ? "pause" : done ? "again" : "play"); btn.setAttribute("aria-label", on ? "Pause" : done ? "Run it again" : "Run the play"); } };
  function step(now) { if (!on) return; if (!wrap.isConnected) return stop(); t = Math.min(T.dur, t + Math.min(.05, (now - last) / 1000) * rate); last = now; draw(); if (t >= T.dur) { on = false; live.delete(api); paint(); if (o.onEnd) o.onEnd(); return; } raf = requestAnimationFrame(step); }
  function play() { ready(); if (t >= T.dur - .01) { t = 0; camera = -1; } live.forEach(x => { if (x !== api) x.stop(); }); live.add(api); on = true; last = performance.now(); paint(); raf = requestAnimationFrame(step); }
  function stop() { on = false; cancelAnimationFrame(raf); live.delete(api); paint(); }
  const seek = x => { stop(); ready(); t = Math.max(0, Math.min(T.dur, x)); draw(); paint(); };
  if (btn) { btn.onclick = () => on ? stop() : play(); range.oninput = () => { stop(); ready(); t = range.value / 1000 * T.dur; draw(); paint(); }; slow.onclick = () => { rate = rate < .6 ? .85 : .42; slow.setAttribute("aria-pressed", rate < .6); }; pic.addEventListener("click", () => on ? stop() : play()); }
  const api = { play, stop, seek, el: wrap, pic, get T() { return ready(); }, get t() { return t; }, get on() { return on; }, draw, build: b, speed(x) { rate = x; } }; if (o.auto) { if (matchMedia("(prefers-reduced-motion: reduce)").matches && !o.force) { ready(); t = T.dur; draw(); paint(); if (o.onEnd) setTimeout(o.onEnd, 0); } else play(); } return api;
}
const stopAll = () => live.forEach(x => x.stop());

/* ---------- the play as artwork: chalk on a tilted piece of grass ---------- */
function chalk(id, o) {
  o = o || {}; if (/^def:/.test(id)) return chalkDef(id.slice(4), o); if (/^unit:/.test(id)) return chalkUnit(id.slice(5), o); const run = PL.isRun(id) || !!PL.OLDP[id], b = build({ play: id }), v = run ? { x0: -13.5, x1: 13.5, y0: -8.6, y1: 12 } : { x0: -26.65, x1: 26.65, y0: -8, y1: 23 }, first = b.P.look ? b.P.look[0] : ""; let s = "", n = 0;
  if (o.grass) s += turf(v, 40, { lines: false }); const w = o.grass ? "" : `<path class="ck-l" d="${[0, 5, 10, 15, 20].filter(y => y < v.y1).map(y => `M${X(v.x0)} ${Y(y)}H${X(v.x1)}`).join("")}"/>`; s += w;
  (o.xs === false ? [] : run ? [[-6, 1.4], [-2, 1.4], [2, 1.4], [6, 1.4], [-3, 5], [3.4, 5]] : [[-5, 1.6], [-1.7, 1.6], [1.7, 1.6], [5, 1.6], [-19, 7], [18, 7], [-4, 6], [5, 6], [0, 14]]).forEach(p => { s += `<path class="ck-x" d="M${pt([p[0] - .9, p[1] - .9])}L${pt([p[0] + .9, p[1] + .9])}M${pt([p[0] - .9, p[1] + .9])}L${pt([p[0] + .9, p[1] - .9])}"/>`; });
  b.off.forEach(q => { if (q.pts && (q.id !== "QB" || b.P.boot || b.P.who === "QB") && !(q.block && q.ol && !q.pull)) { const p = crop(q.pts, v.y1 - 1.4, v.x1 - 1), c = `ck-r ${q.id === first || q.ball ? "on" : ""} ${q.block ? "bk" : ""}`; s += `<path class="${c}" pathLength="1" style="--i:${n++}" d="${smooth(p, 1.4)}"/>${q.block ? bar(p, c + " nb", 1) : arrow(p, c + " hd", 2)}`; } });
  b.off.forEach(q => { s += q.id === "C" ? `<rect class="ck-o" x="${X(q.x) - 9}" y="${Y(q.y) - 9}" width="18" height="18" rx="2"/>` : `<circle class="ck-o ${q.id === first || q.ball ? "on" : ""}" cx="${X(q.x)}" cy="${Y(q.y)}" r="9.5"/>`; });
  return `<svg class="ck" viewBox="${X(v.x0)} ${Y(v.y1)} ${X(v.x1 - v.x0)} ${X(v.y1 - v.y0)}" aria-hidden="true">${s}</svg>`;
}
// a defense in chalk: crosses, the zones they drop to and the men who rush
function chalkDef(id, o) {
  const b = build({ form: "gun22", call: id }), v = { x0: -26.65, x1: 26.65, y0: -8, y1: 23 }; let s = o.grass ? turf(v, 40, { lines: false }) : `<path class="ck-l" d="${[0, 5, 10, 15, 20].map(y => `M${X(v.x0)} ${Y(y)}H${X(v.x1)}`).join("")}"/>`;
  b.def.forEach(q => { const z = q.zone, m = q.man && b.off.find(k => k.id === q.man); if (z) { const y = Math.min(z.y, 18); s += `<ellipse class="ck-z ${z.deep ? "" : "on"}" cx="${X(z.x)}" cy="${Y(y)}" rx="${X(Math.min(z.w, 10) * .8)}" ry="${z.deep ? 34 : 22}"/>`; } else if (m) s += `<path class="ck-r bk ds" d="M${pt([q.x, q.y])}L${pt([m.x, m.y + 1.2])}"/>`; if (q.rush) { const p = [[q.x, q.y], [q.x * .8, -.2], [q.x * .42, -3.6]], c = "ck-r " + (q.dl ? "" : "on"); s += `<path class="${c}" d="${smooth(p, 1.4)}"/>${arrow(p, c + " hd", 1.8)}`; } });
  b.off.forEach(q => { s += `<circle class="ck-o" cx="${X(q.x)}" cy="${Y(q.y)}" r="8"/>`; }); b.def.forEach(q => { s += `<path class="ck-x big" d="M${pt([q.x - .95, q.y - .95])}L${pt([q.x + .95, q.y + .95])}M${pt([q.x - .95, q.y + .95])}L${pt([q.x + .95, q.y - .95])}"/>`; });
  return `<svg class="ck" viewBox="${X(v.x0)} ${Y(v.y1)} ${X(v.x1 - v.x0)} ${X(v.y1 - v.y0)}" aria-hidden="true">${s}</svg>`;
}
// a punt or a kickoff in chalk: both teams and the long way of the ball
function chalkUnit(id, o) {
  const s = { unit: id, ret: id === "punt" ? "left" : "mid", gain: 16, k: 1 }, b = build(s), v = id === "punt" ? { x0: -26.65, x1: 26.65, y0: -17, y1: 46 } : UV[id] || UV.kickoff; let t = o.grass ? turf(v, 35, { lines: false }) : "";
  t += `<path class="ck-r bk ds" d="M${pt(id === "punt" ? [0, -12] : [0, v.y0])}L${pt([b.spot[0], Math.min(v.y1 - 3, b.spot[1])])}"/>`; if (b.path) { const p = b.path.map(q => [q[0], Math.min(q[1], v.y1 - 3)]); t += `<path class="ck-r on" d="${smooth(p, 2)}"/>${arrow(p, "ck-r on hd", 2.4)}`; }
  b.off.forEach(q => { t += `<circle class="ck-o" cx="${X(q.x)}" cy="${Y(q.y)}" r="9"/>`; }); b.def.forEach(q => { t += `<path class="ck-x big" d="M${pt([q.x - .95, q.y - .95])}L${pt([q.x + .95, q.y + .95])}M${pt([q.x - .95, q.y + .95])}L${pt([q.x + .95, q.y - .95])}"/>`; });
  return `<svg class="ck" viewBox="${X(v.x0)} ${Y(v.y1)} ${X(v.x1 - v.x0)} ${X(v.y1 - v.y0)}" aria-hidden="true">${t}</svg>`;
}
const art = (id, cls) => `<span class="art3 ${cls || ""}" aria-hidden="true"><span class="slab">${chalk(id, { grass: true })}</span></span>`;
// a small plain drawing for the call sheet
function thumb(id) {
  if (/^def:/.test(id)) return thumbDef(id.slice(4)); const run = PL.isRun(id) || !!PL.OLDP[id], b = build({ play: id }), v = run ? { x0: -12.5, x1: 12.5, y0: -8.6, y1: 6.5 } : { x0: -26.65, x1: 26.65, y0: -8.2, y1: 20 }, first = b.P.look ? b.P.look[0] : ""; let s = `<path class="tb-l" d="M${X(v.x0)} 0H${X(v.x1)}"/>`;
  b.off.forEach(q => { if (q.pts && (q.id !== "QB" || b.P.boot || b.P.who === "QB") && !(q.block && q.ol && !q.pull)) { const p = crop(q.pts, v.y1 - 1.4, v.x1 - 1), c = `tb-r ${q.id === first || q.ball ? "on" : ""} ${q.block ? "bk" : ""}`; s += `<path class="${c}" d="${smooth(p, 1.4)}"/>${q.block ? "" : arrow(p, c + " hd", 1.9)}`; } });
  b.off.forEach(q => { s += `<circle class="tb-o ${q.id === first || q.ball ? "on" : ""}" cx="${X(q.x)}" cy="${Y(q.y)}" r="${run ? 6.4 : 9}"/>`; });
  return `<svg class="tb" viewBox="${X(v.x0)} ${Y(v.y1)} ${X(v.x1 - v.x0)} ${X(v.y1 - v.y0)}" aria-hidden="true">${s}</svg>`;
}
// the same for a defense: crosses, the zones they drop to, and the extra men who rush
function thumbDef(id) {
  const b = build({ form: "gun22", call: id }), v = { x0: -26.65, x1: 26.65, y0: -6.6, y1: 21.6 }; let s = `<path class="tb-l" d="M${X(v.x0)} 0H${X(v.x1)}"/>`;
  b.def.forEach(q => { const z = q.zone, m = q.man && b.off.find(k => k.id === q.man); if (z) { const y = Math.min(z.y, 16.5); s += `<ellipse class="tb-z ${z.deep ? "" : "on"}" cx="${X(z.x)}" cy="${Y(y)}" rx="${X(Math.min(z.w, 10) * .72)}" ry="${z.deep ? 34 : 20}"/>`; } else if (m) s += `<path class="tb-r bk ds" d="M${pt([q.x, q.y])}L${pt([m.x, m.y + 1.4])}"/>`; if (q.rush) { const p = [[q.x, q.y], [q.x * .8, -.2], [q.x * .5, -4.2]], c = "tb-r " + (q.dl ? "bk" : "on"); s += `<path class="${c}" d="${smooth(p, 1.4)}"/>${arrow(p, c + " hd", 1.9)}`; } });
  b.def.forEach(q => { const k = 1.15; s += `<path class="tb-x" d="M${pt([q.x - k, q.y - k])}L${pt([q.x + k, q.y + k])}M${pt([q.x - k, q.y + k])}L${pt([q.x + k, q.y - k])}"/>`; });
  return `<svg class="tb" viewBox="${X(v.x0)} ${Y(v.y1)} ${X(v.x1 - v.x0)} ${X(v.y1 - v.y0)}" aria-hidden="true">${s}</svg>`;
}
// one route on its own, for the route tree
function routeArt(text, x) { const r = PL.route(text, x == null ? 14 : x, -1.1), p = crop(r.pts, 20, 25.6); return `<path class="rt on" d="${smooth(p)}"/>${r.stop ? `<circle class="rt on dot" cx="${X(p[p.length - 1][0])}" cy="${Y(p[p.length - 1][1])}" r="3.4"/>` : arrow(p, "rt on hd")}`; }

window.Field = { svg, framed, mount, build, turf, smooth, arrow, crop, art, chalk, thumb, routeArt, token, stopAll, tell, X, Y, BALL };
})();
