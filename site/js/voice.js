/* The voice of the school. A reading is a list of lines, and a page uses it the same way whoever speaks:
   a Claude voice where claude.ai offers one, the computer's own English voice where the school runs without Claude (the Mac app),
   or nobody. Then the lines still go by at the pace of speech, as captions. */
(function () {
"use strict";
const KEY = "sideline-voice", RATES = [.8, 1, 1.2, 1.4], saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
let kind = "", t = null, want = saved.off !== true, rate = RATES.includes(saved.rate) ? saved.rate : 1; // want: the choice made with the page's own button
let drawn = false, on = false, where = null; // drawn: claude.ai shows its own sound button (Safari, Firefox, phone apps), and on says what it stands at. It starts off at every load
let cur = null, runs = 0, local = null, silent = false; const tell = new Set();
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ off: !want, rate })); } catch (e) {} }, changed = () => tell.forEach(f => f());
const sounds = () => !!kind && (drawn ? on : want), S = window.speechSynthesis;

/* A reading: lines, the line it is at, and what the page wants to know: o.line(n) a line begins, o.end() all are done,
   o.halt() something from outside stopped it (go on with resume), o.quiet(text) the voice is gone and the captions go on alone. */
function read(lines, o) { const was = cur && cur.how; drop(sounds() && kind === "claude"); const R = cur = { id: ++runs, lines, i: 0, o, at: -1, call: 0, held: false }; begin(R, was); return R; }
const show = R => { if (R.at !== R.i) { R.at = R.i; R.o.line(R.i); } };
function begin(R, was) { R.held = R.gone = false; show(R); if (cur !== R) return; if (!sounds()) captions(R); else if (kind === "claude") claudeSays(R); else if (was === "browser") R.timer = setTimeout(() => browserSays(R), 80); else browserSays(R); }
function finish(R) { cur = null; R.o.end(); }
// ends the sound of the reading under way. With next, a new Claude reading follows at once and takes its place by itself
function drop(next) { const R = cur; if (!R) return; clearTimeout(R.timer); clearTimeout(R.guard); cur = null; if (R.how === "browser") { R.u = null; S.cancel(); } else if (R.how === "claude" && !R.gone) { R.call = -1; if (!next) t.stop().catch(() => {}); } }
const again = R => { const was = R.how; drop(); cur = R; R.how = ""; begin(R, was); };

/* ---------- captions alone ---------- */
const time = s => (s.split(/\s+/).length / 2.5 + 1) * 1000;
function captions(R) { R.how = "text"; R.left = time(R.lines[R.i]); run(R); }
function run(R) { R.since = Date.now(); R.pace = rate; R.timer = setTimeout(() => { if (cur !== R) return; if (++R.i >= R.lines.length) return finish(R); show(R); if (cur !== R) return; R.left = time(R.lines[R.i]); run(R); }, R.left / rate); }
const rest = R => { clearTimeout(R.timer); R.left = Math.max(500, R.left - (Date.now() - R.since) * R.pace); };

/* ---------- a Claude voice ---------- */
// no first sound after a while: do not leave the viewer waiting
const guard = R => { clearTimeout(R.guard); const call = R.call; R.guard = setTimeout(() => { if (cur === R && R.call === call && !R.held) lost(R, "upstream_error"); }, 12000); };
function claudeSays(R) {
  R.how = "claude"; R.heard = false; const call = R.call = ++runs, first = R.i; guard(R);
  t.speak(R.lines.slice(first).map((text, k) => ({ text, id: call + "." + (first + k), gapBeforeMs: k ? 400 : 0 })), { rate, language: "en" }).then(() => { clearTimeout(R.guard); if (cur === R && R.call === call) finish(R); }, e => {
    clearTimeout(R.guard); if (cur !== R || R.call !== call) return; const c = e && e.code, why = c === "stopped" ? e.reason || "stopped" : c; R.call = -1; R.gone = true;
    // the viewer, their microphone or a hidden page ended it: wait for them. Anything else is a fault, and the captions go on
    if (drawn && /stopped$/.test(why)) captions(R); else if (/^(viewer_stopped|interrupted|hidden|time_limit|stopped|replaced)$/.test(why)) { if (!R.held) { R.held = true; R.o.halt(); } } else lost(R, why);
  });
}
function lost(R, why) {
  if (why === "not_granted") { kind = ""; changed(); } else if (R.o.quiet) R.o.quiet(why === "rate_limited" ? "The voice needs a break. The captions go on without it." : why === "busy" ? "The microphone is in use, so the captions go on alone." : why === "no_gesture" ? "" : "The voice did not come through. The captions go on without it.");
  const held = R.held; if (!R.gone) t.stop().catch(() => {}); R.gone = true; R.call = -1; if (held) R.mute = true; else captions(R);
}
function setUp(v) {
  t = v; kind = "claude"; if (t.setRate) t.setRate(rate);
  t.onLine(({ id }) => { const [c, n] = String(id || "").split("."), R = cur; if (!R || R.how !== "claude" || +c !== R.call) return; clearTimeout(R.guard); R.heard = true; R.i = +n; show(R); });
  t.onState(({ state, reason }) => { if (state === "idle" && reason === "not_granted" && kind === "claude") { kind = ""; changed(); } });
  if (t.onSound) t.onSound(s => { const was = sounds(); drawn = !!s.drawn; on = !!s.on; changed(); if (drawn && cur && !cur.held && was !== sounds()) again(cur); }); if (where) slot(where); changed();
}
// a free place near the top of the page, for the sound button that claude.ai draws itself on some devices
function slot(el) { where = el; const can = t && t.soundButton; if (el) el.hidden = !can; if (can) t.soundButton(el, { tone: "dark" }).then(d => { if (where !== el) return; drawn = !!d && !!el; if (el) el.hidden = !drawn; changed(); }, () => { if (el) el.hidden = true; }); }

/* ---------- the computer's own voice ---------- */
const ODD = /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Deranged|Eddy|Flo|Fred|Good News|Grandma|Grandpa|Hysterical|Jester|Junior|Kathy|Organ|Pipe Organ|Princess|Ralph|Reed|Rocko|Sandy|Shelley|Superstar|Trinoids|Whisper|Wobble|Zarvox)\b/, GOOD = /^(Ava|Zoe|Evan|Nathan|Joelle|Noelle|Allison|Samantha|Susan|Tom|Alex|Daniel|Serena|Kate|Jamie|Karen|Moira|Tessa|Google US|Google UK|Microsoft (Aria|Jenny|Guy|Zira|Mark))/;
function pick() {
  if (window.claude || !S || !window.SpeechSynthesisUtterance || silent) return; const rank = v => (/premium/i.test(v.name) ? 40 : /enhanced|natural/i.test(v.name) ? 30 : 0) + (GOOD.test(v.name) ? 20 : 0) + (v.localService ? 4 : 0) + (/US$/i.test(v.lang) ? 2 : /GB$/i.test(v.lang) ? 1 : 0) - (ODD.test(v.name) ? 90 : 0);
  // a Mac loads its list anew when it speaks for the first time, and for a moment the list is empty: the voice stays
  const best = S.getVoices().filter(v => /^en([-_]|$)/i.test(v.lang)).sort((a, b) => rank(b) - rank(a))[0]; if (!best && local) return; local = best || null; const k = local ? "browser" : ""; if (k !== kind) { kind = k; changed(); }
}
let spoke = false;
function browserSays(R) {
  if (cur !== R || R.held) return; R.how = "browser"; const u = R.u = new window.SpeechSynthesisUtterance(R.lines[R.i]), mine = () => cur === R && R.u === u; u.voice = local; u.lang = local.lang; u.rate = rate;
  // some computers list voices and then stay silent. The first words may take a while, because the computer has to load the voice
  const gone = () => { clearTimeout(R.guard); if (!mine()) return; R.u = null; S.cancel(); if (!R.heard) { silent = true; kind = ""; changed(); } if (R.o.quiet && R.heard) R.o.quiet("The voice did not come through. The captions go on without it."); captions(R); };
  R.guard = setTimeout(gone, spoke ? 4000 : 8000); u.onstart = u.onboundary = () => { clearTimeout(R.guard); R.heard = spoke = true; }; u.onerror = gone;
  u.onend = () => { clearTimeout(R.guard); if (!mine()) return; R.u = null; if (++R.i >= R.lines.length) return finish(R); show(R); if (cur === R) R.timer = setTimeout(() => browserSays(R), 320); }; S.speak(u);
}

/* ---------- what the page can do ---------- */
function pause() { const R = cur; if (!R || R.held) return; R.held = true; clearTimeout(R.guard); if (R.how === "text") rest(R); else { clearTimeout(R.timer); if (R.how === "browser") { R.u = null; S.cancel(); } else if (!R.gone) t.pause().catch(() => {}); } }
function resume() { const R = cur; if (!R || !R.held) return; R.held = false; if (R.how === "text") return run(R); if (R.mute) { R.mute = false; return captions(R); } if (R.how === "claude" && !R.gone && sounds()) { if (!R.heard) guard(R); return void t.resume().catch(() => { if (cur === R) again(R); }); } again(R); }
function toggle() { if (drawn) return; want = !want; keep(); changed(); const R = cur; if (R && !R.held) again(R); else if (R) { drop(); cur = R; R.how = ""; R.mute = false; } }
function setRate(r) { rate = r; keep(); if (t && t.setRate) t.setRate(r); const R = cur; if (R && R.how === "text" && !R.held) { rest(R); run(R); } changed(); }

const ready = (async () => { if (!window.claude) { if (S) { pick(); if (S.addEventListener) S.addEventListener("voiceschanged", pick); else S.onvoiceschanged = pick; } return; } try { const v = await window.claude.use("tts"); if (v) setUp(v); } catch (e) {} })();
window.addEventListener("pagehide", () => drop());
document.addEventListener("visibilitychange", () => { const R = cur; if (document.hidden && R && !R.held) { pause(); R.o.halt(); } });
window.Voice = { RATES, read, pause, resume, toggle, setRate, slot, ready, stop: () => drop(), watch(f) { tell.add(f); return () => tell.delete(f); }, get kind() { return kind; }, get rate() { return rate; }, get sounds() { return sounds(); }, get button() { return !!kind && !drawn; }, get drawn() { return drawn; } };
})();
