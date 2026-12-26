/* Shared helpers: text, icons, the scoreboard line, toast, word meanings. The field itself is drawn by field.js. */
(function () {
"use strict";
const F = window.Field;
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => [...(el || document).querySelectorAll(s)];
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// course text supports **bold** and nothing else
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
const pct = (x, d) => (x * 100).toFixed(d == null ? 0 : d) + "%";
const num = x => String(Math.round(x * 100) / 100);
const capital = s => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + "s"}`;

/* ---------- the situation, as a scoreboard ---------- */
const ORD = ["", "1st", "2nd", "3rd", "4th"], clockText = c => `${Math.floor(Math.max(0, c) / 60)}:${String(Math.floor(Math.max(0, c) % 60)).padStart(2, "0")}`;
const spotText = yl => yl === 50 ? "midfield" : yl > 50 ? `your own ${100 - yl}` : `their ${yl}`;
const downText = s => `${ORD[s.down]} & ${s.dist >= s.yl ? "goal" : s.dist}`;
/* x: { q, clock, score: [you, them], down, dist, yl, to: [yours, theirs], side: "def" when they have the ball, us, them } */
function score(x) {
  const def = x.side === "def", tos = n => n == null ? "" : `<span class="tos" role="img" aria-label="${plural(n, "timeout")} left">${[0, 1, 2].map(i => `<i class="${i < n ? "y" : ""}"></i>`).join("")}</span>`;
  const spot = x.spot ? x.spot : x.yl == null ? "" : def ? (x.yl === 50 ? "midfield" : x.yl > 50 ? `their own ${100 - x.yl}` : `your ${x.yl}`) : spotText(x.yl);
  const team = (name, points, ball, left) => `<div class="sb-t"><span class="sb-n ${ball ? "ball" : ""}">${esc(name)}</span><b>${points}</b>${tos(left)}</div>`;
  return `<div class="sb st-glass" role="group" aria-label="Scoreboard">${x.score ? team(x.us || "You", x.score[0], !def, x.to && x.to[0]) + team(x.them || "Them", x.score[1], def, x.to && x.to[1]) : ""}${x.q ? `<div class="sb-c"><span>${x.q === 5 ? "Overtime" : ORD[x.q] + " quarter"}</span><b>${clockText(x.clock)}</b></div>` : ""}${x.down ? `<div class="sb-d"><b>${downText(x)}</b><span><i class="sb-on">on </i>${esc(spot)}</span></div>` : x.try ? '<div class="sb-d"><b>The try</b><span>one point or two</span></div>' : ""}</div>`;
}

/* ---------- icons ---------- */
const PATH = {
  play: '<path fill="currentColor" d="M8 5v14l11-7z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
  home: '<path fill="currentColor" stroke="none" d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  book: '<path fill="currentColor" stroke="none" d="M4 4.5A1.5 1.5 0 0 1 5.5 3H11v17H5.5A1.5 1.5 0 0 1 4 18.5zM13 3h5.5A1.5 1.5 0 0 1 20 4.5v14a1.5 1.5 0 0 1-1.5 1.5H13z"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".6" fill="currentColor"/>',
  chart: '<path fill="currentColor" stroke="none" d="M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z"/>',
  person: '<path fill="currentColor" stroke="none" d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm-8.5 9c.6-4.3 4-7 8.5-7s7.900 2.700 8.500 7z"/>',
  flame: '<path fill="currentColor" stroke="none" d="M12.500 2c.6 3.600 5.500 5.700 5.500 11.300A6.200 6.200 0 0 1 12 20a6.200 6.200 0 0 1-6-6.500c0-2.800 1.600-4.300 2.600-6 .5 1.300 1 2 1.900 2.500C10.300 7 11 4.300 12.500 2z"/>',
  pause: '<path fill="currentColor" stroke="none" d="M7 5h4v14H7zm6 0h4v14h-4z"/>', first: '<path d="M18 5l-7 7 7 7M7 5v14"/>',
  chat: '<path fill="currentColor" stroke="none" d="M5 4h14a2.500 2.500 0 0 1 2.500 2.500v8A2.500 2.500 0 0 1 19 17h-7l-5 4v-4H5a2.500 2.500 0 0 1-2.500-2.500v-8A2.500 2.500 0 0 1 5 4z"/>',
  ball: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M20.600 3.400c1.300 5.400.300 10.300-3.200 13.900-3.600 3.500-8.500 4.500-13.900 3.200-1.400-5.400-.4-10.300 3.200-13.900C10.300 3.100 15.200 2.100 20.600 3.400zM15.200 7.600l-1.200 1.200-.9-.9-1.100 1.100.9.9-1.200 1.200-.9-.9-1.100 1.100.9.9-1.800 1.800 1.100 1.100 1.800-1.800.9.9 1.100-1.100-.9-.9 1.200-1.200.9.9 1.100-1.100-.9-.9 1.200-1.200z"/>',
  pen: '<path d="M4 20l1-4.500L16.500 4 20 7.500 8.500 19z"/>', flag: '<path fill="currentColor" stroke="none" d="M5 3h2v18H5zm3.500 1H19l-3 4 3 4H8.500z"/>', clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5.500l3.500 2"/>',
  swap: '<path d="M4 8h14l-3.500-3.500M20 16H6l3.500 3.500"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>', print: '<path d="M7 9V4h10v5M7 17H4.500v-7h15v7H17M7 14h10v6H7z"/>',
  cards: '<path fill="currentColor" stroke="none" d="M4.200 6.300l7-2a1.500 1.500 0 0 1 1.800 1l3.300 11.500a1.500 1.500 0 0 1-1 1.800l-7 2a1.500 1.500 0 0 1-1.900-1L3.200 8.200a1.500 1.500 0 0 1 1-1.900zM15 4.500h3.500A1.500 1.500 0 0 1 20 6v11a1.500 1.500 0 0 1-1.500 1.500h-.6L15 8z"/>',
  people: '<path fill="currentColor" stroke="none" d="M8.500 11.500a3.700 3.700 0 1 0 0-7.400 3.700 3.700 0 0 0 0 7.400zm7.500 0a3.200 3.200 0 1 0-1.400-6.100 5.300 5.300 0 0 1-.5 5.500c.6.400 1.200.6 1.900.6zM1.500 20c.4-3.700 3.300-6.300 7-6.300s6.600 2.600 7 6.300zm15.700 0h5.300c-.4-3.300-2.900-5.700-6.300-5.800-.4 0-.8 0-1.100.1 1.200 1.400 2 3.400 2.100 5.700z"/>',
  sound: '<path fill="currentColor" stroke="none" d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/>', mute: '<path fill="currentColor" stroke="none" d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z"/><path d="M16 9.500l5 5m0-5l-5 5"/>',
  send: '<path fill="currentColor" stroke="none" d="M3.500 20.500l18-8.500-18-8.500 2 7 8 1.500-8 1.500z"/>', plus: '<path d="M12 5v14M5 12h14"/>', trash: '<path d="M5 7h14M10 7V4.500h4V7m-7.500 0l1 12.500h9l1-12.500"/>',
  posts: '<path d="M6 3v9.500h12V3M12 12.500V21"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'
};
const icon = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATH[n] || ""}</svg>`;

/* ---------- toast ---------- */
let toastTimer = 0;
function toast(msg) {
  const el = $("#toast"); el.innerHTML = `<span class="st-toast"></span>`; el.firstChild.textContent = msg;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.innerHTML = ""; }, 2600);
}
// a message that can wait for the one on the screen
const toastLater = msg => { if ($("#toast").firstChild) setTimeout(() => toastLater(msg), 500); else toast(msg); };
/* ---------- for screen readers ---------- */
// spoken after a part of the page was redrawn
const say = text => { const el = $("#say"); el.textContent = ""; setTimeout(() => { el.textContent = String(text).replace(/\*\*/g, ""); }, 80); };
// the answers are a group named after the picture and the question, so both are read on the way in
let partId = 0;
const nameAnswers = el => { const o = $(".opts", el); o.setAttribute("role", "group"); o.setAttribute("aria-labelledby", $$(":scope > :is(.art,.spot-top,.sb,.q)", el).map(x => x.id = x.id || "part-" + ++partId).join(" ")); };
/* ---------- the meaning of a word, next to the word ---------- */
let tip = null;
function closeTip(focus) { if (!tip) return; const t = tip; tip = null; t.el.remove(); t.at.removeAttribute("aria-expanded"); t.gone.disconnect(); document.removeEventListener("pointerdown", t.out, true); document.removeEventListener("keydown", t.key, true); if (focus) t.at.focus({ preventScroll: true }); }
function meaning(at, g) {
  const again = tip && tip.at === at; closeTip(); if (again) return;
  const el = document.createElement("div"), r = at.getBoundingClientRect(), w = Math.min(320, innerWidth - 32); el.className = "meaning";
  el.style.cssText = `width:${w}px;left:${Math.max(16, Math.min(innerWidth - w - 16, r.left - 12)) + scrollX}px;top:${r.bottom + scrollY + 10}px`; document.body.append(el);
  const b = document.createElement("b"), p = document.createElement("p"); b.textContent = g.term; p.innerHTML = md(g.def); el.append(b, p);
  // where the school teaches the word, unless that is the page we are on or leaving would end a test or a game with a friend
  const l = g.lesson && window.Page.byId[g.lesson], a = l && location.hash !== "#lesson-" + l.id && !/^#(exam|placement|interview|live)/.test(location.hash) && document.createElement("a"); if (a) { a.className = "plainlink"; a.href = "#lesson-" + l.id; a.textContent = "Lesson: " + l.title; el.append(a); }
  at.setAttribute("aria-expanded", "true"); say(`${g.term}: ${g.def}`);
  // above the word when there is no room below it
  const h = el.offsetHeight, over = r.top - h - 10; if (r.bottom + 10 + h > innerHeight - $(".phonebar").offsetHeight && over > 8) el.style.top = over + scrollY + "px";
  tip = { el, at, out: e => { if (!el.contains(e.target) && e.target !== at) closeTip(); }, key: e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === "Escape") return closeTip(true); const on = document.activeElement, here = on === at || el.contains(on);
    // the box stands at the end of the page, the keyboard goes there and back
    if (e.key === "Tab") { if (on === a) { e.preventDefault(); closeTip(true); } else if (a && !e.shiftKey && (here || on === document.body)) { e.preventDefault(); a.focus({ preventScroll: true }); } return; }
    // any other key that does something is meant for the page: a film or a game goes on, and the box does not stay behind
    if (/^(Enter| )$/.test(e.key) ? !here : e.key.length === 1 || /^Arrow(Left|Right)$/.test(e.key)) closeTip();
  }, gone: new MutationObserver(() => { if (!at.isConnected) closeTip(); }) }; // the page has moved on by itself
  tip.gone.observe(document.body, { childList: true, subtree: true });
  document.addEventListener("pointerdown", tip.out, true); document.addEventListener("keydown", tip.key, true);
}
const meter = (label, frac, right) => `<div class="st-meter"><span>${esc(label)}</span><span class="t"><i style="width:${Math.round(frac * 100)}%"></i></span><b>${right}</b></div>`;
const GRADE = { best: ["good", "Best call"], ok: ["gold", "Fine"], mistake: ["miss", "Mistake"] };
const gradePill = g => `<span class="st-pill ${GRADE[g][0]}">${GRADE[g][1]}</span>`;

// a friend's face: the picture from their account, and their initials until it is there or when there is none
const initials = n => n === "A friend" ? "" : n.replace(/ \(you\)$/, "").trim().split(/\s+/).slice(0, 2).map(w => [...w][0] || "").join("").toUpperCase();
function setFace(el, name, url) { if (!el || el.dataset.shown === name + url) return; el.dataset.shown = name + url; el.textContent = initials(name || ""); if (!url) return; const im = new Image(); im.alt = ""; im.onerror = () => im.remove(); im.src = url; el.append(im); }

/* ---------- the screen stays on while a clock or a table runs ---------- */
// not every place lets a page do that, and claude.ai does not: then stayOn.works is false and the page asks for it in words
const held = new Set(); let lock = null, asking = false;
async function stayOn(who, on) {
  if (who) held[on ? "add" : "delete"](who); const want = held.size > 0 && !document.hidden; if (!stayOn.works || asking || want === !!lock) return stayOn.works; asking = true;
  try { if (want) { const l = lock = await navigator.wakeLock.request("screen"); l.addEventListener("release", () => { if (lock === l) lock = null; }); } else { const l = lock; lock = null; await l.release(); } } catch (e) { lock = null; if (!document.hidden) stayOn.works = false; }
  asking = false; return held.size > 0 === want || document.hidden ? stayOn.works : stayOn();
}
stayOn.works = !!navigator.wakeLock && !(document.featurePolicy && !document.featurePolicy.allowsFeature("screen-wake-lock"));
document.addEventListener("visibilitychange", () => { if (!document.hidden) stayOn(); });

/* ---------- the way to the online school, for the Mac app and other copies without claude.ai ---------- */
// its address is private, so it is not in here: the student pastes it once, and it stays on this computer
const LINK = "sideline-online", asLink = t => { try { const u = new URL(String(t).trim()); return u.protocol === "https:" && u.hostname === "claude.ai" && u.pathname.length > 1 ? u.origin + u.pathname : ""; } catch (e) { return ""; } };
let link = ""; try { link = asLink(localStorage.getItem(LINK)); } catch (e) {}
function goOnline(change) {
  const id = "link-" + ++partId;
  return `<div class="go-online">${link && !change ? `<div class="st-actions"><a class="st-btn glass small" href="${esc(link)}" target="_blank" rel="noopener">Open the online school</a><button type="button" class="linkish" data-link="change">Change the link</button></div>`
    : `<label class="field" for="${id}"><span>The link of your school on claude.ai</span><input type="url" id="${id}" value="${esc(link)}" placeholder="https://claude.ai/..." autocomplete="off" spellcheck="false"></label><div class="st-actions"><button type="button" class="st-btn glass small" data-link="keep">Save the link</button></div><p class="note">Paste it once. It stays on this device.</p>`}</div>`;
}
function setLink(b) {
  const box = b.closest(".go-online"), draw = change => { box.insertAdjacentHTML("afterend", goOnline(change)); const n = box.nextElementSibling; box.remove(); return n; };
  if (b.dataset.link === "change") { const t = $("input", draw(true)); t.focus(); t.select(); return; }
  const text = $("input", box).value.trim(), at = asLink(text), had = link; if (text && !at || !text && !had) { toast("Paste the whole link. It starts with https://claude.ai/"); $("input", box).focus(); return; }
  link = at; try { if (at) localStorage.setItem(LINK, at); else localStorage.removeItem(LINK); } catch (e) {} toast(at ? "Link saved" : "Link removed"); $("a, input", draw()).focus();
}
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-link]"); if (b) setLink(b); });
document.addEventListener("keydown", e => { const box = e.key === "Enter" && e.target.closest && e.target.closest(".go-online"); if (box && e.target.matches("input")) { e.preventDefault(); setLink($("[data-link]", box)); } });
// a part of the page is not drawn again in the middle of a press: its button would be replaced, and the press would get lost
const waiting = new Map(); let pressing = false, limit = 0;
const flush = () => { clearTimeout(limit); limit = 0; const L = [...waiting.values()]; waiting.clear(); L.forEach(f => f()); };
const calm = (key, f) => { if (!pressing) return f(); waiting.set(key, f); if (!limit) limit = setTimeout(flush, 1500); };
const freed = () => { pressing = false; if (waiting.size) setTimeout(flush); };
window.addEventListener("pointerdown", () => { pressing = true; }, true); for (const t of ["pointerup", "pointercancel"]) window.addEventListener(t, freed, true);
window.addEventListener("blur", freed); window.addEventListener("pointermove", e => { if (pressing && !e.buttons) freed(); }, true);
// something new comes onto the screen now, and once more when its words have got their meanings: they can need another line
const see = f => { f(); requestAnimationFrame(f); };
// a new question: its frame under the bar at the top, and then the question with all its answers. One that is too tall begins under the bar
const onto = root => see(() => { root.scrollIntoView({ block: "start" }); const q = $(".slot > section, .round > section", root) || $(":scope > section", root); if (q) q.scrollIntoView({ block: "nearest" }); });
// the button that goes on: it has the keyboard, and it is there
const goOn = (el, f) => { const n = $("[data-next]", el); n.onclick = f; n.focus({ preventScroll: true }); see(() => n.scrollIntoView({ block: "nearest" })); };
// sliders are drawn in school.css, and the light part of their line has to know how far the knob is (--at, from 0 to 1). A script that draws a slider calls
// along for it, and one that moves a slider does it with slideTo
const along = i => i.style.setProperty("--at", i.max - i.min ? (i.value - i.min) / (i.max - i.min) : 1), slideTo = (i, v) => { i.value = v; along(i); };
document.addEventListener("input", e => { if (e.target.type === "range") along(e.target); }, true);
window.UI = { along, slideTo, onto, goOn, calm, goOnline, stayOn, $, $$, esc, md, pct, num, plural, capital, score, clockText, spotText, downText, ORD, art: (id, cls) => F.art(id, cls), icon, toast, toastLater, say, nameAnswers, meter, gradePill, meaning, closeTip, setFace };
})();
