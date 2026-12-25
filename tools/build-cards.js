// Computes the tables of the printed cards with the engine and writes site/content/cards.js. `npm run build` runs it.
// node tools/build-cards.js [--check]     --check only compares and says whether the file is up to date
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), G = require(root + "/site/js/game.js"), DR = require(root + "/site/js/drives.js"), M = require(root + "/site/js/model.js");
const SPOTS = Array.from({ length: 19 }, (_, i) => 95 - i * 5); // yards to the end zone: own 5 to their 5
// G go, K kick, P punt; a small letter when the second best costs less than the limit. Deep in your own half the model knows less, so the limit is wider there
const chart = (o, near, mid, far) => Array.from({ length: 10 }, (_, d) => SPOTS.map(yl => { if (d + 1 > yl) return "."; const r = G.fourth(yl, d + 1, o), L = [["G", r.go], ["K", r.fg], ["P", r.punt]].filter(x => x[1] != null).sort((a, b) => b[1] - a[1]); return L.length > 1 && L[0][1] - L[1][1] < (yl >= 75 ? far : yl >= 60 ? mid : near) ? L[0][0].toLowerCase() : L[0][0]; }).join(""));
const MIN = [30, 20, 15, 10, 5, 2], LEAD = Array.from({ length: 33 }, (_, i) => i - 16);
const kneel = (down, to, run) => { let best = 0; for (let t = 5; t <= 240; t += 1) { const s = G.create({ q: 4, clock: t, score: [20, 17], down, dist: 10, yl: 60, to: [3, to] }); s.run = !!run; if (G.canKneel(s)) best = t; } return best; };
const out = {
  spots: SPOTS, fourth: chart({ q: 1, clock: 600, score: [0, 0] }, .3, .4, .6), behind: chart({ q: 4, clock: 300, score: [20, 24] }, .012, .02, .035),
  min: MIN, tries: LEAD.map(d => [d, MIN.map(m => { const r = DR.tries(d, m * 60), g = r.two - r.kick; return Math.abs(g) < .004 ? "=" : g > 0 ? "2" : "1"; }).join("")]),
  kneel: [1, 2, 3].map(d => [0, 1].map(run => [3, 2, 1, 0].map(to => kneel(d, to, run)))),
  back: [300, 240, 210, 180, 150, 120, 90].map(t => [t, [0, 1, 2, 3].map(n => G.threeRuns(t, n).t)]),
  fg: [20, 25, 30, 35, 40, 45, 50, 55, 60].map(d => [d, Math.round(M.fgProb(d - 17 < 1 ? 1 : d - 17) * 100)])
};
const text = `/* Tables of the printed cards. Made by tools/build-cards.js from the engine; do not edit by hand. */\n(window.School = window.School || {}).cards = ${JSON.stringify(out)};\n`, file = root + "/site/content/cards.js";
if (process.argv.includes("--check")) { const same = fs.existsSync(file) && fs.readFileSync(file, "utf8") === text; console.log(same ? "cards are up to date" : "cards are OLD: run node tools/build-cards.js"); process.exit(same ? 0 : 1); }
fs.writeFileSync(file, text); console.log("cards.js", text.length, "bytes");
