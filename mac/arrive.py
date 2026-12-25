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
    """Opens the app and waits until its log has all these lines, one after the other."""
    log = f'{HOME}/{name}.txt'; open(log, 'w').close(); build.run('open', '-n', '-F', '--stderr', log, APP); end = time.time() + seconds; words = r'[\s\S]*?'.join(re.escape(l) + r'\b' for l in lines)
    while not re.search(words, build.read(log)) and time.time() < end: time.sleep(.2)
    said = build.read(log); print(f'--- {name}\n{said}')
    for pid in pids(): os.kill(pid, signal.SIGTERM)
    while pids(): time.sleep(.1)
    if not re.search(words, said): sys.exit(f'Waited {seconds} seconds for: {", ".join(lines)}')

if __name__ == '__main__':
    if not os.environ.get('CI'): sys.exit("This is for GitHub's Macs. It would use the school that is installed here.")
    new = build.newest()['version']; tags = json.loads(build.run('gh', 'release', 'list', '--repo', build.SCHOOL['repository'], '--limit', '2', '--json', 'tagName', capture_output=True, text=True).stdout)
    old = tags[-1]['tagName'][1:]; print(f'{old} is installed, {new} is the newest'); install(old)
    start('first start', f'started {old}', f'newest {new}', *([f'kept {new}', f'started {new}'] if old != new else [])); start('second start', f'started {new}', f'newest {new}'); print('all good')
