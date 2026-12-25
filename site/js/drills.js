/* Training drills. A drill makes questions; run() plays a round of them and shows the score. */
(function () {
"use strict";
const PL = window.Plays, FT = window.Fits, M = window.Model, G = window.Game, { $, $$, esc, md, pct, num, plural, score, icon, say, nameAnswers, downText, clockText } = window.UI;
const pickFrom = (a, r) => a[Math.floor(r() * a.length)], int = (a, b, r) => a + Math.floor(r() * (b - a + 1));
const shuffled = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// the right answer among others, in a random order
const mix = (right, others, r) => { const L = shuffled([right, ...others], r); return { options: L, answer: L.indexOf(right) }; };
const pic = s => window.Field.framed(window.Field.svg(s)), wide = { x0: -26.65, x1: 26.65, y0: -8, y1: 19 };

/* ---------- question makers: each returns {q, art, options, answer, why, artAfter, run} ---------- */
// run: a play that can be watched after the answer
const COVERS = { c3: "Cover 3", c1: "Cover 1", c2: "Cover 2", c4: "Quarters", m2: "2-Man", c0: "Zero blitz" };
const TELL = {
  c3: "One safety deep in the middle, and the corners play off with their eyes on the quarterback. Three deep, four underneath.", c1: "One safety deep in the middle, and the corners stand tight, right on their receivers. Man to man.", c2: "Two safeties deep, and the corners squat about 5 yards off to take the flat.",
  c4: "Two safeties deep, and the corners play off because they have a deep quarter themselves.", m2: "Two safeties deep, and tight man to man on everybody underneath.", c0: "Nobody is deep. Everyone has a man, and the rest are coming."
};
const TECH = [["A gap, beside the center", .95], ["B gap, between guard and tackle", 2.9], ["C gap, outside the tackle", 5], ["D gap, outside the tight end", 7.300]];
const make = {
  coverage(r) {
    const id = pickFrom(["c3", "c1", "c2", "c4", "m2", "c0"], r), form = pickFrom(["gun22", "gun31", "spread"], r), s = { form, call: id, view: wide, hide: ["zones", "man"], norush: 1, quiz: 1, alt: `A defense against ${PL.FORMS[form].name.toLowerCase()}` }, near = { c3: ["c1", "c2", "c4"], c1: ["c3", "c0", "m2"], c2: ["c4", "m2", "c3"], c4: ["c2", "c3", "m2"], m2: ["c1", "c2", "c4"], c0: ["c1", "c3", "c2"] }[id];
    return { q: "Look at the safeties, then at the corners. What is this most likely?", art: pic(s), artAfter: pic({ form, call: id, view: wide }), ...mix(COVERS[id], near.map(x => COVERS[x]), r), why: TELL[id], words: [id, ...near].map(x => COVERS[x]).sort() };
  },
  box(r) {
    const form = pickFrom(["gun22", "single", "ace", "iform", "gun31", "goal"], r), id = pickFrom(form === "goal" ? ["goal", "load"] : ["c3", "c2", "load", "c4", "c1", "c0", "drop8"], r), off = PL.offense({ form }), n = PL.box(PL.defense({ call: id }, off)).length;
    const s = { form, call: id, view: { x0: -15, x1: 15, y0: -8.200, y1: 15 }, hide: ["zones", "man"], norush: 1, quiz: 1, alt: "The defenders near the line" }, block = off.filter(q => q.ol || Math.abs(q.x) < 9 && q.y > -3 && q.id !== "QB" || q.id === "FB").length; if (n < 4 || n > 10) return make.box(r);
    const box = { lines: [[[[-9.4, .1], [-9.4, 6.4], [9.4, 6.4], [9.4, .1]], "hot"]] }, set = shuffled([n - 2, n - 1, n + 1, n + 2].filter(x => x > 3 && x < 11), r).slice(0, 3);
    return { words: ["Box"], q: "How many defenders are in the box?", art: pic(s), artAfter: pic({ ...s, ...box, quiz: 0 }), options: [n, ...set].sort((a, b) => a - b).map(String), answer: [n, ...set].sort((a, b) => a - b).indexOf(n), why: `**${n}**, against ${block} blockers. ${n <= block ? "Everybody can be blocked, so a run is a fair fight." : n === block + 1 ? "One more than you can block. The runner has to beat that man, or you throw." : "More men than you can block. Think about a pass."}` };
  },
  personnel(r) { const ids = Object.keys(PL.FORMS).filter(k => !["victory", "empty", "stack"].includes(k)), f = pickFrom(ids, r), p = PL.FORMS[f].pers; return { words: ["Personnel", "Running back", "Tight end"], q: "Which personnel group is this?", art: pic({ form: f, view: { x0: -26.65, x1: 26.65, y0: -9.500, y1: 3 }, quiz: 1, alt: "An offense lined up" }), ...mix(p + " personnel", shuffled(["11", "12", "21", "22", "10"].filter(x => x !== p), r).slice(0, 3).map(x => x + " personnel"), r), why: `${PL.PERS[p].charAt(0).toUpperCase() + PL.PERS[p].slice(1)}. The first digit counts the backs, the second the tight ends. This formation is called **${PL.FORMS[f].name}**.` }; },
  route(r) {
    const T = { slant: "slant@3", hitch: "hitch@6", out: "out@6", dig: "dig@13", post: "post@13", corner: "corner@12", go: "go", comeback: "comeback@15", drag: "drag@4", curl: "curl@12", wheel: "wheel", flat: "flat@3" }, k = pickFrom(Object.keys(T), r), alike = { slant: ["drag", "post", "hitch"], hitch: ["curl", "out", "comeback"], out: ["corner", "flat", "comeback"], dig: ["post", "drag", "slant"], post: ["corner", "dig", "go"], corner: ["post", "out", "go"], go: ["wheel", "post", "corner"], comeback: ["curl", "out", "hitch"], drag: ["slant", "dig", "flat"], curl: ["hitch", "comeback", "dig"], wheel: ["go", "flat", "corner"], flat: ["out", "drag", "hitch"] }[k];
    const WHY = { slant: "Three steps, then a sharp cut inside. Quick and hard to stop man to man.", hitch: "Five or six yards, then stop and turn around. Good when the corner plays far off.", out: "A square cut toward the sideline. The throw is long, so it has to be on time.", dig: "A deep square cut to the inside, behind the linebackers.", post: "A deep cut inside, toward the goalpost.", corner: "A deep cut outside, toward the corner of the field.", go: "Straight down the field as fast as possible.", comeback: "Threaten deep, then come back toward the sideline.", drag: "Flat across the field, just behind the line.", curl: "About 12 yards, then turn back to the quarterback.", wheel: "First toward the sideline, then up the field.", flat: "Straight to the sideline, only a few yards deep." }, from = k === "wheel" ? { RB: "wheel:R" } : k === "flat" || k === "drag" ? { Y: T[k] } : { Z: T[k] };
    return { words: ["Route"], q: "Which route is this?", art: pic({ form: "gun22", view: wide, routes: from, to: Object.keys(from)[0], quiz: 1, alt: "One receiver's route" }), ...mix(PL.ROUTE_NAMES[k], alike.map(x => PL.ROUTE_NAMES[x]), r), why: WHY[k] };
  },
  concept(r) { const ids = ["slants", "stick", "curlflat", "mesh", "smash", "flood", "levels", "dagger", "ycross", "mills", "verts", "texas", "snag", "yankee", "bubble", "slip"], id = pickFrom(ids, r), P = PL.PASS[id]; return { words: ["Concept", "Route"], q: "Which play is this?", art: pic({ play: id, view: { ...wide, y1: 22 }, quiz: 1, even: 1, alt: "A pass play with every route drawn" }), ...mix(P.name, shuffled(ids.filter(x => x !== id), r).slice(0, 3).map(x => PL.PASS[x].name), r), why: P.say, run: { play: id, call: pickFrom(["c3", "c1", "c2", "c4"], r) } }; },
  beat(r) {
    const d = pickFrom(["c3", "c1", "c2", "c4", "t2", "m2", "blitz1", "load", "c0"], r), all = Object.keys(PL.PASS).filter(k => !["hail", "papop", "fade"].includes(k)), good = all.filter(k => FT.fit(k, d) >= (d === "blitz1" || d === "c4" ? 1 : 2)), bad = all.filter(k => FT.fit(k, d) < 0); if (!good.length || bad.length < 3) return make.beat(r); const id = pickFrom(good, r), w = shuffled(bad, r).slice(0, 3);
    return { words: [PL.DEF[d].name, PL.DEF[d].kind === "man" ? "Man coverage" : "Zone coverage"], q: `They are in **${PL.DEF[d].name}**. Which play attacks it best?`, art: pic({ form: "gun22", call: d, view: { ...wide, y1: 21 } }), ...mix(PL.PASS[id].name, w.map(x => PL.PASS[x].name), r), why: `${FT.why(id, d)} ${PL.PASS[w[0]].name} is a poor idea here: ${FT.why(w[0], d).charAt(0).toLowerCase() + FT.why(w[0], d).slice(1)}`, run: { play: id, call: d } };
  },
  flag(r) { const L = window.Signals.LIST, s = pickFrom(L, r), o = shuffled(L.filter(x => x.id !== s.id), r).slice(0, 3); return { q: "What is the referee saying?", art: `<div class="sigbig">${window.Signals.draw(s.id)}</div>`.replace(/aria-label="[^"]*"/, 'aria-label="A referee signal"'), ...mix(s.name, o.map(x => x.name), r), why: `**${s.name}**: ${s.cost.charAt(0).toLowerCase() + s.cost.slice(1)}. ${s.what}` }; },
  fourth(r) {
    for (let t = 0; t < 40; t++) {
      const yl = int(3, 88, r), dist = Math.min(yl, pickFrom([1, 1, 2, 2, 3, 4, 5, 6, 8, 10, 12], r)), diff = pickFrom([0, 0, 3, -3, 4, -4, 7, -7], r), q = pickFrom([1, 2, 3], r), clock = int(4, 14, r) * 60, s = G.create({ q, clock, yl, down: 4, dist, score: diff > 0 ? [14 + diff, 14] : [14, 14 - diff] }), R = G.rankOff(s, G.defenseMix(G.sit(s), "balanced")), go = R.list.find(x => PL.play(x.id)), fg = R.list.find(x => x.id === "fg"), pu = R.list.find(x => x.id === "punt"), L = [["Go for it", go && go.v], ["Field goal", M.fgDist(yl) <= 62 && fg ? fg.v : null], ["Punt", yl >= 35 && pu ? pu.v : null]].filter(x => x[1] != null).sort((a, b) => b[1] - a[1]);
      if (L.length < 2 || L[0][1] - L[1][1] < (R.win ? .01 : .22) || L[0][0] === "Punt" && r() < .35 || yl > 70 && L[0][0] === "Punt" && r() < .6) continue; const options = ["Go for it", "Field goal", "Punt"].filter(n => L.some(x => x[0] === n)), v = x => R.win ? pct(x) + " to win" : `${x >= 0 ? "+" : ""}${x.toFixed(1)} points`, conv = G.odds(s, go.id, G.defenseMix(G.sit(s), "balanced")).conv;
      return { words: ["Field goal", "Punt"], q: "Fourth down. What do you do?", art: score({ q, clock, score: s.score, down: 4, dist, yl }), options, answer: options.indexOf(L[0][0]), cols: options.length === 3 ? 3 : 0, why: `By the school's model: ${L.map(x => `${x[0].toLowerCase()} ${v(x[1])}`).join(", ")}. A good play call gets the yards about ${pct(conv)} of the time${fg && M.fgDist(yl) <= 62 ? `, and a ${M.fgDist(yl)}-yard kick is good about ${pct(M.fgProb(yl))}` : ""}.` };
    } return make.clock(r);
  },
  clock(r) {
    const to = int(0, 3, r), down = int(1, 3, r), clock = int(6, 34, r) * 5 + int(0, 4, r), s = G.create({ q: 4, clock, yl: 50, down, dist: 10, score: [24, 20], to: [2, to] }), can = G.canKneel(s), n = 5 - down; let gone = 0, t = to; for (let i = 0; i < n; i++) { gone += 3; if (i === n - 1) break; if (t > 0) t--; else gone += 40; }
    if (Math.abs(gone - clock) < 6 || clock > 118 && clock < 132) return make.clock(r); return { words: ["Kneel-down", "Timeout"], q: `You lead by 4 and it is ${G ? ["", "1st", "2nd", "3rd"][down] : ""} down. The clock is stopped. Can you kneel until the game is over?`, art: score({ q: 4, clock, score: [24, 20], to: [2, to], down, dist: 10, yl: 50 }), options: ["Yes, take a knee", "No, you need a first down"], answer: can ? 0 : 1, why: `You have ${plural(n, "snap")} left${to ? ` and they can stop the clock ${to === 1 ? "once" : to + " times"}` : " and they have no timeouts"}. A kneel takes about 3 seconds and each one that is not stopped burns 40 more. That is about **${gone} seconds**${clock > 120 ? ", plus the free stop at the two-minute warning," : ""} against ${clock} on the clock.` };
  },
  gap(r) {
    const k = int(0, 3, r), side = r() < .5 ? -1 : 1, form = k === 3 ? "ace" : pickFrom(["single", "ace", "gun22"], r), x = TECH[k][1] * side, off = PL.offense({ form }), text = [[x, 2.600, "?", "big hot"]]; const s = { form, view: { x0: -12, x1: 12, y0: -8, y1: 5.500 }, quiz: 1, text, lines: [[[[x, 2.200], [x, -.7]], "hot solid", 1]], alt: "An offensive line with an arrow at one gap" };
    return { words: ["Gap", "Guard", "Center"], q: "The arrow points at a gap in the line. Which one is it?", art: pic(s), options: TECH.map(g => g[0]), answer: k, why: `Gaps are counted from the center to the outside on both sides: **A** beside the center, **B** between guard and tackle, **C** outside the tackle, **D** outside a tight end.` };
  },
  spotit(r) {
    const down = int(1, 3, r), dist = down === 1 ? 10 : int(2, 12, r), own = int(22, 48, r), yl = 100 - own, F = pickFrom([["Holding on the offense", -10, 0], ["False start", -5, 0], ["Offside on the defense", 5, 0], ["Defensive holding", 5, 1], ["Face mask on the defense", 15, 1], ["Delay of game", -5, 0], ["Offensive pass interference", -10, 0], ["Defensive pass interference, 18 yards down the field", 18, 1]], r), spot = own + F[1], ND = d => ["", "1st", "2nd", "3rd", "4th"][d], first = F[2] || dist - F[1] <= 0, right = first ? `1st & 10 on ${spot > 50 ? "their " + (100 - spot) : spot === 50 ? "midfield" : "your own " + spot}` : `${ND(down)} & ${dist - F[1]} on ${spot > 50 ? "their " + (100 - spot) : spot === 50 ? "midfield" : "your own " + spot}`;
    const place = n => n > 50 ? "their " + (100 - n) : n === 50 ? "midfield" : "your own " + n, W = [`${ND(down + 1)} & ${Math.max(1, dist - F[1])} on ${place(spot)}`, first ? `${ND(down)} & ${Math.max(1, dist - Math.min(F[1], 5))} on ${place(own + Math.min(F[1], 5))}` : `1st & 10 on ${place(spot)}`, `${ND(down)} & ${dist} on ${place(own)}`].filter(x => x !== right);
    return { words: ["Flag", "Down"], q: `**${F[0]}**, and it is accepted. What is next?`, art: score({ down, dist, yl }), ...mix(right, [...new Set(W)].slice(0, 3), r), why: `${F[1] < 0 ? `${-F[1]} yards back` : `${F[1]} yards forward`}${F[2] ? ", and this foul gives a new first down whatever the distance was" : first ? ", which is far enough for a first down" : ", and the down is played again"}. **${right}**.` };
  },
  tendency(r) {
    const S = pickFrom([[1, 10], [2, 2], [2, 5], [2, 9], [3, 1], [3, 2], [3, 4], [3, 8]], r), yl = int(35, 75, r), p = M.passRate({ yl, down: S[0], dist: S[1], gs: 2300, hs: 1100, diff: 0 }) * 100, right = Math.round(p / 5) * 5, o = shuffled([right - 35, right - 20, right + 20, right + 35, right - 50, right + 50].filter(x => x > 4 && x < 100), r).slice(0, 3), L = [right, ...o].sort((a, b) => a - b);
    return { q: `${["", "1st", "2nd", "3rd"][S[0]]} & ${S[1]}, the game is close. How often do NFL teams pass here?`, art: score({ down: S[0], dist: S[1], yl }), options: L.map(x => `About ${x}%`), answer: L.indexOf(right), why: `About **${right}%**. ${p > 80 ? "The defense knows a pass is coming, so protection and disguise matter most." : p < 35 ? "Most teams trust the run for a yard or two. That is what makes a fake so good here." : "Close enough to even that the defense has to respect both."}` };
  }
};

// "from" is the lesson that teaches what a drill asks
const LIST = [
  { id: "spots", title: "Decisions", sub: "Real situations from the courses. Every choice is graded.", art: "boot", color: "#a71930", n: 8, from: "zero-downs" },
  { id: "review", title: "Review mistakes", sub: "Questions you missed come back until they stick.", art: "curlflat", color: "#5b2a86", n: 10 },
  { id: "coverage", title: "Name the coverage", sub: "Two seconds before the snap. What are they in?", art: "def:c2", color: "#6d28d9", n: 10, from: "read-safeties" },
  { id: "beat", title: "Beat the coverage", sub: "You know what they play. What do you call?", art: "smash", color: "#0f766e", n: 10, from: "read-beaters" },
  { id: "fourth", title: "Fourth down", sub: "Go, kick or punt?", art: "sneak", color: "#b45309", n: 10, from: "num-fourth-down" },
  { id: "box", title: "Count the box", sub: "How many men are near the line?", art: "duo", color: "#1f4fbf", n: 10, from: "read-box" },
  { id: "route", title: "Name the route", sub: "The route tree, one branch at a time.", art: "dagger", color: "#17804a", n: 10, from: "off-route-tree" },
  { id: "concept", title: "Name the play", sub: "Sixteen pass plays every fan has seen.", art: "mesh", color: "#b4381a", n: 10, from: "off-pass-concepts" },
  { id: "personnel", title: "Name the personnel", sub: "Who just ran onto the field?", art: "power", color: "#1d6fa5", n: 10, from: "off-personnel" },
  { id: "flag", title: "Read the referee", sub: "What does that signal mean?", art: "toss", color: "#8a6a12", n: 10, from: "watch-flags" },
  { id: "spotit", title: "Mark it off", sub: "A flag flies. Where does the ball go?", art: "counter", color: "#7c2d12", n: 10, from: "watch-enforcement" },
  { id: "gap", title: "Find the gap", sub: "A, B, C or D?", art: "trap", color: "#3f4b63", n: 10, from: "def-gaps" },
  { id: "tendency", title: "Run or pass?", sub: "Guess what NFL teams really do.", art: "glance", color: "#155e75", n: 10, from: "sit-first-down" },
  { id: "clock", title: "Clock math", sub: "Can you kneel it out?", art: "kneel", color: "#7a1f5c", n: 10, from: "run-kneel" }
];
const spots = () => window.School.courses.flatMap(c => (c.spots || []).map(s => ({ ...s, course: c.id })));

// the keyboard goes on at the first answer
const first = root => { const f = $("[data-i]", root); if (f) f.focus({ preventScroll: true }); };
// the words of a question that no lesson has explained to this student yet
function explain(el, id, q) {
  const d = LIST.find(x => x.id === id), W = q.words && d && !window.Page.knows(d.from) ? q.words.map(window.Lesson.word).filter(Boolean) : []; if (!W.length) return;
  const p = document.createElement("p"); p.className = "note"; p.append(W.length > 1 ? "New words? " : "A new word? ", ...W.flatMap((w, i) => i ? [", ", w] : [w])); $(".q", el).after(p);
}
// ask one generated question
function ask(el, id, q, o) {
  el.classList.add("st-glass", "st-panel", "drill");
  const text = `<p class="q">${md(q.q)}</p>`; el.innerHTML = `${o.head}<div class="qa-l"><div class="art">${q.art || ""}</div>${q.art ? "" : text}</div><div class="qa-r">${q.art ? text : ""}<div class="opts ${q.cols === 3 ? "three" : q.options.length === 2 ? "two" : ""}">${q.options.map((x, i) => `<button type="button" class="st-btn glass" data-i="${i}"><span>${esc(x)}</span></button>`).join("")}</div><div class="after" aria-live="polite"></div></div>`; nameAnswers(el); explain(el, id, q);
  $$("[data-i]", el).forEach(b => b.onclick = () => {
    const i = +b.dataset.i, ok = i === q.answer; $$("[data-i]", el).forEach(x => { x.disabled = true; x.classList.add(+x.dataset.i === q.answer ? "right" : x === b ? "wrong" : "rest"); });
    if (q.run) window.Field.mount($(".art", el), q.run, { auto: true }); else if (q.artAfter) $(".art", el).innerHTML = q.artAfter; if (!o.replay) window.Store.answer(id, ok); o.done(ok);
    $(".after", el).innerHTML = `<div class="feedback"><p><b>${ok ? "Right." : "Not this time."}</b> ${md(q.why)}</p>${q.after || ""}</div><div class="st-actions"><button type="button" class="st-btn primary" data-next>${o.nextLabel}</button></div>`;
    const n = $("[data-next]", el); n.onclick = o.next; n.focus({ preventScroll: true }); n.scrollIntoView({ block: "nearest" });
  });
}
// items: functions (el, opts) that show one question and report done(points 0..1). so far: { marks, mark } to pick up a round that was left
function round(root, title, items, finish, soFar) {
  const marks = soFar ? soFar.marks : [], inside = root.contains(document.activeElement); let i = marks.length; if (i >= items.length) return finish(marks);
  root.innerHTML = `<div class="stack round"><div class="roundbar"><span class="marks" role="img"></span><span class="count"></span></div><div class="slot"></div></div>`;
  const bar = () => { const m = $(".marks", root); m.innerHTML = items.map((_, k) => `<i class="${k < marks.length ? (marks[k] === 1 ? "y" : marks[k] ? "h" : "n") : k === i ? "on" : ""}"></i>`).join(""); m.setAttribute("aria-label", `Question ${i + 1} of ${items.length}`); $(".count", root).textContent = `${Math.min(i + 1, items.length)} / ${items.length}`; };
  const step = () => { bar(); const s = $(".slot", root); s.className = "slot"; s.innerHTML = ""; const box = document.createElement("section"); s.append(box); items[i](box, { head: "", nextLabel: i + 1 < items.length ? "Next" : "See your score", done: p => { marks.push(p === true ? 1 : p === false ? 0 : p); if (soFar) soFar.mark(marks[marks.length - 1]); bar(); }, next: () => { i++; if (i < items.length) { step(); first(root); root.scrollIntoView({ block: "start" }); } else finish(marks); } }); };
  step(); if (inside) first(root);
}
const result = (root, o) => {
  root.innerHTML = `<div class="st-moment inline"><div class="st-reveal"><span class="st-kicker">${esc(o.kicker)}</span><span class="st-outline net">${o.score}</span><span class="st-reveal-sub">${esc(o.sub)}</span>${o.line ? `<div class="st-verdict"><span>${md(o.line)}</span></div>` : ""}${o.list && o.list.length ? `<ul class="again">${o.list.map(x => `<li>${md(x)}</li>`).join("")}</ul>` : ""}<div class="st-actions">${o.actions.map((a, i) => `<button type="button" class="st-btn ${i ? "glass" : "primary"}" data-a="${i}">${esc(a[0])}</button>`).join("")}</div>${window.Plan.line()}</div></div>`;
  $$("[data-a]", root).forEach(b => b.onclick = o.actions[+b.dataset.a][1]); $("[data-a]", root).focus({ preventScroll: true }); root.scrollIntoView({ block: "start" });
  say([o.kicker, String(o.score).replace("/", " out of "), o.sub, o.line, ...(o.list || [])].filter(Boolean).map(t => /[.?!]$/.test(t) ? t : t + ".").join(" "));
};
const genItem = (id, r) => (el, o) => ask(el, id, make[id](r), o);
const spotItem = s => (el, o) => window.Lesson.spot(el, s, { ...o, head: " ", done: g => { if (!o.replay) window.Store.answer("spots", g === "best", g === "best" ? 5 : g === "ok" ? 2 : 0); o.done(g === "best" ? 1 : g === "ok" ? .5 : 0); } });
const quizItem = (q, after) => (el, o) => window.Lesson.quiz(el, q, { head: " ", nextLabel: o.nextLabel, next: o.next, done: ok => { after(ok); o.done(ok); } });
const keyed = l => l.check.map((q, i) => ({ q, key: l.id + ":" + i }));
// every graded decision in the school by id, including the ones inside lessons
let spotIx = null;
const spotById = id => { if (!spotIx) { spotIx = new Map(spots().map(s => [s.id, s])); window.School.courses.forEach(c => c.lessons.forEach(l => l.blocks.forEach(b => { if (b.t === "spot" && !spotIx.has(b.id)) spotIx.set(b.id, b); }))); } return spotIx.get(id); };
// a remembered mistake is "lesson:question" or "spot:id"
function missedItem(key) {
  const i = key.lastIndexOf(":"), a = key.slice(0, i), b = key.slice(i + 1), done = ok => { window.Store.reviewed(key, ok); window.Store.answer("review", ok, ok ? 4 : 0); };
  if (a === "spot") { const s = spotById(b); return s && ((el, o) => window.Lesson.spot(el, s, { ...o, head: " ", done: g => { done(g !== "mistake"); o.done(g === "best" ? 1 : g === "ok" ? .5 : 0); } })); }
  const l = window.School.courses.flatMap(c => c.lessons).find(x => x.id === a), q = l && l.check[+b]; return q && quizItem(q, done);
}
// a question that is no longer in the school does not wait for a review
window.Store.known = key => !!missedItem(key);
const total = m => m.reduce((a, b) => a + b, 0), praise = f => f >= .9 ? "Excellent. This one is becoming automatic." : f >= .7 ? "Good round. A few more and it will feel easy." : f >= .5 ? "You are getting there. Read the reasons and go again." : "This one needs practice. The matching lesson will help.";

function run(root, id, opts) {
  opts = opts || {}; const L = LIST.find(x => x.id === id);
  if (id === "review") {
    const items = window.Store.due().map(missedItem).filter(Boolean).slice(0, L.n), wait = window.Store.waiting();
    if (!items.length) { root.innerHTML = `<section class="st-glass st-panel round"><h2>Nothing to review today</h2><p class="note">${wait ? `${plural(wait, "question")} will come back in a few days.` : "When you miss a question in a lesson check, an exam or a decision, it waits for you here."} Get one right three times, a few days apart, and it is gone.</p><div class="st-actions"><a class="st-btn primary" href="#drill-spots">Play decisions</a></div></section>`; return; }
    return round(root, L.title, items, m => { const left = window.Store.due().map(missedItem).filter(Boolean).length; result(root, { kicker: "Review over", score: num(total(m)), sub: `out of ${m.length}`, line: left ? `${plural(left, "question")} still waiting today.` : "That is everything for today. The ones you missed come back tomorrow.", actions: [...(left ? [["Keep going", () => run(root, id, opts)]] : []), ...(opts.exam ? [["Back to the exam", () => { location.hash = "exam-" + opts.exam; }]] : []), ["All drills", () => { location.hash = "train"; }]] }); });
  }
  if (id === "spots") {
    const S = window.Store.s.spots; let all = spots().filter(s => !opts.course || s.course === opts.course); const w = s => !S[s.id] ? 0 : S[s.id].g === "mistake" ? 1 : S[s.id].g === "ok" ? 2 : 3;
    // from the courses you have reached: new ones first, then the ones you got wrong. After that, new ones from the next courses in order
    const ix = new Map(window.School.courses.map((c, i) => [c.id, i])), rank = s => ix.get(s.course) < (opts.reach || 99) ? w(s) : 2.5 + ix.get(s.course) / 100 + w(s) / 1000;
    all = shuffled(all, Math.random).sort((a, b) => rank(a) - rank(b) || a.difficulty - b.difficulty).slice(0, L.n);
    if (!all.length) { root.innerHTML = '<p class="note">No decisions here yet.</p>'; return; }
    return round(root, L.title, all.map(spotItem), m => result(root, { kicker: "Round over", score: num(total(m)), sub: `out of ${m.length}`, line: praise(total(m) / m.length), actions: [["Another round", () => run(root, id, opts)], ["All drills", () => { location.hash = "train"; }]] }));
  }
  round(root, L.title, Array.from({ length: L.n }, () => genItem(id, Math.random)), m => result(root, { kicker: "Round over", score: num(total(m)), sub: `out of ${m.length}`, line: praise(total(m) / m.length), actions: [["Another round", () => run(root, id, opts)], ["All drills", () => { location.hash = "train"; }]] }));
}
// a course exam: eight questions spread over the lessons and four decisions, different each time
function exam(root, c, finish) {
  const pool = shuffled(c.lessons, Math.random).map(l => shuffled(keyed(l), Math.random)), qs = [], sp = shuffled(c.spots || [], Math.random).slice(0, 4), items = [];
  for (let k = 0; k < 6 && qs.length < 8; k++) for (const p of pool) if (p[k] && qs.length < 8) qs.push(p[k]);
  qs.forEach((x, i) => { items.push(quizItem(x.q, ok => { if (!ok) window.Store.missed(x.key); })); if (i % 2 && sp.length) items.push(spotItem(sp.pop())); }); sp.forEach(s => items.push(spotItem(s)));
  round(root, "Final exam", items, m => finish(total(m), m.length));
}
// find a starting course: up to three questions per course, stop at the first course with two misses
function placement(root, courses, finish) {
  let k = 0, asked = 0;
  const course = () => {
    const c = courses[k], qs = shuffled(c.lessons, Math.random).slice(0, 3).map(l => pickFrom(l.check, Math.random)); let i = 0, right = 0;
    const step = () => {
      const inside = root.contains(document.activeElement);
      root.innerHTML = `<div class="stack round"><div class="roundbar"><span class="marks" role="img" aria-label="Course ${k + 1} of ${courses.length}">${courses.map((_, x) => `<i class="${x < k ? "y" : x === k ? "on" : ""}"></i>`).join("")}</span><span class="count">Question ${asked + 1}</span></div><section></section></div>`;
      window.Lesson.quiz($("section", root), qs[i], { head: " ", nextLabel: "Next", done: ok => { asked++; if (ok) right++; }, next: () => { i++; if (i - right >= 2) return finish(k, asked); if (right >= 2) { k++; return k < courses.length ? course() : finish(courses.length, asked); } step(); root.scrollIntoView({ block: "start" }); } });
      if (inside) first(root);
    };
    step();
  };
  course(); root.scrollIntoView({ block: "start" });
}
// Today's five asks only about what somebody has learned: a drill counts from its lesson on and a decision from the end of its course. Until there are enough of
// them, questions from the lessons fill the gaps. On a given date everybody at the same point gets the same five
const FIVE = ["coverage", "beat", "fourth", "box", "spotit", "flag", "tendency", "route"];
function daily(root) {
  const { C, LESSONS, knows } = window.Page, key = window.Store.dayKey(), r = G.rng(Number(key.replace(/-/g, "")) * 7 + 3), replay = window.Store.s.daily[key] != null, behind = C.slice(0, 7).filter(c => c.lessons.every(l => knows(l.id))).map(c => c.id);
  const two = shuffled(spots().filter(s => s.difficulty < 3 && behind.includes(s.course)), r).slice(0, 2), kinds = shuffled(FIVE.filter(k => knows(LIST.find(x => x.id === k).from)), r).slice(0, 3);
  // build every question up front so the order of answers cannot change them
  const gen = kinds.map(k => [k, make[k](r)]), rest = shuffled(LESSONS.filter(l => knows(l.id)).flatMap(l => [...keyed(l), ...l.blocks.filter(b => b.t === "quiz").map(q => ({ q }))]), r);
  if (kinds.length + two.length + rest.length < 5) { const n = window.Page.nextStep(), l = n && n.l || LESSONS[0]; root.innerHTML = `<section class="st-glass st-panel round"><h2>First a lesson, then five questions</h2><p class="note">Today's five asks only about what you have learned. Take the next lesson, and five questions are waiting for you here. New ones come every day.</p><div class="st-actions"><a class="st-btn primary" href="#lesson-${l.id}">${icon("play")}${esc(l.title)}</a><a class="st-btn glass" href="#placement">I already watch football</a></div></section>`; return; }
  const q = k => gen[k] && ((el, o) => ask(el, gen[k][0], gen[k][1], { ...o, replay })), d = k => two[k] && ((el, o) => spotItem(two[k])(el, { ...o, replay })), own = () => { const x = rest.shift(); return quizItem(x.q, ok => { if (!ok && x.key && !replay) window.Store.missed(x.key); }); }, items = [q(0), d(0), q(1), d(1), q(2)].map(x => x || own());
  round(root, "Today's five", items, m => { const t = total(m), counts = window.Store.daily(key, t); result(root, { kicker: "Today's five", score: num(t), sub: `out of ${m.length}`, line: counts ? `${praise(t / m.length)} Your first score of the day counts. New questions tomorrow.` : `Your score for today stays at **${num(window.Store.s.daily[key])}**. New questions tomorrow.`, actions: [["More drills", () => { location.hash = "train"; }], ["Home", () => { location.hash = "home"; }]] }); }, replay ? null : { marks: window.Store.begun(key), mark: p => window.Store.mark(key, p) });
}
window.Drills = { LIST, make, run, daily, exam, placement, result, spots, spotById };
})();
