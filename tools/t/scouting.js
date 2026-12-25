// The scouting report of a season: every question has three different answers and one that is right, and what the report says about a team is what its table shows.
// node tools/t/scouting.js [seasons] [seed]     without a page
const path = require("path"), E = require(path.join(__dirname, "../../site/js/league.js")), many = +process.argv[2] || 20, from = +process.argv[3] || 1; let bad = 0, n = 0;
const say = (...a) => { if (bad++ < 20) console.log("BAD", ...a); };
for (let seed = from; seed < from + many; seed++) {
  // every second season is a later one, with new coaches on two teams
  let S = E.create({ role: "both", len: "q4", seed, no: 1 }); if (seed % 2) S = E.create({ role: "both", len: "q4", seed: seed + 9000, no: 2, teams: S.teams });
  S.order.forEach((id, w) => {
    S.w = w; const f = E.film(S, id), T = S.teams[id], at = `season ${seed}, week ${w + 1}, ${id}`;
    ["off", "def"].forEach(role => E.questions({ ...S, role }, id).forEach(q => {
      n++; if (q.options.length !== 3 || new Set(q.options).size !== 3) say(at, q.kind, "answers:", q.options.join(" | ")); if (!q.options[q.answer]) say(at, q.kind, "no right answer"); if (!q.why || /undefined|NaN|null/.test(q.q + q.why + q.options)) say(at, q.kind, "text:", q.q, q.why); if (q.kind !== "tell") return;
      const d = q.side === "o", rows = d ? f.def : f.off, row = rows.find(x => x.k === E.rowOf(E.tellOf(d ? T.def : T.off))), c = row.gap.c, got = d ? row[c] : c === "pass" ? row.pass : row.top[0][1];
      if (q.options[q.answer] !== row.name) say(at, "the habit is", row.name, "but the answer", q.options[q.answer]); rows.forEach(x => { if (x !== row && x.gap.v > row.gap.v - (q.options.includes(x.name) ? .07 : 0)) say(at, `${x.name} stands out as much as the habit on ${row.name}`); });
      if (!q.why.includes(`${E.pct(got)} of ${row.n} snaps`) || !q.why.includes("No other line")) say(at, "the reason does not fit the table:", q.why);
    }));
  });
}
console.log(`${n} questions of ${many} seasons: ${bad ? bad + " problems" : "good"}`); process.exit(bad ? 1 : 0);
