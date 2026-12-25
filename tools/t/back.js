// Going back brings you to the place on the page that you left; the skip button and the headings work for a screen reader.
// node tools/t/back.js [site folder] [phone]
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), root = path.resolve(process.argv[2] || "site"), phone = process.argv.includes("phone");
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPE[path.extname(f)] || "application/octet-stream" }); r.end(d); }); });
let bad = 0; const ok = (t, c, x) => { if (!c) { bad++; console.log("NO ", t, x === undefined ? "" : JSON.stringify(x)); } };
srv.listen(0, "127.0.0.1", async () => {
  const b = await chromium.launch(), c = await b.newContext(phone ? { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" } : { viewport: { width: 1200, height: 657 }, reducedMotion: "reduce" }), p = await c.newPage(), errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForSelector("h1"); const y = () => p.evaluate(() => Math.round(scrollY)), at = () => p.evaluate(() => location.hash), wait = h => p.waitForFunction(h => location.hash === h, h).then(() => p.waitForTimeout(120)), focus = () => p.evaluate(() => document.activeElement && (document.activeElement.getAttribute("href") || document.activeElement.tagName));
  const near = (t, a, w) => ok(t, Math.abs(a - w) < 4, [a, w]);
  // the first key press reaches the skip button, and it leads to the heading
  await p.keyboard.press("Tab"); await p.waitForTimeout(80); ok("the skip button comes first", await p.evaluate(() => document.activeElement.id === "skip" && document.activeElement.getBoundingClientRect().top >= 0)); await p.keyboard.press("Enter"); ok("it leads to the heading", await focus() === "H1", await focus());
  // a list, a course, a lesson, and back by both ways
  await p.evaluate(() => { location.hash = "courses"; }); await wait("#courses"); const list = p.locator('main a[href^="#course-"]').last(), course = await list.getAttribute("href"); await list.scrollIntoViewIfNeeded(); await p.waitForTimeout(150); const y1 = await y(); await list.click(); await wait(course); ok("a new page starts at the top", await y() === 0, await y());
  const row = p.locator('main a[href^="#lesson-"]').last(), lesson = await row.getAttribute("href"); await row.scrollIntoViewIfNeeded(); await p.waitForTimeout(150); const y2 = await y(); await row.click(); await wait(lesson); ok("a lesson starts at the top", await y() === 0, await y()); ok("the heading has the focus", await focus() === "H1", await focus());
  await p.goBack(); await wait(course); near("the browser's button: the place in the course", await y(), y2); ok("the focus is on the lesson you left", await focus() === lesson, await focus());
  await p.goBack(); await wait("#courses"); near("and in the list of courses", await y(), y1);
  await p.goForward(); await wait(course); near("forward again", await y(), y2); await p.goForward(); await wait(lesson); await p.evaluate(() => scrollTo(0, 900)); await p.waitForTimeout(120);
  await p.locator("main a.back").first().click(); await wait(course); near("the button at the top of the page does the same", await y(), y2);
  await p.locator('main a[href^="#lesson-"]').first().click(); await p.waitForTimeout(200); ok("another lesson starts at the top", await y() === 0, await y());
  // the menu entry of the page you are on brings you to its top
  await p.evaluate(() => { location.hash = "courses"; }); await wait("#courses"); await p.evaluate(() => scrollTo(0, 600)); await p.waitForTimeout(120); ok("scrolled", await y() > 100, await y()); await p.locator(phone ? '.phonebar a[href="#courses"]' : '.bar nav a[href="#courses"]').click(); await p.waitForTimeout(150); ok("the menu entry of this page leads to its top", await y() === 0, await y());
  // headings without gaps, on a page of every kind
  const kinds = await p.evaluate(() => { const S = window.School.courses, L = S.flatMap(c => c.lessons); return ["home", "courses", "train", "library", "you", "play", "class", "watch", "search", "plan", "nights", "course-" + S[0].id, "exam-" + S[0].id, "decisions-" + S[1].id, ...L.filter((l, i) => i % 6 === 0).map(l => "lesson-" + l.id)]; });
  for (const h of kinds) { await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(60); const g = await p.evaluate(() => { let was = 0; const out = []; document.querySelectorAll("main h1, main h2, main h3, main h4").forEach(x => { if (!x.offsetParent) return; const n = +(x.getAttribute("aria-level") || x.tagName[1]); if (n > was + 1) out.push(x.textContent.slice(0, 40)); was = n; }); return out; }); ok("headings of " + h, !g.length, g.slice(0, 2)); }
  ok("no errors", !errs.length, errs.slice(0, 2)); console.log(bad ? bad + " wrong" : `going back${phone ? " on a phone" : ""}: ok, headings of ${kinds.length} pages`); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
});
