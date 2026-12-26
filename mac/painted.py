#!/usr/bin/env python3
"""Walks through every page of the school in the finished app on this Mac and looks at the screen itself: each text that the page says is there has to be
painted. The web engine of a Mac can leave out parts of a page without an error, and a test that only asks the page does not see that.

python3 mac/build.py && python3 mac/painted.py [part/parts] [only,these,pages]     needs Pillow and NumPy

One part of three takes about seven minutes. out/pictures/ gets sheets with small pictures of everything it saw, and a large one of every place where
something is missing. LOOK=home-0,you-1 also keeps large pictures of these stops. The pages come from tools/pages.js, the student from tools/state.json.
GitHub's Macs are set to "Reduce motion", most others are not. The walk sees the normal movement, CALM=1 the reduced one. They also have the newest web engine,
and many others do not: with ENGINE the app runs on an older one (see test.py)."""
import json, os, re, subprocess, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build, test
import numpy as np
from PIL import Image

PART, PARTS = [int(x) for x in (sys.argv[1] if len(sys.argv) > 1 else '1/1').split('/')]
ONLY = sys.argv[2].split(',') if len(sys.argv) > 2 else []
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# The page walks through the school by itself. At every stop it says where its texts are and stands still for a picture. When it moves on it says "go", with the
# texts that were not still there in the same place: in a game or a film something moves in the meantime
TOUR = r"""
window.addEventListener("load", () => setTimeout(async () => {
  const tell = s => webkit.messageHandlers.update.postMessage("note " + s), wait = ms => new Promise(f => setTimeout(f, ms));
  if (!localStorage.getItem("tour")) { localStorage.setItem("tour", "1"); const S = STUDENT; for (const k in S) localStorage.setItem(k, typeof S[k] === "string" ? S[k] : JSON.stringify(S[k])); return location.reload(); }
  window.addEventListener("error", e => tell("ERROR " + e.message)); window.addEventListener("unhandledrejection", e => tell("ERROR " + e.reason));
  tell("engine " + (CSS.supports("text-wrap", "pretty") ? "of Safari 26 or newer" : window.Iterator && Iterator.prototype.map ? "of Safari 18.4 or newer" : "older than Safari 18.4"));
  // something that is cut off on purpose, like a word only for screen readers
  const cut = (e, x, y) => {
    for (; e && e !== document.body; e = e.parentElement) {
      const s = getComputedStyle(e), q = e.getBoundingClientRect(); if (s.overflow === "visible" && s.clip === "auto" && s.clipPath === "none") continue;
      if (x < q.left || x > q.right || y < q.top || y > q.bottom) return true;
    }
    return false;
  };
  const texts = () => {
    const out = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), range = document.createRange();
    for (let n; (n = walk.nextNode()) && out.length < 160;) {
      const t = n.data.trim(), e = n.parentElement; if (t.length < 2 || !e || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      range.selectNodeContents(n); const b = range.getClientRects()[0]; if (!b || b.width < 10 || b.height < 9 || b.left < 0 || b.right > innerWidth || b.top < 0 || b.bottom > innerHeight) continue;
      const x = b.left + Math.min(b.width, 30) / 2, y = b.top + b.height / 2, at = document.elementFromPoint(x, y); if (!at || cut(e, x, y)) continue;
      if (e.contains(at) || at.contains(e) && getComputedStyle(at).position !== "fixed") out.push([Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height), t.slice(0, 24)]);
    }
    return out;
  };
  // where the page is on the screen: one picture of a page in one color
  const mark = document.body.appendChild(document.createElement("div")); mark.style.cssText = "position:fixed;inset:0;z-index:99999;background:#f0f"; await wait(1200); tell("mark " + innerHeight); await wait(2500); mark.remove();
  const only = CHOSEN; for (const page of (PAGES)().filter((x, i) => only.length ? only.includes(x) : i % PARTS === PART - 1)) {
    location.hash = page; await wait(1000);
    for (let k = 0; k < 6; k++) {
      const y = Math.round(k * innerHeight * .8), end = document.documentElement.scrollHeight - innerHeight; if (k && y - innerHeight * .8 >= end) break;
      if (k) { window.scrollTo({ top: y, behavior: "instant" }); await wait(380); }
      const now = texts(); tell("stop " + JSON.stringify({ page, k, w: innerWidth, h: innerHeight, texts: now })); await wait(700);
      const still = new Set(texts().map(String)); tell("go " + JSON.stringify(now.flatMap((t, i) => still.has(String(t)) ? [] : [i]))); await wait(50);
    }
  }
  tell("done");
}, 700));
"""

def moving(files):
    """The same files on a Mac that is not set to "Reduce motion": their question whether it is gets a no."""
    for name in files:
        if name.endswith(('.css', '.js')): files[name] = re.sub(rb'prefers-reduced-motion: ?reduce\)', b'prefers-reduced-motion: reduce) and (max-width: 1px)', files[name])
    return files

def app():
    """The app that build.py made, with the walk in its page."""
    text = {}
    for name in ('state.json', 'pages.js'):
        with open(os.path.join(ROOT, 'tools', name), encoding='utf-8') as f: text[name] = f.read()
    pages = re.search(r'^module\.exports = (.*?);\n', text['pages.js'], re.S | re.M)[1]
    tour = TOUR.replace('PAGES', pages).replace('PARTS', str(PARTS)).replace('PART', str(PART)).replace('CHOSEN', json.dumps(ONLY)).replace('STUDENT', text['state.json'])
    files = build.site(); files['js/mac-test.js'] = tour.encode(); files['index.html'] = files['index.html'].replace(b'</body>', b'<script src="js/mac-test.js"></script></body>')
    return build.pack(files if os.environ.get('CALM') else moving(files), '1.0.0', '2026-01-01')

def picture():
    path = test.HOME + '/screen.png'; subprocess.run(['screencapture', '-x', path], check=True)
    return Image.open(path).convert('RGB')

def place(height):
    """Left, top and scale of the page on the screen, from a picture of the page in one color."""
    c = np.asarray(picture()).astype(int); on = (c[..., 0] > 180) & (c[..., 1] < 90) & (c[..., 2] > 180)
    xs, ys = np.nonzero(on.sum(0) > 200)[0], np.nonzero(on.sum(1) > 200)[0]
    return int(xs[0]), int(ys[0]), (int(ys[-1]) + 1 - int(ys[0])) / height

def standing(said):
    """What the page said about the stop where it stands right now, or None while it is on its way."""
    at = said.rfind('page: stop '); end = said.find('\n', at)
    return said[at + 11:end] if at >= 0 and end >= 0 and 'page: go' not in said[at:] else None

def moved(app, stop):
    """The numbers of the texts that did not stay where they were at this stop. The page says it when it goes on."""
    till = time.time() + 5
    while time.time() < till:
        said = app.said(); at = said.find('page: go ', said.rfind('page: stop ' + stop)); end = said.find('\n', at)
        if at >= 0 and end >= 0: return set(json.loads(said[at + 9:end]))
        time.sleep(.03)
    return set()

def engine(said):
    """Says which web engine the app runs on, and stops when it is not the one it was given."""
    print('the engine is ' + said.split('page: engine ')[1].split('\n')[0]); own = os.path.basename(test.ENGINE or '')
    used = [x for x in subprocess.run(['ps', '-axo', 'args'], capture_output=True, text=True).stdout.split('\n') if 'com.apple.WebKit.WebContent' in x]; print('  ' + '\n  '.join(used))
    if own and not any(f'/{own}/' in x for x in used): sys.exit(f'the app does not run on {test.ENGINE}')

def main():
    test.tidy(); packed = app(); path = test.copy(packed, 1, test.HOME + '/tour'); os.makedirs(test.PICTURES, exist_ok=True)
    seen = texts = 0; bad = []; small = []; where = last = None
    with test.Server():
        test.offer('1.0.0', packed)
        with test.App(path) as a:
            quiet = time.time()
            while 'page: done' not in a.said():
                time.sleep(.03); said = a.said(); stop = standing(said)
                if not where and 'page: mark ' in said: engine(said); where = X, Y, Z = place(int(said.split('page: mark ')[1].split('\n')[0])); print(f'the page begins at {X}, {Y}, and one of its pixels is {Z:.2f} on the screen', flush=True)
                if time.time() - quiet > 60: bad.append('the walk stopped'); break
                if not stop or stop == last: continue
                last = stop; quiet = time.time(); im = picture()
                if standing(a.said()) != stop: continue  # the page went on in the meantime, so the picture shows something else
                s = json.loads(stop); name = f"{s['page']}-{s['k']}"; grey = np.asarray(im.convert('L')).astype(int); gone = []; seen += 1; texts += len(s['texts'])
                for i, (x, y, w, h, _) in enumerate(s['texts']):
                    c = grey[int(Y + y * Z):int(Y + (y + h) * Z), int(X + x * Z):int(X + (x + w) * Z)]
                    if c.size and np.percentile(c, 99.5) - np.percentile(c, .5) < 16: gone.append(i)
                page = im.crop((X, Y, X + int(s['w'] * Z), Y + int(s['h'] * Z))); small.append(page.resize((400, int(400 * s['h'] / s['w']))))
                if name in os.environ.get('LOOK', '').split(','): page.save(f'{test.PICTURES}/look-{name}.jpg', quality=82)
                if gone: gone = [s['texts'][i][4] for i in sorted(set(gone) - moved(a, stop))]
                if gone: bad.append(f"{name}: {len(gone)} of {len(s['texts'])} texts are not on the screen: {gone[:6]}"); print('BAD  ' + bad[-1], flush=True); page.save(f'{test.PICTURES}/missing-{name}.jpg', quality=70)
            said = a.said(); stops = said.count('page: stop '); bad += [line for line in said.split('\n') if 'page: ERROR' in line]
    test.tidy()
    for n in range(0, len(small), 24):
        part = small[n:n + 24]; w, h = part[0].size; sheet = Image.new('RGB', (w * 4 + 12, (h + 4) * -(-len(part) // 4)), (90, 90, 90))
        for i, im in enumerate(part): sheet.paste(im, (i % 4 * (w + 4), i // 4 * (h + 4)))
        sheet.save(f'{test.PICTURES}/walk-{PART}-{n // 24:02}.jpg', quality=70)
    if seen < stops * .8: bad.append('this Mac was too slow, too many stops have no picture')
    print(f'{texts} texts at {seen} of {stops} stops looked at'); print('\n'.join('BAD  ' + b for b in bad) or 'all good'); sys.exit(1 if bad else 0)

if __name__ == '__main__': main()
