// The go chart of the lesson on fourth downs, computed again: average offense, first three quarters, close score. Reads only.
const E = __dirname + "/../../site/js/", M = require(E + "model.js"), G = require(E + "game.js"), P = require(E + "plays.js");
function fourth(yl, d) {
  const s = G.create({ q: 2, clock: 500, score: [7, 7], down: 4, dist: d, yl, to: [3, 3] }), S = G.sit(s), dm = G.defenseMix(S, "balanced"), om = G.offenseMix(S, "balanced"), R = G.rankOff(s, dm), L = new Map(R.list.map(x => [x.id, x.v])); let v = 0, w = 0, cv = 0;
  for (const id in om) if (P.play(id) && L.has(id)) { v += om[id] * L.get(id); w += om[id]; cv += om[id] * G.odds(s, id, dm).conv; }
  const fg = M.fgDist(yl) <= 64 ? M.fgWorth(S, R.win) : -9, punt = yl >= 34 ? M.puntWorth(S, R.win) : -9, top = R.list.find(x => P.play(x.id)); return { diff: v / w - Math.max(fg, punt), conv: cv / w, best: top.v - Math.max(fg, punt), id: top.id, sneak: (L.get("sneak") || -9) - Math.max(fg, punt), kick: fg > punt ? "fg" : "punt" };
}
for (const [yl, name] of [[80, "Own 20"], [60, "Own 40"], [50, "Midfield"], [45, "Their 45"], [40, "Their 40"], [30, "Their 30"], [20, "Their 20"], [10, "Their 10"], [2, "Their 2"]]) {
  const row = []; for (let d = 1; d <= Math.min(12, yl); d++) { const r = fourth(yl, d); row.push(`${d}:${r.diff > .3 ? "GO" : r.diff > -.3 ? "close" : r.kick}${r.diff.toFixed(2)}${d === 1 ? `(sneak ${r.sneak.toFixed(2)}, conv ${r.conv.toFixed(2)})` : ""}`); } console.log(name.padEnd(9), row.join(" "));
}
