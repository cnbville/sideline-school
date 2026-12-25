// node mac/icon.js: draws the icon of the app (mac/icon.html) again, as mac/icon.png (1024) for the Mac app and site/icon.png (256) for the page
const { chromium } = require("playwright"), path = require("path");
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 }); await p.goto("file://" + path.join(__dirname, "icon.html")); const big = await p.screenshot({ omitBackground: true, path: path.join(__dirname, "icon.png") });
  await p.setViewportSize({ width: 256, height: 256 }); await p.setContent(`<style>html,body{margin:0;background:transparent}img{display:block;width:256px;height:256px}</style><img src="data:image/png;base64,${big.toString("base64")}">`); await p.waitForTimeout(80);
  await p.screenshot({ omitBackground: true, path: path.join(__dirname, "../site/icon.png") }); await b.close();
})();
