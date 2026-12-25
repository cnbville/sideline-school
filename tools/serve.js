// static server for the school while building: node serve.js <root> <port>. In a test: const { url, close } = await require("../serve.js")(dir)
const http = require('http'), fs = require('fs'), path = require('path');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2' };
const make = root => http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; if (!p.startsWith(root)) { r.writeHead(403); return r.end(); } fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(b); } }); });
module.exports = dir => new Promise(ok => { const s = make(path.resolve(dir)).listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/`, close: () => s.close() })); });
if (require.main === module) { const port = +process.argv[3] || 8099; make(path.resolve(process.argv[2])).listen(port, () => console.log('on', port)); }
