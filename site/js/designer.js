/* The play designer: draw a passing play, hear what a coach reads in it, run it against every defense, keep it and call it in the games. */
(function () {
"use strict";
const { $, $$, esc, plural, pct, icon, toast, capital } = window.UI, St = window.Store, PL = window.Plays, G = window.Game, F = window.Field, O = window.Own, pg = () => window.Page, pages = window.PAGES = window.PAGES || [];
const KEY = "sideline-drawing", COV = ["c3", "c1", "c4", "c2", "c6", "t2", "m2", "blitz1", "c0", "fire"], low = s => s.toLowerCase(), clone = x => JSON.parse(JSON.stringify(x));
const PILLS = [[1.5, "Great", "good"], [.5, "Good", "good"], [-.49, "Even", ""], [-1.49, "Poor", "gold"], [-9, "Bad", "miss"]], fit = v => PILLS.find(p => v >= p[0]), pill = v => `<span class="st-pill ${fit(v)[2]}">${fit(v)[1]}</span>`;
const mine = () => St.book.list("plays").map(p => ({ ...p, r: O.check(p.r) })).filter(p => p.r).map(p => ({ ...p, r: { ...p.r, n: p.title || p.r.n } }));
// every kept play can be called in the games, under a name of its own
let kept = []; function load() { kept = mine().map(p => ({ id: O.add(p.r), note: p.id })).filter(p => p.id); }
const own = () => kept.map(p => p.id).filter((k, i, a) => a.indexOf(k) === i);
let D = null, at = "", cov = "", S = null, field = null, saved = "", note = "";
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ r: D, saved, note })); } catch (e) {} };
function restore() { if (D) return; try { const x = JSON.parse(localStorage.getItem(KEY)); D = O.check(x && x.r); saved = D && typeof x.saved === "string" && St.book.get("plays", x.saved) ? x.saved : ""; note = D && typeof x.note === "string" ? x.note.slice(0, 300) : ""; } catch (e) {} if (!D) { D = O.from("smash"); saved = note = ""; } }

/* ---------- pictures of routes for the buttons ---------- */
const info = k => O.read(D.f, k, D.r[k]), rightOf = k => O.isBack(D.f, k) ? info(k).side !== "L" : PL.FORMS[D.f].at[k][0] > 0;
function routePic(k, t) {
  const back = O.isBack(D.f, k), right = rightOf(k), x = back ? 0 : right ? 12 : -12, y = back ? -4 : -1, r = PL.route(t, x, y), v = back ? [-13, 13, -7.5, 14] : right ? [-3, 24, -4, 21] : [-24, 3, -4, 21], p = F.crop(r.pts, v[3] - 1.2, 23);
  return `<svg viewBox="${v[0] * 10} ${-v[3] * 10} ${(v[1] - v[0]) * 10} ${(v[3] - v[2]) * 10}" aria-hidden="true"><path class="rp-l" d="M${v[0] * 10} 0H${v[1] * 10}"/><path class="rp-r" d="${F.smooth(p)}"/>${r.block ? "" : r.stop ? `<circle class="rp-h" cx="${p[p.length - 1][0] * 10}" cy="${-p[p.length - 1][1] * 10}" r="10"/>` : F.arrow(p, "rp-h", 3)}<circle class="rp-o" cx="${x * 10}" cy="${-y * 10}" r="12"/></svg>`;
}
const label = k => { const i = info(k); return i.n === "protect" ? "Blocks" : `${PL.ROUTE_NAMES[i.n]}${i.d ? ` at ${i.d}` : ""}`; };

/* ---------- ideas: one good combination for each side ---------- */
const PAIRS = [["hitch@5", "corner@11"], ["curl@12", "flat@3"], ["slant@3", "flat@3"], ["out@5", "seam"], ["dig@14", "seam"], ["post@13", "dig@11"], ["go", "flat@3"], ["hitch@6", "hitch@5"], ["drag@4", "dig@12"], ["post@13", "wheel"], ["go", "out@8"], ["slant@4", "wheel"]], THREE = [["go", "sail@12", "flat@3"], ["snag@5", "corner@11", "flat@2"], ["go", "stick@6", "flat@3"], ["drag@4", "dig@12", "seam"], ["post@14", "dig@11", "flat@3"]], ONE = ["dig@12", "slant@3", "go", "comeback@15", "post@13", "curl@12"], BACKS = ["check", "swing", "check", "angle", "check"];
function idea() {
  const pickOf = a => a[Math.floor(Math.random() * a.length)], f = pickOf(["gun22", "gun31", "bunch", "spread", "stack", "wing", "empty", "pistol", "single"]), r = O.blank(f), Fm = PL.FORMS[f].at;
  ["L", "R"].forEach(s => { const a = O.men(f).filter(k => !O.isBack(f, k) && (Fm[k][0] < 0) === (s === "L")).sort((x, y) => Math.abs(Fm[y][0]) - Math.abs(Fm[x][0]) || Fm[y][1] - Fm[x][1]), t = a.length === 1 ? [pickOf(ONE)] : a.length === 2 ? pickOf(PAIRS) : pickOf(THREE); a.forEach((k, i) => { const x = O.read(f, k, t[i] || "seam"); if (x) r.r[k] = x.t; }); });
  O.men(f).filter(k => O.isBack(f, k)).forEach((k, i) => { r.r[k] = O.read(f, k, i ? "protect" : pickOf(BACKS)).t; }); return O.check(r);
}

/* ---------- the page ---------- */
const MEN = k => PL.ROLE[k] || k, first = () => S.look[0];
function change(f) { f(); const c = O.check(D); if (c) D = c; keep(); draw(); }
function page() {
  const { view, room, light, back } = pg(); light("#0f7a43", "#2b3f9e"); restore(); document.body.classList.remove("at-table"); if (!PL.FORMS[D.f].at[at]) at = O.men(D.f)[0];
  view.innerHTML = room(`<div class="room-top">${back("tools", "Playbook tools")}</div><header class="page-head"><h1>Play designer</h1><p>Pick a player on the field and give him a route. The coach tells you what your play does to each defense, and every play you keep can be called in the games.</p></header>
    <div class="ds-grid"><div class="stack ds-main"><div class="ds-top"><label class="ds-form"><span>Formation</span><select id="ds-f">${O.FORMS.map(f => `<option value="${f}">${esc(PL.FORMS[f].name)}</option>`).join("")}</select></label><div class="st-actions"><button type="button" class="st-btn glass small" id="ds-idea">${icon("swap")}Give me an idea</button><button type="button" class="st-btn glass small" id="ds-flip">Mirror it</button></div></div>
      <div id="ds-field"></div><div class="ds-men" id="ds-men" role="group" aria-label="Players"></div>
      <section class="ds-test"><h2 class="sub">Run it against</h2><div class="st-chips" id="ds-cov" role="group" aria-label="Defense">${[["", "Nobody"], ...COV.map(c => [c, PL.DEF[c].name])].map(([c, t]) => `<button type="button" data-c="${c}">${esc(t)}</button>`).join("")}</div><div class="ds-word"><button type="button" class="st-btn primary" id="ds-run">${icon("play")}Run it</button><p class="body" id="ds-say" aria-live="polite"></p></div></section>
      <section class="st-glass st-panel" id="ds-keep"><h2>Keep it</h2><div class="ds-save"><label class="field"><span>Name</span><input id="ds-n" maxlength="32" autocomplete="off"></label><label class="field"><span>Your note</span><textarea id="ds-t" rows="1" maxlength="300" placeholder="When would you call it?"></textarea></label><div class="st-actions" id="ds-do"></div><p class="note" id="ds-where"></p></div></section></div>
      <aside class="stack"><section class="st-glass st-panel" id="ds-man"></section><section class="st-glass st-panel" id="ds-notes" aria-live="polite"></section></aside></div>
    <section class="st-glass st-panel"><h2>Against each defense</h2><div id="ds-fits"></div></section>
    <section class="stack"><h2 class="sub">Your plays</h2><div id="ds-mine"></div></section>
    <section class="stack"><h2 class="sub">Start from a play you know</h2><div class="pgrid">${Object.keys(PL.PASS).filter(p => !["hail", "slip", "bubble", "glance"].includes(p)).map(p => `<button type="button" class="pcard" data-from="${p}">${F.thumb(p)}<b>${esc(PL.PASS[p].name)}</b><small>${PL.PLAIN[p]}</small></button>`).join("")}</div></section>`, "page-room ds-room");
  $("#ds-f").onchange = e => { const f = e.target.value, r = O.blank(f), old = D; O.men(f).forEach(k => { const t = old.r[k] && O.read(f, k, old.r[k]); if (t) r.r[k] = t.t; }); r.l = old.l; r.a = old.a; change(() => { D = r; if (!PL.FORMS[f].at[at]) at = O.men(f)[0]; }); };
  $("#ds-idea").onclick = () => fresh(idea()); $("#ds-flip").onclick = mirror; $$("#ds-cov button").forEach(b => b.onclick = () => { cov = b.dataset.c; draw(); }); $("#ds-run").onclick = run;
  $("#ds-n").oninput = e => { D.n = e.target.value.slice(0, 32); keep(); }; $("#ds-t").oninput = e => { note = e.target.value.slice(0, 300); keep(); }; $$("[data-from]").forEach(b => b.onclick = () => { const r = O.from(b.dataset.from); fresh(r); scrollTo(0, 0); toast(`${PL.PASS[b.dataset.from].name} is on the board. Make it yours.`); });
  window.Ask.item = { kind: "play", name: "Your drawing", get text() { return tell(); }, ask: ["What would you change about this play?", "When should I call this?", "Which defense stops it?"] }; draw(true);
}
// a new drawing on the board. What was kept in the notebook stays there
function fresh(r) { D = r; D.n = ""; saved = ""; note = ""; at = O.men(D.f).includes(at) ? at : O.men(D.f)[0]; keep(); draw(true); }
// left becomes right: every man takes the route of the man on the other side, as far as the formation allows
function mirror() {
  const Fm = PL.FORMS[D.f].at, side = s => O.men(D.f).filter(k => !O.isBack(D.f, k) && (Fm[k][0] < 0) === s).sort((x, y) => Math.abs(Fm[y][0]) - Math.abs(Fm[x][0]) || Fm[y][1] - Fm[x][1]), L = side(true), R = side(false), r = clone(D); let lost = 0;
  const put = (k, from) => { const t = from && O.read(D.f, k, D.r[from]); if (t) r.r[k] = t.t; else lost++; }; L.forEach((k, i) => put(k, R[i])); R.forEach((k, i) => { if (L[i]) put(k, L[i]); else lost++; }); O.men(D.f).filter(k => O.isBack(D.f, k)).forEach(k => { const i = O.read(D.f, k, D.r[k]); if (i.side) r.r[k] = O.write(i.n, i.side === "L" ? "R" : "L", i.d); }); r.l = ""; change(() => { D = r; }); if (lost) toast("The two sides are not alike here, so not everything could change places");
}
const spec = more => ({ play: O.add(D), view: "wide", los: 40, togo: 10, mark: [at], call: cov || undefined, press: cov === "c1" || undefined, ...more });
function mount(more, o) { if (field) field.stop(); field = F.mount($("#ds-field"), spec(more), { bare: true, force: true, ...o }); field.pic.querySelectorAll(".pl.of:not(.ol)").forEach(g => { const q = field.build.off[+g.dataset.p]; if (!q || q.id === "QB") return; g.classList.add("tap"); g.addEventListener("click", () => { at = q.id; draw(); }); }); }
function draw(all) {
  S = O.study(D); mount(); $("#ds-f").value = D.f; $$("#ds-cov button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.c === cov)));
  $("#ds-men").innerHTML = O.men(D.f).map(k => `<button type="button" data-k="${k}" aria-pressed="${k === at}"><b>${k}</b><span>${esc(label(k))}</span>${k === first() ? '<i title="First read">1</i>' : ""}</button>`).join(""); $$("#ds-men button").forEach(b => b.onclick = () => { at = b.dataset.k; draw(); $(`#ds-men [data-k="${at}"]`).focus({ preventScroll: true }); });
  man(); notes(); fits(); say(); keepBox(all); shelf();
}
function man() {
  const i = info(at), el = $("#ds-man"), dep = O.DEPTH[i.n], back = O.isBack(D.f, at), hold = document.activeElement && el.contains(document.activeElement) ? document.activeElement.dataset : null; const what = hold && Object.entries(hold)[0];
  el.innerHTML = `<h2>${esc(MEN(at))} <small>${at}</small></h2>${back && i.n !== "protect" ? `<div class="st-chips" role="group" aria-label="Side">${[["L", "Left"], ["R", "Right"]].map(([s, t]) => `<button type="button" data-side="${s}" aria-pressed="${i.side === s}">${t}</button>`).join("")}</div>` : ""}
    <div class="rgrid" role="group" aria-label="Route">${O.menu(D.f, at).map(n => `<button type="button" data-n="${n}" aria-pressed="${n === i.n}">${routePic(at, O.read(D.f, at, O.write(n, i.side, n === i.n ? i.d : 0)).t)}<span>${n === "protect" ? "Block" : esc(PL.ROUTE_NAMES[n])}</span></button>`).join("")}</div>
    ${dep ? `<div class="ds-dep"><span>Breaks at</span><button type="button" class="st-icon-btn sm" data-d="-1" aria-label="One yard shorter" ${i.d <= dep[0] ? "disabled" : ""}>\u2212</button><b>${plural(i.d, "yard")}</b><button type="button" class="st-icon-btn sm" data-d="1" aria-label="One yard deeper" ${i.d >= dep[1] ? "disabled" : ""}>+</button></div>` : ""}
    <div class="st-actions">${i.n === "protect" ? "" : `<button type="button" class="st-btn glass small" data-l="1" aria-pressed="${D.l === at}">${D.l === at ? "He is the first read" : "Make him the first read"}</button>`}<button type="button" class="st-btn glass small" data-a="1" aria-pressed="${!!D.a}">${D.a ? "With a faked run" : "Add a faked run"}</button></div>`;
  $$("[data-side]", el).forEach(b => b.onclick = () => change(() => { D.r[at] = O.write(i.n, b.dataset.side, i.d); })); $$("[data-n]", el).forEach(b => b.onclick = () => change(() => { D.r[at] = O.write(b.dataset.n, b.dataset.n === "protect" ? "" : i.side || (back ? PL.FORMS[D.f].at[at][0] < 0 ? "L" : "R" : ""), 0); if (b.dataset.n === "protect" && D.l === at) D.l = ""; }));
  $$("[data-d]", el).forEach(b => b.onclick = () => change(() => { D.r[at] = O.write(i.n, i.side, i.d + +b.dataset.d); })); const l = $("[data-l]", el); if (l) l.onclick = () => change(() => { D.l = D.l === at ? "" : at; }); $("[data-a]", el).onclick = () => change(() => { D.a = D.a ? "" : "iz"; });
  if (what) { const b = $(`[data-${what[0]}="${what[1]}"]`, el); if (b) b.focus({ preventScroll: true }); }
}
function notes() { $("#ds-notes").innerHTML = `<h2>What the coach sees</h2><ul class="ds-list">${S.notes.map(n => `<li class="${n.ok ? "ok" : "no"}"><i aria-hidden="true">${n.ok ? icon("check") : "!"}</i><div><b>${esc(n.t)}</b><p>${esc(n.p)}</p></div></li>`).join("")}</ul>`; }
const SPOTS = () => [G.create({ q: 1, clock: 700, yl: 65, down: 1, dist: 10 }), G.create({ q: 2, clock: 700, yl: 60, down: 3, dist: 6 })];
function fits() {
  const id = S.id, [a, b] = SPOTS(), rows = COV.map(c => ({ c, f: S.fits[c], y: G.odds(a, id, { [c]: 1 }).mean, t: G.odds(b, id, { [c]: 1 }).conv }));
  $("#ds-fits").innerHTML = `<div class="ds-rows">${rows.map(({ c, f, y, t }) => `<button type="button" class="ds-row" data-c="${c}" aria-pressed="${c === cov}"><b>${esc(PL.DEF[c].name)}</b>${pill(f.v)}<span><i class="sr">On first and 10, average gain </i>${y.toFixed(1)} yd</span><span><i class="sr">On third and 6, first down </i>${pct(t)}</span><small>${esc(f.why || "A normal play against a normal defense.")}</small></button>`).join("")}</div><p class="note">The yards are the average gain on 1st & 10. The percentage says how often it brings a first down on 3rd & 6. Estimates from the school's own model: real NFL results for each kind of route, adjusted for how well your drawing fits.</p>`;
  $$("#ds-fits [data-c]").forEach(x => x.onclick = () => { cov = cov === x.dataset.c ? "" : x.dataset.c; draw(); const again = $(`#ds-fits [data-c="${x.dataset.c}"]`); if (again) again.focus({ preventScroll: true }); });
}
const target = () => { const c = cov && S.fits[cov], g = c && S.combos.find(x => x.name === c.from); return g && !D.l ? g.who[0].id : first(); };
function say() {
  const el = $("#ds-say"), c = cov && S.fits[cov], k = target(); el.innerHTML = c ? `${pill(c.v)} ${esc(c.why || "A normal play against a normal defense.")}${c.from && c.v > 0 ? ` Look at the ${esc(low(MEN(k)))} first.` : ""}` : "Without a defense you see the timing. Pick a defense to see who is covered.";
}
function run() { const c = cov && S.fits[cov], bad = c && c.v <= -1, k = target(), m = S.men.find(x => x.id === k); mount({ to: k, out: { kind: bad ? "incomplete" : "complete", to: k, gain: Math.max(2, Math.round((m ? m.at[1] : 6) + (c && c.v >= 1 ? 6 : 3))) } }, { auto: true, speed: .8, onEnd: () => {} }); }
function keepBox(all) {
  const n = $("#ds-n"), t = $("#ds-t"); if (all || document.activeElement !== n) { n.value = D.n; n.placeholder = S.auto; } if (all) t.value = note; const same = saved && St.book.get("plays", saved);
  $("#ds-do").innerHTML = `<button type="button" class="st-btn primary" data-s="save">${icon("book")}${same ? "Save the changes" : "Keep this play"}</button>${same ? '<button type="button" class="st-btn glass" data-s="new">Keep as a new play</button>' : ""}${St.link() ? `<button type="button" class="st-btn glass" data-s="share">${icon("people")}Share with the class</button>` : ""}`;
  $("#ds-where").innerHTML = same ? 'It is in your notebook. In the games you find it under <b>My plays</b>.' : "Kept plays go to your notebook and show up in the games under <b>My plays</b>.";
  $('[data-s="save"]').onclick = () => store(saved); const nw = $('[data-s="new"]'), sh = $('[data-s="share"]'); if (nw) nw.onclick = () => store(""); if (sh) sh.onclick = () => window.Klass.canWrite() ? window.Klass.shareSheet({ kind: "play", r: { ...D, n: D.n || S.auto } }) : toast("Ask the owner of the school to invite you as an editor");
}
function store(id) {
  if (!id && St.book.full("plays")) return toast("Your notebook holds 40 plays. Remove one first."); if (!S.look.length) return toast("Send at least one man into the route"); D.n = (D.n || S.auto).trim().slice(0, 32); const twin = !id && mine().find(p => O.idOf(p.r) === O.idOf(D)); if (twin) return toast(`You already have this play: ${twin.title}`);
  saved = St.book.save("plays", { r: clone(D), title: D.n, note: note.trim() }, id || undefined); if (!id) St.addXp(5); load(); keep(); draw(true); toast(`${D.n} is in your playbook`);
}
function shelf() {
  const L = mine(), el = $("#ds-mine"); el.innerHTML = L.length ? `<div class="pgrid">${L.map(p => `<button type="button" class="pcard ${p.id === saved ? "tipped" : ""}" data-open="${p.id}">${F.thumb(O.add(p.r))}<b>${esc(p.title)}</b></button>`).join("")}</div>${saved ? '<div class="st-actions"><button type="button" class="st-btn glass small" id="ds-drop">Remove the open play</button><a class="st-btn glass small" href="#call-drive">Call it in a practice drive</a></div>' : ""}` : '<p class="note">None yet. Keep the play on the board and it shows up here.</p>';
  $$("[data-open]", el).forEach(b => b.onclick = () => { openSaved(b.dataset.open); draw(true); scrollTo(0, 0); }); const d = $("#ds-drop"); if (d) d.onclick = () => { const p = St.book.get("plays", saved); St.book.drop("plays", saved); saved = ""; load(); keep(); draw(); toast(`${p ? p.title : "The play"} is out of your playbook`); };
}
function openSaved(id) { const p = mine().find(x => x.id === id); if (!p) return false; D = clone(p.r); saved = id; note = p.note || ""; cov = ""; keep(); return true; }
// the drawing in words, for Claude
function tell(r) {
  const s = O.study(r || D), F1 = PL.FORMS[s.r.f]; return `The student drew this passing play in the play designer${s.r.n ? ` and calls it "${s.r.n}"` : ""}. Formation: ${F1.name}. Routes: ${s.men.map(m => `${PL.ROLE[m.id]} ${m.out ? low(PL.ROUTE_NAMES[m.n]) + (m.d ? ` at ${m.d} yards` : "") + (m.back ? ` to the ${m.side === "L" ? "left" : "right"}` : "") : "blocks"}`).join("; ")}. First read: ${PL.ROLE[s.look[0]] || "nobody"}.${s.r.a ? " It starts with a faked run." : ""} Blockers: ${s.pro}. First read ready after about ${s.tt.toFixed(1)} seconds.\nThe school's coach sees: ${s.notes.map(n => `${n.ok ? "good" : "weak"}: ${n.t}. ${n.p}`).join(" ")}\nFit against each defense, from -2 (bad) to 2 (great): ${COV.map(c => `${PL.DEF[c].name} ${s.fits[c].v}`).join(", ")}.`;
}
pages.push({ re: /^designer$/, tab: "play", run: page }, { re: /^designer-n([a-z0-9]+)$/, tab: "play", run(m) { if (openSaved(m[1])) pg().go("designer"); else pg().go("notebook"); } }, { re: /^designer-p([a-z0-9]+)$/, tab: "play", run(m) { const r = PL.PASS[m[1]] && O.from(m[1]); if (r) { D = r; saved = note = ""; keep(); } pg().go("designer"); } });
load(); St.on(what => { if (what === "book") load(); });
window.Designer = { load, own, mine, tell, pill, fit, COV, open(r) { D = clone(O.check(r)); saved = ""; note = ""; keep(); location.hash = "designer"; } };
void capital;
})();
