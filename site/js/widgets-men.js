/* Every man has a job: tap one of the 22 in a drawn play and read what he does. The words come from everyman.js.
   Men.attach(run, spec, box, o) adds it to any mounted picture (the playbook uses it); the tool "one-job" adds lists for the play, the defense and the man. */
(function () {
"use strict";
const { $, $$, esc } = window.UI, F = window.Field, PL = window.Plays, E = window.Everyman, def = window.Widgets.def;

const card = r => `<div class="man-head">${r.tag ? `<span class="man-tag">${esc(r.tag)}</span>` : ""}<div><small>${esc(r.who)}</small><b>${esc(r.job)}</b></div></div><p>${esc(r.text)}</p><dl class="man-more">${r.see ? `<div><dt>Looks at</dt><dd>${esc(r.see.charAt(0).toUpperCase() + r.see.slice(1))}</dd></div>` : ""}${r.run ? `<div><dt>If it is a run</dt><dd>${esc(r.run)}</dd></div>` : ""}${r.pass ? `<div><dt>If it were a pass</dt><dd>${esc(r.pass)}</dd></div>` : ""}</dl>`;
// picks a man by a tap near him, so that small pictures work with a finger. A tap elsewhere still runs the play
function attach(run, spec, box, o) {
  o = o || {}; const b = run.build, all = [...b.off, ...b.def], men = $$(".pl", run.pic); let on = -1;
  const pick = i => { on = i; men.forEach((g, k) => g.classList.toggle("mk", k === i)); run.pic.classList.toggle("one", i >= 0); if (i < 0) { box.innerHTML = o.hint ? `<p class="note">${o.hint}</p>` : ""; return; } box.innerHTML = card(E.of(b, i, spec)); if (o.onPick) o.onPick(i); };
  run.pic.addEventListener("click", e => { let k = -1, d = Math.max(22, run.pic.getBoundingClientRect().width / 36); men.forEach((g, i) => { const r = g.getBoundingClientRect(), x = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2); if (x < d) { d = x; k = i; } }); if (k < 0) return; e.stopImmediatePropagation(); pick(k); }, true);
  men.forEach(g => { g.style.cursor = "pointer"; }); return { pick, all, get on() { return on; } };
}
const TITLE = q => `${E.NAME[q.id].charAt(0).toUpperCase() + E.NAME[q.id].slice(1)}${q.id === "DE" || q.id === "CB" ? q.x < 0 ? ", left" : ", right" : ""}`;
const keyOf = q => (q.d ? "d:" : "o:") + q.id + (q.id === "DE" || q.id === "CB" ? q.x < 0 ? "L" : "R" : "");
const GROUPS = [["Runs", p => p.type && PL.RUN[p.id]], ["Quick passes", p => p.type === "quick"], ["Passes down the field", p => ["drop", "deep"].includes(p.type)], ["Fakes, options and screens", p => ["pa", "rpo", "screen"].includes(p.type) && !PL.RUN[p.id]]];
const PLAYS = [...Object.entries(PL.RUN), ...Object.entries(PL.PASS)].map(([id, p]) => ({ id, ...p }));
let uid = 0;
def("one-job", "Every man has a job", "Tap one of the 22", (el, p) => {
  const plays = p.plays ? PLAYS.filter(x => p.plays.includes(x.id)) : PLAYS, calls = p.calls || Object.keys(PL.DEF).filter(k => k !== "goal"), id = "man" + ++uid; let play = p.play || plays[0].id, call = p.call || calls[0], man = p.man || "o:QB", A = null, run = null;
  const opt = (v, t, on) => `<option value="${v}" ${on ? "selected" : ""}>${esc(t)}</option>`, group = (n, list) => list.length ? `<optgroup label="${n}">${list.map(x => opt(x.id, x.name, x.id === play)).join("")}</optgroup>` : "";
  el.innerHTML = `<div class="man-pick"><label for="${id}p"><span>Play</span><select id="${id}p">${GROUPS.map(([n, f]) => group(n, plays.filter(f))).join("")}</select></label><label for="${id}d"><span>Defense</span><select id="${id}d">${calls.map(k => opt(k, PL.DEF[k].name, k === call)).join("")}</select></label><label for="${id}m"><span>Man</span><select id="${id}m"></select></label></div><div class="w-duo man-duo"><div class="w-art tapfield"></div><div class="man-card" aria-live="polite"></div></div>`;
  const sel = k => $("#" + id + k, el), art = $(".w-art", el), box = $(".man-card", el);
  const draw = move => {
    const P = PL.play(play), goal = P.form === "goal", c = goal ? "goal" : call, spec = { play, call: c, los: goal ? 97 : 42, view: "wide" }; sel("d").disabled = goal; if (run) run.stop(); run = F.mount(art, spec, {});
    A = attach(run, spec, box, { onPick: i => { man = keyOf(A ? A.all[i] : [...run.build.off, ...run.build.def][i]); sel("m").value = man; } });
    const side = d => A.all.filter(q => !!q.d === d), seen = new Set(), item = q => { const k = keyOf(q); if (seen.has(k)) return ""; seen.add(k); return opt(k, TITLE(q), k === man); }; sel("m").innerHTML = `<optgroup label="Offense">${side(false).map(item).join("")}</optgroup><optgroup label="Defense">${side(true).map(item).join("")}</optgroup>`;
    let i = A.all.findIndex(q => keyOf(q) === man); if (i < 0) i = A.all.findIndex(q => man[0] === (q.d ? "d" : "o") && !q.ol && q.id !== "QB"); A.pick(i); if (move) run.play();
  };
  sel("p").onchange = e => { play = e.target.value; draw(true); }; sel("d").onchange = e => { call = e.target.value; draw(true); }; sel("m").onchange = e => { const i = A.all.findIndex(q => keyOf(q) === e.target.value); if (i >= 0) A.pick(i); }; draw();
});
window.Men = { attach, card };
})();
