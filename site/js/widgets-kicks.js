/* Tools for the course on special teams: how far and how high a punt should go, and how low a field goal may fly. */
(function () {
"use strict";
const { $, $$, md, plural } = window.UI, U = window.Units, def = window.Widgets.def, { chips, onChips, sliders, big, tiles, field } = window.Widgets.kit;

/* ---------- the punt lab ---------- */
const LOS = 30, RUN = 7.7, CHASE = 8.3; // yards a second for the returner and for a gunner, as in units.js
// where everybody is when the ball comes down: the room between the returner and the first man who can hit him
function atCatch(vs, d, h) {
  const s = { unit: "punt", vs, ret: "mid", at: d, hang: h, gain: 8 }, T = U.tracks(U.build(s), s), base = Math.round(T.ev.land / T.dt) * (T.n + 1) * 2, P = i => [T.F[base + i * 2], T.F[base + i * 2 + 1]], R = P(T.all.findIndex(q => q.ret));
  return T.all.map((q, i) => ({ q, p: P(i) })).filter(x => !x.q.d).map(x => ({ p: x.p, R, room: Math.hypot(x.p[0] - R[0], x.p[1] - R[1]) })).sort((a, b) => a.room - b.room)[0];
}
def("punt-lab", "The race under the ball", "Distance, hang time and the men on your gunners", el => {
  let vs = "single", f = null, last = null; const TRY = [["mid", "An ordinary punt", 47, 4.4], ["high", "Short and high", 42, 4.8], ["flat", "Long and flat", 60, 3.9]];
  el.innerHTML = `<div class="w-duo"><div class="w-art"></div><div class="w-ctl">${chips("Try a punt", TRY.map(t => [t[0], t[1]]), "mid")}<div class="w-sl"></div>${chips("Men on each gunner", [["single", "One man on each gunner"], ["return", "Two men on each gunner"]], vs)}<div class="w-t"></div><p class="body" aria-live="polite"></p><div class="st-actions"><button type="button" class="st-btn glass small">Run it from the snap</button></div></div></div><p class="note">Computed from the running speeds in this drawing: a gunner ${CHASE} yards a second, the returner ${RUN}. The yellow line is the room he has when he catches the ball.</p>`;
  const art = $(".w-art", el), box = $$(".st-chips", el);
  // the moment of the catch, with a line from the first man to the returner
  const still = a => { const s = { unit: "punt", vs, ret: "mid", at: last.v.d, hang: last.v.h, gain: 8, los: LOS, view: { y1: 70 }, hide: ["routes"], ...(a.room > 4 ? { lines: [[[a.p, a.R], "room"]] } : {}) }; f = field(art, s); f.seek(f.T.ev.land); };
  const show = v => {
    const a = atCatch(vs, v.d, v.h), room = a.room, gets = room <= 4 ? 0 : Math.round(room * RUN / (RUN + CHASE)); last = { v: { ...v }, gets, room }; still(a);
    $(".w-t", el).innerHTML = tiles(big(Math.round(room), "Yards of room at the catch"), big(gets ? "+" + gets : "0", "Yards before the first hit"), big(v.d - gets, "Net, if that hit is the tackle"));
    const more = v.h <= 4.8 ? Math.round(room - atCatch(vs, v.d, v.h + .4).room) : 0;
    $("p.body", el).innerHTML = md(room <= 4 ? "**Fair catch.** Somebody stands next to him when the ball comes down, so he waves his arm. No runback." : room <= 10 ? "**A short return.** He gets going, but the first man is there almost at once." : room <= 20 ? "**Room for a real return.** He can choose a side and his blockers have time to set up." : `**Outkicked.** The ball was faster than your men, and he has ${Math.round(room)} yards of open grass in front of him.`) + (more > 1 && room > 4 ? ` The same punt with 0.4 seconds more in the air: ${plural(more, "yard")} less room.` : "");
  };
  const s = sliders($(".w-sl", el), [{ k: "d", label: "The punt flies", min: 35, max: 65, v: 47, fmt: x => x + " yards" }, { k: "h", label: "Hang time", min: 3.4, max: 5.2, step: .1, v: 4.4, fmt: x => x.toFixed(1) + " seconds" }], v => { $$("button", box[0]).forEach(b => b.setAttribute("aria-pressed", "false")); show(v); });
  onChips(box[0], k => { const t = TRY.find(x => x[0] === k); s.set("d", t[2]); s.set("h", t[3]); show(s.v); }); onChips(box[1], k => { vs = k; show(s.v); });
  $(".st-actions button", el).onclick = () => { const { v, gets } = last; f = field(art, { unit: "punt", vs, ret: gets ? "mid" : "fair", at: v.d, hang: v.h, gain: Math.max(3, gets), los: LOS, view: { y1: 70 } }, { speed: 1 }); f.play(); };
  show(s.v);
});

/* ---------- how high is the ball at the line? ---------- */
// a ball that leaves the foot at 65 miles an hour. Drag from a lab study of footballs flying end over end: 0.007 kg per metre, for a ball of 0.415 kg. Returns [yards, feet, seconds] every 5 milliseconds
function flight(deg, far) {
  const k = .007 / .415, dt = .005, YD = .9144, FT = .3048; let vx = 29.06 * Math.cos(deg * Math.PI / 180), vy = 29.06 * Math.sin(deg * Math.PI / 180), x = 0, y = 0, t = 0; const out = [[0, 0, 0]];
  while (x < far * YD && t < 2) { const v = Math.hypot(vx, vy); vx -= k * v * vx * dt; vy -= (9.81 + k * v * vy) * dt; x += vx * dt; y += vy * dt; t += dt; out.push([x / YD, y / FT, t]); }
  return out;
}
// height and time of the ball after x yards
const over = (path, x) => { const i = path.findIndex(p => p[0] >= x), a = path[Math.max(0, i - 1)], b = path[i], k = (x - a[0]) / (b[0] - a[0] || 1); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
const HANDS = 10, LINE = 7.5;
def("kick-height", "Over the hands or into them?", "The angle of the kick and the push in the middle", el => {
  el.innerHTML = '<div class="w-art"></div><div class="w-sl two"></div><div class="w-t"></div><p class="body" aria-live="polite"></p><p class="note">The school\'s own sum: the ball leaves the foot at 65 miles an hour and the air slows it down. A tall man with his arms up reaches about 10 feet. The holder kneels seven and a half yards behind the line.</p>';
  const X = x => 74 + x * 24, Y = ft => 196 - ft * 8;
  const man = (x, cls, up, tall) => { const h = tall || 6.2, px = X(x); return `<g class="${cls}"><rect x="${px - 8}" y="${Y(h - 1.1)}" width="16" height="${(h - 1.1) * 8}" rx="6"/><circle cx="${px}" cy="${Y(h - .4)}" r="6"/>${up ? `<path d="M${px - 7} ${Y(h - 1.7)}L${px - 9} ${Y(up)}M${px + 7} ${Y(h - 1.7)}L${px + 9} ${Y(up)}"/>` : ""}</g>`; };
  const draw = v => {
    const at = LINE - v.p, path = flight(v.a, 11.6), [h, t] = over(path, at), free = over(path, LINE)[0], gap = h - HANDS, hit = gap < .4, seen = path.filter(p => p[1] <= 24 && (!hit || p[0] <= at)), end = hit ? [at, h] : seen[seen.length - 1], ex = X(end[0]).toFixed(1), ey = Y(end[1]).toFixed(1);
    $(".w-art", el).innerHTML = `<svg class="kheight" viewBox="0 0 360 212" role="img" aria-label="Seen from the side: the ball passes ${h.toFixed(1)} feet high, his hands are 10 feet high"><rect class="g" x="0" y="196" width="360" height="16"/><path class="l" d="M${X(LINE)} 24V196"/><text x="${X(LINE)}" y="16">Line of scrimmage</text><path class="r" d="M${X(at) - 30} ${Y(HANDS)}H${X(LINE) + 8}"/><text class="s" x="${X(LINE) + 13}" y="${Y(HANDS) + 4}">10 feet</text>${man(-1.7, "o", 0)}${man(.62, "o", 0, 4)}${man(at - .75, "o", 0, 5.4)}${man(at, "d", HANDS - .3)}${v.p > 0 ? `<path class="p" d="M${X(LINE) - 2} 204H${X(at) + 6}m5-4l-5 4l5 4"/>` : ""}<path class="b" d="M${seen.map(p => `${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join("L")}"/><ellipse class="bl" cx="${ex}" cy="${ey}" rx="6.5" ry="4.4" transform="rotate(-${v.a} ${ex} ${ey})"/></svg>`;
    $(".w-t", el).innerHTML = tiles(big(h.toFixed(1), "Feet: the ball where he stands"), big((gap < 0 ? "−" : "+") + Math.abs(gap).toFixed(1), "Feet above his hands"), big(t.toFixed(2), "Seconds after the kick"));
    const push = v.p === 1 ? "One yard" : v.p === .5 ? "Half a yard" : `${v.p} yards`, low = free - HANDS < .4;
    $("p.body", el).innerHTML = md(hit ? `**Blocked.** The ball meets a hand. ${low ? "This kick was too low even without any push." : `${push} of push did that. On the line itself the ball would already have been ${free.toFixed(0)} feet high.`}` : gap < 2.5 ? "**Just over.** A taller man or a little more push, and it is blocked." : "**Safe.** Nobody reaches that ball.") + ` The ball is there ${t.toFixed(1)} seconds after the kick, so his arms have to be up before it.`;
  };
  const s = sliders($(".w-sl", el), [{ k: "a", label: "The ball leaves at", min: 20, max: 50, v: 34, fmt: x => x + " degrees" }, { k: "p", label: "Pushed back in the middle", min: 0, max: 3, step: .5, v: 1.5, fmt: x => x === 1 ? "1 yard" : x + " yards" }], draw); draw(s.v);
});
window.Kicks = { atCatch, flight, over };
})();
