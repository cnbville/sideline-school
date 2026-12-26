#!/usr/bin/env python3
"""Films buttons of the finished app on this Mac while the real pointer comes, presses and goes. A picture shows a button at rest, and only a film shows that its
text turns soft or jumps while the pointer is on it.

python3 mac/build.py && python3 mac/film.py     needs Pillow and NumPy

The films are out/pictures/film-*.mov: at rest, from 1.6 s with the pointer on the button, at 2.5 s pressed, and from 3.6 s without the pointer. tools/reel.py puts
all their different frames into one picture. Other buttons: python3 mac/film.py 'courses|.bar .st-tabs a|1' 'home|.st-hero .st-btn|0'. BEFORE=file.css films every button twice, first with these rules added, to compare. It is no test."""
import json, os, subprocess, sys, time
WANTED = [x.split('|') for x in sys.argv[1:]]; del sys.argv[1:]; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build, painted, test

# the page, what to point at, and 1 when it gets pressed as well
SPOTS = WANTED or [['home', '.st-hero .st-btn.primary', 0], ['home', '.st-hero .st-btn.glass', 0], ['class', '.daily .st-btn', 0], ['courses', '.bar .st-tabs a[href="#play"]', 1],
         ['lesson-zero-goal', '.fd-bar .st-btn', 1], ['designer', '#ds-men button[aria-pressed="false"]', 1]]

# a small program for the pointer: "m 100 200" moves it, "d" presses and "u" lets go
POINTER = r"""
#include <ApplicationServices/ApplicationServices.h>
#include <stdio.h>
int main(void) {
  char what[16]; double x, y; setbuf(stdout, NULL); CGEventSourceRef s = CGEventSourceCreate(kCGEventSourceStateHIDSystemState);
  while (scanf("%15s %lf %lf", what, &x, &y) == 3) {
    CGEventRef e = CGEventCreateMouseEvent(s, what[0] == 'd' ? kCGEventLeftMouseDown : what[0] == 'u' ? kCGEventLeftMouseUp : kCGEventMouseMoved, CGPointMake(x, y), kCGMouseButtonLeft);
    if (what[0] != 'm') CGEventSetIntegerValueField(e, kCGMouseEventClickState, 1);
    CGEventPost(kCGHIDEventTap, e); CFRelease(e); puts("ok");
  }
  return 0;
}
"""

# the page goes to every button by itself, says where it is and waits until the film is over
TOUR = r"""
window.addEventListener("load", () => setTimeout(async () => {
  const tell = s => webkit.messageHandlers.update.postMessage("note " + s), wait = ms => new Promise(f => setTimeout(f, ms));
  if (!localStorage.getItem("tour")) { localStorage.setItem("tour", "1"); const S = STUDENT; for (const k in S) localStorage.setItem(k, typeof S[k] === "string" ? S[k] : JSON.stringify(S[k])); return location.reload(); }
  window.addEventListener("error", e => tell("ERROR " + e.message));
  const mark = document.body.appendChild(document.createElement("div")); mark.style.cssText = "position:fixed;inset:0;z-index:99999;background:#f0f"; await wait(1200); tell("mark " + innerHeight); await wait(2500); mark.remove();
  const old = document.createElement("style"); old.textContent = BEFORE; let n = 0;
  for (const [page, sel, press] of SPOTS) for (const before of old.textContent ? [1, 0] : [0]) {
    if (before) document.head.append(old); else old.remove();
    location.hash = "you"; await wait(300); location.hash = page; await wait(1200); const e = [...document.querySelectorAll(sel)].find(x => x.checkVisibility()); if (!e) { tell("missing " + page + " " + sel); continue; }
    e.scrollIntoView({ block: "center", behavior: "instant" }); await wait(500); const q = e.getBoundingClientRect();
    tell("film " + JSON.stringify({ name: `${String(++n).padStart(2, "0")}-${page}-${before ? "before" : "now"}`, press, text: e.textContent.trim().slice(0, 24), box: [q.left, q.top, q.width, q.height].map(Math.round) })); await wait(6400);
  }
  tell("done");
}, 700));
"""

def app():
    with open(os.path.join(painted.ROOT, 'tools', 'state.json'), encoding='utf-8') as f: student = f.read()
    before = open(os.environ['BEFORE'], encoding='utf-8').read() if os.environ.get('BEFORE') else ''
    files = build.site(); files['js/mac-test.js'] = TOUR.replace('SPOTS', json.dumps([[p, sel, int(press)] for p, sel, press in SPOTS])).replace('BEFORE', json.dumps(before)).replace('STUDENT', student).encode()
    files['index.html'] = files['index.html'].replace(b'</body>', b'<script src="js/mac-test.js"></script></body>'); return build.pack(painted.moving(files), '1.0.0', '2026-01-01')

def main():
    test.tidy(); packed = app(); path = test.copy(packed, 1, test.HOME + '/tour'); os.makedirs(test.PICTURES, exist_ok=True); tool = test.HOME + '/pointer'
    with open(tool + '.c', 'w', encoding='utf-8') as f: f.write(POINTER)
    subprocess.run(['clang', '-O1', '-framework', 'ApplicationServices', '-o', tool, tool + '.c'], check=True); hand = subprocess.Popen([tool], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
    def point(what, x, y): hand.stdin.write(f'{what} {x} {y}\n'); hand.stdin.flush(); hand.stdout.readline()
    X = Y = 0; at = 0
    with test.Server():
        test.offer('1.0.0', packed)
        with test.App(path) as a:
            quiet = time.time()
            while time.time() - quiet < 60:
                said = a.said(); i = said.find('page: ', at); j = said.find('\n', i)
                if i < 0 or j < 0: time.sleep(.01); continue
                line, at, quiet = said[i + 6:j], j, time.time()
                if line == 'done': break
                if line.startswith('mark '): X, Y, _ = painted.place(int(line[5:])); point('m', X + 5, Y + 300)
                if line.startswith(('missing', 'ERROR')): print('BAD ', line, flush=True)
                if not line.startswith('film '): continue
                s = json.loads(line[5:]); x, y, w, h = s['box']; m = 26; f = f"{test.PICTURES}/film-{s['name']}.mov"; print(s['name'], s['text'], s['box'], flush=True)
                r = subprocess.Popen(['screencapture', '-x', '-v', '-V', '4', '-R', f'{X + x - m},{Y + y - m},{w + 2 * m},{h + 2 * m}', f], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
                time.sleep(1.6); cx, cy = X + x + w - min(20, w / 2), Y + y + h - 7; point('m', X + x - 14, cy); time.sleep(.05); point('m', cx, cy); time.sleep(.9)
                if s['press']: point('d', cx, cy); time.sleep(.08); point('u', cx, cy)
                time.sleep(1.1); point('m', X + 5, Y + 300)
                try: r.wait(timeout=6)
                except subprocess.TimeoutExpired: r.kill(); print('BAD  the film did not end', flush=True)
    test.tidy(); hand.terminate()

if __name__ == '__main__': main()
