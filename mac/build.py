#!/usr/bin/env python3
"""Builds the Mac app of the school, and what the installed apps need to update themselves.

  python3 mac/build.py         everything into out/: the app, the .dmg, the .zip, school.pack and update.json (on a Mac with Apple's command line tools)
  python3 mac/build.py pack    only out/school.pack, the site as the app carries it (on any computer)

All that belongs to this school is in school.json. VERSION holds the first two numbers of the version. The third one counts up from the newest release on
GitHub. Installed apps fetch a new school.pack every time, and the whole app only when "level" in school.json has gone up."""
import datetime, hashlib, json, os, plistlib, re, shutil, subprocess, sys, time, zlib

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); OUT = os.path.join(ROOT, 'out')
OLDEST = '13.0'   # the oldest macOS the app runs on

def read(*path, mode='r'):
    with open(os.path.join(*path), mode, **({} if 'b' in mode else {'encoding': 'utf-8'})) as f: return f.read()
def run(*command, **more): return subprocess.run(command, check=True, **more)

SCHOOL = json.loads(read(HERE, 'school.json')); NAME = SCHOOL['name']; FILE = NAME.replace(' ', '-'); RELEASES = f"https://github.com/{SCHOOL['repository']}/releases"


# ---------- the site in one file ----------
def site():
    """Every file of the site by its path, with the font inside instead of on the network."""
    files = {}
    for base, inside in ((os.path.join(ROOT, 'site'), ''), (os.path.join(HERE, 'fonts'), 'fonts/')):
        for folder, _, names in os.walk(base):
            for n in names:
                if not n.startswith('.'): files[inside + os.path.relpath(os.path.join(folder, n), base).replace(os.sep, '/')] = read(folder, n, mode='rb')
    css, count = re.subn(rb'@import url\("https://fonts\.googleapis\.com[^;]*;', b'@import url("fonts/archivo.css");', files['showtime.css'])
    if count != 1: sys.exit('The font in showtime.css was not found, so the app would have no font of its own.')
    files['showtime.css'] = css
    files['index.html'] = b''.join(l for l in files['index.html'].splitlines(True) if b'fonts.googleapis.com' not in l and b'fonts.gstatic.com' not in l)
    return files

def pack(files, version, date):
    """One version of the school as the app reads it: a property list, compressed."""
    c = zlib.compressobj(9, zlib.DEFLATED, -15)
    return c.compress(plistlib.dumps({'version': version, 'date': date, 'menu': SCHOOL['menu'], 'files': files}, fmt=plistlib.FMT_BINARY)) + c.flush()


# ---------- numbers ----------
def newest():
    """What the newest release says about itself, or None before the first one."""
    r = run('curl', '-sSL', '--retry', '3', '-w', '\n%{http_code}', RELEASES + '/latest/download/update.json', capture_output=True, text=True).stdout.rsplit('\n', 1)
    if r[1] == '404': return None
    if r[1] != '200': sys.exit(f'GitHub answered with {r[1]} when asked for the newest release.')
    return json.loads(r[0])

def numbers(last):
    """The version and the level for this build, and a fingerprint of everything the app itself is made of."""
    first = read(ROOT, 'VERSION').strip(); level = SCHOOL.get('level', 1); ours = {k: v for k, v in SCHOOL.items() if k not in ('menu', 'level')}
    if not re.fullmatch(r'\d+\.\d+', first): sys.exit('VERSION has to hold two numbers, such as 3.7')
    made_of = hashlib.sha256(json.dumps(ours, sort_keys=True).encode() + b''.join(read(HERE, f, mode='rb') for f in ('main.m', 'build.py', 'icon.png'))).hexdigest()
    if not last: return first + '.0', level, made_of
    before, _, third = last['version'].rpartition('.')
    if [int(x) for x in first.split('.')] < [int(x) for x in before.split('.')]: sys.exit(f"VERSION says {first}, but {last['version']} is already out. Installed apps only take newer versions.")
    if level <= last['app']['level'] and last['app']['made_of'] != made_of: print('The app itself has changed. Apps that are installed keep the old one, because "level" in school.json is the same.', file=sys.stderr)
    return f"{first}.{int(third) + 1 if first == before else 0}", max(level, last['app']['level']), made_of


# ---------- the app ----------
def app(version, level, packed, out):
    """The app for both kinds of Mac, signed without an account at Apple."""
    path = os.path.join(out, NAME + '.app'); shutil.rmtree(path, ignore_errors=True); inside = os.path.join(path, 'Contents')
    os.makedirs(inside + '/MacOS'); os.makedirs(inside + '/Resources')
    run('clang', '-fobjc-arc', '-Os', '-Wall', '-Wextra', '-Wno-unused-parameter', '-arch', 'arm64', '-arch', 'x86_64', '-mmacosx-version-min=' + OLDEST, '-framework', 'Cocoa', '-framework', 'Security', '-framework', 'WebKit', os.path.join(HERE, 'main.m'), '-o', f'{inside}/MacOS/{NAME}')
    icons = os.path.join(out, 'icon.iconset'); shutil.rmtree(icons, ignore_errors=True); os.makedirs(icons)
    for n in (16, 32, 128, 256, 512):
        for scale, end in ((1, ''), (2, '@2x')): run('sips', '-z', str(n * scale), str(n * scale), os.path.join(HERE, 'icon.png'), '--out', f'{icons}/icon_{n}x{n}{end}.png', stdout=subprocess.DEVNULL)
    run('iconutil', '-c', 'icns', icons, '-o', inside + '/Resources/icon.icns'); shutil.rmtree(icons)
    with open(inside + '/Resources/school.pack', 'wb') as f: f.write(packed)
    with open(inside + '/Info.plist', 'wb') as f:
        plistlib.dump({'CFBundleDevelopmentRegion': 'en', 'CFBundleDisplayName': NAME, 'CFBundleExecutable': NAME, 'CFBundleIconFile': 'icon', 'CFBundleIdentifier': SCHOOL['id'], 'CFBundleInfoDictionaryVersion': '6.0', 'CFBundleName': NAME, 'CFBundlePackageType': 'APPL',
            'CFBundleShortVersionString': version, 'CFBundleVersion': version, 'LSApplicationCategoryType': 'public.app-category.education', 'LSMinimumSystemVersion': OLDEST, 'NSHighResolutionCapable': True, 'NSPrincipalClass': 'NSApplication',
            'NSHumanReadableCopyright': SCHOOL['about'] + '\nThe Archivo font is used under the SIL Open Font License.', 'NSAppTransportSecurity': {'NSAllowsLocalNetworking': True},   # for the test's own little server
            'SchoolAddress': SCHOOL['address'], 'SchoolFeed': RELEASES + '/latest/download/update.json', 'SchoolDownload': f'{RELEASES}/latest/download/{FILE}.dmg', 'SchoolLevel': level}, f)
    sign(path); return path

def sign(path):
    run('codesign', '--force', '--sign', '-', path); run('codesign', '--verify', '--deep', '--strict', path)

def zipped(path, file):
    if os.path.exists(file): os.remove(file)
    run('ditto', '-ck', '--keepParent', '--norsrc', '--noextattr', path, file)

def image(path, file):
    """The disk image: the app and a shortcut to Applications, side by side."""
    stage = file + '.stage'; shutil.rmtree(stage, ignore_errors=True); os.makedirs(stage)
    run('ditto', path, os.path.join(stage, os.path.basename(path))); os.symlink('/Applications', stage + '/Applications'); shutil.copy(os.path.join(HERE, 'DS_Store'), stage + '/.DS_Store')
    for again in (2, 1, 0):   # now and then macOS is still busy with the folder
        if not subprocess.run(['hdiutil', 'create', '-volname', NAME, '-srcfolder', stage, '-fs', 'HFS+', '-format', 'ULMO', '-ov', '-quiet', file]).returncode: break
        if not again: sys.exit('The disk image could not be made.')
        time.sleep(5)
    shutil.rmtree(stage)

def part(file, address):
    data = read(file, mode='rb'); return {'file': address, 'size': len(data), 'sha256': hashlib.sha256(data).hexdigest()}


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); version, level, made_of = numbers(newest()); date = datetime.date.today().isoformat(); packed = pack(site(), version, date); its = os.path.join(OUT, 'school.pack')
    with open(its, 'wb') as f: f.write(packed)
    if sys.argv[1:] != ['pack']:
        path = app(version, level, packed, OUT); zipped(path, f'{OUT}/{FILE}.zip'); image(path, f'{OUT}/{FILE}.dmg')
        # addresses are seen from releases/latest/download/, where the apps read this file; the parts always belong to exactly this release
        there = f'../../download/v{version}/'
        with open(os.path.join(OUT, 'update.json'), 'w') as f:
            json.dump({'version': version, 'date': date, 'pack': part(its, there + 'school.pack'), 'app': {'level': level, 'made_of': made_of, **part(f'{OUT}/{FILE}.zip', there + FILE + '.zip')}}, f, indent=1)
    print(version)
