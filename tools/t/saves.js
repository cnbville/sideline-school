// The class on bad connections: many quick changes with random pauses, while answers take their time, arrive before or after the change itself, or fail.
// What was reported as saved has to be there, once and in order, and nothing else.
// node tools/t/saves.js [url]     Needs a server that serves site/. Works with every school that has Klass.edit and tools/fake-claude.js with "ack" and "down".
const { chromium } = require("playwright"), hubOf = require("../fake-claude.js"), url = process.argv.slice(2).find(a => /^http/.test(a)) || "http://localhost:8099/index.html";
(async () => {
  const b = await chromium.launch(); let bad = 0, n = 0, refused = 0; const say = (...a) => { bad++; console.log("BAD ", ...a); };
  await Promise.all([0, 15, 120, 400].map(async delay => {
    for (const ack of [0, 40, 250]) for (const drops of [0, .25]) {
      const at = `change after ${delay} ms, answer after ${ack} ms, ${drops * 100}% without a connection`, net = { names: { u1: "Alex" }, ack, delay }, hub = hubOf(net), c = await b.newContext(), p = await c.newPage(); p.on("pageerror", e => say(at, e.message));
      await hub.attach(p, { uid: "u1", owner: true }); await p.goto(url + "#class"); await p.waitForFunction(() => window.Store && window.Store.link() && window.Store.link().write); await p.waitForTimeout(500 + delay);
      const flip = drops && setInterval(() => { net.down = Math.random() < drops; }, 60), told = await p.evaluate(async () => {
        const told = [], all = []; for (let i = 1; i <= 24; i++) {
          all.push(window.Klass.edit("votes", v => { v.c = v.c || {}; const L = v.c.manyof1 || []; if (!L.some(m => m.at === i)) v.c.manyof1 = [...L, { t: "Number " + i, at: i }]; }, true).then(ok => { told.push([i, ok]); }));
          if (Math.random() < .5) await new Promise(r => setTimeout(r, Math.random() * 160));
        } await Promise.all(all); return told;
      });
      clearInterval(flip); net.down = false; await p.waitForTimeout(delay + ack + 300); const want = told.filter(x => x[1]).map(x => x[0]).sort((x, y) => x - y).join(), got = (((hub.docs.get("votes/u1") || {}).c || {}).manyof1 || []).map(m => m.at).join();
      n += told.length; refused += told.filter(x => !x[1]).length; if (want !== got) say(`${at}: saved were ${want}, there are ${got}`); await c.close();
    }
  }));
  await b.close(); console.log(`${n} changes, ${refused} without a connection: ${bad ? bad + " problems" : "good"}`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("BAD ", e.message.slice(0, 400)); process.exit(1); });
