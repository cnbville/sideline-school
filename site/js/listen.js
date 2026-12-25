/* Listen: a lesson read out loud by the voice of the school (voice.js). The passage being read is lit and kept in view,
   and the reading waits at every question until it is answered. The poker and the football school share this file. */
(function () {
"use strict";
const { $, $$, icon, toast } = window.UI, V = window.Voice, calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- from the written word to the spoken one ---------- */
const RANK = { A: "ace", K: "king", Q: "queen", J: "jack", T: "ten", 10: "ten", 9: "nine", 8: "eight", 7: "seven", 6: "six", 5: "five", 4: "four", 3: "three", 2: "two" }, SUIT = { "♠": "spades", "♥": "hearts", "♦": "diamonds", "♣": "clubs" }, NUM = "One Two Three Four Five Six Seven Eight Nine Ten".split(" ");
const pair = r => r === "6" ? "sixes" : RANK[r] + "s", list = a => a.length < 3 ? a.join(" and ") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
// a hand such as AKs, 98o, QQ or 77+
const holding = (a, b, kind, up) => (a === b ? pair(a) : `${RANK[a]}-${RANK[b]}${kind === "s" ? " suited" : kind === "o" ? " offsuit" : ""}`) + (up ? " or better" : "");
function cardTalk(s) {
  if (/\bblinds\b/i.test(s)) s = s.replace(/(\d[\d.,]*)\/(?=\d)/g, "$1 and "); // blinds of 5/10
  const hands = /\b[AKQJT][AKQJT2-9][so]?\b|\b[2-9]{2}[so]\b/.test(s);
  return s.replace(/((10|[AKQJT2-9])[♠♥♦♣]\s*)+/g, m => list(m.match(/(10|[AKQJT2-9])[♠♥♦♣]/g).map(c => `${RANK[c.slice(0, -1)]} of ${SUIT[c.slice(-1)]}`)) + (/\s$/.test(m) ? " " : ""))
    .replace(/[♠♥♦♣]/g, m => SUIT[m])
    .replace(/\bUTG\s?\+\s?1\b/g, "under the gun plus one").replace(/\bUTG\b/g, "under the gun").replace(/\bBTN\b/g, "button").replace(/\bCO\b/g, "cutoff").replace(/\bHJ\b/g, "hijack").replace(/\bSB\b/g, "small blind").replace(/\bBB\b/g, "big blind")
    .replace(/([\d.,]*\d)\s?bb\b(?=( (pot|stack|bet|raise|ante|open)\b)?)/g, (m, d, one) => `${d} big blind${d === "1" || one ? "" : "s"}`).replace(/\bbb\b/g, "big blinds")
    .replace(/\b([AKQJT2-9])([AKQJT2-9])([so]?)(\+?)(?![\w%]|[.,:]\d)/g, (m, a, b, kind, up) => /[AKQJT]/.test(a + b) || kind || up || (hands && a === b) ? holding(a, b, kind, up) : m)
    .replace(/\b((10|[AKQJT2-9])(-(10|[AKQJT2-9]))+)([so]?)(\+?)(?!\w)/g, (m, all, a, b, c, kind, up) => { const r = all.split("-").map(x => RANK[x]); return r.length < 3 ? r.join("-") + (kind === "s" ? " suited" : kind ? " offsuit" : "") + (up ? " or better" : "") : r.join(", "); })
    .replace(/\b(10|[AKQJT2-9])( (10|[AKQJT2-9])){2,}\b/g, m => /[AKQJT]/.test(m) ? m.split(" ").map(x => RANK[x]).join(", ") : m)
    .replace(/\b(an|the|another|or|and) A\b(?![\w'-]| [a-z])/gi, "$1 ace").replace(/, A\b(?=[.,;)]|$)/g, ", ace").replace(/\b[KQJT]\b(?!')/g, m => RANK[m]);
}
// "4-3" is a front and "24-17" a score, "1:30" is time on the clock
const downTalk = s => s.replace(/\b(\d?\d):([0-5]\d)\b/g, (m, a, b) => [+a ? `${+a} minute${+a === 1 ? "" : "s"}` : "", +b ? `${+b} second${+b === 1 ? "" : "s"}` : ""].filter(Boolean).join(" ") || "zero")
  .replace(/\b([2-6])-([0-6])(-([1-7]))?\b(?!-)/g, (m, a, b, x, c) => [a, b, c].filter(Boolean).join(" ")).replace(/\b(\d{1,2})-(\d{1,2})\b(?!-)/g, "$1 to $2").replace(/\byds?\b/g, "yards").replace(/\bvs\.?(?=\s)/g, "against").replace(/\bmph\b/g, "miles per hour").replace(/\bkm\/h\b/g, "kilometers per hour").replace(/\s?°C\b/g, " degrees Celsius").replace(/\s?°F\b/g, " degrees Fahrenheit");
const PART = { "1/2": "half", "1/3": "one third", "2/3": "two thirds", "1/4": "one quarter", "3/4": "three quarters" };
function say(s) {
  s = s.replace(/[\uFE0E\uFE0F\u00AD]/g, "").replace(/\s+/g, " ").trim(); s = window.Poker ? cardTalk(s) : downTalk(s);
  return s.replace(/(\d)½/g, "$1 and a half").replace(/½/g, "half").replace(/\b[123]\/[234]\b/g, m => PART[m] || m.replace("/", " over ")).replace(/(\d)\/(?=\d+\/)/g, "$1, ").replace(/\s*[×*]\s*/g, " times ").replace(/\s*÷\s*/g, " divided by ").replace(/\s*=\s*/g, " equals ").replace(/ [−-] /g, " minus ").replace(/(\s|\(|^)[−-](?=\d)/g, "$1minus ").replace(/ \+ /g, " plus ").replace(/(\s|\(|^)\+(?=\d)/g, "$1plus ").replace(/ \/ /g, " divided by ").replace(/\s*&\s*/g, " and ").replace(/\s*[·|]\s*/g, ", ").replace(/\s*→\s*/g, ", then ").replace(/≈\s*/g, "about ").trim();
}

/* ---------- a lesson as a list of passages ---------- */
const txt = x => x == null ? "" : typeof x === "string" ? x : x.textContent, dot = s => { s = s.trim(); return !s || /[.!?:]["')]?$/.test(s) ? s : s + "."; }, join = (...a) => say(a.map(txt).map(dot).filter(Boolean).join(" "));
const names = a => list(a.map(c => `${RANK[c.slice(0, -1)]} of ${{ s: "spades", h: "hearts", d: "diamonds", c: "clubs" }[c.slice(-1)]}`)), answered = el => $(".feedback", el);
const holds = (own, board) => (own && own.length ? `You hold ${names(own)}` : "") + (board && board.length ? `${own && own.length ? ". On" : "On"} the table: ${names(board)}` : "");
function passages(article, blocks) {
  const L = [], add = (el, ...t) => { const text = join(...t); if (text) L.push({ el, text }); }, opts = el => $$(".opts [data-i]", el).map(txt);
  blocks.forEach((b, i) => {
    const el = article.children[i]; if (!el) return; const note = $$(".note", el).map(x => dot(txt(x))).join(" ");
    if (b.t === "list") [...el.children].forEach(x => add(x, x));
    else if (b.t === "steps") [...el.children].forEach((x, k) => add(x, NUM[k], $("h3", x), $("p", x)));
    else if (b.t === "callout") add(el, $(".st-pill", el), $("h3", el), $("p", el));
    else if (b.t === "terms") [...el.children].forEach(x => add(x, `${txt($("dt", x))}: ${txt($("dd", x))}`));
    else if (b.t === "formula") add(el, `${txt($(".st-label", el))}: ${txt($(".expr", el))}`, ...$$("li", el));
    else if (b.t === "table") { // a small table is read line by line, a big one is for the eyes
      const n = b.head.length, rows = $$("tbody tr", el), small = n < 4 && rows.length < 9; add(el, small ? "" : "Here is a table to look at", note);
      if (small) rows.forEach(r => { const [a, ...more] = $$("td", r).map(txt); add(r, `${a}: ${more.map((x, k) => n > 2 ? `${txt($$("thead th, thead td", el)[k + 1])}, ${x}` : x).join("; ")}`); });
    } else if (b.t === "hand") add(el, holds(b.hero, b.board), $(".made", el), note);
    else if (b.t === "showdown") add(el, `The shared cards: ${names(b.board)}`, ...$$(".player", el).map((x, k) => `${b.players[k].name}, with ${names(b.players[k].cards)}: ${txt($(".made", x))}. ${txt($(".st-pill", x))}`), note);
    else if (b.t === "cards") add(el, b.label || "", b.cards.length > 7 ? "" : names(b.cards), b.name || "", note);
    else if (b.t === "quiz") L.push({ el, ask: true, text: join("A question for you", holds(b.cards, b.board), $(".q", el), ...opts(el)) });
    else if (b.t === "spot") L.push({ el, ask: true, text: join("Your decision", holds(b.hero, b.street === "preflop" ? null : b.board), $(".q", el), `Your options: ${opts(el).join(", or ")}`) });
    else if (b.t === "widget") { const h = $("h2, h3", el), small = txt($("small", h)), list = $$("[data-say]", el); add(el, `${list.length ? "" : "Something to try: "}${dot(txt(h).slice(0, small ? -small.length : undefined))} ${small}`, (note.match(/^.*?[.!?](?= |$)/) || [""])[0]); list.forEach(x => add(x, x.dataset.say)); }
    else if (el.matches("figure")) add(el, note); else add(el, el);
  });
  const end = $("#check", article); if (end) L.push({ el: end, text: "That was the lesson. Now see what stayed with you, in the lesson check." }); return L;
}
// what the voice says to an answer
function verdict(el) {
  const y = $(".verdicts .yours", el), plain = x => { const p = $("p", x), b = $("b", p); return txt(p).slice(txt(b).length).trim(); };
  if (!y) { const right = $(".opts .right", el), p = txt($(".feedback p", el)); return join(/^Not quite/.test(p) && right ? p.replace(/^Not quite\./, `Not quite. The answer is: ${dot(txt(right))}`) : p); }
  const best = $$(".verdicts > div", el).find(x => $(".st-pill", x).classList.contains("good")), first = join($(".st-pill", y), plain(y));
  return best && best !== y ? first + " " + join(`The best choice: ${txt($("p b", best))}`, plain(best)) : first;
}

/* ---------- the player ---------- */
let P = null; const PORTION = 2400, stops = new Map(); // where you stopped in a lesson, until the school is closed
const minutes = (L, from) => L.slice(from).reduce((n, x) => n + x.text.split(" ").length, 0) / 150 / V.rate, left = p => { const m = minutes(p.L, p.i); return m < 1 ? "Under 1 min left" : `${Math.round(m)} min left`; };
function open(id, article, blocks) {
  const el = document.createElement("section"), L = passages(article, blocks); el.className = "listen-bar st-glass"; el.setAttribute("aria-label", "Listen to the lesson");
  el.innerHTML = `<button type="button" class="st-icon-btn" data-l="play"></button><button type="button" class="st-icon-btn" data-l="back" aria-label="One passage back">${icon("left")}</button><button type="button" class="st-icon-btn" data-l="next" aria-label="One passage forward">${icon("right")}</button><p class="l-text"><b></b><small></small></p><span class="w-slot" hidden></span><button type="button" class="st-btn glass small" data-l="rate"></button><button type="button" class="st-icon-btn" data-l="close" aria-label="Stop listening">${icon("x")}</button>`;
  P = { id, article, L, el, i: 0, run: false, waits: false, done: false, held: -1, want: -1, note: "", hands: 0 }; const p = P; document.body.classList.add("listening"); article.after(el);
  $$("[data-l]", el).forEach(b => b.onclick = () => ({ play, back: () => move(p.i - 1), next: () => move(p.i + 1), rate: () => V.setRate(V.RATES[(V.RATES.indexOf(V.rate) + 1) % V.RATES.length]), close: () => { close(); const b = $("#listen"); if (b) b.focus({ preventScroll: true }); } })[b.dataset.l]());
  // an answer on the page: the voice says what it is worth and goes on
  p.watch = new MutationObserver(() => { if (P !== p) return; const x = p.L[p.i]; if (x.ask && !x.told && answered(x.el)) { x.told = true; if (p.run || p.waits) { V.stop(); tell(p.i, verdict(x.el)); } } }); p.watch.observe(article, { childList: true, subtree: true });
  p.hand = () => { p.hands = Date.now(); }; ["wheel", "touchmove"].forEach(t => addEventListener(t, p.hand, { passive: true })); article.addEventListener("click", press);
  p.off = V.watch(() => { if (P !== p) return; if (!V.kind) { close(); return void toast("Reading aloud is turned off here"); } if (V.sounds && p.want >= 0) tell(p.want); else draw(); });
  V.slot($(".w-slot", el)); const at = stops.get(id) || 0; tell(at < L.length ? at : 0); $("[data-l]", el).focus({ preventScroll: true });
}
function close() {
  const p = P; if (!p) return; P = null; if (!p.done && p.i) stops.set(p.id, p.i); else stops.delete(p.id); V.stop(); p.off(); V.slot(null); p.watch.disconnect(); ["wheel", "touchmove"].forEach(t => removeEventListener(t, p.hand)); p.article.removeEventListener("click", press);
  $$(".reading", p.article).forEach(x => x.classList.remove("reading")); p.el.remove(); document.body.classList.remove("listening");
}
// lights a passage and brings it into view, unless the reader has just scrolled somewhere else
function mark(i) {
  const p = P, el = p.L[i].el; p.i = i; $$(".reading", p.article).forEach(x => x !== el && x.classList.remove("reading")); el.classList.add("reading"); draw();
  const r = el.getBoundingClientRect(), low = innerHeight - 150; if (Date.now() - p.hands < 5000 || r.top >= 84 && r.bottom <= low) return;
  scrollTo({ top: scrollY + r.top - Math.max(96, Math.min(innerHeight * .3, (low - r.height) / 2)), behavior: calm() ? "auto" : "smooth" });
}
// reads from passage i to the next open question, in portions of a few minutes. why: the answer to the question at i comes first
function tell(i, why) {
  const p = P, part = why ? [{ i, text: why }] : [];
  for (let k = why ? i + 1 : i, n = 0; k < p.L.length; k++) { const x = p.L[k]; if (x.ask && answered(x.el)) { x.told = true; continue; } if (n && n + x.text.length > PORTION) break; n += x.text.length; part.push({ i: k, text: x.text, ask: x.ask }); if (x.ask) break; }
  p.held = p.want = -1; p.done = p.waits = false; p.note = ""; if (!part.length) return finish();
  if (!V.sounds && V.button) V.toggle(); // whoever presses Listen wants to hear it
  if (!V.sounds) { p.run = false; p.want = part[0].i; p.note = "Turn the sound on"; return mark(p.want); }
  p.run = true; V.read(part.map(x => x.text.slice(0, 1990)), { line(n) { if (P === p) mark(part[n].i); }, end() { if (P !== p) return; const z = part[part.length - 1]; if (z.ask) { p.waits = true; p.run = false; draw(); } else if (z.i + 1 < p.L.length) tell(z.i + 1); else finish(); }, halt() { if (P !== p) return; p.run = false; draw(); }, quiet(t) { if (P !== p) return; V.stop(); p.run = false; p.note = t.replace(/\s*(The captions go on.*|, so the captions.*)$/, ""); draw(); } }); draw();
}
function finish() { const p = P; V.stop(); p.run = p.waits = false; p.done = true; p.i = p.L.length - 1; draw(); }
function play() {
  const p = P; if (p.done) return tell(0); if (p.waits) return move(p.i + 1);
  if (p.run) { p.run = false; p.held = p.i; V.pause(); return draw(); }
  if (p.held === p.i) { p.held = -1; p.run = true; V.resume(); return draw(); } tell(p.i);
}
function move(i) { const p = P, on = p.run || p.waits; V.stop(); p.hands = 0; p.held = -1; p.waits = p.done = false; if (i >= p.L.length) return finish(); i = Math.max(0, i); if (on) tell(i); else { p.note = ""; mark(i); } }
const hold = () => { if (P && P.run) play(); };
// a tap on a passage goes there. Whoever opens a word or tries a tool gets silence for it
function press(e) {
  const p = P, t = e.target, x = !t.closest("button, a, input, select, textarea, summary, svg, .mount, [role=button]") && !String(getSelection()) && p.L.findIndex(q => q.el.contains(t) && !q.el.matches("#check"));
  if (x !== false) { if (x >= 0) { V.stop(); p.hands = 0; tell(x); } } else if (t.closest(".gl") || t.closest(".mount") && !t.closest(".opts")) hold(); else if (t.closest("#start-check")) close();
}
function draw() {
  const p = P; if (!p) return; const b = $('[data-l="play"]', p.el), r = $('[data-l="rate"]', p.el), [big, small] = $$(".l-text > *", p.el); b.innerHTML = icon(p.run ? "pause" : "play"); b.setAttribute("aria-label", p.run ? "Pause" : p.waits ? "Skip the question" : p.done ? "Listen again" : "Go on");
  big.textContent = p.note || (p.done ? "That was the lesson" : p.waits ? "Your turn" : p.run ? "Listening" : "Paused"); small.textContent = p.done ? "Lesson check is next" : p.waits ? "Pick an answer" : left(p);
  $('[data-l="back"]', p.el).disabled = !p.i; $('[data-l="next"]', p.el).disabled = p.done; r.textContent = V.rate + "×"; r.setAttribute("aria-label", `Speed ${V.rate}×. Change`);
}
// the button at the top of a lesson: there as soon as a voice is
let off = null;
function button(b, id, article, blocks) {
  if (off) off(); const show = () => { if (!b.isConnected) return; b.hidden = !V.kind; if (V.kind && !b.dataset.min) { b.dataset.min = Math.max(1, Math.round(minutes(passages(article, blocks), 0) * V.rate)); $("small", b).textContent = b.dataset.min + " min"; } };
  off = V.watch(show); V.ready.then(show); b.onclick = () => P ? play() : open(id, article, blocks);
}
window.Listen = { say, passages, button, close, hold, get now() { return P; } };
})();
