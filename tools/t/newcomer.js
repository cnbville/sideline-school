// What somebody on their first days gets explained: football words open their meaning wherever the school says something, with the lesson that teaches them, and
// today's five asks only about what they have learned. Somebody who knows the first lessons gets less.
// node tools/t/newcomer.js [url]     Needs a server that serves site/ (see README.md).
const { chromium } = require("playwright"), url = process.argv.slice(2).find(a => /^http/.test(a)) || "http://localhost:8099/index.html"; let bad = 0;
const ok = (t, c, x) => { if (!c) { bad++; console.log("BAD ", t, x === undefined ? "" : JSON.stringify(x).slice(0, 500)); } };
(async () => {
  const b = await chromium.launch(), errs = [];
  // somebody who knows the first n lessons, or who starts at a later course
  const open = async (n, start = "", size = [1320, 868]) => {
    const c = await b.newContext({ viewport: { width: size[0], height: size[1] }, reducedMotion: "reduce" }), p = await c.newPage(); p.setDefaultTimeout(6000); p.on("pageerror", e => errs.push(e.message)); await p.goto(url + "#you"); await p.waitForSelector("#view h1");
    await p.evaluate(([n, start]) => { window.Page.LESSONS.slice(0, n).forEach(l => window.Store.lesson(l.id, 100)); window.Store.s.start = start; }, [n, start]); return p;
  };
  const go = async (p, h, ms = 150) => { await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(ms); }, done = p => p.context().close();
  // the box with a meaning: the word, what it says, where its link leads
  const box = p => p.evaluate(() => { const m = document.querySelector(".meaning"), a = m && m.querySelector("a"); return m && { term: m.querySelector("b").textContent, def: m.querySelector("p").textContent, to: a ? a.hash.slice(1) : "" }; });
  const jobs = [], part = (name, f) => jobs.push(f().catch(e => ok(name + ": " + e.message.slice(0, 400), 0)));
  const inButton = p => p.evaluate(() => [...document.querySelectorAll(":is(button, a, label, summary, select, textarea) .gl")].map(x => x.parentElement.textContent));

  part("the coach", async () => {
    // after a snap of the first drive, or of the next one when a drive is over before the coach has used a word
    const p = await open(0); await go(p, "call-drive", 400); const verdict = p.locator("#view :is(.verdict, .verdicts) .gl:visible");
    const snap = async () => { for (let i = 0; i < 40 && !await verdict.count(); i++) { const x = p.locator('#view [data-go="snap"]:visible, #view [data-go="skip"]:visible, #view [data-go="next"]:visible, #view .pcard:visible').first(); await p.waitForTimeout(410); if (await x.count()) await x.click().catch(() => {}); else { await go(p, "play"); await go(p, "call-drive", 400); } } return verdict.count(); };
    ok("the coach explains the words of the verdict", await snap());
    // a click on a word leaves the keyboard where it was, so the game goes on with space
    const next = p.locator('#g-dock [data-go="next"]'), focused = () => p.evaluate(() => document.activeElement.dataset.go); await next.focus(); await verdict.first().click(); ok("a click opens the word and leaves the button in focus", await box(p) && await focused() === "next", await focused()); await p.waitForTimeout(410); await p.keyboard.press("Space"); await p.waitForTimeout(100); ok("space goes on with the game and closes the box", !await box(p) && !await verdict.count());
    ok("the next snap has words too", await snap()); await verdict.first().click(); const m = await box(p); ok("a word says what it means and which lesson teaches it", m && m.def.length > 10 && /^lesson-/.test(m.to), m);
    // with the keyboard into the box, back to the word, and out
    const w = verdict.first(), focus = () => p.evaluate(() => { const e = document.activeElement; return e.closest(".meaning") ? "link" : e.classList.contains("gl") ? "word" : e.tagName; });
    await p.keyboard.press("Escape"); await w.focus(); await p.keyboard.press("Enter"); ok("Enter opens it", await box(p)); await p.keyboard.press("Tab"); ok("Tab goes to the lesson", await focus() === "link", await focus()); await p.keyboard.press("Tab"); ok("and back to the word", !await box(p) && await focus() === "word", await focus());
    await p.keyboard.press("Enter"); await p.keyboard.press("Tab"); await p.keyboard.press("Escape"); ok("Escape closes it", !await box(p) && await focus() === "word", await focus()); await p.keyboard.press("Enter"); await p.keyboard.press("Tab"); await p.keyboard.press("Enter"); await p.waitForTimeout(200);
    ok("the link opens the lesson", m && await p.evaluate(() => location.hash.slice(1)) === m.to, m); ok("and the box is gone", !await box(p)); await done(p);
  });

  part("a film", async () => {
    // words in what is said, and it waits while somebody reads
    const p = await open(0); await go(p, "watch-" + await p.evaluate(() => window.School.watch[0].id), 300); await p.click(".w-start"); const cap = p.locator(".w-cap .gl"); for (let i = 0; i < 50 && !await cap.count(); i++) await p.waitForTimeout(150); ok("a film explains words", await cap.count());
    const said = () => p.textContent(".w-cap"), was = await said(); ok("the film runs", await p.evaluate(() => window.Watch.now.run)); await cap.first().click(); ok("the word opens", (await box(p) || {}).to); ok("and the film waits", !await p.evaluate(() => window.Watch.now.run)); await p.waitForTimeout(1200); ok("on the same sentence", await said() === was, [was, await said()]);
    // after a click on a word the keys still belong to the film, and the box does not stay behind when the film goes on, by a key or by itself
    await p.keyboard.press("Space"); ok("space goes on with the film", await p.evaluate(() => window.Watch.now.run)); ok("and closes the box", !await box(p)); for (let i = 0; i < 50 && !await cap.count(); i++) await p.waitForTimeout(150); await cap.first().click(); ok("open again", await box(p)); await p.keyboard.press("ArrowRight"); ok("an arrow closes it too", !await box(p) && await said() !== was);
    for (let i = 0; i < 12 && !await cap.count(); i++) { await p.keyboard.press("ArrowRight"); await p.waitForTimeout(60); } await cap.first().click(); ok("and once more", await box(p)); await p.evaluate(() => { document.querySelector(".w-cap").textContent = "Something else."; }); await p.waitForTimeout(50); ok("a box without its word goes away", !await box(p)); await done(p);
  });

  part("the pages", async () => {
    const p = await open(0); // that explain something, one after the other: no word inside something else to press, and no page without any
    const pages = await p.evaluate(() => ({ some: ["library-formations", "library-coverages", "library-penalties", "drill-box", "drill-coverage", "sheet", "season", "interview"], many: [...Object.keys(window.Plays.DEF).map(x => "defense-" + x), ...Object.keys(window.Plays.PASS).map(x => "playbook-" + x)] })); let words = 0;
    for (const h of pages.some.concat(pages.many)) { await go(p, h, 60); words += await p.locator("#view .gl").count(); const x = await inButton(p); ok(h + ": a word inside a button", !x.length, x); } ok("the library explains words", words > pages.many.length, words);
    // no way out of an exam, a test or a game with a friend, and no link to the page we are on
    const say = (term, hash) => p.evaluate(([term, hash]) => { const x = document.createElement("button"); x.className = "gl"; x.textContent = term; document.querySelector("#view h1").append(x); window.UI.meaning(x, window.School.glossary.find(g => g.term.startsWith(term))); const a = document.querySelector(".meaning a"); x.remove(); return a ? a.hash : ""; }, [term, hash]);
    for (const h of ["exam-zero", "placement", "live"]) { await go(p, h); ok(h + ": a word leads out of it", !await say("Quarterback")); await p.keyboard.press("Escape"); } await go(p, "train"); const own = await say("Quarterback"); ok("elsewhere it does lead to the lesson", /^#lesson-/.test(own), own); await p.keyboard.press("Escape"); await go(p, own.slice(1)); ok("but not on the page of that lesson", !await say("Quarterback")); await done(p);
  });

  part("names in tables", async () => {
    // every play and every defense says what it is and where it is taught
    let p = await open(0); const all = await p.evaluate(async () => {
      const P = window.Plays, ids = [P.PASS, P.RUN, P.DEF].flatMap(Object.keys), s = document.createElement("section"); s.innerHTML = ids.map(k => `<table><tr><td data-name="${k}">${window.Coach.nameOf(k)}</td></tr></table>`).join(""); document.querySelector("#view").append(s); await new Promise(r => setTimeout(r, 40));
      return [...s.querySelectorAll("td")].map((td, i) => { const x = td.querySelector(".gl"); if (x) x.click(); const m = document.querySelector(".meaning"), a = m && m.querySelector("a"); const got = [ids[i], x ? x.textContent : "", m ? m.querySelector("p").textContent : "", a ? a.hash.slice(8) : ""]; if (x) x.click(); return got; });
    }); if (process.argv.includes("--list")) all.forEach(x => console.log(x.join(" | "))); ok("every play and every defense has a meaning", all.length > 45 && all.every(x => x[1] && x[2].length > 10), all.filter(x => !x[1] || x[2].length <= 10)); ok("and nearly all of them a lesson", all.filter(x => !x[3]).length < 3, all.filter(x => !x[3]));
    // the scouting report of a season has the first use of each, and none for somebody who knows the school
    const report = async p => { await go(p, "season"); await p.click('[data-side="both"]'); await p.click("#sea-begin"); await p.waitForTimeout(200); return p.evaluate(() => [...document.querySelectorAll(".sea-rep table")].map(t => [...t.querySelectorAll(".gl")].map(x => x.textContent))); };
    const now = await report(p); ok("the names in the scouting report open", now.length === 2 && now[0].length === 5 && now[1].length > 5 && now.every(t => new Set(t).size === t.length), now); await done(p); p = await open(999); const old = await report(p); ok("and stay plain for somebody who knows them", !old.flat().length, old); await done(p);
  });

  part("how many words", async () => {
    // six in a paragraph for a newcomer, three for others, and nothing about the first course once it is known
    const TEXT = "The quarterback is in the end zone. A touchdown is six points and a punt is not. The defense shows Cover 3, the Mike blitzes, and the hitch is open against man coverage before a safety gets there.";
    const links = p => p.evaluate(async t => { const s = document.createElement("section"); s.innerHTML = `<p class="story">${t}</p>`; document.querySelector("#view").append(s); await new Promise(r => setTimeout(r, 30)); return [...s.querySelectorAll(".gl")].map(x => [x.textContent, window.Lesson.word(x.textContent) && window.School.glossary.find(g => g.term.replace(/\s*\(.*?\)/, "") === window.Lesson.word(x.textContent).textContent).tag]); }, TEXT);
    let p = await open(0); const few = await links(p); ok("six words for a newcomer, from the first one on", few.length === 6 && few[0][0] === "quarterback" && few.some(x => x[1] === "basics"), few);
    const plain = await p.evaluate(async () => { const s = document.createElement("section"); s.innerHTML = '<p class="note">A <a href="#train">blitz</a>, a <label>punt</label> and a touchdown.</p>'; document.querySelector("#view").append(s); await new Promise(r => setTimeout(r, 30)); return [...s.querySelectorAll(".gl")].map(x => x.textContent).join(); }); ok("words that are something to press already stay as they are, and the period stays with its word", plain === "touchdown.", plain); await done(p);
    p = await open(999); const old = await links(p); ok("three for somebody who knows the school, none of them basics", old.length === 3 && old.every(x => x[1] !== "basics"), old); await done(p);

    // the list of words: every lesson is there, and it uses the word
    p = await open(0); const G = await p.evaluate(() => window.School.glossary.filter(g => g.lesson).map(g => { const l = window.Page.byId[g.lesson], t = l ? JSON.stringify(l.blocks.concat(l.title)).toLowerCase() : "", k = g.term.toLowerCase().replace(/\s*\(.*?\)/, ""); return [g.term, g.lesson, !!l, [k, k.replace(/y$/, "ies"), k.replace(/s$/, "")].some(x => t.includes(x))]; }));
    ok("most words know their lesson", G.length > 280, G.length); ok("every one of those lessons is there", G.every(x => x[2]), G.filter(x => !x[2])); ok("and nearly all of them use the word", G.filter(x => !x[3]).length < 14, G.filter(x => !x[3]).map(x => x.slice(0, 2).join(" in ")));
    // a word with other names: tapped in a text, typed into the search and into the glossary
    const other = await p.evaluate(() => { const g = window.School.glossary.filter(g => g.also); return g.flatMap(g => g.also.map(n => [n, g.term, (window.Lesson.word(n) || {}).textContent])).filter(x => x[1].replace(/\s*\(.*?\)/, "") !== x[2]); }); ok("other names lead to the same word", !other.length, other);
    await go(p, "search"); await p.fill("#find", "man to man"); await p.waitForTimeout(150); ok("the search knows them", /Man coverage/.test(await p.textContent("#view"))); await go(p, "library-glossary"); await p.fill("#g-search", "man to man"); ok("and the glossary", /^Man coverage/.test(await p.textContent("#g-list")), await p.textContent("#g-list")); await done(p);
  });

  part("today's five", async () => {
    // before the first lesson: an invitation
    let p = await open(0); const home = () => p.textContent(".s-daily"); await go(p, "home"); ok("the home page says when it starts", /After lesson 1/.test(await home()), await home()); await go(p, "daily"); const inv = await p.evaluate(() => [...document.querySelectorAll("#drill a")].map(a => a.hash)); ok("before lesson 1 there is an invitation", inv.join() === `#lesson-${await p.evaluate(() => window.Page.LESSONS[0].id)},#placement`, inv); ok("and nothing counts", await p.evaluate(() => window.Store.s.daily[window.Store.dayKey()] == null));
    await p.evaluate(() => window.Store.lesson(window.Page.LESSONS[0].id, 100)); await go(p, "home"); ok("after lesson 1 it is ready", /Ready to play/.test(await home()), await home()); await done(p);
    // on many days, at many points of the school: five questions, all of them about something that is known, and the same ones for everybody at that point
    const DAYS = ["2026-12-25", "2026-12-31", "2027-01-01", "2027-02-14", "2027-08-09"], POINTS = [[1], [2], [4], [9], [14], [23], [38], [56], [999], [0, "watch"], [0, "defense"]];
    const round = async p => {
      const kept = await p.evaluate(() => { const X = window.Asked = [], M = window.Drills.make, L = window.Lesson, { spot, quiz } = L; if (!M.told) { M.told = 1; for (const k of Object.keys(M)) if (typeof M[k] === "function") { const f = M[k]; M[k] = r => { window.Asked.push(["drill", k]); return f(r); }; } L.spot = (el, s, o) => { window.Asked.push(["spot", s.id]); return spot(el, s, o); }; L.quiz = (el, q, o) => { window.Asked.push(["quiz", q.q]); return quiz(el, q, o); }; } return X.length; }); if (kept) throw new Error("not empty");
      await go(p, "train", 40); await go(p, "daily", 70); const seen = []; for (let i = 0; i < 5; i++) { const q = await p.evaluate(() => { const q = document.querySelector("#drill .q"), a = document.querySelector("#drill [data-i]"); if (!q || !a) return ""; const t = q.textContent + [...document.querySelectorAll("#drill [data-i]")].map(x => x.textContent).join("|"); a.click(); const n = document.querySelector("#drill [data-next]"); if (n) n.click(); return t; }); if (q) seen.push(q); await p.waitForTimeout(15); }
      const odd = await p.evaluate(() => { const P = window.Page, D = window.Drills; return window.Asked.filter(([k, x]) => k === "drill" ? !P.knows(D.LIST.find(y => y.id === x).from) : k === "spot" ? !P.courseById[D.spotById(x).course].lessons.every(l => P.knows(l.id)) : !P.LESSONS.some(l => P.knows(l.id) && [...l.check, ...l.blocks.filter(b => b.t === "quiz")].some(q => q.q === x))); });
      return { seen, odd, end: await p.evaluate(() => /out of 5/.test(document.querySelector("#drill").textContent) && window.Store.s.daily[window.Store.dayKey()] != null) };
    };
    await Promise.all([0, 1, 2].map(async k => { for (const [n, start] of POINTS.filter((x, i) => i % 3 === k)) { const p = await open(n, start), other = await open(n, start); for (const day of DAYS) { const at = `today's five after ${start ? "a start at " + start : n + " lessons"} on ${day}`; for (const x of [p, other]) await x.clock.setFixedTime(new Date(day + "T12:00:00")); const r = await round(p); ok(at + ": five different questions", r.seen.length === 5 && new Set(r.seen).size === 5, r.seen); ok(at + ": asks what nobody has taught yet", !r.odd.length, r.odd); ok(at + ": the score counts", r.end); if (day === DAYS[0]) { const s = await round(other); ok(at + ": the same for a friend at the same point", s.seen.join() === r.seen.join(), [r.seen, s.seen]); } } await done(p); await done(other); } }));
    // a question from a lesson that goes wrong comes back in the review
    p = await open(1); await go(p, "daily", 80); await p.evaluate(() => { const q = document.querySelector("#drill .q").textContent, all = window.Page.LESSONS[0].check.find(x => x.q === q); window.Was = !!all; document.querySelectorAll("#drill [data-i]")[all ? (all.answer + 1) % all.options.length : 0].click(); }); ok("a missed question waits for the review", await p.evaluate(() => !window.Was || window.Store.due().length === 1), await p.evaluate(() => window.Store.due())); await done(p);
  });

  await Promise.all(jobs); ok("no errors", !errs.length, errs); console.log(bad ? bad + " problems" : "the first days: all good"); await b.close(); process.exit(bad ? 1 : 0);
})();
