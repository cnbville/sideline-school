/* The class: what you and your friends share. Snaps, plays and call sheets with votes and comments, the weekly challenge, open games and the friends board.
   Everybody writes only their own documents (posts/<id>, votes/<id>, weekly/<id>), and whatever other people wrote is checked first and shown as text. */
(function () {
"use strict";
const { $, $$, esc, plural, icon, toast, gradePill, setFace, downText, spotText, clockText, ORD } = window.UI, St = window.Store, PL = window.Plays, G = window.Game, F = window.Field, Co = window.Coach, Sn = window.Snaps, O = window.Own, Gm = window.Games;
const pages = window.PAGES = window.PAGES || [], pg = () => window.Page, SEEN = "sideline-class-seen", KEEP = { posts: 30, votes: 300, weeks: 8, talk: 5 };
const isObj = x => x && typeof x === "object" && !Array.isArray(x), num = x => Number.isFinite(x) ? x : 0, txt = (x, k) => typeof x === "string" ? x.trim().slice(0, k) : "", isId = x => /^[a-z0-9]{6,24}$/.test(x);
const ROWS = { posts: new Map(), votes: new Map(), weekly: new Map() }, got = { posts: false, votes: false, weekly: false }, lanes = {}; let on = false, people = {}, cache = null, shown = null, seen = 0; try { seen = +localStorage.getItem(SEEN) || 0; } catch (e) {}
const uid = () => (St.link() || {}).uid || "", canWrite = () => !!(St.link() || {}).write;

/* ---------- reading ---------- */
function start() {
  const l = St.link(); if (on || !l) return; on = true;
  Object.keys(ROWS).forEach(c => l.db.collection(c).onSnapshot(snap => { ROWS[c] = new Map(snap.docs.map(d => [d.id, d.data() || {}])); if (!snap.metadata.hasPendingWrites && !(snap.metadata.fromCache && got[c])) base[c] = ROWS[c].get(l.uid); redo(c); if (!snap.metadata.fromCache) got[c] = true; changed(c); }, () => {}));
}
function changed(c) { cache = null; if (c === "weekly") sendWeeks(); badge(); if (shown && shown.isConnected) shown.redraw(c); else shown = null; }
const YES = ["y", "n"], callOk = (r, id) => r.me === "def" ? !!PL.DEF[id] : !!PL.play(id) || Sn.KICKS.includes(id), madeIn = r => r.me === "def" ? r.d : r.o;
// one shared thing, checked. kind: a snap with the calls to choose from, a drawn play, or a call sheet
function clean(y) {
  if (y.kind === "play") { const r = O.check(y.r); return r && { kind: "play", r, o: YES, title: r.n || "A new play" }; } if (y.kind === "sheet") { const r = window.Sheets.check(y.r); return r && { kind: "sheet", r, o: YES, title: txt(y.title, 40) || "Call sheet" }; }
  const r = Sn.check(y.r); if (!r || r.k === "flag" || !Array.isArray(y.o)) return null; const o = y.o.filter((x, i, a) => typeof x === "string" && callOk(r, x) && a.indexOf(x) === i).slice(0, 6); return o.length > 1 && o.includes(madeIn(r)) ? { kind: "snap", r, o, title: "" } : null;
}
// everything that was shared and can be shown, newest first
function posts() {
  if (cache) return cache; const list = []; ROWS.posts.forEach((x, by) => { if (isObj(x.p)) Object.entries(x.p).slice(0, 60).forEach(([id, y]) => { if (!isId(id) || !isObj(y)) return; let c = null; try { c = clean(y); } catch (e) {} if (c) list.push({ id, by, ...c, text: txt(y.text, 280), at: num(y.at) }); }); }); return cache = list.sort((a, b) => b.at - a.at);
}
const votesOf = p => { const o = Object.fromEntries(p.o.map(k => [k, []])); ROWS.votes.forEach((x, by) => { const v = isObj(x.v) && x.v[p.id]; if (typeof v === "string" && Object.hasOwn(o, v)) o[v].push(by); }); return o; }, countOf = p => Object.values(votesOf(p)).reduce((a, b) => a + b.length, 0), myVote = p => { const x = ROWS.votes.get(uid()), v = x && isObj(x.v) ? x.v[p.id] : ""; return p.o.includes(v) ? v : ""; };
const talkOf = id => { const o = []; ROWS.votes.forEach((x, by) => { const c = isObj(x.c) && x.c[id]; if (Array.isArray(c)) c.slice(0, KEEP.talk).forEach(m => { if (isObj(m) && txt(m.t, 280)) o.push({ by, t: txt(m.t, 280), at: num(m.at) }); }); }); return o.sort((a, b) => a.at - b.at); };
const typed = id => { for (const c of ["posts", "votes", "weekly"]) { const x = ROWS[c].get(id); if (x && txt(x.name, 40)) return txt(x.name, 40); } const b = St.cloud.rows.find(r => r.id === id); return b && b.name || ""; };
const nameOf = id => (people[id] && people[id].name || typed(id) || "A friend") + (id === uid() ? " (you)" : "");
// names and pictures come from the friends' accounts, after the page is drawn
async function faces(el) { const put = () => { $$("[data-nm]", el).forEach(x => { x.textContent = nameOf(x.dataset.nm); }); $$("[data-av]", el).forEach(x => setFace(x, x.dataset.ini || nameOf(x.dataset.av), (people[x.dataset.av] || {}).avatarUrl)); }; put(); const ids = [...new Set([...$$("[data-nm]", el).map(x => x.dataset.nm), ...$$("[data-av]", el).map(x => x.dataset.av)])].filter(i => i && !people[i]); if (!ids.length) return; const r = await St.names(ids); ids.forEach(i => { people[i] = r[i] || {}; }); if (el.isConnected) put(); }
const face = (id, n) => `<span class="st-row-thumb av" aria-hidden="true" data-av="${esc(id)}"${n ? ` data-ini="${esc(n)}"` : ""}></span>`, name = id => `<b data-nm="${esc(id)}"></b>`;
function ago(t) { const m = Math.round((Date.now() - t) / 6e4); return m < 2 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : m < 2880 ? "yesterday" : m < 14400 ? `${Math.round(m / 1440)} days ago` : new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short" }); }
// a dot on the menu while something is new
function badge() { const n = posts().some(p => p.by !== uid() && p.at > seen); $$('[data-tab="class"]').forEach(a => { a.classList.toggle("has-news", n); a.setAttribute("aria-label", n ? "Class, something new was shared" : "Class"); }); }
const saw = () => { seen = Date.now(); try { localStorage.setItem(SEEN, String(seen)); } catch (e) {} badge(); };

/* ---------- writing: my own document, as a whole, one write at a time ---------- */
// An edit is a function that changes the document. What arrives while it waits for its turn or is on its way does not know about it yet, and right after it was
// saved something older can still arrive. So it is done again on everything that comes from the server (base), until 20 seconds after it was saved. Done twice,
// it has to give the same as once: ids and times are made before it
const due = { posts: [], votes: [], weekly: [] }, base = {};
function redo(c) {
  const id = uid(), v = JSON.parse(JSON.stringify(base[c] || {})); due[c] = due[c].filter(x => !x.saved || Date.now() - x.saved < 2e4); due[c].forEach(x => x.f(v));
  if (due[c].length) { v.name = St.s.name; ROWS[c].set(id, v); } else if (base[c]) ROWS[c].set(id, base[c]); else ROWS[c].delete(id); cache = null;
}
function edit(c, f, quiet) {
  const l = St.link(); if (!l || !l.write || !got[c]) return Promise.resolve(false); const x = { f, saved: 0 }; due[c].push(x); redo(c);
  return lanes[c] = (lanes[c] || Promise.resolve()).then(async () => {
    if (x.saved) return true; const all = due[c].filter(y => !y.saved); // the ones that wait go along
    try { await l.db.doc(`${c}/${l.uid}`).set(ROWS[c].get(l.uid)); all.forEach(y => { y.saved = Date.now(); }); return true; }
    catch (e) { due[c] = due[c].filter(y => y !== x); redo(c); if (!quiet) toast("That did not save. Check your connection and try again."); return false; }
  });
}
const newest = (o, k, at) => Object.fromEntries(Object.entries(o).sort((a, b) => at(b[1]) - at(a[1])).slice(0, k)), newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
function addPost(p) { const id = newId(), at = Date.now(); return edit("posts", v => { if (!isObj(v.p) || !v.p[id]) v.p = newest({ ...(isObj(v.p) ? v.p : {}), [id]: { ...p, at } }, KEEP.posts, x => num(x.at)); }).then(ok => ok && id); }
const dropPost = id => edit("posts", v => { if (isObj(v.p)) delete v.p[id]; });
function vote(p, a) { const first = !myVote(p); return edit("votes", v => { v.v = { ...(isObj(v.v) ? v.v : {}), [p.id]: a }; const k = Object.keys(v.v); if (k.length > KEEP.votes) k.sort().slice(0, k.length - KEEP.votes).forEach(x => { delete v.v[x]; }); }).then(ok => { if (ok && first) St.addXp(3); return ok; }); }
const comment = (id, t) => { const at = Date.now(); return edit("votes", v => { v.c = isObj(v.c) ? v.c : {}; const L = Array.isArray(v.c[id]) ? v.c[id] : []; if (!L.some(m => isObj(m) && m.at === at && m.t === t)) v.c[id] = [...L, { t, at }].slice(-KEEP.talk); }); };
// weeks that are not in the shared list yet, such as one played before signing in. h: [the play worked, points for the decision]. When that does not work, it
// is tried again after a minute: the answer to a write that failed calls this again
let later = 0;
function sendWeeks() { if (!canWrite() || !got.weekly || later) return; const own = ROWS.weekly.get(uid()), w = own && isObj(own.w) ? own.w : {}, miss = Object.keys(St.s.week).sort().slice(-KEEP.weeks).filter(k => !w[k]); if (miss.length) edit("weekly", v => { v.w = isObj(v.w) ? v.w : {}; miss.forEach(k => { const x = St.s.week[k]; if (!v.w[k]) v.w[k] = { score: x.score, net: x.net, at: x.at, h: (x.h || []).map(y => ({ n: y[0], p: y[1] })) }; }); Object.keys(v.w).sort().slice(0, -KEEP.weeks).forEach(k => { delete v.w[k]; }); }, true).then(ok => { if (!ok) later = setTimeout(() => { later = 0; sendWeeks(); }, 6e4); }); }
const weekRows = key => { const o = []; ROWS.weekly.forEach((x, by) => { const w = isObj(x.w) && x.w[key]; if (isObj(w)) o.push({ by, score: Math.max(0, Math.min(100, Math.round(num(w.score)))), net: Math.max(0, Math.min(10, Math.round(num(w.net)))), at: num(w.at), h: Array.isArray(w.h) ? w.h.slice(0, 10).filter(isObj).map(y => [num(y.n), num(y.p)]) : [] }); }); const m = St.s.week[key]; if (m && !o.some(r => r.by === uid())) o.push({ by: uid() || "me", ...m, h: m.h || [] }); return o.sort((a, b) => b.score - a.score || b.net - a.net); };

/* ---------- the page of the class ---------- */
function gate() {
  const c = St.cloud.state; if (c === "synced") return ""; if (c === "view") return '<p class="note cl-gate">You can look around. To vote, share and play against your friends, ask the owner of the school to invite you as an editor.</p>';
  return window.claude ? '<p class="note cl-gate">Sign in to Claude to see your class. If it stays empty, ask the owner of the school to invite you as an editor.</p>' : '<p class="note cl-gate">Your class meets online. Open the school on claude.ai and sign in to see your friends, share snaps and play against each other. The weekly challenge works here too: the ten snaps are the same everywhere, and a progress code brings your result online.</p>' + window.UI.goOnline();
}
const what = p => p.kind === "play" ? `Play: ${p.title}` : p.kind === "sheet" ? `Call sheet: ${p.title}` : p.r.me === "def" ? `On defense: ${downText(p.r.s)} ${p.r.s.yl === 50 ? "at midfield" : `at ${p.r.s.yl > 50 ? `their own ${100 - p.r.s.yl}` : `your ${p.r.s.yl}`}`}` : `${downText(p.r.s)} at ${spotText(p.r.s.yl)}`;
function classPage() {
  const { view, plain, light } = pg(); light("#1f4fbf", "#a71930"); let week = Gm.weekOf().key;
  view.innerHTML = plain(`<header class="page-head"><h1>Class</h1><p>You and your friends: the same ten snaps, shared plays, and games against each other.</p></header>${gate()}<section id="cl-invite" class="stack" hidden></section><section id="cl-week" class="stack"></section><section id="cl-live" class="stack"></section><section id="cl-posts" class="stack"></section><section id="board"></section>`);
  shown = $("#cl-week"); shown.invite = drawInvite; shown.redraw = c => { drawInvite(); if (!c || c === "weekly") drawWeek(); if (c !== "weekly") drawPosts(); if (!c) drawLive(); }; shown.pick = k => { week = k; drawWeek(); };
  // only the owner can invite, so only the owner reads how, until the first friend is here
  function drawInvite() {
    const el = $("#cl-invite"), here = new Set([...St.cloud.rows.map(r => r.id), ...ROWS.posts.keys(), ...ROWS.votes.keys(), ...ROWS.weekly.keys()]); if (!el) return; here.delete(uid()); el.hidden = !St.cloud.owner || here.size > 0;
    el.innerHTML = el.hidden ? "" : '<h2 class="sub">Bring your friends in</h2><ol class="goals big"><li>Press <b>Share</b> at the top of this page and add your friends.</li><li>Give each of them the role <b>Editor</b>. With less than that they can look around, but not play with you or save.</li><li>They open the link and sign in to Claude. You see them here as soon as they vote, play or join the board.</li></ol>';
  }
  function drawWeek() {
    const el = $("#cl-week"); if (!el) return; const now = Gm.weekOf(), mine = St.s.week[now.key], rows = weekRows(week), here = week === now.key, all = new Set([now.key]); ROWS.weekly.forEach(x => { if (isObj(x.w)) Object.keys(x.w).forEach(k => /^\d{4}-\d\d$/.test(k) && k < now.key && all.add(k)); }); Object.keys(St.s.week).forEach(k => k < now.key && all.add(k)); const list = [...all].sort().reverse().slice(0, 5), others = weekRows(now.key).filter(r => r.by !== uid() && r.by !== "me").length;
    const chips = list.length > 1 ? `<div class="st-chips wrap" role="group" aria-label="Week">${list.map(k => `<button type="button" data-wk="${k}" aria-pressed="${k === week}">${k === now.key ? "This week" : "Week " + +k.slice(5)}</button>`).join("")}</div>` : "";
    const invite = `<a class="daily wk-top" href="#call-week"><span class="cr-text"><b>This week's challenge</b><small>Ten snaps, the same for everyone. Your decisions count, not your luck.${others ? ` ${plural(others, "friend")} ${others > 1 ? "have" : "has"} finished.` : ""} ${mine ? "" : "You see their results when you are done."}</small></span>${F.art("mesh")}<span class="st-btn primary">Call the ten snaps</span></a>`;
    const best = Math.max(0, ...rows.map(r => r.h.length)), grid = rows.length > 1 && best ? `<div class="wk-scroll" tabindex="0" role="region" aria-label="Snap by snap"><table class="wk-grid"><caption>Snap by snap. The color shows the decision, the check mark that the play worked.</caption><thead><tr><th scope="col">Player</th>${Array.from({ length: 10 }, (_, i) => `<th scope="col">${i + 1}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr><th scope="row"><span data-nm="${esc(r.by)}"></span></th>${Array.from({ length: 10 }, (_, i) => { const h = r.h[i]; return h ? `<td class="${h[1] >= 99 ? "g" : h[1] >= 50 ? "o" : "b"}" title="${Math.round(h[1])} points, the play ${h[0] ? "worked" : "failed"}">${h[0] ? "\u2713" : "\u2013"}</td>` : "<td></td>"; }).join("")}</tr>`).join("")}</tbody></table></div>` : "";
    el.innerHTML = `${mine ? "" : invite}${mine || !here || list.length > 1 ? `<div class="st-shelf-head"><h2>${here ? "This week's challenge" : `Challenge of week ${+week.slice(5)}`}</h2>${chips}</div>${here && !mine ? "" : rows.length ? `<div class="st-rows">${rows.map((r, i) => `<div class="st-row"><span class="st-row-num">${i + 1}</span>${face(r.by)}<span>${name(r.by)}<small>${r.net} of 10 plays worked</small></span><span class="st-row-col"><b>${r.score}</b> points</span></div>`).join("")}</div>${grid}${here ? '<p class="note">New snaps every Monday.</p>' : ""}` : '<p class="note">Nobody has played yet.</p>'}` : ""}`;
    $$("[data-wk]", el).forEach(b => b.onclick = () => shown.pick(b.dataset.wk)); faces(el);
  }
  function drawLive() { const el = $("#cl-live"); if (el && window.Live) window.Live.card(el); }
  function drawPosts() {
    const el = $("#cl-posts"); if (!el) return; const list = posts(), l = St.link(); if (!l) { el.innerHTML = ""; return; }
    el.innerHTML = `<div class="st-shelf-head"><h2>Shared with the class</h2><span>What would you call?</span></div>${list.length ? `<div class="st-rows">${list.slice(0, 40).map(p => { const n = countOf(p), c = talkOf(p.id).length, todo = p.by !== uid() && !myVote(p); return `<a class="st-row post-row" href="#post-${p.id}">${face(p.by)}<span class="pr-text"><span class="pr-who">${name(p.by)}<small>${ago(p.at)}</small></span><span class="pr-q">${esc(p.text || what(p))}</span><small>${p.text ? esc(what(p)) + " \u00b7 " : ""}${plural(n, "vote")}${c ? `, ${plural(c, "comment")}` : ""}</small></span><span class="pr-pic">${p.kind === "play" ? F.thumb(O.add(p.r)) : p.kind === "sheet" ? icon("print") : `<b>${esc(downText(p.r.s))}</b>`}</span>${todo ? '<span class="st-pill good">Vote</span>' : icon("right")}</a>`; }).join("")}</div>` : `<p class="note">Nothing shared yet. Open a snap from one of your games and press <b>Share with the class</b>, or share a play from the <a class="plainlink" href="#designer">play designer</a>. Your friends vote and say what they would have done.</p>`}`; faces(el);
  }
  shown.redraw(); window.Page.drawBoard(); saw();
}

/* ---------- one shared thing: vote, then compare ---------- */
const callName = (r, id) => r.me === "def" ? PL.DEF[id].name : id === "fg" ? "Field goal" : id === "punt" ? "Punt" : id === "spike" ? "Spike it" : Co.nameOf(id);
// the grade the coach gives each choice, and why the best one is the best
function judge(r) {
  const s = Sn.state(r); if (r.me === "def") { const mix = Sn.mixOff(r, s), a = Co.adviceDef(s, mix, r.f)[0]; return { of: id => Co.defense({ s, call: id, mix, form: r.f, off: r.o }), best: a, name: a && PL.DEF[a.id] ? PL.DEF[a.id].name : "" }; }
  const mix = Sn.beliefs(r, s).mix, a = Co.advice(s, mix)[0]; return { of: id => Sn.KICKS.includes(id) ? Co.kick({ s, id, bel: mix }) : Co.offense({ s, id, bel: mix, call: r.d, show: r.w, seed: 1 }), best: a, name: a ? callName(r, a.id) : "" };
}
// three to five calls to choose from: the one that was made, the coach's favorite, and the best of the other kinds
function choices(r) {
  const s = Sn.state(r), made = madeIn(r), out = new Set([made]), pick = (L, f) => { const x = L.find(y => f(y.id)); if (x) out.add(x.id); };
  if (r.me === "def") { const L = G.rankDef(s, Sn.mixOff(r, s), r.f).list.filter(x => x.id !== "goal" || s.yl <= 12); out.add(L[0].id); [d => d.kind === "zone" && d.rush <= 4, d => d.kind === "man" && d.rush <= 4, d => d.rush >= 5].forEach(f => { if (out.size < 5) pick(L, id => f(PL.DEF[id])); }); return G.DLIST.filter(d => out.has(d)); }
  const L = G.rankOff(s, Sn.beliefs(r, s).mix, undefined, made).list; out.add(L[0].id); if (s.down === 4) { pick(L, id => id === "fg"); pick(L, id => id === "punt"); } [PL.isRun, id => PL.isPass(id) && PL.play(id).type === "quick", id => PL.isPass(id) && ["drop", "pa"].includes(PL.play(id).type)].forEach(f => { if (out.size < 5) pick(L, id => f(id) && !out.has(id)); });
  const rank = id => { const i = G.SHEET.indexOf(id); return i < 0 ? 900 + id.length : i; }; return [...out].sort((a, b) => rank(a) - rank(b));
}
function wait(id) {
  const { view, room } = pg(); view.innerHTML = room('<div class="room-top"><a class="st-btn glass small back" href="#class">' + icon("left") + 'Class</a></div><h1 class="sr">Shared with the class</h1><p class="note" id="post-wait">Fetching it.</p>', "page-room"); shown = $("#post-wait"); shown.redraw = c => { if (c === "posts" || !c) pg().refresh(); }; setTimeout(() => { const w = $("#post-wait"); if (w) w.textContent = "This is not here any more, or you are not signed in."; }, 10000); void id;
}
function postPage(id) {
  const { view, room, light, go } = pg(), p = posts().find(x => x.id === id); light("#1f4fbf", "#a71930"); document.body.classList.remove("at-table"); window.Ask.item = null;
  if (!p) { if (St.cloud.state !== "local" && got.posts || !window.claude) return go("class"); return wait(id); }
  const r = p.r, snap = p.kind === "snap", mine = p.by === uid(), def = snap && r.me === "def", J = snap ? judge(r) : null, study = p.kind === "play" ? O.study(r) : null, notes = p.kind === "play" ? study.notes : p.kind === "sheet" ? window.Sheets.review(r) : [];
  if (p.kind === "play") window.Ask.item = { kind: "play", name: p.title, get text() { return window.Designer.tell(r).replace("The student drew", "A friend of the student drew"); }, ask: ["When should I call this?", "Which defense stops it?"] }; if (p.kind === "sheet") window.Ask.item = { kind: "sheet", name: p.title, get text() { return window.Sheets.tell(r, p.title).replace("The student is working on", "The student is looking at a friend's"); }, ask: ["What is missing on this sheet?"] };
  const head = snap ? "What would you call?" : p.title;
  view.innerHTML = room(`<header class="crumbs table-head"><a class="st-btn glass small back" href="#class">${icon("left")}<span class="hide-s">Class</span></a><h1>${esc(head)}</h1><span class="count">${snap ? def ? "You call the defense" : "You call the offense" : p.kind === "play" ? "A drawn play" : "A call sheet"}</span></header>
    <div class="play-grid full"><div class="stack g-main">${snap ? `<div>${Sn.board(r)}</div>` : ""}<div id="post-pic"></div><div id="post-dock"></div>${p.kind === "sheet" ? `<div class="st-glass st-panel">${window.Sheets.mini(r)}</div>` : ""}</div>
    <aside class="stack"><section class="st-glass st-panel post-by"><div class="pb-head">${face(p.by)}<span>${name(p.by)}<small>${ago(p.at)}</small></span></div>${p.text ? `<p class="pb-q">${esc(p.text)}</p>` : ""}</section>${notes.length ? `<section class="st-glass st-panel"><h2>What the coach sees</h2><ul class="ds-list">${notes.slice(0, 7).map(n => `<li class="${n.ok ? "ok" : "no"}"><i aria-hidden="true">${n.ok ? icon("check") : "!"}</i><div><b>${esc(n.t)}</b><p>${esc(n.p)}</p></div></li>`).join("")}</ul></section>` : ""}<section class="st-glass st-panel"><h2>Comments</h2><div id="post-talk" class="talk"></div>${canWrite() ? '<form id="post-form"><label class="sr" for="post-say">Your comment</label><textarea id="post-say" rows="1" maxlength="280" placeholder="Say something"></textarea><button type="submit" class="st-btn glass small">Post</button></form>' : ""}</section></aside></div>`, "page-room call-room");
  const s = r.s; let drawn = "";
  // before the vote only what a coach knows at that moment, afterwards the whole snap
  function picture(open) {
    const el = $("#post-pic"), k = open ? "open" : "shut"; if (!el || drawn === k) return; drawn = k; if (p.kind === "sheet") { el.hidden = true; return; } if (p.kind === "play") { F.mount(el, { play: O.add(r), los: 40, togo: 10 }, {}); return; }
    if (open) { const m = F.mount(el, Sn.spec(r), {}); if (!PL.play(r.o)) m.el.querySelector(".fd-bar").hidden = true; return; }
    if (def) F.mount(el, { form: r.f, call: "c3", nodef: 1, los: 100 - s.yl, togo: s.dist < s.yl ? s.dist : 0, view: { x0: -26.65, x1: 26.65, y0: -9.6, y1: 6 }, alt: `They line up in ${PL.FORMS[r.f].name}` }, { bare: true });
    else el.innerHTML = `<div class="st-glass st-panel post-strip">${window.FieldStrip({ poss: 0, yl: s.yl, dist: s.dist }, 100 - s.yl)}<p class="body">${ORD[s.q] ? `${ORD[s.q]} quarter` : "Overtime"}, ${clockText(s.clock)} on the clock, ${s.score[0] === s.score[1] ? "tied" : `${s.score[0] > s.score[1] ? "ahead" : "behind"} by ${Math.abs(s.score[0] - s.score[1])}`}. You have ${plural(s.to[0], "timeout")}, they have ${s.to[1]}.</p></div>`;
  }
  const optCard = k => def ? Gm.dcard(k) : PL.play(k) ? Gm.card(k) : `<button type="button" class="pcard kick" data-play="${k}">${icon(k === "spike" ? "clock" : "posts")}<b>${callName(r, k)}</b></button>`;
  function dock() {
    const el = $("#post-dock"), v = votesOf(p), my = myVote(p), n = countOf(p); if (!el) return; const open = mine || !!my; picture(open || !snap);
    if (!open) {
      el.innerHTML = `${snap ? `<div class="pgrid post-opts">${p.o.map(optCard).join("")}</div>` : `<div class="action-bar vote-bar"><button type="button" class="st-btn primary" data-play="y">${p.kind === "play" ? "I would run it" : "I would use it"}</button><button type="button" class="st-btn glass" data-play="n">Not for me</button></div>`}<p class="waiting">${canWrite() ? snap ? "Vote first. Then you see the others, the coach and what really happened." : "Vote first. Then you see the others." : "Voting needs an invitation as an editor."}</p>`;
      $$("[data-play]", el).forEach(b => { b.disabled = !canWrite(); b.onclick = async () => { $$("[data-play]", el).forEach(x => { x.disabled = true; }); if (await vote(p, b.dataset.play)) toast("Vote counted. +3 XP"); dock(); }; }); return;
    }
    const label = k => snap ? callName(r, k) : k === "y" ? (p.kind === "play" ? "I would run it" : "I would use it") : "Not for me", res = snap && Sn.result(r), made = snap && madeIn(r);
    el.innerHTML = `<div class="votes">${p.o.map(k => `<div class="vote ${k === my ? "mine" : ""}"><b>${esc(label(k))}</b><span class="vbar" role="img" aria-label="${plural(v[k].length, "vote")}"><i style="width:${n ? v[k].length / n * 100 : 0}%"></i></span><span class="vn">${v[k].length}</span>${snap ? gradePill(J.of(k).grade) : "<span></span>"}<small>${v[k].map(i => `<span data-nm="${esc(i)}"></span>`).join(", ")}</small></div>`).join("")}</div>
      ${snap ? `<div class="verdict big"><span class="st-pill gold">Coach</span><p>${J.best ? `<b>${esc(J.name)}.</b> ${esc(J.best.why)}` : ""}</p>${my && J.of(my).grade !== "best" ? `<span class="st-pill">Your vote</span><p><b>${esc(callName(r, my))}.</b> ${esc(J.of(my).lines.join(" "))}</p>` : ""}</div><div class="dock-end"><div class="res ${res.good ? "up" : "down"}"><b>${esc(res.h)}</b><span>${mine ? "You" : `<span data-nm="${esc(p.by)}"></span>`} called ${esc(callName(r, made))}${def ? ` against ${esc(Co.nameOf(r.o))}` : r.d ? ` against ${esc(PL.DEF[r.d].name)}` : ""}. ${esc(res.p)}</span></div><div class="st-actions"><a class="st-btn primary" href="#snap-c${id}">See the whole snap</a>${mine ? '<button type="button" class="st-btn glass" id="post-drop">Take it down</button>' : ""}</div></div>`
      : `<div class="st-actions">${mine ? "" : `<button type="button" class="st-btn primary" id="post-copy">${icon("book")}${p.kind === "play" ? "Add it to my playbook" : "Copy it to my sheets"}</button>`}<button type="button" class="st-btn glass" id="post-open">${p.kind === "play" ? "Open it in the designer" : "Open it in the builder"}</button>${mine ? '<button type="button" class="st-btn glass" id="post-drop">Take it down</button>' : ""}</div>`}`; faces(el);
    const cp = $("#post-copy", el), op = $("#post-open", el), d = $("#post-drop", el), shelf = p.kind === "play" ? "plays" : "sheets"; if (op) op.onclick = () => p.kind === "play" ? window.Designer.open(r) : window.Sheets.open(r, p.title);
    if (cp) cp.onclick = () => { if (St.book.full(shelf)) return toast(p.kind === "play" ? "Your notebook holds 40 plays. Remove one first." : "Your notebook holds 12 sheets. Delete one first."); if (p.kind === "play" && window.Designer.mine().some(x => O.idOf(x.r) === O.idOf(r))) return toast("You already have this play"); St.book.save(shelf, { r, title: p.title, note: "" }); cp.disabled = true; cp.textContent = "In your notebook"; toast(p.kind === "play" ? "You find it in the games under My plays" : "You find it in the games under My sheet"); };
    if (d) d.onclick = async () => { if (!d.dataset.sure) { d.dataset.sure = 1; d.textContent = "Tap again to remove"; setTimeout(() => { if (d.isConnected) { delete d.dataset.sure; d.textContent = "Take it down"; } }, 4000); return; } if (await dropPost(id)) { toast("It is no longer shared"); go("class"); } };
  }
  function talk() { const el = $("#post-talk"); if (!el) return; const c = talkOf(id), open = mine || myVote(p) || !canWrite(); el.innerHTML = !c.length ? '<p class="note">No comments yet.</p>' : open ? c.map(m => `<div class="said"><span class="sd-who">${name(m.by)}<small>${ago(m.at)}</small></span><p>${esc(m.t)}</p></div>`).join("") : `<p class="note">${plural(c.length, "comment")}. You can read ${c.length > 1 ? "them" : "it"} after your vote.</p>`; faces(el); }
  const f = $("#post-form"); if (f) { const t = $("#post-say"); t.oninput = () => { t.style.height = "auto"; t.style.height = Math.min(120, t.scrollHeight) + "px"; }; t.onkeydown = e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); f.requestSubmit(); } }; f.onsubmit = async e => { e.preventDefault(); const x = t.value.trim(); if (!x) return; t.value = ""; const sent = comment(id, x); talk(); if (!await sent && !t.value) t.value = x; talk(); }; }
  shown = $("#post-dock"); shown.redraw = () => { if (!posts().some(x => x.id === id)) return go("class"); dock(); talk(); }; dock(); talk(); faces(view); if (p.at > seen) saw();
}

/* ---------- sharing ---------- */
// x: the record of a snap, or { kind: "play" | "sheet", r, title }
function shareSheet(x) {
  const snap = !!x.me, kind = snap ? "snap" : x.kind, r = snap ? Sn.check(x) : x.r; if (!r) return; const o = snap ? choices(r) : YES, d = document.createElement("dialog"), noun = snap ? "snap" : kind === "play" ? "play" : "call sheet"; d.className = "ask sheet"; d.setAttribute("aria-labelledby", "sh-t");
  d.innerHTML = `<form class="sheet-in" method="dialog"><header><h2 id="sh-t">Share this ${noun}</h2><button type="button" class="st-icon-btn sm" data-x aria-label="Close">${icon("x")}</button></header>${snap ? `<p class="note">Your friends see the situation and choose between these calls. Then they see what you did and what happened.</p><ul class="sh-opts">${o.map(k => `<li>${esc(callName(r, k))}</li>`).join("")}</ul>` : `<p class="note">Your friends say whether they would use it, and they can copy it.</p>`}<label class="field" for="sh-q"><span>Your question, if you like</span><textarea id="sh-q" rows="2" maxlength="280" placeholder="${snap ? "Would you have gone for it?" : "What would you change?"}"></textarea></label><div class="st-actions"><button type="submit" class="st-btn primary">Share with the class</button></div></form>`;
  document.body.append(d); d.addEventListener("close", () => d.remove()); d.addEventListener("click", e => { if (e.target === d) d.close(); }); $("[data-x]", d).onclick = () => d.close();
  $("form", d).onsubmit = async e => { e.preventDefault(); const b = $('[type="submit"]', d); b.disabled = true; const id = await addPost({ kind, r, ...(snap ? { o } : {}), ...(kind === "sheet" ? { title: txt(x.title, 40) } : {}), text: $("#sh-q", d).value.trim() }); if (id) { d.close(); toast("Shared with the class"); location.hash = "post-" + id; } else b.disabled = false; }; d.showModal();
}

/* ---------- the notebook ---------- */
function notebook() {
  const { view, plain, light } = pg(); light("#1f4fbf", "#0f7a43"); const snaps = St.book.list("snaps").map(h => ({ ...h, r: Sn.check(h.r) })).filter(h => h.r), plays = window.Designer.mine(), sheets = window.Sheets.all(), games = St.book.list("games").length, note = h => h.note ? `<p class="nb-note">${esc(h.note)}</p>` : "";
  view.innerHTML = plain(`${window.Plan.chips("notebook")}<header class="page-head"><h1>Notebook</h1><p>What you want to remember: snaps, plays you drew and your call sheets.</p></header>
    <section class="stack"><h2 class="sub">Snaps</h2>${snaps.length ? `<div class="st-rows">${snaps.map(h => Gm.snapRow({ ...h.r, g: h.g }, `#snap-n${h.id}`) + note(h)).join("")}</div>` : '<p class="note">None yet. Open a snap from the report of a game and press <b>Save to notebook</b>.</p>'}</section>
    <section class="stack"><h2 class="sub">Your plays</h2>${plays.length ? `<div class="fgrid">${plays.map(p => `<a class="fcard" href="#designer-n${p.id}"><span class="fc-pic">${F.svg({ play: O.add(p.r), los: 40 })}</span><b>${esc(p.title)}</b><small>${esc(p.note || O.study(p.r).combos.map(c => c.name).slice(0, 2).join(" and ") || "Your own drawing")}</small></a>`).join("")}</div>` : '<p class="note">None yet. Draw one in the <a class="plainlink" href="#designer">play designer</a>.</p>'}</section>
    <section class="stack"><h2 class="sub">Call sheets</h2>${sheets.length ? `<div class="st-rows">${sheets.map(s => `<a class="st-row toolrow" href="#sheet-n${s.id}"><span><b>${esc(s.title || "Call sheet")}</b><small>${plural(Object.values(s.r.rows).reduce((a, x) => a + x.length, 0), "play")} in ${Object.values(s.r.rows).filter(x => x.length).length} situations</small></span><span class="st-row-col">${icon("right")}</span></a>`).join("")}</div>` : '<p class="note">None yet. Fill one in the <a class="plainlink" href="#sheet">call-sheet builder</a>.</p>'}</section>
    ${games ? `<p class="note">${plural(games, "real game")} you charted ${games > 1 ? "are" : "is"} in the <a class="plainlink" href="#gamelog">game log</a>.</p>` : ""}`); shown = view.firstElementChild; shown.redraw = () => {};
}
pages.push({ re: /^class$/, tab: "class", run: classPage }, { re: /^post-([a-z0-9]+)$/, tab: "class", run: m => postPage(m[1]) }, { re: /^notebook$/, tab: "you", run: notebook },
  { re: /^snap-n([a-z0-9]+)$/, tab: "you", run(m) { const h = St.book.get("snaps", m[1]), r = h && Sn.check(h.r); if (!r) return pg().go("notebook"); window.SnapPage(r, { title: h.title || "Saved snap", back: ["notebook", "Notebook"], kind: "drive", id: h.id }); } },
  { re: /^snap-c([a-z0-9]+)$/, tab: "class", run(m) { const p = posts().find(x => x.id === m[1]); if (!p || p.kind !== "snap") return pg().go("post-" + m[1]); if (p.by !== uid() && !myVote(p) && canWrite()) return pg().go("post-" + p.id); window.SnapPage(p.r, { title: "Shared snap", back: ["post-" + p.id, "Vote"], kind: "drive" }); } });
St.on(w => { if (w === "board" && shown && shown.isConnected && shown.invite) shown.invite(); if (w === "link" || w === "status") { start(); sendWeeks(); if (/^(class|post-)/.test(location.hash.slice(1)) && window.Page && !$("dialog[open]")) window.Page.refresh(); } });
start();
window.Klass = { weekly: () => sendWeeks(), posts, choices, nameOf, faces, face, name, canWrite, uid, ago, isObj, num, txt, edit, shareSheet };
})();
