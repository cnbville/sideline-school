// Does an engine understand every rule of the school's look? A browser leaves out what it does not know, without a word: in every Safari before 26.2 the
// dotted line under the football words was missing, and no test saw it. Reads all style sheets and the styles that the pages write themselves. It also knows two
// traps that no engine tells about: a variable in a ::backdrop, and a color on the edge of what a screen can show that gets mixed.
// node tools/t/rules.js [folder of the site] [chromium|webkit]     PLAYWRIGHT=<folder> takes another Playwright: 1.48.2 has the Safari of October 2024.
// GitHub asks that one after every change (.github/workflows/old.yml). It comes from the poker school (cnbville/showdown-poker)
const fs = require("fs"), path = require("path"), dir = path.resolve(process.argv[2] || "site"), kind = process.argv[3] || "chromium", engine = require(process.env.PLAYWRIGHT || "playwright")[kind], PAGES = require("../pages.js"), serve = require("../serve.js"), student = JSON.parse(fs.readFileSync(path.join(__dirname, "../state.json"), "utf8"));
// these only make something nicer. Where they are not known, nothing is missing
const NICE = /^(user-select|forced-color-adjust|text-wrap|text-wrap-style|field-sizing|interpolate-size|overscroll-behavior|-webkit-|-moz-)/;
const strip = t => t.replace(/\/\*[\s\S]*?\*\//g, " ");
// cuts a text at a sign, but not inside of brackets or quotation marks
const cut = (t, sign) => { const out = []; let deep = 0, q = "", from = 0; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === "\\") i++; else if (c === q) q = ""; } else if (c === '"' || c === "'") q = c; else if ("([".includes(c)) deep++; else if (")]".includes(c)) deep--; else if (c === sign && !deep) { out.push(t.slice(from, i)); from = i + 1; } } out.push(t.slice(from)); return out.map(x => x.trim()).filter(Boolean); };
const decls = t => cut(t, ";").map(d => { const i = d.indexOf(":"); return [d.slice(0, i).trim(), d.slice(i + 1).replace(/!\s*important\s*$/, "").trim()]; }).filter(d => d[0] && d[1]);
// a style sheet as a list of rules: where it stands, under which conditions, for whom, and what it says
const rules = (css, file) => { const out = []; let i = 0; css = strip(css);
  const upTo = stops => { let deep = 0, q = "", from = i; for (; i < css.length; i++) { const c = css[i]; if (q) { if (c === "\\") i++; else if (c === q) q = ""; } else if (c === '"' || c === "'") q = c; else if (c === "(") deep++; else if (c === ")") deep--; else if (!deep && stops.includes(c)) break; } return css.slice(from, i).trim(); };
  const list = (when, frames) => { while (i < css.length) { const head = upTo("{};"); const c = css[i]; i++; if (c === "}" || c === undefined) return; if (c === ";") continue;
      if (/^@(media|supports|container|layer|scope)/.test(head)) list([...when, head], frames); else if (/^@(-webkit-)?keyframes/.test(head)) list(when, head); else { const body = upTo("}"); i++; if (!/^@font-face|^@page|^@property/.test(head)) out.push({ file, when, sel: frames ? null : head, name: frames ? `${frames} ${head}` : head, say: decls(body) }); } } };
  list([], null); return out; };
(async () => {
  const S = await serve(dir), b = await engine.launch(), p = await b.newPage({ viewport: { width: 1200, height: 700 } }), bad = new Map(); p.on("pageerror", e => note("an error in a script", String(e).slice(0, 160), "a page")); let looked = 0;
  const note = (what, how, where) => { const k = `${what}: ${how}`, o = bad.get(k) || { n: 0, where: new Set() }; o.n++; o.where.add(where); bad.set(k, o); };
  await p.addInitScript(S => { try { for (const k in S) localStorage.setItem(k, typeof S[k] === "string" ? S[k] : JSON.stringify(S[k])); } catch (e) {} }, student); await p.goto(S.url + "index.html"); await p.waitForSelector("h1");
  const files = [...fs.readFileSync(path.join(dir, "index.html"), "utf8").matchAll(/<link[^>]+href="([^":]+\.css)"/g)].map(m => m[1]), all = files.flatMap(f => rules(fs.readFileSync(path.join(dir, f), "utf8"), f));
  const known = {}; for (const r of all) for (const [k, v] of r.say) if (k.startsWith("--")) (known[k] = known[k] || new Set()).add(v);
  // a rule with var() is always "known", so the values are put in first: those of the style sheets, and a few likely ones for what only the pages set. One of them has to fit.
  // And every value on its own has to be good for something
  const put = (v, guess, all, deep = 0) => { const at = v.search(/var\(/); if (at < 0 || deep > 9) return [v]; let e = at + 4, d = 1; while (d && e < v.length) { if (v[e] === "(") d++; if (v[e] === ")") d--; e++; } const [name, ...rest] = cut(v.slice(at + 4, e - 1), ","); return (!all && known[name] ? [...known[name]].slice(0, 6) : !all && rest.length ? [rest.join(",")] : [guess]).flatMap(x => put(v.slice(0, at) + x + v.slice(e), guess, all, deep + 1)).slice(0, 40); };
  const fill = v => /var\(/.test(v) ? ["1px", "1", "red", "1s", "50%"].flatMap(g => [...put(v, g), ...put(v, g, true)]) : [v], ANY = ["color", "background", "box-shadow", "width", "transform", "opacity", "filter", "transition", "margin", "border", "font-family", "content", "grid-template-columns"];
  // the older name of the same thing, here or in another rule for the same part: showtime.css stays as it is, and school.css adds what it leaves out
  const older = (r, k) => all.filter(x => x.sel && r.sel && (x === r || cut(r.sel, ",").every(s => new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\w.#:[-])").test(x.sel)))).flatMap(x => x.say.filter(y => y[0] === "-webkit-" + k));
  const ask = []; for (const r of all) for (const [k, v] of r.say) if (!NICE.test(k)) { const own = k.startsWith("--"), twin = [...r.say.filter(x => x[0] === k && x[1] !== v), ...(own ? [] : r.sel ? older(r, k) : r.say.filter(x => x[0] === "-webkit-" + k))]; ask.push({ r: `${r.file}: ${r.name}`.slice(0, 120), when: r.when, k, v, as: own ? ANY : [k], tries: fill(v), twin: own ? [] : twin.map(x => [x[0], fill(x[1])[0]]) }); }
  const sels = [...new Map(all.filter(r => r.sel).flatMap(r => cut(r.sel, ",").map(s => [s, { s, r: r.file, when: r.when }]))).values()], conds = [...new Set(all.flatMap(r => r.when))];
  const test = (ask, sels, conds) => { const yes = (k, v) => CSS.supports(k, v), out = [];
    const off = c => /^@supports/.test(c) && !CSS.supports(c.replace(/^@supports\s*/, "").replace(/^(selector\([\s\S]*\))$/, "$1")); // a block that this engine is not meant to read
    for (const a of ask) if (!a.when.some(off) && !a.tries.some(t => a.as.some(k => yes(k, t))) && !a.twin.some(t => yes(t[0], t[1]))) out.push([a.k, a.v.slice(0, 140), a.r]);
    const parts = s => { const L = [s]; for (const m of s.matchAll(/:(is|where|not|has)\(/g)) { let e = m.index + m[0].length, d = 1; const from = e; while (d && e < s.length) { if (s[e] === "(") d++; if (s[e] === ")") d--; e++; } let deep = 0, last = from; for (let i = from; i < e; i++) { if (s[i] === "(") deep++; if (s[i] === ")") deep--; if ((s[i] === "," && !deep) || i === e - 1) { const x = s.slice(last, i).trim(); last = i + 1; if (x) L.push(m[1] === "has" ? `:has(${x})` : x); } } } return L; };
    for (const { s, r, when } of sels) if (!when.some(off)) for (const x of parts(s)) if (!/::?-(webkit|moz)-/.test(x) && !CSS.supports(`selector(${x})`)) out.push(["a selector", x.slice(0, 140), r]);
    for (const c of conds) if (/^@media/.test(c)) for (const q of c.match(/\([^()]*\)/g) || []) if (!matchMedia(q).matches && !matchMedia("not " + q).matches) out.push(["a condition", q, "@media"]); // a known one is true or false
    return out; };
  for (const [a, v, r] of await p.evaluate(`(${test})(${JSON.stringify(ask)}, ${JSON.stringify(sels)}, ${JSON.stringify(conds)})`)) note(a, v, r);
  for (const r of all) if (/::backdrop/.test(r.sel)) for (const [k, v] of r.say) if (/var\(/.test(v)) note(k, v, `${r.file}: ${r.name}. The Safari of 2023 knows no variables in a ::backdrop`);
  // a WebKit of spring 2024 never comes back from mixing a color with a channel of 00 or ff in oklab (black and white are fine): the page stands still
  const mixed = [...new Set(all.flatMap(r => r.say).flatMap(([, v]) => [...v.matchAll(/color-mix\(in oklab,.*/g)].flatMap(m => [...m[0].matchAll(/var\((--[\w-]+)/g)].map(x => x[1]))))];
  const edge = names => { const d = document.documentElement, was = d.getAttribute("data-theme"), out = new Set(); for (const look of ["dark", "light"]) { d.setAttribute("data-theme", look); for (const e of [d, ...document.querySelectorAll('[style*="--"], .st-room, .st-hero, .st-moment')]) for (const k of names) { const v = getComputedStyle(e).getPropertyValue(k).trim(); if (/^#(..)*(00|ff)/i.test(v) && !/^#(000|fff)/i.test(v)) out.add(`${k}: ${v}`); } } if (was) d.setAttribute("data-theme", was); else d.removeAttribute("data-theme"); return [...out]; };
  // and what the pages write into style="..." themselves
  const pages = await p.evaluate(PAGES), seen = new Set(); for (const h of pages) { await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(90); for (const x of await p.evaluate(edge, mixed)) note("a color on the edge that is mixed", x, h); for (const t of await p.evaluate(() => [...document.querySelectorAll("[style]")].map(e => e.getAttribute("style")))) for (const [k, v] of decls(t)) { const key = k + ":" + v.replace(/[\d.]+/g, "9"); if (k.startsWith("--") || NICE.test(k) || seen.has(key)) continue; seen.add(key); looked++; if (!(await p.evaluate(([k, v]) => CSS.supports(k, v), [k, v]))) note(k, v, `style="" on ${h}`); } }
  console.log(`${kind} ${b.version()}: ${ask.length} rules, ${sels.length} selectors, ${conds.length} conditions and ${looked} kinds of style="" on ${pages.length} pages`);
  for (const [k, o] of [...bad].sort((x, y) => y[1].n - x[1].n)) console.log(`NOT KNOWN  ${k}  (${o.n} times: ${[...o.where].slice(0, 3).join(" | ")})`);
  await b.close(); S.close(); console.log(bad.size ? `${bad.size} not known` : "all known"); process.exit(bad.size ? 1 : 0);
})();
