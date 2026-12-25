// Looks for text that does not fit its box: buttons and cards squeezed so far that words stick out, text in a strip only a few letters wide,
// two texts that touch each other, and text that is cut off at the edge of its card.
// node tools/t/boxes.js [http://localhost:8099] [desk|air|window|tablet|phone|narrow|small] [--part=1/3] [--only=regex]     Needs a server that serves site/. The same file is in the poker and the football school.
const { chromium } = require("playwright"); const args = process.argv.slice(2), url = args.find(a => /^http/.test(a)) || "http://localhost:8099", opt = k => (args.find(a => a.startsWith(`--${k}=`)) || "").split("=").slice(1).join("=");
const SIZES = { desk: [1440, 789], air: [1200, 657], window: [984, 614], tablet: [820, 1180], phone: [390, 780], narrow: [360, 740], small: [340, 640] }, names = Object.keys(SIZES).filter(k => args.includes(k)), sizes = names.length ? names : ["air", "phone"], [part, of] = (opt("part") || "1/1").split("/").map(Number), only = new RegExp(opt("only") || ".");
// pages that change while somebody goes on: what to press there, one after the other. Every state is looked at
const STEPS = { season: ['[data-side="both"]', "#sea-begin", '#sea-film [data-side="d"]', "#sea-q [data-i]"], "call-drive": [".pcard", '[data-go="snap"]', '[data-go="skip"]'], "call-defense": [".pcard", '[data-go="snap"]', '[data-go="skip"]'] };
// what sticks out on the page as it stands
const look = () => {
  const out = [], root = document.querySelector("#view") || document.body, vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; }, name = e => `${e.tagName.toLowerCase()}.${String(e.className && e.className.baseVal === undefined ? e.className : "").trim().split(/\s+/).slice(0, 3).join(".")}`, own = e => [...e.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim()).map(n => n.textContent.trim()).join(" ");
  const say = (k, e, x) => { if (out.length < 12) out.push(`${k} ${name(e)} "${(e.textContent || "").trim().replace(/\s+/g, " ").slice(0, 40)}" ${x}`); };
  for (const e of root.querySelectorAll("button, a, .st-panel, .st-pill, label, th, td, li, p, h1, h2, h3, b, small, span, dd, dt")) {
    if (e.closest("svg, [aria-hidden=true], .sr, .visually-hidden, .st-rail:not(:hover) > :nth-child(n+4)") || !vis(e)) continue; const cs = getComputedStyle(e), t = own(e); if (!t) continue; const r = e.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect();
    if (/BUTTON|^A$/.test(e.tagName) && cs.overflowX === "visible" && cs.display !== "inline" && ![...e.children].some(x => getComputedStyle(x).position === "absolute") && (q.right > r.right + 2 || q.left < r.left - 2)) say("sticks out", e, `${Math.round(q.width)} in ${Math.round(r.width)}`);
    // a longer text one word wide: every word on a line of its own
    if (e.tagName !== "TH" && cs.display !== "inline" && t.split(/\s+/).length >= 6 && r.width < 70 && r.height > 130) say("narrow", e, `${Math.round(r.width)} wide, ${Math.round(r.height)} high`);
  }
  // every line of text with the place it takes on the screen. Words that open their meaning and buttons in a sentence belong to the text around them
  const T = [], block = e => { while (e && (e.closest(".gl, p > button, p > a") || /^(inline|contents)$/.test(getComputedStyle(e).display))) e = e.parentElement; return e; }, walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const n = walk.currentNode, e = n.parentElement; if (!n.textContent.trim() || e.closest("svg, script, style, option, [aria-hidden=true], .sr, .visually-hidden") || !e.checkVisibility()) continue; const cs = getComputedStyle(e); if (cs.visibility === "hidden" || +cs.opacity === 0) continue;
    let left = -1e9, right = 1e9, moves = false, dots = false; for (let p = e; p && p !== root; p = p.parentElement) { const c = getComputedStyle(p); if (c.textOverflow === "ellipsis") dots = true; if (/auto|scroll/.test(c.overflowX) && p.scrollWidth > p.clientWidth + 1) moves = true; if (c.overflowX !== "visible" && !moves) { const r = p.getBoundingClientRect(); left = Math.max(left, r.left); right = Math.min(right, r.right); } } if (moves) continue;
    const card = e.closest(".st-panel, .st-glass, .drill"), g = document.createRange(); g.selectNodeContents(n); for (const r of g.getClientRects()) { if (r.width < 2) continue; const over = Math.max(r.right - right, left - r.left), box = card && card.getBoundingClientRect(); if (over > 1.5 && (!dots || n.textContent.trim().length < 11)) say("cut off", e, `${Math.round(over)} too much`); else if (box && r.left < box.right && r.right > box.right + 1.5) say("leaves its card", e, `by ${Math.round(r.right - box.right)}`); T.push({ l: r.left, r: Math.min(r.right, right), t: r.top, b: r.bottom, k: block(e), s: n.textContent.trim().slice(0, 24), e }); }
  }
  T.sort((a, b) => a.t - b.t); T.forEach((a, i) => { for (let j = i + 1; j < T.length && T[j].t < a.b; j++) { const c = T[j]; if (a.k !== c.k && Math.min(a.r, c.r) - Math.max(a.l, c.l) > -2.5 && Math.min(a.b, c.b) - Math.max(a.t, c.t) > Math.min(a.b - a.t, c.b - c.t) / 2) say("touches", a.e, `"${c.s}"`); } });
  for (const e of root.querySelectorAll(".st-panel, .drill, section")) { if (!vis(e) || e.closest("[aria-hidden=true], .st-rail")) continue; const r = e.getBoundingClientRect(), p = e.parentElement.getBoundingClientRect(); if (r.width < 150 && p.width > 320 && (e.textContent || "").trim().length > 40) say("strip", e, `${Math.round(r.width)} in ${Math.round(p.width)}`); }
  return out;
};
(async () => {
  const b = await chromium.launch(); let bad = 0, n = 0;
  await Promise.all(sizes.map(async size => {
    const [w, h] = SIZES[size], c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce", hasTouch: w < 900 }), p = await c.newPage(); p.setDefaultTimeout(5000); await p.goto(url + "/index.html#home"); await p.waitForSelector("h1");
    let all = await p.evaluate(() => { const S = window.School, H = ["home", "courses", "play", "train", "library", "you", "class", "plan", "watch", "daily", "placement", "notebook"]; S.courses.forEach(c => { H.push("course-" + c.id, "exam-" + c.id, "decisions-" + c.id); c.lessons.forEach(l => H.push("lesson-" + l.id)); }); window.Drills.LIST.forEach(d => H.push("drill-" + d.id)); return H; });
    // and every page that one of these links to
    const seen = new Set(all), queue = all.slice().filter((x, i) => i % of === part - 1);
    for (let i = 0; i < queue.length; i++) {
      const x = queue[i]; if (!only.test(x)) continue; await p.evaluate(x => { location.hash = x; }, x); await p.waitForTimeout(/^(lesson|exam|drill|decisions)/.test(x) ? 45 : 90); n++;
      const check = async w => { const L = await p.evaluate(look); L.forEach(l => { bad++; if (bad < 60) console.log(`${size} ${x}${w}: ${l}`); }); }; await check("");
      for (const s of STEPS[x] || []) { await p.waitForTimeout(430); await p.locator("#view " + s).locator("visible=true").first().click().catch(() => {}); await p.waitForTimeout(120); await check(" after " + s); }
      if (/^(drill|exam|decisions|daily|placement)/.test(x)) for (let k = 0; k < 3; k++) { const o = p.locator("#view [data-i]:enabled, #view [data-g]:enabled").first(); if (!await o.count()) break; await p.waitForTimeout(430); await o.click().catch(() => {}); await p.waitForTimeout(60); await check(` answer ${k + 1}`); const m = p.locator("#view [data-next]").first(); if (!await m.count()) break; await m.click().catch(() => {}); await p.waitForTimeout(60); }
      if (/^lesson/.test(x)) { const s = p.locator("#start-check"); if (await s.count()) { await s.click().catch(() => {}); await p.waitForTimeout(460); const o = p.locator("#check [data-i]:enabled").first(); if (await o.count()) { await o.click().catch(() => {}); await p.waitForTimeout(50); } await check(" check"); } }
      const more = await p.evaluate(() => [...document.querySelectorAll('#view a[href^="#"]')].map(a => a.getAttribute("href").slice(1))); more.forEach(m => { if (m && !seen.has(m) && !/^lesson|^(post|vote|hand)-/.test(m)) { seen.add(m); if (part === 1) queue.push(m); } });
    }
    await c.close();
  }));
  await b.close(); console.log(`${n} pages on ${sizes.join(", ")}: ${bad ? bad + " places where text does not fit" : "every text fits its box"}`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("BAD ", e.message.slice(0, 400)); process.exit(1); });
