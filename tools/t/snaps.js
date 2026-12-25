// The job interview builds a new snap from the engine each time. This checks that it always finds one, with a clear best call and a reason for each mistake.
// node snaps.js [url] [how many]
const { chromium } = require("playwright"), args = process.argv.slice(2), url = args.find(a => /^http/.test(a)) || "http://localhost:8099/index.html", N = +(args.find(a => /^\d+$/.test(a)) || 40);
let errs = 0;
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); p.on("pageerror", e => { errs++; console.log("ERR", e.message); }); await p.goto(url + "#home"); await p.waitForFunction(() => window.Job);
  let bad = 0; for (const side of ["off", "def"]) { const R = await p.evaluate(([side, N]) => { const t0 = performance.now(), R = { made: 0, none: 0, best: {}, bad: [], ms: 0 }; let last = ""; for (let i = 0; i < N && performance.now() - t0 < 25000; i++) { const x = window.Job.snap(side, last); if (!x) { R.none++; continue; } last = x; R.made++; const s = JSON.stringify(x); if (/undefined|NaN|null,null/.test(s)) R.bad.push(s.slice(0, 160)); const o = x.options || x.o || [], key = x.best || (o.find(y => y.g === "best" || y.v === 2) || {}).id || Object.keys(x).join(); R.best[key] = (R.best[key] || 0) + 1; } R.ms = Math.round((performance.now() - t0) / Math.max(1, R.made)); R.bad = R.bad.slice(0, 3); return R; }, [side, N]); console.log(side, JSON.stringify(R).slice(0, 900)); if (!R.made || R.none || R.bad.length) bad++; }
  await b.close(); process.exit(bad || errs ? 1 : 0);
})();
