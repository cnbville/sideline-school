// What the computer coach does on real fourth downs, next to what the real coaches did. Reads only.
const dir = __dirname + "/../../site/js/", P = require(dir + "plays.js"), M = require(dir + "model.js"), G = require(dir + "game.js"), L = require(__dirname + "/../../nfl-data/fourth.json");
const T = {}, add = (k, real, us) => { const t = T[k] = T[k] || { n: 0, go: 0, goU: 0, fg: 0, fgU: 0 }; t.n++; t.go += real === "go"; t.goU += us === "go"; t.fg += real === "fg"; t.fgU += us === "fg"; };
const t0 = Date.now(), r = G.rng(3);
for (const x of L) {
  const q = 4 - Math.min(3, Math.floor((x.gs - .5) / 900)), clock = Math.max(1, x.gs - (4 - q) * 900), s = G.create({ q, clock, qlen: 900, score: [Math.max(0, x.diff), Math.max(0, -x.diff)], poss: 0, yl: x.yl, down: 4, dist: x.dist, to: [3, 3] });
  const o = G.computerOffense(s, "balanced", r), us = o.kick === "fg" ? "fg" : o.kick === "punt" ? "punt" : "go", real = x.go ? "go" : x.fg ? "fg" : "punt";
  add("all", real, us); add((x.gs > 600 ? "early " : "last 10 min ") + (x.dist <= 1 ? "4&1" : x.dist <= 3 ? "4&2-3" : x.dist <= 6 ? "4&4-6" : "4&7+"), real, us); add((x.gs > 600 ? "early " : "last 10 min ") + (x.yl <= 35 ? "@1-35" : x.yl <= 55 ? "@36-55" : "@56+"), real, us);
}
for (const k of Object.keys(T).sort()) { const t = T[k], f = v => Math.round(v / t.n * 100) + "%"; console.log(k.padEnd(20), "n" + t.n, "go: computer", f(t.goU), "real", f(t.go), " field goal: computer", f(t.fgU), "real", f(t.fg)); }
console.log(Date.now() - t0, "ms");
