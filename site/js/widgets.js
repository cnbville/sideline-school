/* Interactive tools for the lessons and the Library. Each one draws itself into an element.
   This file holds the frame, the shared pieces and the tools for the first two courses. */
(function () {
"use strict";
const { $, $$, esc, md, pct, num, plural, score, spotText, clockText, ORD, say, along, slideTo } = window.UI, M = window.Model, G = window.Game, C = window.Chart;
let uidN = 0;
const W = {}, TITLE = {};
// title and note may depend on the settings of the tool
const def = (id, title, note, fn) => { TITLE[id] = p => [title, note].map(x => typeof x === "function" ? x(p) : x); W[id] = fn; };
const id = () => "w" + ++uidN;

/* ---------- shared pieces ---------- */
const chips = (name, list, on) => `<div class="st-chips wrap" role="group" aria-label="${esc(name)}">${list.map(([v, t]) => `<button type="button" data-v="${esc(v)}" aria-pressed="${String(v) === String(on)}">${esc(t)}</button>`).join("")}</div>`;
const press = (box, v) => $$("button", box).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === String(v))));
const onChips = (box, f) => $$("button", box).forEach(b => b.onclick = () => { press(box, b.dataset.v); f(b.dataset.v); });
// sliders: [{ k, label, min, max, step, v, fmt }]; calls back with all values
function sliders(el, defs, draw) {
  const v = {}; el.innerHTML = defs.map(d => { const i = id(); v[d.k] = d.v; return `<label class="slide" for="${i}"><span>${esc(d.label)}</span><output>${esc(d.fmt ? d.fmt(d.v) : d.v)}</output><input type="range" id="${i}" data-k="${d.k}" min="${d.min}" max="${d.max}" step="${d.step || 1}" value="${d.v}"></label>`; }).join("");
  $$("input", el).forEach((i, n) => { along(i); i.addEventListener("input", () => { const d = defs[n]; v[d.k] = +i.value; i.previousElementSibling.textContent = d.fmt ? d.fmt(+i.value) : i.value; draw(v); }); });
  return { v, set(k, x) { const i = $(`[data-k="${k}"]`, el), d = defs.find(q => q.k === k); slideTo(i, x); v[k] = +i.value; i.previousElementSibling.textContent = d.fmt ? d.fmt(+i.value) : i.value; }, limit(k, max) { const i = $(`[data-k="${k}"]`, el); i.max = max; if (v[k] > max) this.set(k, max); else along(i); } };
}
const big = (value, label) => `<div><b>${value}</b><small>${label}</small></div>`;
const tiles = (...x) => `<div class="st-tiles ${x.length === 3 ? "three" : ""}">${x.join("")}</div>`;
const pickOne = (a, r) => a[Math.floor((r || Math.random)() * a.length)];
const mixUp = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const nd = d => ORD[d], down = (d, y, yl) => `${nd(d)} & ${yl != null && y >= yl ? "goal" : y}`;
const signed = (x, k) => C.minus((x > 0 ? "+" : "") + x.toFixed(k == null ? 1 : k));
const ownSpot = x => x === 50 ? "midfield" : x < 50 ? `your own ${x}` : `their ${100 - x}`; // x counts from the own goal line

/* the field lying down. o: { x: ball (0 to 100 from the own goal line), to: line to gain, from: where an arrow starts, marks: [[x, text]], them: attack the other way } */
function strip(o) {
  const X = y => 14 + (y + 10) * 2.6, W0 = 340, dir = o.them ? -1 : 1; let s = `<rect x="14" y="8" width="312" height="70" rx="4" class="tf"/><rect x="14" y="8" width="26" height="70" class="tf-z"/><rect x="300" y="8" width="26" height="70" class="tf-z"/>`;
  s += `<path class="tf-5" d="${Array.from({ length: 21 }, (_, i) => `M${X(i * 5)} 8V78`).join("")}"/>`; for (let a = 10; a < 100; a += 10) s += `<text class="sf-n" x="${X(a)}" y="73">${a <= 50 ? a : 100 - a}</text>`;
  if (o.zone) s += `<rect class="sf-zone" x="${X(o.zone[0])}" y="8" width="${(o.zone[1] - o.zone[0]) * 2.6}" height="70"/>`;
  if (o.to != null && o.to > 0 && o.to < 100) s += `<path class="tf-fd" d="M${X(o.to)} 8V78"/>`; if (o.x != null) s += `<path class="tf-los" d="M${X(o.x)} 8V78"/>`;
  if (o.from != null && o.from !== o.x) { const d = o.x > o.from ? 1 : -1; s += `<path class="sf-a" d="M${X(o.from)} 40H${X(o.x) - d * 9}"/><path class="sf-h" d="M${X(o.x) - d * 4} 40l${-d * 8}-5v10z"/>`; }
  (o.marks || []).forEach(m => { s += `<path class="sf-m" d="M${X(m[0])} 4V82"/><text class="sf-t" x="${Math.max(30, Math.min(310, X(m[0])))}" y="96">${esc(m[1])}</text>`; });
  if (o.x != null) s += `<g transform="translate(${X(o.x)} 40) rotate(90)"><ellipse class="sf-b" rx="4" ry="6.4"/><path class="sf-l" d="M0-2.600V2.600M-1.300-1.200H1.300M-1.300.2H1.300M-1.300 1.600H1.300"/></g>`;
  if (o.arrow !== false) s += `<path class="sf-d" d="M${dir > 0 ? 156 : 184} 20h${dir * 24}m${-dir * 7}-5l${dir * 7} 5l${-dir * 7} 5"/>`;
  return `<svg class="stripf" viewBox="0 0 ${W0} ${o.marks && o.marks.length ? 102 : 86}" role="img" aria-label="${esc(o.alt || (o.x != null ? `The ball is on ${ownSpot(o.x)}` : "A football field"))}">${s}</svg>`;
}

/* a short quiz. next(i) gives { q, art: html or function(el), options, answer, why, cols }; n questions, then the score */
function quick(el, n, next, o) {
  let i = 0, right = 0; o = o || {};
  const show = first => {
    if (i >= n) { el.innerHTML = `<p class="q">You got ${right} of ${n}.</p><p class="note">${right === n ? o.all || "All right. That is ready for a real game." : o.some || "Try again. The questions change a little each time."}</p><div class="st-actions"><button type="button" class="st-btn glass small">Try again</button></div>`; $("button", el).onclick = () => { i = 0; right = 0; show(); const b = $("[data-c]", el); if (b) b.focus({ preventScroll: true }); }; return; }
    const q = next(i), art = q.art; el.innerHTML = `${art ? '<div class="w-art"></div>' : ""}<p class="q"><span class="count">${i + 1}/${n}</span> ${md(q.q)}</p><div class="opts ${q.options.length === 2 ? "two" : { 3: "three", 4: "four" }[q.cols] || ""}">${q.options.map((t, k) => `<button type="button" class="st-btn glass" data-c="${k}">${md(t)}</button>`).join("")}</div><div class="after" aria-live="polite"></div>`;
    if (art) { const a = $(".w-art", el); if (typeof art === "function") art(a); else a.innerHTML = art; }
    $$("[data-c]", el).forEach(b => b.onclick = () => {
      const c = +b.dataset.c, ok = c === q.answer; if (ok) right++; $$("[data-c]", el).forEach(x => { x.disabled = true; x.classList.add(+x.dataset.c === q.answer ? "right" : +x.dataset.c === c ? "wrong" : "rest"); }); if (q.after) q.after($(".w-art", el), c);
      $(".after", el).innerHTML = `<p class="note"><b>${ok ? pickOne(["Right.", "Yes.", "Exactly."]) : pickOne(["Not quite.", "No."])}</b> ${md(q.why)}</p><div class="st-actions"><button type="button" class="st-btn primary small">${i + 1 < n ? "Next" : "See score"}</button></div>`; const go = $(".after button", el); go.onclick = () => { i++; show(); const f = $("[data-c], .st-actions button", el); if (f) f.focus({ preventScroll: true }); if (i >= n) say($(".q", el).textContent); }; go.focus({ preventScroll: true });
    });
  };
  show(1);
}
const field = (el, spec, o) => window.Field.mount(el, spec, { bare: true, ...(o || {}) });

/* ---------- football from zero ---------- */
def("chains", p => p.start === "drive" ? "Drive down the field" : "Four tries for ten yards", p => p.start === "drive" ? "Choose run or pass, and see how far you get" : "Tap what the play gained", (el, p) => {
  const drive = p.start === "drive"; let x, d, y, from, msg, over, plays;
  const reset = () => { x = drive ? 30 : 25; d = 1; y = 10; from = null; msg = drive ? "Your ball on your own 30. Average teams score from here about 4 times in 10." : "First down and ten yards to go. The yellow line is where you must get to."; over = false; plays = 0; };
  const gained = g => {
    from = x; x = Math.min(100, x + g); plays++; const say0 = g > 0 ? `${plural(g, "yard")} gained.` : g < 0 ? `${plural(-g, "yard")} lost.` : "No gain."; if (x >= 100) { msg = `${say0} **Touchdown!** ${plural(plays, "play")}.`; over = true; return; } if (x <= 0) { x = 0; msg = `${say0} Tackled in your own end zone: a **safety**. Two points for the other team.`; over = true; return; }
    if (g >= y) { d = 1; y = Math.min(10, 100 - x); msg = `${say0} That is a new **first down**. Four fresh tries.`; } else if (d === 4) { msg = `${say0} That was the 4th down and it was not enough. The other team gets the ball right here.`; over = true; } else { d++; y -= g; msg = `${say0} Now it is **${down(d, y, 100 - x)}**.${d === 4 ? drive ? " Last try. What now?" : " One try left." : ""}`; }
  };
  const pass = () => { const r = Math.random(); if (r < .022) return "int"; if (r < .088) return [-7, "Sack."]; if (r < .40) return [0, "Incomplete."]; const g = Math.round(-1 + 3 + 13 * Math.pow(Math.random(), 1.7) + (Math.random() < .13 ? 16 * Math.random() + 6 : 0)); return [g, "Caught."]; }, run = () => { const r = Math.random(); if (r < .007) return "fum"; return [Math.round(r < .18 ? -2 * Math.random() : 1 + 5.4 * Math.pow(Math.random(), 1.1) + (Math.random() < .09 ? 14 * Math.random() : 0)), ""]; };
  const act = k => {
    if (k === "again") reset(); else if (!drive) gained(+k); else if (k === "punt") { const n = Math.min(80, 100 - x - 44 < 7 ? 80 : 100 - (100 - x - 44)); msg = `**Punt.** The other team starts on ${ownSpot(Math.min(80, x + 44)).replace("your own", "your").replace("their", "their own")}. No points, and no harm done.`; over = true; }
    else if (k === "fg") { const good = Math.random() < M.fgProb(100 - x); msg = good ? `The ${117 - x}-yard kick is **good**. 3 points.` : `The ${117 - x}-yard kick **misses**. They get the ball where it was held.`; over = true; }
    else { const o = k === "run" ? run() : pass(); if (o === "int") { msg = "**Intercepted!** The other team has the ball. That is the risk of a pass."; over = true; } else if (o === "fum") { msg = "**Fumble!** The other team falls on it."; over = true; } else { gained(o[0]); if (o[1] && !(o[0] > 0 && !over)) msg = `${o[1]} ${msg}`; } }
    draw(); const b = $(".st-actions button", el); if (b && over) b.focus({ preventScroll: true });
  };
  const draw = () => {
    el.innerHTML = `${strip({ x, from, to: over ? null : x + y })}<div class="w-line">${over ? "" : `<b class="w-big">${down(d, y, 100 - x)}</b>`}<p aria-live="polite">${md(msg)}</p></div><div class="st-actions">${over ? '<button type="button" class="st-btn primary small" data-k="again">Start again</button>' : drive ? d < 4 ? '<button type="button" class="st-btn glass" data-k="run">Run</button><button type="button" class="st-btn glass" data-k="pass">Pass</button>' : `<button type="button" class="st-btn glass" data-k="${y <= 2 ? "run" : "pass"}">Go for it</button>${117 - x <= 62 ? '<button type="button" class="st-btn glass" data-k="fg">Kick</button>' : ""}${x < 65 ? '<button type="button" class="st-btn glass" data-k="punt">Punt</button>' : ""}` : [-5, 0, 2, 4, 7, 12].map(g => `<button type="button" class="st-btn glass small" data-k="${g}">${signed(g, 0)}</button>`).join("")}</div>`;
    $$("[data-k]", el).forEach(b => b.onclick = () => act(b.dataset.k));
  };
  reset(); draw();
});

def("field-parts", "Learn the field", "Tap a name", el => {
  const P = { end: ["End zone", "The last 10 yards on each side. Bring the ball in here and it is a touchdown."], goal: ["Goal line", "The front edge of the end zone. If the ball touches the air above it, that is a touchdown."], posts: ["Goal posts", "Kicks go between them. They stand at the back of the end zone, so every field goal is 10 yards longer than it looks."], red: ["Red zone", "The last 20 yards. Here the space gets small and points get expensive."], mid: ["Midfield", "The 50-yard line. From here the numbers count down on both sides."], hash: ["Hash marks", "Every play starts on or between these two rows. That is why there is always room on both sides."], side: ["Sideline", "The long edge. One foot on it and you are out of bounds."], num: ["Yard numbers", "They show how far it is to the nearest goal line: 10, 20, 30, 40, 50, and back down."] };
  const X = y => 20 + (y + 10) * 5, H = 53.3 * 5, T = 14; let s = `<rect x="20" y="${T}" width="600" height="${H}" class="tf"/>`; for (let i = 0; i < 10; i += 2) s += `<rect x="${X(i * 10)}" y="${T}" width="50" height="${H}" class="tf-b"/>`;
  s += `<g data-p="end"><rect x="20" y="${T}" width="50" height="${H}" class="tf-z"/><rect x="570" y="${T}" width="50" height="${H}" class="tf-z"/><text class="tf-e" transform="translate(51 ${T + H / 2}) rotate(-90)" style="font-size:24px">END ZONE</text><text class="tf-e" transform="translate(589 ${T + H / 2}) rotate(90)" style="font-size:24px">END ZONE</text></g>`;
  s += `<path class="tf-5" d="${Array.from({ length: 21 }, (_, i) => `M${X(i * 5)} ${T}V${T + H}`).join("")}"/>`; const ha = T + H / 2 - 15.4, hb = T + H / 2 + 15.4; let h = ""; for (let i = 1; i < 100; i++) if (i % 5) h += `M${X(i)} ${ha - 3}v6M${X(i)} ${hb - 3}v6`;
  s += `<path class="tf-1" d="${h}"/><g data-p="hash"><rect class="hot" x="${X(0)}" y="${ha - 7}" width="500" height="14"/><rect class="hot" x="${X(0)}" y="${hb - 7}" width="500" height="14"/></g>`;
  s += `<g data-p="num">${[10, 20, 30, 40, 50, 60, 70, 80, 90].map(a => `<text class="fp-n" x="${X(a)}" y="${T + H - 28}">${a <= 50 ? a : 100 - a}</text>`).join("")}<rect class="hot" x="${X(6)}" y="${T + H - 52}" width="440" height="34"/></g><g data-p="red"><rect class="hot" x="${X(80)}" y="${T}" width="100" height="${H}"/></g><g data-p="mid"><rect class="hot" x="${X(49)}" y="${T}" width="10" height="${H}"/></g><g data-p="goal"><rect class="hot" x="${X(0) - 5}" y="${T}" width="10" height="${H}"/><rect class="hot" x="${X(100) - 5}" y="${T}" width="10" height="${H}"/><path class="tf-g" d="M${X(0)} ${T}v${H}M${X(100)} ${T}v${H}"/></g><g data-p="side"><rect class="hot" x="20" y="${T - 9}" width="600" height="11"/><rect class="hot" x="20" y="${T + H - 2}" width="600" height="11"/></g><g data-p="posts"><path class="fp-g" d="M20 ${T + H / 2}h-9M11 ${T + H / 2 - 15}v30M620 ${T + H / 2}h9M629 ${T + H / 2 - 15}v30"/><circle class="hot" cx="14" cy="${T + H / 2}" r="22"/><circle class="hot" cx="626" cy="${T + H / 2}" r="22"/></g>`;
  el.innerHTML = `<svg class="fieldmap" viewBox="-8 0 656 ${H + 28}" role="img" aria-label="A football field from above">${s}</svg>${chips("Parts of the field", Object.entries(P).map(([k, v]) => [k, v[0]]), "end")}<p class="body" aria-live="polite"></p>`;
  const set = k => { $$("[data-p]", el).forEach(g => g.classList.toggle("on", g.dataset.p === k)); $("p", el).innerHTML = `<b>${P[k][0]}.</b> ${esc(P[k][1])}`; press($(".st-chips", el), k); }; onChips($(".st-chips", el), set); $$("[data-p]", el).forEach(g => g.addEventListener("click", () => set(g.dataset.p))); set("end");
});

def("scoring", "Make the score", "Tap plays until the number fits", el => {
  const T = [7, 10, 17, 8, 24, 11, 20, 9, 27], NAME = { td: ["Touchdown", 6], xp: ["Extra point", 1], two: ["Two-point try", 2], fg: ["Field goal", 3], sf: ["Safety", 2] }; let t = 0, L = [];
  const sum = () => L.reduce((a, k) => a + NAME[k][1], 0), can = k => k === "xp" || k === "two" ? L[L.length - 1] === "td" : true;
  const draw = () => {
    const s = sum(), done = s === T[t]; el.innerHTML = `<div class="w-line"><b class="w-big">${s}<small> of ${T[t]}</small></b><p aria-live="polite">${done ? `<b>${T[t]}. Right.</b> ${L.length > 1 ? "There can be more than one way to get there." : ""}` : s > T[t] ? "Too many points. Take something back." : L.length ? L.map(k => NAME[k][0]).join(", ") : `Your team has 0 points. How can it get to ${T[t]}?`}</p></div><div class="st-actions">${done ? `<button type="button" class="st-btn primary small" data-k="next">Next number</button>` : Object.entries(NAME).map(([k, v]) => `<button type="button" class="st-btn glass small" data-k="${k}" ${can(k) && s <= T[t] ? "" : "disabled"}>${v[0]} <b>+${v[1]}</b></button>`).join("")}<button type="button" class="st-btn plain small" data-k="undo" ${L.length && !done ? "" : "hidden"}>Undo</button></div><p class="note">The extra point and the two-point try exist only right after a touchdown.</p>`;
    $$("[data-k]", el).forEach(b => b.onclick = () => { const k = b.dataset.k; if (k === "next") { t = (t + 1) % T.length; L = []; } else if (k === "undo") L.pop(); else L.push(k); draw(); const f = $(`[data-k="${k === "next" ? "td" : done ? "next" : k}"]:not([disabled])`, el) || $("[data-k]:not([disabled])", el); if (f) f.focus({ preventScroll: true }); });
  };
  draw();
});

const JOBS = {
  QB: ["Quarterback", "Gets the ball on every play. Hands it off, throws it, or runs."], RB: ["Running back", "Carries the ball, catches short passes, blocks a rusher."], X: ["Wide receiver, X", "On the line, alone on his side. Often the best receiver."], Z: ["Wide receiver, Z", "A step behind the line, so he may go in motion."], H: ["Slot receiver, H", "Inside, with space on both sides. Quick feet."], Y: ["Tight end, Y", "Blocks like a lineman, catches like a receiver. Almost."],
  C: ["Center", "Snaps the ball and makes the first blocking call."], G: ["Guards", "Left and right of the center. They pull on gap runs."], T: ["Tackles", "Outside. They face the fastest rushers, and quarterbacks buy them dinner."],
  DE: ["Defensive ends", "At the edges. They rush the passer and keep runners from getting outside."], DT: ["Defensive tackles", "In the middle. They stop inside runs and push the pocket back."], W: ["Will linebacker", "On the weak side. Often the fastest of the linebackers."], M: ["Mike linebacker", "In the middle. He hears the call and tells the others."], N: ["Nickel", "Covers the slot receiver. The fifth man in the back."], CB: ["Cornerbacks", "Outside, alone with the best receivers."], FS: ["Free safety", "The deepest man. Nothing may get behind him."], SS: ["Strong safety", "Closer to the line. He helps against the run and covers tight ends."]
};
def("positions", p => p.side === "def" ? "Meet the defense" : "Meet the offense", "Tap a player", (el, p) => {
  const d = p.side === "def", L = d ? ["DE", "DT", "W", "M", "N", "CB", "SS", "FS"] : ["QB", "RB", "X", "Z", "H", "Y", "C", "G", "T"], group = k => ({ G: ["LG", "RG"], T: ["LT", "RT"], DT: ["DT", "NT"] })[k] || [k];
  el.innerHTML = `<div class="w-art tapfield"></div>${chips("Positions", L.map(k => [k, JOBS[k][0].replace(/,.*/, k.length === 1 && "XZHY".includes(k) ? " " + k : "")]), "")}<p class="body" aria-live="polite"></p>`; const art = $(".w-art", el);
  const set = k => { const f = field(art, { form: "gun22", ...(d ? { call: "c3", hide: ["zones", "man", "routes"], norush: 1 } : { nodef: 1 }), los: 35, mark: group(k), markSide: d ? "d" : "o" }), all = [...f.build.off, ...f.build.def]; $$(".pl", art).forEach(g => { const q = all[+g.dataset.p]; if (!!q.d !== d) return; g.style.cursor = "pointer"; g.addEventListener("click", () => { const m = L.find(x => group(x).includes(q.id)); if (m) set(m); }); }); press($(".st-chips", el), k); $("p", el).innerHTML = `<b>${JOBS[k][0]}.</b> ${JOBS[k][1]}`; };
  onChips($(".st-chips", el), set); set(d ? "DE" : "QB");
});

const CLOCK = [["A runner is tackled in the middle of the field.", 1, "It keeps running while everybody gets up. That is how 40 seconds disappear."], ["A pass falls to the ground.", 0, "An incomplete pass always stops the clock until the next snap."], ["A catch, and the receiver is tackled in bounds.", 1, "Caught and down inside the field: the clock goes on."], ["The runner steps out of bounds with one minute left in the game.", 0, "In the last 5 minutes of the game it stays stopped until the snap."], ["The offense makes a first down in the middle of the field.", 1, "In the NFL a first down does not stop the clock. In college it does near the end of each half."], ["The quarterback is sacked.", 1, "He was tackled in bounds, so it runs."], ["A coach calls a timeout.", 0, "That is what it is for."], ["The clock shows 2:00 in the second quarter and the play is over.", 0, "The two-minute warning. It is a free stop for both teams."], ["The quarterback throws the ball into the ground at once.", 0, "A spike counts as an incomplete pass. It costs a down."], ["The quarterback kneels down.", 1, "The clock runs. That is the idea."]];
def("clock", "Does the clock stop?", "Six quick ones", el => { const L = mixUp(CLOCK).slice(0, 6); quick(el, 6, i => ({ q: L[i][0], options: ["It stops", "It keeps running"], answer: L[i][1], why: L[i][2] }), { all: "You know the clock better than half of the stadium." }); });

/* ---------- watch your first game ---------- */
def("kickoff", "Where does the kick land?", "Tap a place", el => {
  const K = [["return", "Landing zone, returned", 30, "The kick comes down between the goal line and the 20, so it must be returned. On average the drive starts around the own 30."], ["roll", "Landing zone, rolls into the end zone", 20, "It came down in the landing zone first. If nobody takes it out of the end zone, the drive starts on the 20."], ["deep", "Into or over the end zone", 35, "A **touchback**. The ball comes out to the 35. Since this rule changed, far fewer kickers do it on purpose: 18% of the kicks in 2026."], ["short", "Short of the 20", 40, "Too short. The receiving team gets the ball on its 40, wherever it came down."], ["oob", "Out of bounds", 40, "Never on purpose. The ball goes to the 40."]];
  el.innerHTML = `<div class="w-art"></div>${chips("Where the kick lands", K.map(k => [k[0], k[1]]), "return")}<div class="w-line"><b class="w-big"></b><p aria-live="polite"></p></div>`;
  const set = v => { const k = K.find(x => x[0] === v); $(".w-art", el).innerHTML = strip({ x: k[2], zone: v === "deep" ? [-10, 0] : v === "short" ? [20, 45] : v === "oob" ? null : [0, 20], marks: [[65, "Kick from here"], [k[2], "Drive starts"]], alt: `The drive starts on the ${k[2]}` }); $(".w-big", el).textContent = `Own ${k[2]}`; $("p", el).innerHTML = md(k[3]); }; onChips($(".st-chips", el), set); set("return");
});

def("field-goal", "Is it in range?", "Move the ball", el => {
  el.innerHTML = '<div class="w-sl"></div><div class="w-t"></div><div class="w-ch"></div><p class="note"></p>'; const Yd = Array.from({ length: 46 }, (_, i) => i + 1), chart = C.line($(".w-ch", el), { x: Yd.map(y => y + 17), y: Yd.map(y => M.fgProb(y)), yMin: 0, yMax: 1, xt: [[20, "20 yards"], [30, "30"], [40, "40"], [50, "50"], [60, "60"]], yt: [[0, "0%"], [.5, "50%"], [1, "100%"]], tip: (x, y) => `${Math.round(x)} yards: ${pct(y)}`, label: "Chance that a field goal is good, by distance", head: ["Kick", "Good"], rows: [20, 25, 30, 35, 40, 45, 50, 55, 60], row: (x, y) => [`${x} yards`, pct(y)] });
  const draw = v => { const p = M.fgProb(v.y), miss = Math.max(20, v.y + 7); $(".w-t", el).innerHTML = tiles(big(`${v.y + 17}`, "Yards to kick"), big(pct(p), "Chance"), big((3 * p).toFixed(1), "Points on average")); chart.mark(v.y + 17); $("p", el).innerHTML = md(v.y + 17 > 62 ? "Out of range for most kickers. The record is 68 yards." : `A miss gives them the ball on their own ${miss}. ${p > .9 ? "Take the points, or go only for a very good reason." : p > .72 ? "A good chance. One more first down would make it nearly sure." : "Close to a coin flip. A few yards more would help a lot."}`); };
  const s = sliders($(".w-sl", el), [{ k: "y", label: "The ball is on their", min: 1, max: 46, v: 30, fmt: x => x + "-yard line" }], draw); draw(s.v);
});

def("signals", "Read the referee", "Tap a signal", el => {
  const S = window.Signals.LIST; el.innerHTML = `<div class="sigrow"><div class="sigbig"></div><div class="w-text"><h3></h3><p class="body"></p><p class="st-pill"></p></div></div><div class="sigpick">${S.map(s => `<button type="button" data-v="${s.id}" aria-label="${esc(s.name)}">${window.Signals.draw(s.id)}</button>`).join("")}</div>`;
  const set = v => { const s = S.find(x => x.id === v); $(".sigbig", el).innerHTML = window.Signals.draw(v); $("h3", el).textContent = s.name; $(".body", el).textContent = s.what; $(".st-pill", el).textContent = s.cost; press($(".sigpick", el), v); }; onChips($(".sigpick", el), set); set("touchdown");
});

// fouls: [name, yards for the offense, automatic first down, dead ball, by whom, text]
const FOULS = { hold: ["Holding, offense", -10, 0, 0, "o"], false: ["False start", -5, 0, 1, "o"], opi: ["Pass interference, offense", -10, 0, 0, "o"], off: ["Offside, defense", 5, 0, 0, "d"], dh: ["Holding, defense", 5, 1, 0, "d"], face: ["Face mask, defense", 15, 1, 0, "d"], dpi: ["Pass interference, defense, 22 yards deep", 22, 1, 0, "d"] };
def("penalty", "Accept or decline?", "Pick a foul and what the play did", el => {
  const X = 40; let sitn = "2-6", foul = "hold", play = "4"; el.innerHTML = `<span class="st-label">The ball is on your own 40</span>${chips("Down", [["1-10", "1st & 10"], ["2-6", "2nd & 6"], ["3-8", "3rd & 8"]], sitn)}<span class="st-label">The foul</span>${chips("Foul", Object.entries(FOULS).map(([k, v]) => [k, v[0]]), foul)}<span class="st-label">What the play did anyway</span>${chips("Play", [["-7", "Sack for 7"], ["0", "Incomplete"], ["4", "Gain of 4"], ["25", "Gain of 25"]], play)}<div class="moves two"></div><p class="body" aria-live="polite"></p>`; const box = $$(".st-chips", el);
  const after = (x, d, y, g, auto, repeat) => { const nx = x + g; if (auto || g >= y) return { x: nx, d: 1, y: Math.min(10, 100 - nx) }; return repeat ? { x: nx, d, y: y - g } : d === 4 ? null : { x: nx, d: d + 1, y: y - g }; }, val = r => M.ep(100 - r.x, r.d, r.y, 1200), txt = r => `${down(r.d, r.y, 100 - r.x)} on ${ownSpot(r.x)}`;
  const draw = () => {
    const [d, y] = sitn.split("-").map(Number), f = FOULS[foul], g = +play; $$("button", box[2]).forEach(b => b.disabled = !!f[3]);
    const A = after(X, d, y, f[1], f[2], 1), D = f[3] ? null : after(X, d, y, g, 0, 0), va = val(A), vd = D ? val(D) : null, them = f[4] === "o", take = !D || (them ? va <= vd : va >= vd), who = them ? "The defense" : "The offense";
    $(".moves", el).innerHTML = `<div class="move ${take ? "on" : "off"}"><b>Accept</b><p>${txt(A)}</p><p>${signed(va)} expected points</p></div><div class="move ${!take ? "on" : "off"}"><b>Decline</b><p>${D ? txt(D) : "Not possible"}</p><p>${D ? signed(vd) + " expected points" : "The play never counted"}</p></div>`;
    $("p.body", el).innerHTML = f[3] ? "A **false start** kills the play before it begins. There is nothing to choose: 5 yards back, same down.".replace(/\*\*(.+?)\*\*/, "<b>$1</b>") : `${who} may choose, and ${take ? "<b>accepts</b>" : "<b>declines</b>"}: ${take ? them ? "that leaves the offense with less." : "that is better than what the play brought." : them ? "the play itself was even worse for the offense." : "the play brought more than the penalty."}${Math.abs(va - (vd == null ? 9 : vd)) < .25 ? " It is close." : ""}`;
  };
  onChips(box[0], v => { sitn = v; draw(); }); onChips(box[1], v => { foul = v; draw(); }); onChips(box[2], v => { play = v; draw(); }); draw();
});

// how often NFL teams throw here: the school's model, shifted for how the quarterback stands
const passShare = (s, gun) => { const p = M.passRate(G.sit(s)), l = Math.log(p / (1 - p)) + (gun ? .42 : -1.25); return 1 / (1 + Math.exp(-l)); };
def("guess-run", "Run or pass?", "Guess before the snap", el => {
  const make = () => { for (let t = 0; t < 60; t++) { const gun = Math.random() < .6, d = pickOne([1, 1, 2, 2, 3, 3]), y = d === 1 ? 10 : pickOne([1, 2, 3, 5, 7, 8, 10, 12]), late = Math.random() < .3, diff = late ? pickOne([-9, -5, 6, 10]) : pickOne([0, 3, -3, 0]), q = late ? 4 : pickOne([1, 2, 3]), clock = late ? pickOne([170, 210, 300]) : pickOne([400, 520, 640, 780]), yl = pickOne([35, 48, 62, 70, 75]), s = G.create({ q, clock, yl, down: d, dist: y, score: diff >= 0 ? [17 + diff, 17] : [17, 17 - diff] }), p = passShare(s, gun); if (p > .4 && p < .62) continue; return { s, gun, p }; } return null; };
  quick(el, 6, () => { const x = make(), s = x.s, form = x.gun ? pickOne(["gun22", "gun31"]) : pickOne(["single", "ace", "iform"]); return { q: "What comes now?", art: a => { a.innerHTML = `<div class="stack"><div></div><div></div></div>`; const k = $$(".stack > div", a); k[0].innerHTML = score({ q: s.q, clock: s.clock, score: s.score, down: s.down, dist: s.dist, yl: s.yl }); field(k[1], { form, call: "c3", los: 100 - s.yl, togo: Math.min(s.dist, s.yl), view: window.Widgets.kit.mid({ form, call: "c3" }, 15), hide: ["zones", "man", "routes"], norush: 1 }); }, options: ["Run", "Pass"], answer: x.p > .5 ? 1 : 0, why: `${x.p > .5 ? `Teams throw here about ${pct(x.p)} of the time` : `Teams run here about ${pct(1 - x.p)} of the time`}. ${x.gun ? "The quarterback stands in the shotgun" : "The quarterback is right behind the center"}, it is ${down(s.down, s.dist, s.yl)}${s.q === 4 ? ` and the offense is ${s.score[0] > s.score[1] ? "ahead late in the game" : "behind late in the game"}` : ""}.` }; }, { all: "You just did what a linebacker does before every snap." });
});

function mount(el, idn, props) {
  const t = TITLE[idn]; if (!t) { el.remove(); return; } props = props || {}; const [a, b] = t(props);
  el.classList.add("st-glass", "st-panel", "widget"); el.innerHTML = `<h2>${a} <small>${b}</small></h2><div class="w-body"></div>`; W[idn]($(".w-body", el), props);
}
window.Widgets = { mount, def, TITLE, W, kit: { chips, press, onChips, sliders, big, tiles, pickOne, mixUp, nd, down, signed, ownSpot, strip, quick, field, passShare, FOULS } };
})();
