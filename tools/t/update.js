// The page's part of the updater, with a stand-in for the Mac app: it says when a page has started, shows what the app reports, and picks the moment to switch.
// node tools/t/update.js [url]     Needs a server that serves site/ (see README.md). The app itself is tried on a Mac by mac/test.py.
const { chromium } = require("playwright"), path = require("path"), fs = require("fs"), url = process.argv.slice(2).find(a => /^http/.test(a)) || "http://localhost:8099/index.html"; let bad = 0;
const ok = (t, c, x) => { if (!c) { bad++; console.log("BAD ", t, x === undefined ? "" : JSON.stringify(x).slice(0, 300)); } }, S = JSON.parse(fs.readFileSync(path.join(__dirname, "../state.json"), "utf8"));
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async (app, state, size = [1320, 868]) => {
    const c = await b.newContext({ viewport: { width: size[0], height: size[1] }, reducedMotion: "reduce" }), p = await c.newPage(); p.setDefaultTimeout(6000); p.on("pageerror", e => errs.push(e.message));
    await p.addInitScript(([app, s]) => { window.said = []; if (app) window.webkit = { messageHandlers: { update: { postMessage: m => window.said.push(m) } } }; if (location.protocol === "about:") return; for (const k in s) if (!localStorage.getItem(k)) localStorage.setItem(k, typeof s[k] === "string" ? s[k] : JSON.stringify(s[k])); }, [app, state ? S : {}]); return p;
  };
  const NOW = Math.floor(Date.now() / 1000), base = { version: "1.6.1", date: "2026-12-25", ready: "", busy: false, looked: NOW, failed: "", skipped: "", app: "", updated: false };
  const go = async (p, h) => { await p.goto(url + "#" + h); await p.reload(); await p.waitForSelector("#view h1"); }, said = p => p.evaluate(() => window.said.filter(x => !/^note /.test(x))), clear = p => p.evaluate(() => { window.said = []; }), show = (p, more) => p.evaluate(s => window.Update.show(s), { ...base, ...more }), text = (p, q) => p.evaluate(q => { const e = document.querySelector(q); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, q);

  // in a browser nothing of this shows
  let p = await open(false); await go(p, "you"); ok("no updater in a browser", await p.evaluate(() => !window.Update && document.getElementById("app-card").hidden));

  // a new version can meet the student on any page, because the app loads the page again where the student is. Every one has to say that it started: without that word the app goes back to the old version
  await Promise.all([false, true].map(async state => {
    const p = await open(true, state); await go(p, "home"); const all = await p.evaluate(() => { const C = window.School.courses, L = C.flatMap(c => c.lessons), one = l => l[Math.floor(Math.random() * l.length)]; return ["home", "courses", "play", "train", "watch", "tools", "class", "library", "you", "daily", "placement", "plan", "notebook", "live", "designer", "sheet", "gamelog", "setup", "season", "interview", "contract", "habits", "cards", "search", "course-" + one(C).id, "exam-" + one(C).id, "decisions-" + one(C).id, ...window.Drills.LIST.map(d => "drill-" + d.id), ...Object.keys(window.Games.GAMES).map(g => "call-" + g), "watch-" + one(window.School.watch).id, "lesson-" + one(L).id, "lesson-" + one(L).id, "a-page-that-does-not-exist"]; });
    for (const h of all) { await p.goto("about:blank"); await p.goto(url + "#" + h); const at = await p.waitForFunction(() => window.said.includes("started"), null, { timeout: 5000 }).then(() => true, () => false); ok(`#${h} says that it started${state ? ", with progress" : ""}`, at); if (at && h === "home") { await p.waitForTimeout(600); ok("only once", (await said(p)).filter(x => x === "started").length === 1); } }
  }));

  // what the card says
  p = await open(true, true); await go(p, "you"); const card = () => text(p, "#app-card"); ok("the card waits for the app", await p.evaluate(() => document.getElementById("app-card").hidden));
  await show(p, { updated: true }); ok("says that it was updated", await text(p, "#toast") === "Updated to version 1.6.1", await text(p, "#toast")); ok("up to date", /^The Mac app ?You have version 1\.6\.1 from 25 December 2026\. Up to date, checked today at \d\d:\d\d\. ?Look for a new version$/.test(await card()), await card());
  await clear(p); await p.click("#app-look"); ok("looks when asked", (await said(p)).join() === "look", await said(p));
  await show(p, { busy: true }); ok("looking", /Looking for a new version/.test(await card()) && await p.isDisabled("#app-look")); await show(p, { failed: "GitHub did not answer." }); ok("no answer", /GitHub did not answer\./.test(await card()) && !await p.isDisabled("#app-look")); await show(p, { skipped: "1.6.2" }); ok("a version that did not start", /Version 1\.6\.2 did not start on this Mac/.test(await card()));
  await show(p, { app: "hand" }); await clear(p); await p.click("#app-get"); ok("a newer app by hand", /drag it into Applications/.test(await card()) && (await said(p)).join() === "download"); await go(p, "you"); await show(p, {}); await p.evaluate(() => { location.hash = "home"; }); await p.waitForTimeout(150); await p.evaluate(() => { location.hash = "you"; }); await p.waitForTimeout(150); ok("the card is there on the next visit too", /Up to date/.test(await card()));

  // when it switches: at once as long as nobody has touched the page, otherwise with the button or with the next page
  p = await open(true, true); await go(p, "home"); await clear(p); await show(p, { ready: "1.6.2" }); ok("at once when nobody is there", (await said(p)).join() === "use" && !await p.locator("#update-now").count(), await said(p));
  await go(p, "home"); await p.mouse.click(640, 5); await clear(p); await show(p, { ready: "1.6.2" }); ok("not in the middle of something", !(await said(p)).length); ok("a button at the top", await text(p, "#update-now") === "Update" && await p.isVisible("#update-now")); ok("and a word about it", await text(p, "#toast") === "A new version is ready", await text(p, "#toast"));
  await show(p, { ready: "1.6.2", busy: true }); await show(p, { ready: "1.6.2" }); ok("one button", await p.locator("#update-now").count() === 1); await p.click("#update-now"); ok("the button switches", (await said(p)).join() === "use");
  await clear(p); await p.evaluate(() => { location.hash = "library"; }); await p.waitForTimeout(600); ok("the next page switches", (await said(p)).join() === "use", await said(p));
  await clear(p); await p.evaluate(() => { location.hash = "play"; setTimeout(() => { location.hash = "library"; }, 60); }); await p.waitForTimeout(900); ok("it waits until the address is still, and switches once", (await said(p)).join() === "use", await said(p)); await show(p, {}); ok("the button goes away", !await p.locator("#update-now").count());
  await go(p, "you"); await p.keyboard.press("Shift"); await show(p, { ready: "1.6.2" }); ok("the card offers it", /Version 1\.6\.2 is ready\. Your progress stays as it is\./.test(await card()) && await text(p, "#app-look") === "Update now"); await clear(p); await p.click("#app-look"); ok("the card switches", (await said(p)).join() === "use");

  // the button fits into every window of the app, and a fault in a page reaches the app
  p = await open(true, true); await go(p, "library"); await p.keyboard.press("Shift"); await show(p, { ready: "1.6.2" });
  for (const w of [400, 440, 480, 520, 700, 760, 761, 780, 800, 900, 901, 1000, 1081, 1140, 1141, 1320]) {
    await p.setViewportSize({ width: w, height: 640 }); await p.waitForTimeout(60);
    const over = await p.evaluate(() => { const box = document.querySelector(".bar .inner"), R = box.getBoundingClientRect(), out = [], K = [...box.querySelectorAll("a, button")].filter(e => e.getClientRects().length).map(e => [e.textContent.trim() || e.getAttribute("aria-label"), e.getBoundingClientRect()]); if (document.documentElement.scrollWidth > innerWidth) out.push("the page scrolls sideways"); if (!K.some(k => k[0] === "Update")) out.push("no button"); K.forEach(([n, a], i) => { if (a.left < R.left - 1 || a.right > R.right + 1) out.push(n + " sticks out"); if (a.height > 60) out.push(n + " is squeezed"); K.slice(i + 1).forEach(([m, c]) => { if (a.right > c.left + 1 && c.right > a.left + 1 && a.bottom > c.top + 1 && c.bottom > a.top + 1) out.push(n + " covers " + m); }); }); return out; });
    ok("the top bar at " + w, !over.length, over);
  }
  ok("no errors", !errs.length, errs); await p.evaluate(() => { setTimeout(() => { throw new Error("a test fault"); }); Promise.reject(new Error("a promise")); }); await p.waitForTimeout(200); const notes = await p.evaluate(() => window.said.filter(x => /^note /.test(x))); ok("faults are written down", notes.some(x => /a test fault/.test(x)) && notes.some(x => /a promise/.test(x)), notes);
  console.log(bad ? bad + " problems" : "all good"); await b.close(); process.exit(bad ? 1 : 0);
})();
