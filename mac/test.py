#!/usr/bin/env python3
"""Tries the app on this Mac, with a little server in the place of GitHub: it starts, takes new versions, goes back when one is broken, works without a
network, replaces itself, and runs from a disk image. Run python3 mac/build.py first. Pictures of the screen go to out/pictures/.

The test works on a copy with an id of its own, so the school that is installed on this Mac and its progress are left alone."""
import functools, http.server, json, os, plistlib, re, shutil, signal, socketserver, subprocess, sys, tempfile, threading, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build

ID = build.SCHOOL['id'] + '.test'; HOME = tempfile.mkdtemp(prefix='school-'); SERVED = HOME + '/served'; PICTURES = os.path.join(build.OUT, 'pictures'); MADE = os.path.join(build.OUT, build.NAME + '.app')

# this script goes into every page of the test. It counts its starts in the same place where progress is kept, looks for new versions all the time, and says what it sees
WATCH = """
window.addEventListener("load", () => setTimeout(() => {
  const tell = s => webkit.messageHandlers.update.postMessage(s), start = +(localStorage.getItem("test-starts") || 0) + 1; localStorage.setItem("test-starts", start); let told = "";
  tell(`note VERSION start ${start} at ${location.hash || "#"} with ${document.querySelectorAll("#view *").length} parts, font ${document.fonts.check("16px Archivo")}, clipboard ${!!navigator.clipboard}, ${localStorage.getItem("test-saves") || 0} saves`);
  let n = +localStorage.getItem("test-saves") || 0; setInterval(() => { localStorage.setItem("test-saves", ++n); tell("note saved " + n); }, 200);
  if (TOUCHED) document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  // a page that keeps moving on just when the new version comes in: the web engine forgets the reload over it
  if (RESTLESS) { const show = Update.show; Update.show = s => { show(s); if (!s.ready) return; const end = Date.now() + 1500, go = () => { location.hash = location.hash === "#play" ? "home" : "play"; if (Date.now() < end) setTimeout(go); }; go(); }; }
  setInterval(() => {
    tell("look"); const b = document.getElementById("update-now"), card = document.getElementById("app-card"), seen = `${b ? "button" : "no button"}, ${card ? card.textContent.trim().replace(/\\s+/g, " ") : "no card"}`; if (seen !== told) tell("note VERSION sees " + (told = seen));
    if (b && !window.leaving) { window.leaving = true; setTimeout(() => { location.hash = "library"; }, 4000); }
  }, 1000);
  if (PAGE) location.hash = PAGE;
}, 300));
"""

def version(v, touched=False, page='', broken=False, restless=False):
    files = build.site(); files['js/mac-test.js'] = WATCH.replace('VERSION', v).replace('TOUCHED', json.dumps(touched)).replace('RESTLESS', json.dumps(restless)).replace('PAGE', json.dumps(page)).encode()
    files['index.html'] = files['index.html'].replace(b'</body>', b'<script src="js/mac-test.js"></script></body>')
    if broken: files['js/app.js'] = b'throw new Error("this version is broken")'
    return build.pack(files, v, '2026-01-01')

def copy(packed, level, folder):
    """A copy of the finished app with another id, version and level."""
    path = os.path.join(folder, build.NAME + '.app'); shutil.rmtree(path, ignore_errors=True); os.makedirs(folder, exist_ok=True); subprocess.run(['ditto', MADE, path], check=True)
    with open(path + '/Contents/Resources/school.pack', 'wb') as f: f.write(packed)
    with open(path + '/Contents/Info.plist', 'rb') as f: info = plistlib.load(f)
    info.update(CFBundleIdentifier=ID, SchoolLevel=level)
    with open(path + '/Contents/Info.plist', 'wb') as f: plistlib.dump(info, f)
    build.sign(path); return path

def offer(v, packed, level=1, app=None, damaged=False):
    """What the server says is the newest release, built the same way as the real one."""
    os.makedirs(f'{SERVED}/{v}', exist_ok=True); os.makedirs(SERVED + '/latest', exist_ok=True)
    with open(f'{SERVED}/{v}/school.pack', 'wb') as f: f.write(packed)
    news = {'version': v, 'date': '2026-01-01', 'pack': build.part(f'{SERVED}/{v}/school.pack', f'../{v}/school.pack')}
    if damaged: news['pack']['sha256'] = '0' * 64
    if app: build.zipped(app, f'{SERVED}/{v}/app.zip'); news['app'] = {'level': level, **build.part(f'{SERVED}/{v}/app.zip', f'../{v}/app.zip')}
    with open(SERVED + '/latest/new', 'w') as f: json.dump(news, f)
    os.replace(SERVED + '/latest/new', SERVED + '/latest/update.json')

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_): pass
class Local(http.server.ThreadingHTTPServer):
    def server_bind(self): socketserver.TCPServer.server_bind(self); self.server_name, self.server_port = self.server_address   # without looking for a name, which makes macOS ask for permission
class Server:
    def __enter__(self): self.s = Local(('127.0.0.1', 0), functools.partial(Quiet, directory=SERVED)); threading.Thread(target=self.s.serve_forever, daemon=True).start(); Server.port = self.s.server_port; return self
    def __exit__(self, *_): self.s.shutdown(); self.s.server_close()

ENGINE = os.environ.get('ENGINE')

class App:
    """One run of the app, started the way a double click starts it."""
    count = 0; starts = 0; saves = 0
    def __init__(self, path): self.path = path; App.count += 1; self.log = f'{HOME}/run{App.count}.txt'; open(self.log, 'w').close()
    def __enter__(self):
        # ENGINE: a folder with another web engine. npx playwright@1.48.2 install webkit brings one of October 2024, and the app then runs on it like on a Mac that never got its updates
        extra = [x for k in ('DYLD_FRAMEWORK_PATH', 'DYLD_LIBRARY_PATH') for p in ('', '__XPC_') for x in ('--env', f'{p}{k}={ENGINE}')] if ENGINE else []
        print(f'run {App.count}: {self.path}'); subprocess.run(['open', '-n', '-F', *extra, '--stderr', self.log, self.path, '--args', '-feed', f'http://localhost:{Server.port}/latest/update.json'], check=True); return self
    def __exit__(self, kind, *_):
        if kind: picture('failed'); print(self.said())
        for pid in self.pids(): os.kill(pid, signal.SIGTERM)
        end = time.time() + 10
        while self.pids() and time.time() < end: time.sleep(.1)
        if self.pids(): [os.kill(p, signal.SIGKILL) for p in self.pids()]; raise SystemExit('The app did not stop when it was asked to.')
        if kind: return
        # nothing that the page has saved may get lost: not with a new version, and not when the app is quit and opened again right away
        lines = self.said(); starts = [int(n) for n in re.findall(r' start (\d+) at ', lines)]; found = re.findall(r'(\d+) saves', lines); saved = re.findall(r'page: saved (\d+)', lines)
        # a start that was stopped before the page could report it leaves a gap; a number that comes again is lost progress
        if starts and (starts[0] <= App.starts or starts != list(range(starts[0], starts[0] + len(starts)))): raise SystemExit(f'Progress was lost: after {App.starts} starts came {starts}.\n{lines}')
        if found and int(found[0]) < App.saves - 2:   # the page goes on for a blink after the app was asked to stop
            raise SystemExit(f'Progress was lost: {App.saves} saves before, {found[0]} now.\n{lines}')
        App.starts = starts[-1] if starts else App.starts; App.saves = int(saved[-1]) if saved else App.saves; print(f'  ok   nothing lost in {App.starts} starts and {App.saves} saves')
    def pids(self): return [int(p) for p in subprocess.run(['pgrep', '-f', self.path + '/Contents/MacOS/'], capture_output=True, text=True).stdout.split()]
    def said(self):
        with open(self.log, encoding='utf-8', errors='replace') as f: return f.read()
    def hears(self, words, seconds=30):
        """Waits until the log of this run has these words (a regular expression)."""
        end = time.time() + seconds
        while time.time() < end:
            m = re.search(words, self.said())
            if m: print('  ok   ' + m[0].splitlines()[-1]); return m
            if time.time() > end - seconds + 5 and not self.pids(): raise SystemExit(f'The app is not running, while waiting for: {words}')
            time.sleep(.2)
        raise SystemExit(f'Waited {seconds} seconds for: {words}')
    def never(self, words):
        if re.search(words, self.said()): raise SystemExit(f'This should not have happened: {words}')
        print(f'  ok   not: {words}')

def picture(name):
    os.makedirs(PICTURES, exist_ok=True); subprocess.run(['screencapture', '-x', f'{PICTURES}/{name}.png'], stderr=subprocess.DEVNULL)

def tidy():
    subprocess.run(['defaults', 'delete', ID], stderr=subprocess.DEVNULL)
    for place in ('Application Support', 'WebKit', 'Caches', 'HTTPStorages'): shutil.rmtree(os.path.expanduser(f'~/Library/{place}/{ID}'), ignore_errors=True)
    shutil.rmtree(os.path.expanduser(f'~/Library/Saved Application State/{ID}.savedState'), ignore_errors=True)


def main():
    print('macOS', subprocess.run(['sw_vers', '-productVersion'], capture_output=True, text=True).stdout.strip(), os.uname().machine); tidy()
    app = copy(version('1.0.0', restless=True), 1, HOME + '/place')
    with Server():
        offer('1.0.0', version('1.0.0'))
        with App(app) as a:
            a.hears('started 1.0.0'); a.hears(r'1\.0\.0 start 1 at # with \d\d+ parts, font true, clipboard true'); a.hears('newest 1.0.0'); time.sleep(2); picture('1 first start'); a.never('kept')
            # a new version arrives while the app is open, and nobody has touched anything. It gets through although the page moves on in the same moment
            offer('1.0.1', version('1.0.1', touched=True)); a.hears('kept 1.0.1'); a.hears('started 1.0.1'); a.hears(r'1\.0\.1 start 2'); a.never('did not start')
            # somebody is using it now: the page only gets a button, and the switch comes with the next page
            offer('1.0.2', version('1.0.2')); a.hears('kept 1.0.2'); a.hears('1.0.1 sees button'); time.sleep(1.5); a.never('shows 1.0.2'); picture('2 a new version is ready'); a.hears('started 1.0.2'); a.hears(r'1\.0\.2 start 3 at #library')
            offer('1.0.3', version('1.0.3'), damaged=True); a.hears('looking failed: The download was damaged'); a.never('kept 1.0.3')
    with App(app) as a:   # no server, so no network
        a.hears('started 1.0.2'); a.hears(r'1\.0\.2 start 4'); a.hears('looking failed: GitHub did not answer')
    with Server():
        offer('1.0.4', version('1.0.4', broken=True))   # it came out while the app was closed, and it does not start
        with App(app) as a: a.hears('kept 1.0.4'); a.hears('page: .*this version is broken'); a.never('started 1.0.4'); a.hears('1.0.4 did not start', 40); a.hears(r'started 1\.0\.2[\s\S]*started 1\.0\.2|did not start[\s\S]*started 1\.0\.2'); time.sleep(3); assert a.said().count('kept 1.0.4') == 1
        with App(app) as a:
            a.hears('started 1.0.2'); time.sleep(3); a.never('1.0.4 did not start'); offer('1.0.5', version('1.0.5', page='you')); a.hears('started 1.0.5'); a.hears(r'1\.0\.5 sees no button, The Mac app.*Up to date'); picture('3 the card')
        # a newer app that is damaged: the old one stays, says so, and does not try the same one again
        broken = copy(version('1.0.5', page='you'), 2, HOME + '/broken')
        with open(broken + '/Contents/Resources/school.pack', 'ab') as f: f.write(b'x')
        offer('1.0.5', version('1.0.5', page='you'), 2, broken)
        with App(app) as a: a.hears('app 2 is damaged'); a.hears('1.0.5 sees .*Download the app')
        with App(app) as a: a.hears('app 2 did not work before'); a.hears('1.0.5 sees .*Download the app'); a.never('app 2 is damaged')
        with open(app + '/Contents/Info.plist', 'rb') as f: assert plistlib.load(f)['SchoolLevel'] == 1
        # a good one takes the place of the old app and runs from the next start on
        offer('1.0.6', version('1.0.6', page='you'), 3, copy(version('1.0.6', page='you'), 3, HOME + '/new'))
        with App(app) as a: a.hears('kept 1.0.6'); a.hears('app 3 is in its place'); a.hears('started 1.0.6')
        with open(app + '/Contents/Info.plist', 'rb') as f: assert plistlib.load(f)['SchoolLevel'] == 3
        subprocess.run(['codesign', '--verify', '--deep', '--strict', app], check=True)
        with App(app) as a: a.hears('started 1.0.6'); a.hears('newest 1.0.6'); time.sleep(2); a.never('app 3')
        # an app that is started from its disk image can not replace itself, but the school in it is kept up to date all the same
        copy(version('1.0.0'), 1, HOME + '/image'); image = HOME + '/test.dmg'; build.image(f'{HOME}/image/{build.NAME}.app', image); mounted = HOME + '/mounted'; os.makedirs(mounted)
        subprocess.run(['hdiutil', 'attach', '-readonly', '-nobrowse', '-quiet', '-mountpoint', mounted, image], check=True)
        try:
            with App(f'{mounted}/{build.NAME}.app') as a: a.hears('started 1.0.6'); a.hears('app 3 has to be downloaded by hand'); a.hears('1.0.6 sees .*Download the app'); picture('4 from the disk image')
        finally: subprocess.run(['hdiutil', 'detach', '-force', '-quiet', mounted])
    print('all good')

if __name__ == '__main__':
    try: main()
    finally: tidy(); shutil.rmtree(HOME, ignore_errors=True)
