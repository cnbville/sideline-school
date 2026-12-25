// The way from the Mac app to the online school: the student pastes its link once. Also: no private link and no name may be in the school itself.
// node tools/t/online.js [url]     Needs a server that serves site/ (see README.md).
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), url = process.argv.slice(2).find(a => /^http/.test(a)) || "http://localhost:8099/index.html", root = path.join(__dirname, "../.."); let bad = 0;
const ok = (t, c, x) => { if (!c) { bad++; console.log("BAD ", t, x === undefined ? "" : JSON.stringify(x).slice(0, 300)); } };
const files = d => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap(f => /^(\.git|node_modules|out|build|nfl-data)$/.test(f.name) ? [] : f.isDirectory() ? files(path.join(d, f.name)) : [path.join(d, f.name)]);
for (const f of files(".")) { if (!/\.(js|css|html|md|txt|json|py|sh|yml|m|c|plist)$/.test(f)) continue; const m = fs.readFileSync(path.join(root, f), "utf8").match(/claude\.ai\/(code\/|public\/)?artifacts?\/\w{12,}|\/home\/\w+\/|\/Users\/\w+\/|\/mnt\//); ok("something private in " + f, !m, m && m[0].slice(0, 30)); }
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1280, height: 860 } }), p = await c.newPage(), errs = []; p.setDefaultTimeout(6000); p.on("pageerror", e => errs.push(e.message)); const T = "https://claude.ai/artifact/Test-1234567";
  const open = async h => { await p.goto(url + "#" + h); await p.reload(); await p.waitForSelector("h1"); await p.waitForTimeout(150); }, said = () => p.evaluate(() => document.querySelector("#toast").textContent), field = '.go-online input', keep = '.go-online [data-link="keep"]';
  await open("class"); ok("one form on the class page", await p.locator(field).count() === 1, await p.locator(".go-online").count());
  await p.click(keep); ok("an empty field is not saved", /whole link/.test(await said()) && await p.locator(field).count() === 1, await said());
  for (const t of ["hello", "http://claude.ai/artifact/x", "https://example.com/claude.ai/artifact/x", "https://claude.ai.example.com/a", "javascript:alert(1)", "https://claude.ai/"]) { await p.fill(field, t); await p.click(keep); ok("refused: " + t, await p.locator(field).count() === 1 && await p.locator(".go-online a").count() === 0); }
  await p.fill(field, `  ${T}?via=share#x "><b>`); await p.press(field, "Enter"); const a = p.locator(".go-online a"); ok("saved with Enter", await a.count() === 1 && /Link saved/.test(await said()), await said());
  ok("the address without its extras", await a.getAttribute("href") === T, await a.getAttribute("href")); ok("opens in the browser", await a.getAttribute("target") === "_blank" && /noopener/.test(await a.getAttribute("rel")));
  await open("class"); ok("still there after a restart", await p.locator(".go-online a").getAttribute("href") === T);
  await p.click('[data-link="change"]'); ok("change shows the old link", await p.inputValue(field) === T); await p.fill(field, T + "8"); await p.click(keep); ok("changed", await p.locator(".go-online a").getAttribute("href") === T + "8");
  await open("you"); ok("the friends board has the button too", await p.locator("#board .go-online a").count() === 1); ok("a progress code does not carry the link", !(await p.evaluate(() => atob(window.Store.exportCode().replace(/^[^.:]*[.:]/, "").replace(/-/g, "+").replace(/_/g, "/")).includes("claude.ai")).catch(() => false)));
  await open("class"); await p.click('[data-link="change"]'); await p.fill(field, ""); await p.click(keep); ok("an empty field takes the link away", /Link removed/.test(await said()) && await p.locator(field).count() === 1);
  await p.setViewportSize({ width: 340, height: 640 }); await open("class"); ok("fits a small screen", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)); ok("no errors", !errs.length, errs);
  console.log(bad ? bad + " problems" : "all good"); await b.close(); process.exit(bad ? 1 : 0);
})();
