// A stand-in for the parts of claude.ai that the school uses, shared by several browser pages: each page is one signed-in person.
// The rules are the ones the school declares: everybody reads the class, each person writes only their own documents, and data/users/<id> is private.
// o.ack: how long a write is on its way, for a slow connection. Its change then arrives before the answer does. o.down: nothing can be saved. Both can change at any time
const SHARED = /^(class|posts|votes|weekly|tables|live)\/([^/]+)$/;
module.exports = function hub(o) {
  o = o || {}; const docs = new Map(), pages = [], stats = { tries: 0, writes: 0, refused: [], biggest: 0 }, wait = ms => new Promise(r => setTimeout(r, ms));
  const readable = (path, uid) => { const m = path.match(/^data\/users\/([^/]+)/); return !m || m[1] === uid; };
  async function push(path) { const d = docs.has(path) ? docs.get(path) : null; await wait(o.delay == null ? 15 : o.delay); await Promise.all(pages.filter(p => p.on && !p.page.isClosed() && readable(path, p.uid)).map(p => p.page.evaluate(([a, b]) => window.__push && window.__push(a, b), [path, d]).catch(() => {}))); }
  async function attach(page, who) {
    const me = { page, uid: who.uid, on: true, level: who.level || "interact" }; pages.push(me);
    await page.exposeFunction("__hub", async (op, path, data) => {
      if (!me.on) return { error: "unavailable" }; if (op === "list") return [...docs.entries()].filter(([k]) => k.startsWith(path + "/") && k.split("/").length === path.split("/").length + 1 && readable(k, me.uid)); if (op === "get") return readable(path, me.uid) && docs.has(path) ? docs.get(path) : null;
      const m = path.match(SHARED), own = m ? m[2] === me.uid : path.startsWith(`data/users/${me.uid}/`); if (!own || me.level === "view") { stats.refused.push(me.uid + " → " + path); return { error: "invalid_argument" }; }
      stats.tries++; if (o.ack) await wait(o.ack); if (o.down) return { error: "unavailable" }; stats.writes++; if (op === "delete") docs.delete(path); else { const s = JSON.stringify(data); stats.biggest = Math.max(stats.biggest, s.length); if (s.length > 262144) return { error: "invalid_argument" }; docs.set(path, JSON.parse(s)); } if (o.onWrite) o.onWrite(path, docs.get(path)); const all = push(path); if (o.ack) await all; return {};
    });
    await page.addInitScript(({ uid, level, names, owner }) => {
      const store = new Map(), subs = [], freeze = x => { if (x && typeof x === "object") { Object.values(x).forEach(freeze); Object.freeze(x); } return x; }, copy = x => JSON.parse(JSON.stringify(x)), meta = p => ({ fromCache: false, hasPendingWrites: !!p });
      const snap = (path, p) => ({ id: path.split("/").pop(), exists: store.has(path), data: () => store.has(path) ? freeze(copy(store.get(path))) : undefined, metadata: meta(p) }), under = c => [...store.keys()].filter(k => k.startsWith(c + "/") && k.split("/").length === c.split("/").length + 1).sort();
      const tell = (path, p) => subs.forEach(s => { if (s.doc === path) s.f(snap(path, p)); else if (s.col && path.startsWith(s.col + "/") && path.split("/").length === s.col.split("/").length + 1) s.f({ docs: under(s.col).map(k => snap(k)), size: under(s.col).length, metadata: meta(p) }); });
      window.__push = (path, d) => { if (d === null) store.delete(path); else store.set(path, d); tell(path); }; const bad = c => { const e = new Error(c); e.code = c; return e; };
      const write = async (op, path, d) => { if (path.split("/").length % 2) throw bad("invalid_argument"); const was = store.has(path) ? store.get(path) : undefined; if (op === "set") { if (!d || typeof d !== "object" || JSON.stringify(d) === undefined) throw bad("invalid_argument"); store.set(path, copy(d)); } else store.delete(path); tell(path, true); const r = await window.__hub(op, path, d && copy(d)); if (r && r.error) { if (was === undefined) store.delete(path); else store.set(path, was); tell(path); throw bad(r.error); } };
      const db = { doc: path => ({ set: d => write("set", path, d), delete: () => write("delete", path), get: async () => { const d = await window.__hub("get", path); if (d) store.set(path, d); return snap(path); }, onSnapshot: (f, e) => { const s = { doc: path, f }; window.__hub("get", path).then(d => { if (d && !store.has(path)) store.set(path, d); f(snap(path)); subs.push(s); }); return () => subs.splice(subs.indexOf(s), 1); } }), collection: path => ({ onSnapshot: (f, e) => { const s = { col: path, f }; window.__hub("list", path).then(a => { a.forEach(([k, d]) => { if (!store.has(k)) store.set(k, d); }); f({ docs: under(path).map(k => snap(k)), size: under(path).length, metadata: meta() }); subs.push(s); }); return () => subs.splice(subs.indexOf(s), 1); } }) };
      const user = { id: async () => uid, isOwner: async () => owner, can: async () => level !== "view", profiles: async ids => Object.fromEntries(ids.filter(i => names[i]).map(i => [i, { name: names[i], avatarUrl: "" }])) }; window.claude = { use: async n => n === "db" ? db : n === "user" ? user : null };
    }, { uid: who.uid, level: me.level, names: o.names || {}, owner: !!who.owner });
    return me;
  }
  return { docs, stats, attach, push };
};
