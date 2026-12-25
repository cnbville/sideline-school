// Presses random buttons in a game and reports errors, bad numbers and games that never end.
// node monkey.js <kind> <seconds> [phone]      needs the test server on port 8099
const { chromium } = require('playwright');
(async () => {
  const kind = process.argv[2], secs = +process.argv[3] || 20, phone = process.argv[4] === 'phone'; const b = await chromium.launch(), c = await b.newContext(phone ? { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 860 } });
  await c.addInitScript(() => localStorage.setItem('sideline-game-set', JSON.stringify({ speed: 'skip', qlen: 180 })));
  const pg = await c.newPage(); pg.setDefaultTimeout(8000); const errs = new Set(); pg.on('pageerror', e => errs.add(e.stack.split('\n').slice(0, 4).join(' | '))); pg.on('dialog', d => d.accept());
  await pg.goto('http://localhost:8099/index.html#' + (kind === 'any' ? 'setup' : 'call-' + kind)); await pg.waitForTimeout(400); if (kind === 'any') { await pg.click('#su-go'); await pg.waitForTimeout(300); }
  const out = await pg.evaluate(async ([secs, kind]) => {
    const t0 = performance.now(), R = { steps: 0, ends: 0, ph: {}, bad: [], stuck: 0, grades: {}, res: {} }; let last = '', same = 0;
    const ok = v => typeof v === 'number' && isFinite(v);
    while (performance.now() - t0 < secs * 1000) {
      const X = window.Games.X, root = document.querySelector('#game'); if (!root) { R.bad.push('left the page at ' + location.hash); break; }
      if (X && X.s) { const s = X.s, v = [s.clock, s.yl, s.dist, s.down, s.score[0], s.score[1]]; if (!v.every(ok) || s.clock < 0 || s.yl < 1 && X.ph === 'call' || s.yl > 99 || s.down < 1 || s.down > 5) R.bad.push(X.ph + ' ' + v.join(',')); }
      if (X) R.ph[X.ph] = (R.ph[X.ph] || 0) + 1;
      const txt = root.innerText; if (/undefined|NaN|\[object|Infinity|null/.test(txt)) { const m = txt.match(/.{0,60}(undefined|NaN|\[object|Infinity|null).{0,60}/); R.bad.push('text: ' + m[0]); }
      if (X && X.ph === 'end') { R.ends++; if (kind === 'week') break; }
      const bs = [...root.querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent && !b.closest('.st-panel') && !/End|Fair|Leave/.test(b.id + b.textContent) && b.dataset.ask == null);
      const main = bs.filter(b => b.classList.contains('primary')); let k = main.length && Math.random() < .55 ? main[0] : bs[Math.floor(Math.random() * bs.length)];
      if (!k) { const g = root.querySelector('button.primary, #g-again, .st-moment button'); if (g) k = g; else { R.stuck++; if (R.stuck > 40) { R.bad.push('no button in ' + (X && X.ph)); break; } await new Promise(r => setTimeout(r, 30)); continue; } }
      k.click(); R.steps++; const key = X && X.s ? [X.ph, X.s.clock, X.s.yl, X.s.down, X.log && X.log.length].join() : ''; if (key === last) same++; else same = 0; last = key; if (same > 400) { R.bad.push('no progress in ' + key); break; }
      await new Promise(r => setTimeout(r, 0));
    }
    const L = (window.Games.X || {}).log || []; L.forEach(y => { R.grades[y.g] = (R.grades[y.g] || 0) + 1; }); R.bad = [...new Set(R.bad)].slice(0, 12); return R;
  }, [secs, kind]).catch(e => ({ crash: e.message.slice(0, 300) }));
  console.log(kind, phone ? 'phone' : '', JSON.stringify(out)); errs.forEach(e => console.log('  ERR', e)); await b.close(); process.exit(out.crash || (out.bad || []).length || errs.length ? 1 : 0);
})();
