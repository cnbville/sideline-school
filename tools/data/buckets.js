// Compares the engine with real results by down, distance and field position. Reads only, changes nothing.
// node buckets.js [part/parts]     Real numbers come from nfl-data/bk.json (see tools/data/buckets.py)
const dir = __dirname + "/../../site/js/", P = require(dir + "plays.js"), M = require(dir + "model.js"), G = require(dir + "game.js"), B = require(__dirname + "/../../nfl-data/bk.json");
const part = process.argv[2] ? process.argv[2].split("/").map(Number) : [1, 1], t0 = Date.now(), LO = M.LO;
const Z = ["1-5", "6-10", "11-20", "21-50", "51+"], T = ["1-2", "3-5", "6-8", "9-10", "11+"], rows = [];
B.forEach((b, i) => {
  if (i % part[1] !== part[0] - 1) return;
  const a = { c: 0, y: 0, td: 0, w: 0, wp: 0, cp: 0, yp: 0, wr: 0, cr: 0, yr: 0 };
  for (const s0 of b.s) {
    const s = { ...s0, t1: 3, t2: 3, r2: 0 }, O = G.offenseMix(s, "balanced");
    for (const id in O) {
      if (O[id] < .006) continue; const D = G.defenseMix(s, "balanced", P.play(id).form);
      for (const d in D) {
        if (D[d] < .025) continue; const o = M.outcome(id, d, s, {}), q = O[id] * D[d]; let cc = 0, yy = 0, tt = 0;
        for (let k = 0; k < o.g.length; k++) { const yd = k + LO; if (yd >= s.dist) cc += o.g[k]; yy += o.g[k] * Math.min(yd, s.yl); if (yd >= s.yl) tt += o.g[k]; }
        a.w += q; a.c += q * cc; a.y += q * yy; a.td += q * tt; const r = P.isPass(id) ? "p" : "r"; a["w" + r] += q; a["c" + r] += q * cc; a["y" + r] += q * yy;
      }
    }
  }
  const f = x => (x * 100).toFixed(0), g = x => x.toFixed(1);
  rows.push([`${b.d}&${T[b.t]} @${Z[b.z]}`.padEnd(15), "n" + String(b.n).padEnd(6), `conv ${f(a.c / a.w)}/${f(b.conv)}`, `y ${g(a.y / a.w)}/${g(b.y)}`, `td ${f(a.td / a.w)}/${f(b.td)}`, `pass ${f(a.wp / a.w)}/${f(b.ps)}`, `cp ${f(a.cp / a.wp)}/${f(b.cp)}`, `cr ${f(a.cr / a.wr)}/${f(b.cr)}`, `yp ${g(a.yp / a.wp)}/${g(b.yp)}`, `yr ${g(a.yr / a.wr)}/${g(b.yr)}`].join(" | "));
});
console.log(rows.join("\n")); console.error(Date.now() - t0, "ms");
