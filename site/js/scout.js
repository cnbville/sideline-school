/* The report on you: what a coach on the other side would write after watching your calls. It reads the counters that the games keep
   (Store.s.calls: habit, use, dn), compares them with NFL teams and lets the engine find what a prepared opponent would do, and your answer.
   The same counters make the team that calls what you call ("Against yourself"). */
(function () {
"use strict";
const { $, $$, esc, pct, plural, icon, toast } = window.UI, St = window.Store, G = window.Game, M = window.Model, PL = window.Plays, F = window.Field, Co = window.Coach, pages = window.PAGES = window.PAGES || [], pg = () => window.Page;
// down and distance: name, a typical spot [down, yards to go, yards to the end zone], and the situations of the game it stands for
const SPOT = { 1: ["1st down", [1, 10, 60], ["1"]], "2s": ["2nd & 1 to 3", [2, 2, 52], ["2s"]], "2m": ["2nd & 4 to 7", [2, 6, 56], ["2m"]], "2l": ["2nd & 8 or more", [2, 10, 60], ["2l"]], "3s": ["3rd & 1 or 2", [3, 1, 51], ["3s"]], "3m": ["3rd & 3 to 6", [3, 5, 55], ["3m"]], "3l": ["3rd & 7 or more", [3, 9, 59], ["3l", "3x"]] };
// the rest: name, spot, and how often NFL teams pass there. Regular seasons 2023 to 2026, first three quarters of games that are still open
const MORE = { u: ["1st down, under center", [1, 10, 60], .34], g: ["1st down, shotgun", [1, 10, 60], .57], d1: ["First play of a drive", [1, 10, 70], .47], ai: ["2nd & 10 after an incomplete pass", [2, 10, 60], .54], rz: ["1st and 2nd down inside the 20", [1, 10, 15], .43] };
const DN = { 1: ["1st down", [1, 10, 60], ["1"]], 2: ["2nd down", [2, 7, 57], ["2s", "2m", "2l"]], "3m": ["3rd or 4th & 6 or less", [3, 4, 54], ["3s", "3m"]], "3l": ["3rd or 4th & 7 or more", [3, 9, 59], ["3l", "3x"]] };
const RUSH = 2, MAN = 1, DEEP = 3, COL = { [RUSH]: ["Five or more rush", d => d.rush >= 5], [MAN]: ["Man to man", d => d.kind === "man"], [DEEP]: ["Two safeties deep", d => d.high >= 2] };
const FAKE = ["boot", "yankee", "leak", "papop"], SCREEN = ["slip", "bubble"], OPTION = ["glance", "bubble"];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), state = ([down, dist, yl]) => G.create({ q: 2, clock: 600, down, dist, yl }), nameOf = k => (SPOT[k] || MORE[k])[0], spotOf = k => (SPOT[k] || MORE[k])[1];
const nfl = k => SPOT[k] ? M.passRate(G.sit(state(SPOT[k][1]))) : MORE[k][2], sum = a => a ? a[0] + a[1] : 0, PULL = 6;
// small numbers are pulled toward what NFL teams do, so that three calls do not look like a habit
const pull = (k, n, w) => (k + PULL * w) / (n + PULL), shareOf = (R, k) => pull(R.habit[k] ? R.habit[k][1] : 0, sum(R.habit[k]), nfl(k));
const calls = R => Object.keys(SPOT).reduce((a, k) => a + sum(R.habit[k]), 0) + sum(R.habit[4]), stops = R => Object.values(R.dn).reduce((a, x) => a + x[0], 0);

/* ---------- how easy you are to read ---------- */
// somebody who knows your habits always guesses your favorite of the two. How often is that right, and how often would it be against an NFL team in the same spots
function readable(R) {
  let n = 0, me = 0, them = 0; const add = (k, w) => { const m = sum(R.habit[k]); if (!m) return; const q = shareOf(R, k); n += m; me += m * Math.max(q, 1 - q); them += m * Math.max(w, 1 - w); };
  const split = sum(R.habit.u) + sum(R.habit.g) === sum(R.habit[1]); (split ? ["u", "g"] : ["1"]).forEach(k => add(k, nfl(k))); Object.keys(SPOT).slice(1).forEach(k => add(k, nfl(k))); return n ? { n, me: me / n, them: them / n } : null;
}

/* ---------- your record as a style of the game ---------- */
const FIVE = d => PL.DEF[d].rush >= 5, isMan = d => PL.DEF[d].kind === "man", share = (mix, f) => Object.keys(mix).reduce((a, d) => a + (f(d) ? mix[d] : 0), 0);
function styleOf(R) {
  // plays: how often you call each one compared with a normal team in your situations, runs and passes apart
  const want = {}, got = R.use.o, base = { run: 0, pass: 0 }, mine = { run: 0, pass: 0 }, t = id => PL.isPass(id) ? "pass" : "run", w = {}; Object.keys(SPOT).forEach(k => { const m = sum(R.habit[k]) || .001, mix = G.offenseMix(G.sit(state(SPOT[k][1])), "balanced"); for (const id in mix) want[id] = (want[id] || 0) + m * mix[id]; });
  for (const id in want) { base[t(id)] += want[id]; mine[t(id)] += sum0(got[id]); } for (const id in want) { const b = want[id] / base[t(id)]; w[id] = clamp((sum0(got[id]) + 8 * b) / (mine[t(id)] + 8) / b, .1, 6); }
  const tells = Object.keys(SPOT).filter(k => sum(R.habit[k])).map(k => ({ d: 0, b: SPOT[k][2], pass: shareOf(R, k) - nfl(k), w: {} })); if (sum(R.habit.rz)) tells.push({ d: 0, b: ["rz", "hz", "gl"], pass: shareOf(R, "rz") - nfl("rz"), w: {} });
  // defenses: the same, and then the share of blitzes and of man to man in each situation
  const dw = {}, dg = R.use.d, all = {}, n = stops(R); let tot = 0; Object.keys(DN).forEach(k => { const m = R.dn[k] ? R.dn[k][0] : .001, mix = G.defenseMix(G.sit(state(DN[k][1])), "balanced"); for (const id in mix) { all[id] = (all[id] || 0) + m * mix[id]; tot += m * mix[id]; } });
  for (const id in all) { const b = all[id] / tot; dw[id] = clamp((sum0(dg[id]) + 8 * b) / (n + 8) / b, .1, 6); }
  const dt = Object.keys(DN).filter(k => R.dn[k] && R.dn[k][0]).map(k => {
    const usual = G.defenseMix(G.sit(state(DN[k][1])), "balanced"), x = R.dn[k], f = {}, mix = {}; for (const d in usual) f[d] = 1;
    for (let i = 0; i < 3; i++) [[RUSH, FIVE], [MAN, isMan]].forEach(([c, test]) => { let a = 0; for (const d in usual) a += mix[d] = usual[d] * (dw[d] || 1) * f[d]; const s = share(mix, test) / a, to = clamp(pull(x[c], x[0], share(usual, test)), .02, .98); if (s > .01 && s < .99) { const q = to * (1 - s) / (s * (1 - to)); for (const d in usual) if (test(d)) f[d] = clamp(f[d] * q, .02, 30); } });
    return { d: 1, b: DN[k][2], w: f };
  }), fakes = Object.values(R.dn).reduce((a, x) => a + x[4], 0);
  return { off: { w, tells }, def: { w: dw, tells: dt, trick: clamp((fakes + 1) / (n + 7), .02, .6) } };
}
const sum0 = x => x ? x[0] : 0, load = R => { const s = styleOf(R || St.s.calls); G.setMe(s.off, s.def); };

/* ---------- what gives you away ---------- */
const TWINS = [["1", "u", "g", "d1"], ["2l", "ai"]];
function tells(R) {
  const L = [...Object.keys(SPOT), ...Object.keys(MORE)].map(k => { const n = sum(R.habit[k]), w = nfl(k), q = shareOf(R, k); return { k, n, w, q, p: n ? R.habit[k][1] / n : 0, s: Math.abs(q - w) * Math.sqrt(n) }; }).filter(x => x.n >= 6 && Math.abs(x.q - x.w) >= .12).sort((a, b) => b.s - a.s);
  return L.filter((x, i) => !L.slice(0, i).some(y => TWINS.some(t => t.includes(x.k) && t.includes(y.k)))).slice(0, 3);
}
// what a prepared opponent calls there, and which of your plays hurt that call the most
function prepared(t) {
  const s = state(spotOf(t.k)), form = t.k === "u" ? "ace" : t.k === "g" ? "gun22" : ""; let mix = G.offenseMix(G.sit(s), "me"); if (form) mix = G.formBelief(mix, form); const p = share(mix, PL.isPass), f = form || undefined, over = t.q > t.w, at = q => { const o = {}; for (const id in mix) o[id] = mix[id] * (PL.isPass(id) ? q / (p || 1) : (1 - q) / (1 - p || 1)); return o; };
  // the call that profits most from your habit, among the calls that are good there anyway
  const usualYou = Object.fromEntries(G.rankDef(s, at(t.w), f).list.map(x => [x.id, x.v])), all = G.rankDef(s, at(t.q), f).list.filter(x => !["goal", "prevent"].includes(x.id)), list = all.filter(x => all[0].v - x.v <= .05).map(x => ({ id: x.id, v: x.v + 2 * (x.v - usualYou[x.id]) })).sort((a, b) => b.v - a.v).concat(all.filter(x => all[0].v - x.v > .05)).slice(0, 3);
  // what the kind of play you call too often gains against it, and against a normal mix of defenses
  const same = at(over ? 1 : 0), usual = G.defenseMix(G.sit(s), "balanced", f), before = Object.keys(usual).reduce((a, d) => a + usual[d] * G.oddsDef(s, d, same, f).mean, 0), after = G.oddsDef(s, list[0].id, same, f).mean;
  const w = [.6, .25, .15], bel = {}; list.forEach((x, i) => { bel[x.id] = w[i]; }); const R = G.rankOff(s, bel).list.filter(x => PL.play(x.id) && PL.isPass(x.id) !== over && x.id !== "sneak"); return { call: list[0].id, before, after, plays: R.slice(0, 3).map(x => x.id) };
}
const rates = (k) => { const m = G.defenseMix(G.sit(state(DN[k][1])), "balanced"); return { [RUSH]: share(m, FIVE), [MAN]: share(m, isMan), [DEEP]: share(m, d => PL.DEF[d].high >= 2) }; };
function defTells(R) { const L = []; Object.keys(DN).forEach(k => { const x = R.dn[k]; if (!x || x[0] < 6) return; const w = rates(k); [RUSH, MAN, DEEP].forEach(c => { const q = pull(x[c], x[0], w[c]); if (Math.abs(q - w[c]) >= .15) L.push({ k, c, n: x[0], p: x[c] / x[0], q, w: w[c], s: Math.abs(q - w[c]) * Math.sqrt(x[0]) }); }); }); L.sort((a, b) => b.s - a.s); return L.filter((x, i) => !L.slice(0, i).some(y => y.k === x.k || y.c === x.c)).slice(0, 2); }
const DO = { [RUSH]: ["send five or more", "They keep the back in and throw short and fast. Show the same picture and drop a man out: simulated pressure looks like a blitz and rushes four.", "Their quarterback sits still and waits. Send five once in a while, so that he has to think about it."], [MAN]: ["play man to man", "They will use crossing routes and bunches against you. Cover 3 looks like Cover 1 until the ball is snapped. Mix it in.", "They never have to beat a man. Cover 1 now and then makes every route harder."], [DEEP]: ["keep two safeties deep", "They will run, because a man is missing near the line. Walk one safety down late.", "They know there is one man in the middle. Show one safety and play two."] };

/* ---------- the page ---------- */
const EXAMPLE = { habit: { 1: [31, 9], u: [21, 1], g: [10, 8], "2s": [9, 2], "2m": [8, 9], "2l": [4, 19], "3s": [8, 1], "3m": [1, 13], "3l": [0, 14], d1: [12, 2], ai: [7, 1], rz: [9, 4], 4: [2, 1] }, use: { o: { iz: [24, 10], duo: [14, 6], power: [9, 4], oz: [6, 2], sneak: [5, 4], draw: [5, 1], stick: [19, 9], curlflat: [13, 6], mesh: [12, 7], verts: [9, 2], slants: [8, 5], boot: [2, 2], dagger: [5, 2] }, d: { c3: [22, 12], c1: [11, 5], blitz1: [17, 8], fire: [9, 5], c4: [6, 3], load: [8, 5], c0: [4, 1], c2: [5, 3] } }, dn: { 1: [34, 8, 6, 6, 1], 2: [24, 8, 8, 4, 0], "3m": [12, 8, 7, 1, 1], "3l": [12, 8, 9, 0, 0] }, past: null };
const bar = (t, n, p, w, was) => `<li><span>${t}<small>${n ? plural(n, "call") : "no calls yet"}${was == null ? "" : `, before ${pct(was)}`}</small></span><span class="tr">${n ? `<i style="width:${Math.round(p * 100)}%"></i>` : ""}<u style="left:${Math.round(w * 100)}%" title="NFL teams: ${pct(w)}"></u></span><b>${n ? pct(p) : "\u2013"}</b></li>`;
const play = (id, why) => `<a class="st-row snap-row" href="#playbook-${id}"><span class="sr-pic">${F.thumb(id)}</span><span><b>${esc(PL.play(id).name)}</b><small>${esc(why)}</small></span><span class="st-row-col">${icon("right")}</span></a>`;
const low = t => t.charAt(0).toLowerCase() + t.slice(1), at = t => /^\d/.test(t) ? `On ${t}` : t.startsWith("First") ? `On the ${low(t)}` : `On ${low(t)}`;
let demo = false;
function facts(R) {
  const N = calls(R), D = stops(R), U = R.use.o, tot = Object.values(U).reduce((a, x) => a + x[0], 0), pass = Object.keys(U).reduce((a, id) => a + (PL.isPass(id) ? U[id][0] : 0), 0), of = L => L.reduce((a, id) => a + sum0(U[id]), 0);
  return { N, D, tot, pass, read: readable(R), tells: tells(R), dt: defTells(R), top: Object.keys(U).filter(id => PL.play(id) && !PL.OWN[id]).sort((a, b) => U[b][0] - U[a][0]).slice(0, 5), kinds: pass >= 10 ? [["Play action", of(FAKE), pass, .28, "of your passes"], ["Screens", of(SCREEN), pass, .1, "of your passes"], ["Run-pass options", of(OPTION), tot, .06, "of all plays"]] : [] };
}
// the report in plain words, for a question to Claude
function text(R, f) {
  return `The student is reading the school's report on their own habits as a play caller${demo ? " (an invented example, not the student's own numbers)" : ""}: ${plural(f.N, "call")} with the ball, ${f.D} on defense.${f.read ? ` Somebody who knows these habits guesses run or pass right ${pct(f.read.me)} of the time; for an NFL team in the same situations it would be ${pct(f.read.them)}.` : ""}\nShare of passes (student, NFL): ${[...Object.keys(SPOT), ...Object.keys(MORE)].filter(k => sum(R.habit[k])).map(k => `${nameOf(k)} ${pct(R.habit[k][1] / sum(R.habit[k]))} of ${sum(R.habit[k])} (${pct(nfl(k))})`).join("; ")}.\nPlays called most: ${f.top.map(id => `${PL.play(id).name} ${R.use.o[id][0]} times, worked ${R.use.o[id][1]}`).join("; ") || "none"}.\nDefense: ${Object.keys(DN).filter(k => R.dn[k]).map(k => { const x = R.dn[k], w = rates(k); return `${DN[k][0]}, ${plural(x[0], "snap")}: ${[RUSH, MAN, DEEP].map(c => `${COL[c][0].toLowerCase()} ${pct(x[c] / x[0])} (NFL ${pct(w[c])})`).join(", ")}`; }).join("; ") || "no calls yet"}.`;
}
function offense(R, f) {
  const old = !demo && R.past && calls(R.past) >= 12 ? R.past : null, row = k => { const n = sum(R.habit[k]); return bar(nameOf(k), n, n ? R.habit[k][1] / n : 0, nfl(k), old && sum(old.habit[k]) >= 4 ? old.habit[k][1] / sum(old.habit[k]) : null); }, extra = Object.keys(MORE).filter(k => sum(R.habit[k]));
  return `<section class="st-glass st-panel"><h2>With the ball <small>how often you pass</small></h2><ul class="habits wide">${Object.keys(SPOT).map(row).join("")}${extra.map(row).join("")}</ul><p class="note">The white mark is what NFL teams do in close games. They have habits, too: after an incomplete pass on first down they run 46% of the time, on other long second downs 22%.</p></section>`;
}
function gives(R, f) {
  if (!f.tells.length) return `<section class="st-glass st-panel"><p class="body">${f.N < 25 ? `Nothing yet. With ${plural(f.N, "call")} everything can still be chance. After 25 or more this gets honest.` : "No single habit stands out. A coach on the other side would close the folder and say: play it straight. That is a compliment."}</p></section>`;
  return f.tells.map(t => { const x = prepared(t), lose = x.before - x.after, over = t.q > t.w; return `<section class="st-glass st-panel tell"><h2>${esc(nameOf(t.k))}</h2><p class="tell-n"><b>${pct(t.p)}</b><span>${over ? "passes" : `passes, so ${100 - Math.round(t.p * 100)}% runs`}. NFL teams pass ${pct(t.w)}.</span></p><div class="tell-two"><div><h3>What they do about it</h3><p class="body"><b>${esc(PL.DEF[x.call].name)}.</b> ${esc(PL.DEF[x.call].say)}</p>${lose >= .15 ? `<p class="note">Against that, your ${over ? "passes" : "runs"} there gain ${x.after.toFixed(1)} yards on average instead of ${x.before.toFixed(1)}.</p>` : ""}</div><div><h3>Your answer</h3><div class="st-rows">${x.plays.map(id => play(id, window.Fits.why(id, x.call) || PL.play(id).say)).join("")}</div></div></div></section>`; }).join("");
}
function lean(R, f) {
  if (!f.top.length) return ""; const t = R.use.o[f.top[0]], big = t[0] >= 8 && t[0] / f.tot >= .16;
  return `<section class="st-glass st-panel"><h2>The plays you lean on</h2><div class="st-rows">${f.top.map(id => { const u = R.use.o[id]; return play(id, `${u[0]} of ${plural(f.tot, "call")}. Worked ${u[1] === 1 ? "once" : u[1] ? `${u[1]} times` : "never"}.`); }).join("")}</div>${big ? `<p class="body">${pct(t[0] / f.tot)} of your calls are the same play. They practice against it on Wednesday. In the school's games, too, a play that comes back again and again gains less.</p>` : ""}${f.kinds.length ? `<h3>What else is in the bag</h3><ul class="habits wide">${f.kinds.map(([t2, n, of, w, say]) => `<li><span>${t2}<small>${say}</small></span><span class="tr"><i style="width:${Math.round(n / of * 100)}%"></i><u style="left:${Math.round(w * 100)}%" title="NFL teams: ${pct(w)}"></u></span><b>${pct(n / of)}</b></li>`).join("")}</ul>${f.kinds[0][1] / f.pass < .12 && f.pass >= 15 ? `<p class="body">You almost never fake a run before you throw. The linebackers have no reason to step up, and the space behind them stays closed.</p>` : f.kinds[1][1] === 0 && f.pass >= 25 ? `<p class="body">Not one screen so far. Their rushers can come as hard as they like.</p>` : ""}` : ""}</section>`;
}
function defense(R, f) {
  if (!f.D) return `<section class="st-glass st-panel"><h2>On defense</h2><p class="note">No calls yet. Play <a class="plainlink" href="#call-def">a quarter on defense</a> and this half fills in, too.</p></section>`;
  const fakes = Object.values(R.dn).reduce((a, x) => a + x[4], 0);
  return `<section class="st-glass st-panel"><h2>On defense <small>${plural(f.D, "call")}</small></h2><div class="st-table"><table><thead><tr><th></th>${[RUSH, MAN, DEEP].map(c => `<th>${COL[c][0]}</th>`).join("")}</tr></thead><tbody>${Object.keys(DN).map(k => { const x = R.dn[k], w = rates(k); return `<tr><td>${DN[k][0]}</td>${[RUSH, MAN, DEEP].map(c => `<td><b>${x && x[0] ? pct(x[c] / x[0]) : "\u2013"}</b> <small>NFL ${pct(w[c])}</small></td>`).join("")}</tr>`; }).join("")}</tbody></table></div>
    ${f.dt.map(t => { const over = t.q > t.w, s = state(DN[t.k][1]), L = G.rankOff(s, G.defenseMix(G.sit(s), "me")).list.filter(x => PL.play(x.id) && x.id !== "sneak").slice(0, 3); return `<div class="tell-d"><p class="body"><b>${esc(at(DN[t.k][0]))} you ${DO[t.c][0]} ${pct(t.p)} of the time, the NFL ${pct(t.w)}.</b> ${DO[t.c][over ? 1 : 2]}</p><p class="note">What they would call against you there: ${L.map(x => `<a class="plainlink" href="#playbook-${x.id}">${esc(PL.play(x.id).name)}</a>`).join(", ")}.</p></div>`; }).join("") || `<p class="body">${f.D < 20 ? "Too few calls to see a habit." : "No habit that stands out. Their quarterback has to read you on every snap."}</p>`}<p class="note">You showed one coverage and played another on ${plural(fakes, "snap")} of ${f.D}. The NFL numbers come from the coverages teams played in the same downs.</p></section>`;
}
function page() {
  const { view, room, light, back } = pg(), own = St.s.calls, R = demo ? EXAMPLE : own, enough = demo || calls(R) + stops(R) >= 10; light("#5b6478", "#a71930"); document.body.classList.remove("at-table"); load(R);
  const head = (h, p) => `<div class="room-top">${back("you", "You")}</div><header class="page-head"><h1>${h}</h1><p>${p}</p></header>`;
  if (!enough) {
    window.Ask.item = null; const n = calls(R) + stops(R);
    view.innerHTML = room(`${head("The report on you", "What a coach on the other side would write after watching your calls.")}<section class="st-glass st-panel"><h2>${n ? "Almost" : "Nothing to report yet"}</h2><p class="body">${n ? `${plural(n, "call")} so far, and 10 are needed.` : "Every play and every defense you call in the games is counted here."} Then you see how often they guess you right, what gives you away, and which plays answer it.</p><div class="st-actions"><a class="st-btn primary" href="#call-drive">${n ? "Call some more" : "Call a drive"}</a><button type="button" class="st-btn glass" id="sc-demo">See an example</button></div></section>`, "page-room"); $("#sc-demo").onclick = () => { demo = true; page(); window.scrollTo(0, 0); }; return;
  }
  const f = facts(R), r = f.read, d = r ? r.me - r.them : 0, old = !demo && own.past && calls(own.past) >= 12 ? readable(own.past) : null;
  window.Ask.item = { kind: "habits", name: "The report on you", get text() { return text(R, f); }, ask: ["What would you do against me?", "How do I break my strongest habit?", "Which play should I add first?"] };
  view.innerHTML = room(`${head("The report on you", "What a coach on the other side would write after watching your calls.")}${demo ? '<p class="demo-line"><span class="st-pill">Example</span> An invented coach who likes to run on first down and to blitz on third.</p>' : ""}
    ${r ? `<section class="st-glass st-panel scout-top"><div class="st-tiles"><div><b>${pct(r.me)}</b><small>They guess run or pass right</small></div><div><b>${pct(r.them)}</b><small>The same with an NFL team in your situations</small></div><div><b>${f.N}</b><small>Calls with the ball</small></div><div><b>${f.D}</b><small>Calls on defense</small></div></div><p class="body">${f.N < 25 ? `<b>Too early to say.</b> ${plural(f.N, "call")} with the ball so far. After 25 this becomes honest.` : d > .1 ? "<b>You are easy to read.</b> Somebody with this page in the hand is often a step ahead of you." : d > .04 ? `<b>They have an idea of you.</b> ${f.tells.length ? "A few of your habits are stronger than those of NFL teams." : "Your mix is a little easier to guess than that of an NFL team."}` : "<b>You are hard to read.</b> Knowing your habits hardly helps them."}${old ? ` In the report before this one it was ${pct(old.me)}.` : ""}</p><p class="note">A coin is right 50% of the time. Small numbers are pulled toward the NFL, so that three calls do not look like a habit.</p></section>` : ""}
    ${f.N ? `<h2 class="sub">What gives you away</h2>${gives(R, f)}<div class="pair two">${offense(R, f)}${lean(R, f)}</div>` : ""}${defense(R, f)}
    <section class="st-glass st-panel"><h2>What now?</h2><div class="st-actions">${demo ? '<button type="button" class="st-btn primary" id="sc-mine">Back to your own report</button>' : `<a class="st-btn primary" href="#call-mirror">Play against yourself</a><a class="st-btn glass" href="#sheet">Work on your call sheet</a>${window.Ask.state === "off" ? "" : `<button type="button" class="st-btn glass" data-ask="What would you do against me, and how do I break my strongest habit?">${icon("chat")}Ask the coach</button>`}<button type="button" class="st-btn glass" id="sc-new">Start a new report</button>`}</div><p class="note">${demo ? "Your own report needs 10 calls." : "Against yourself: one quarter against a team that runs and passes as often as you do, likes your plays, and blitzes when you do. A new report starts counting at zero and keeps this one to compare with."}</p></section>`, "page-room");
  const m = $("#sc-mine"); if (m) m.onclick = () => { demo = false; load(); page(); window.scrollTo(0, 0); };
  const b = $("#sc-new"); if (b) b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Tap again to start at zero"; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = "Start a new report"; } }, 4000); return; } St.freshReport(); toast("A new report has begun"); page(); window.scrollTo(0, 0); };
  if (demo) load(); // the example only borrows the team "you" while it is drawn
}
// the short version for other pages: how often they guess you right
const line = () => { const R = St.s.calls, r = calls(R) >= 25 && readable(R); return r ? `They guess your next call right ${pct(r.me)} of the time.` : "How you call plays, seen from the other sideline."; };
window.Habits = { load, facts, readable, tells, styleOf, line, calls, stops, EXAMPLE };
pages.push({ re: /^habits$/, tab: "you", run: () => { page(); } });
window.addEventListener("hashchange", () => { if (location.hash !== "#habits") demo = false; });
})();
