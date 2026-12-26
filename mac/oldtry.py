"""A try: how does the engine of Safari 18.2 (Playwright 1.49, WebKit 18.2) draw glass on a real Mac? Pictures of the screen itself."""
import functools, http.server, json, os, subprocess, sys, threading, time
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
OUT = 'out/pictures'; os.makedirs(OUT, exist_ok=True)
CASES = r'''<!doctype html><meta charset=utf8><title>glass</title><style>
:root{--b:18px;color-scheme:dark}*{box-sizing:border-box}html,body{margin:0;background:#08090c;color:#f4f5f7;font:600 14px/1.2 Helvetica}
.room{position:relative;isolation:isolate;overflow:hidden;min-height:100vh;padding:10px 20px;background:#0a3a1f}
.room>i{position:absolute;z-index:-1;border-radius:50%;filter:blur(90px);opacity:.7;width:60vmax;height:60vmax;left:-15vmax;top:-20vmax;background:#16a34a}
.g{position:relative;background:rgba(255,255,255,.075);border-radius:20px;padding:8px 14px;margin-bottom:8px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}
.b{display:inline-flex;align-items:center;justify-content:center;min-height:34px;min-width:150px;border:0;border-radius:14px;font:inherit;color:#f4f5f7;background:rgba(255,255,255,.14);margin:4px 8px 4px 0}
.gv{-webkit-backdrop-filter:blur(calc(var(--b) * 2)) saturate(1.7);backdrop-filter:blur(calc(var(--b) * 2)) saturate(1.7)}.gl{-webkit-backdrop-filter:blur(40px) saturate(1.7);backdrop-filter:blur(40px) saturate(1.7)}
.f{-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px)}.v{-webkit-backdrop-filter:blur(var(--b));backdrop-filter:blur(var(--b))}.a{appearance:none;-webkit-appearance:none}
.bar{padding:8px 14px;margin-bottom:6px}
</style><div class=room><i></i>
<div class="g gv">1 panel with a variable: <button class="b f">blur 18px</button><button class="b v">blur with a variable</button><button class="b">no blur</button><button class="b f a">18px, no appearance</button></div>
<div class="g gl">2 panel without a variable: <button class="b f">blur 18px</button><button class="b v">blur with a variable</button><button class="b">no blur</button><button class="b f a">18px, no appearance</button></div>
<div class="g">3 panel without a blur: <button class="b f">blur 18px</button><button class="b v">blur with a variable</button><button class="b">no blur</button><button class="b f a">18px, no appearance</button></div>
4 on the page: <button class="b f">blur 18px</button><span class="b f">a span, 18px</span><a class="b f">a link, 18px</a><button class="b">no blur</button><br>
5 black 40%: <span class="b f" style="background:rgba(0,0,0,.4)">blur 18px</span><span class="b" style="background:rgba(0,0,0,.4)">no blur</span><span class="b f" style="background:rgba(255,255,255,.06)">white 6%</span><span class="b f" style="background:none">no surface</span>
<div class="bar f" style="background:rgba(8,9,12,.72)">6 a bar, 72% dark, 18px</div><div class="bar f" style="background:rgba(8,9,12,.86)">7 a bar, 86% dark, 18px</div><div class="bar v" style="background:rgba(8,9,12,.72)">8 a bar, 72% dark, with a variable</div>
</div>'''
def serve(folder):
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
        def do_GET(self):
            if self.path.startswith('/cases'): b = CASES.encode(); self.send_response(200); self.send_header('Content-Type', 'text/html'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
            else: super().do_GET()
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=folder)); threading.Thread(target=s.serve_forever, daemon=True).start(); return f'http://127.0.0.1:{s.server_address[1]}/'
def screen():
    subprocess.run(['screencapture', '-x', '/tmp/s.png'], check=True); return Image.open('/tmp/s.png').convert('RGB')
STATE = json.load(open('tools/state.json'))
with sync_playwright() as p:
    b = p.webkit.launch(headless=False); print('engine', b.version, flush=True)
    c = b.new_context(viewport={'width': 980, 'height': 560}, color_scheme='dark'); page = c.new_page(); base = serve('before'), serve('site')
    page.goto(base[0] + 'cases'); print(page.evaluate('navigator.userAgent')); page.bring_to_front(); page.evaluate("document.body.insertAdjacentHTML('beforeend', '<div id=mark style=\"position:fixed;inset:0;z-index:99;background:#f0f\"></div>')"); time.sleep(1.5)
    a = np.asarray(screen()).astype(int); on = (a[..., 0] > 180) & (a[..., 1] < 90) & (a[..., 2] > 180); xs, ys = np.nonzero(on.sum(0) > 100)[0], np.nonzero(on.sum(1) > 100)[0]; print('place', xs[:1], ys[:1], len(xs), len(ys), a.shape, flush=True)
    box = (int(xs[0]), int(ys[0]), int(xs[-1]) + 1, int(ys[-1]) + 1); shot = lambda name: (screen().crop(box).save(f'{OUT}/{name}.png'), print('picture', name, flush=True))
    page.evaluate("document.querySelector('#mark').remove()"); time.sleep(1); shot('cases')
    c.add_init_script('(s => { for (const k in s) if (!localStorage.getItem(k)) localStorage.setItem(k, typeof s[k] === "string" ? s[k] : JSON.stringify(s[k])); })(' + json.dumps(STATE) + ')')
    for n, url in (('before', base[0]), ('now', base[1])):
        page.goto(url + 'index.html#home'); page.wait_for_selector('#view h1'); time.sleep(1.5)
        for where in sys.argv[1:]:
            name, _, y = where.partition('@'); page.evaluate('([h, y]) => { location.hash = h; }', [name, y]); time.sleep(1.2); page.evaluate('y => scrollTo(0, y)', int(y or 0)); time.sleep(.6); shot(f'{n}-{name}')
    b.close()
