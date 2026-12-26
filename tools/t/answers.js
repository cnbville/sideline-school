/* Somebody answers question after question: does the next one come onto the screen with all its answers, or do they have to scroll for it every time?
   Every drill, the decisions of 3 courses, today's five, 2 exams, the starting point, the checks of 6 lessons, the interview and a season's report, on a small phone
   and in the smallest window of the Mac app. A question that fits has to be there as a whole. One that is too tall begins close to the bar at the top. After an answer
   the button "Next" is there. And the answers are a group that a screen reader can name: every id it points to exists.
   node tools/t/answers.js [url] [390x664,984x614] [--seed=2: other questions]     Needs a server that serves site/. The idea and the measure come from the blackjack school */
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), args = process.argv.slice(2), url = args.find(a => /^http/.test(a)) || "http://localhost:8099/index.html", sizes = (args.find(a => /^\d+x/.test(a)) || "390x664,984x614").split(",");
const seed = +(args.find(a => a.startsWith("--seed=")) || "--seed=1").slice(7), student = JSON.parse(fs.readFileSync(path.join(__dirname, "../state.json"), "utf8")), N = 4;
// runs in the page. cut: how much of the answers is below the edge, over: how much of the question is behind the bar at the top
const look = where => {
  const one = document.querySelector(`${where} [data-i]:not(:disabled)`), box = one && one.closest("section"); if (!box) return null;
  const at = e => e.getBoundingClientRect(), phone = document.querySelector(".phonebar"), low = phone && phone.offsetHeight ? at(phone).top : innerHeight, high = at(document.querySelector(".bar")).bottom;
  const top = Math.min(...[...box.querySelectorAll(".art, .q, .score, .spot-top")].filter(e => at(e).height).map(e => at(e).top)), end = Math.max(...[...box.querySelectorAll("[data-i]")].map(e => at(e).bottom));
  const g = one.closest("[aria-labelledby]"), lost = g ? g.getAttribute("aria-labelledby").split(" ").filter(x => !document.getElementById(x)).join(" ") : "no name";
  return { lost, text: box.querySelector(".q").textContent.trim().slice(0, 60), cut: Math.round(end - low), over: Math.round(high - top), tall: Math.round(end - top), room: Math.round(low - high) };
};
const button = where => { const n = document.querySelector(`${where} [data-next]`); if (!n) return 0; const phone = document.querySelector(".phonebar"), r = n.getBoundingClientRect(); return Math.round(Math.max(r.bottom - (phone && phone.offsetHeight ? phone.getBoundingClientRect().top : innerHeight), document.querySelector(".bar").getBoundingClientRect().bottom - r.top)); };
(async () => {
  const b = await chromium.launch(), t = await (await b.newContext()).newPage(); await t.goto(url); await t.waitForSelector("#view h1");
  const PAGES = await t.evaluate(() => { const C = window.School.courses, L = C.flatMap(c => c.lessons); return [...window.Drills.LIST.map(d => "drill-" + d.id), ...["offense", "reading", "gameday"].map(c => "decisions-" + c), "daily", "placement", "exam-zero", "exam-defcoach", "interview", "season", ...[2, 14, 27, 41, 58, 73].map(i => "lesson-" + L[i % L.length].id)]; }); await t.close();
  const jobs = sizes.flatMap(z => PAGES.map(p => [z, p])), bad = [], quiet = []; let n = 0, tall = 0;
  await Promise.all([1, 2, 3, 4].map(async () => { while (jobs.length) {
    const [z, page] = jobs.shift(), [width, height] = z.split("x").map(Number), where = page.startsWith("lesson-") ? "#check" : { interview: "#iv-q", season: "#sea-q" }[page] || "#drill", c = await b.newContext({ viewport: { width, height }, reducedMotion: "reduce", hasTouch: width < 900 }), p = await c.newPage(); p.setDefaultTimeout(5000);
    await c.addInitScript(([s, y]) => { for (const k in s) if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(s[k])); Math.random = () => (y = (y * 1664525 + 1013904223) >>> 0) / 4294967296; }, [student, seed * 7919 + PAGES.indexOf(page)]);
    await p.goto(`${url}#home`); await p.waitForSelector("#view h1"); await p.evaluate(x => { document.querySelectorAll(".st-moment.fixed button").forEach(b => b.click()); location.hash = x; }, page); await p.waitForTimeout(300);
    // the first question of a page that was just opened does not count: there the title is in view
    const press = async sel => { const e = p.locator(sel); if (!await e.count()) return false; await e.first().click(); await p.waitForTimeout(380); return true; }; let fresh = await press("#go-exam, #go-place, #start-check, .iv-door [data-side]"), k = 0; if (page === "season") for (const x of ["[data-leave]", "#sea-again", '[data-side="both"]', "#sea-begin"]) await press(x);
    for (let i = 0; i < N + 2 && k < N; i++) {
      const r = await p.evaluate(look, where); if (!r) break;
      if (r.lost) bad.push(`${z} ${page}: the answers are named by "${r.lost}", which is not there`);
      if (fresh) { n++; k++; const fits = r.tall <= r.room - 12; if (!fits) tall++;
        const what = r.over > 3 ? `${r.over} px of it are behind the bar at the top` : fits && r.cut > 0 ? `${r.cut} px of its answers are below the edge` : !fits && r.over < -100 ? `it begins ${-r.over} px below the bar` : ""; if (what) bad.push(`${z} ${page}: "${r.text}" ${fits ? "fits" : "is too tall"} (${r.tall} of ${r.room} px), but ${what}`); }
      await press(`${where} [data-i]:not(:disabled)`); const low = await p.evaluate(button, where); if (low > 0) bad.push(`${z} ${page}: after the answer ${low} px of the button "Next" are not on the screen`); if (!await press(`${where} [data-next]`)) break; fresh = true;
    }
    if (!k) quiet.push(page); await c.close(); } }));
  await b.close(); bad.forEach(x => console.log("BAD ", x)); if (quiet.length) console.log("nothing to answer on", quiet.join(", ")); console.log(`${n} new questions, ${tall} too tall for the screen: ${bad.length ? bad.length + " problems" : "all good"}`); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log("BAD ", e.message.slice(0, 400)); process.exit(1); });
