#!/usr/bin/env python3
"""Does a push really reach an app that is already installed? Puts the release before the newest one into Applications, the way a person does it, opens it,
and waits until it shows the newest version, straight from GitHub. Then it quits the app and opens it again.

Only for GitHub's Macs, because it uses the real app and the place where it keeps the progress."""
import json, os, re, signal, subprocess, sys, tempfile, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build

HOME = tempfile.mkdtemp(prefix='school-'); APP = f'/Applications/{build.NAME}.app'

def install(version):
    image, mounted = HOME + '/school.dmg', HOME + '/mounted'; os.makedirs(mounted)
    build.run('curl', '-fsSL', '--retry', '3', '-o', image, f'{build.RELEASES}/download/v{version}/{build.FILE}.dmg')
    build.run('hdiutil', 'attach', '-readonly', '-nobrowse', '-quiet', '-mountpoint', mounted, image)
    build.run('ditto', f'{mounted}/{build.NAME}.app', APP); build.run('hdiutil', 'detach', '-force', '-quiet', mounted)

def pids(): return [int(p) for p in subprocess.run(['pgrep', '-f', APP + '/Contents/MacOS/'], capture_output=True, text=True).stdout.split()]

def start(name, *lines, seconds=60):
    """Opens the app and waits until its log has all these lines."""
    log = f'{HOME}/{name}.txt'; open(log, 'w').close(); build.run('open', '-n', '-F', '--stderr', log, APP); end = time.time() + seconds
    missing = lambda: [l for l in lines if not re.search(re.escape(l) + r'\b', build.read(log))]
    while missing() and time.time() < end: time.sleep(.2)
    print(f'--- {name}\n{build.read(log)}', flush=True)
    for pid in pids(): os.kill(pid, signal.SIGTERM)
    while pids(): time.sleep(.1)
    if missing(): sys.exit(f'Waited {seconds} seconds for: {", ".join(missing())}')

if __name__ == '__main__':
    if not os.environ.get('CI'): sys.exit("This is for GitHub's Macs. It would use the school that is installed here.")
    tags = [t['tagName'][1:] for t in json.loads(build.run('gh', 'release', 'list', '--repo', build.SCHOOL['repository'], '--limit', '2', '--json', 'tagName', capture_output=True, text=True).stdout)]; new, old = tags[0], tags[-1]
    # the address that the apps ask can still lead to the release before for a moment
    end = time.time() + 300
    while build.newest()['version'] != new:
        if time.time() > end: sys.exit(f'After 5 minutes the apps are still offered {build.newest()["version"]} and not {new}')
        time.sleep(5)
    print(f'{old} is installed, {new} is the newest', flush=True); install(old)
    # "shows", not "started": a new version that is there before the first page is ready is shown at once
    start('first start', f'shows {old}', f'newest {new}', *([f'kept {new}', f'started {new}'] if old != new else [])); start('second start', f'started {new}', f'newest {new}'); print('all good')
