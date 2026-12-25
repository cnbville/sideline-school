/* Who is who: tap a player in a picture and read who he is. Under the pictures of the first courses a list names everybody in them.
   The questions of a lesson, films and tools with a tap of their own leave it out. */
(function () {
"use strict";
const { $$, esc, meaning } = window.UI;
const RUNS = "Runs down the field and catches passes.", LINE = "One of the five big men who protect the quarterback and make room for a runner. He may not catch a forward pass.", BACK = "Starts a few yards behind the line. He stops runs and covers short passes.";
// name and job, in words that lesson 1 has explained
const OFF = {
  QB: ["Quarterback", "Gets the ball at the start of the play. He throws it, hands it to a runner or keeps it."], RB: ["Running back", "Carries the ball on most runs. On passes he blocks or catches a short one."], FB: ["Fullback", "An extra blocker who runs in front of the man with the ball."],
  X: ["Wide receiver", `${RUNS} Coaches call this one X.`], Z: ["Wide receiver", `${RUNS} Coaches call this one Z.`], H: ["Slot receiver", `${RUNS} He starts closer to the middle than the other receivers. Coaches call him H.`], Y: ["Tight end", "Half blocker, half receiver. Coaches call him Y."], U: ["Second tight end", "Half blocker, half receiver, like the first one."],
  C: ["Center", "Starts the play: he passes the ball back between his legs. Then he blocks."], LG: ["Left guard", LINE], RG: ["Right guard", LINE], LT: ["Left tackle", LINE], RT: ["Right tackle", LINE]
};
const DEF = {
  DE: ["Defensive end", "Starts at the edge of the line. He chases the quarterback and keeps runners from getting around the outside."], DT: ["Defensive tackle", "A big man in the middle. He stops runs and pushes the blockers back."], NT: ["Defensive tackle", "A big man in the middle. The one in front of the center is also called the nose tackle."],
  W: ["Linebacker", `${BACK} Coaches call this one Will.`], M: ["Linebacker", `${BACK} The one in the middle is called Mike.`], S: ["Linebacker", `${BACK} Coaches call this one Sam.`], LB: ["Linebacker", BACK],
  CB: ["Cornerback", "Covers a receiver near the sideline."], N: ["Nickel", "An extra cornerback. He covers the receiver who starts closer to the middle."], DB: ["Defensive back", "One more man who covers receivers."], FS: ["Free safety", "Starts deepest, so that nobody gets behind the defense."], SS: ["Strong safety", "The second safety. He often comes closer and helps against runs."]
};
// on a kick: the men with a name of their own, and what everybody else does
const KICK = { K: ["Kicker", "Kicks field goals, extra points and kickoffs."], P: ["Punter", "Kicks the ball away on fourth down."], LS: ["Long snapper", "Passes the ball far back between his legs, to the punter or the holder."], PP: ["Personal protector", "The last blocker in front of the punter."], H: ["Holder", "Catches the snap and puts the ball down for the kicker."], GL: ["Gunner", "Races down the field to stop the man who catches the punt."], LW: ["Wing", "The blocker at the end of the line."] };
const REST = {
  kickoff: [["Kicking team", "Runs down the field to tackle the man with the ball."], ["Receiving team", "Blocks for the man who catches the kick."]], onside: [["Kicking team", "Tries to win the ball back as soon as it has gone 10 yards."], ["Receiving team", "Only wants to catch the ball and fall on it."]],
  punt: [["Blocker", "Protects the punter, then runs down the field to tackle the returner."], ["Receiving team", "Rushes the punter or slows down the men who run at the returner."]], fg: [["Blocker", "Keeps everybody away from the kicker."], ["Rusher", "Tries to block the kick."]]
};
const RETURN = ["Returner", "Catches the kick and runs it back."];
const who = (id, d, unit) => !unit ? (d ? DEF : OFF)[id] : d ? id === "R" || id === "R2" ? RETURN : REST[unit][1] : KICK[{ GR: "GL", RW: "LW" }[id] || id] || REST[unit][0];
const of = g => { const [side, id] = g.dataset.id.split(":"); return who(id, side === "d", g.closest("svg").dataset.unit); };

// a tap on a player, or right beside him, in a picture that stands still. Everywhere else the tap goes on to the picture
const HERE = ".fieldspot, #g-stage, #sn-field, #post-pic, .fc-pic, .drill, .w-art:not(.tapfield)", NOT = "a, button, .fd.on";
document.addEventListener("click", e => {
  const pic = e.target.closest && e.target.closest("svg.fd"); if (!pic || !pic.closest(HERE) || pic.closest(NOT)) return; let near = null, d = Math.max(15, pic.getBoundingClientRect().width / 44);
  $$(".pl", pic).forEach(g => { const r = g.getBoundingClientRect(), x = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2); if (x < d) { d = x; near = g; } }); const w = near && of(near); if (!w) return;
  e.stopPropagation(); meaning(near, { term: w[0], def: w[1] });
}, true);

/* ---------- the list under a picture ---------- */
const GROUPS = [
  ["o", "QB", "Quarterback", "Gets the ball first. He throws it or hands it to a runner."], ["o", "RB", "Running back", "Carries the ball on most runs."], ["o", "FB", "Fullback", "An extra blocker in front of the runner."],
  ["o", "X H Z", "Wide receivers", "Run down the field and catch passes."], ["o", "Y U", "Tight end", "Half blocker, half receiver."], ["o", "LT LG C RG RT", "Offensive line", "Five big men who block. The square one starts the play."],
  ["d", "DE DT NT", "Defensive line", "Big men who fight the blockers and chase the quarterback."], ["d", "W M S LB", "Linebackers", "Stop runs and cover short passes."], ["d", "CB N DB", "Cornerbacks", "Cover the receivers."], ["d", "FS SS", "Safeties", "Start deepest, so that nobody gets behind them."]
];
const tag = (side, t, square) => `<i class="${side}${square ? " sq" : ""}">${esc(t)}</i>`, row = (tags, name, text) => `<li><span class="who-tags" aria-hidden="true">${tags}</span><span><b>${esc(name)}</b>${esc(text)}</span></li>`;
// everybody in these pictures, the men with the same job in one line
function list(pics) {
  const men = pics.flatMap(p => $$(".pl", p)).map(g => ({ side: g.dataset.id[0], id: g.dataset.id.slice(2), letter: g.textContent.trim(), w: of(g) })); if (!men.length) return null;
  const unit = pics[0].dataset.unit, rows = { o: [], d: [] }, tags = L => [...new Set(L.map(m => m.letter))].map(t => tag(L[0].side, t)).join("");
  if (unit) {
    const jobs = new Map(); men.forEach(m => { const k = m.side + m.w[0]; jobs.set(k, [...(jobs.get(k) || []), m]); });
    jobs.forEach(L => { const named = /[A-Z]/.test(L[0].letter); rows[L[0].side].push(row(named ? tags(L) : tag(L[0].side, ""), L[0].w[0], L[0].w[1])); });
  } else GROUPS.forEach(([side, ids, name, text]) => { const L = men.filter(m => m.side === side && ids.split(" ").includes(m.id)); if (L.length) rows[side].push(row(name === "Offensive line" ? tag("o", "") + tag("o", "", true) : tags(L), name, text)); });
  const el = document.createElement("details"), part = (side, h) => rows[side].length ? `<div><h3>${h}</h3><ul>${rows[side].join("")}</ul></div>` : ""; el.className = "who";
  el.innerHTML = `<summary>Who is who in this picture</summary><div class="who-in">${part("o", unit ? "Kicking team" : "Offense")}${part("d", unit ? "Receiving team" : "Defense")}</div>`; return el;
}
window.Who = { list, who };
})();
