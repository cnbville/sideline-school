"""Puts the films of mac/film.py into one picture: every frame that differs from the one before it, with its second.
python3 tools/reel.py OUT.png film-*.mov     needs Pillow, ffmpeg and ffprobe"""
import glob, os, subprocess, sys, tempfile
from PIL import Image, ImageChops, ImageDraw
WIDE, MOST = 1500, 32
rows = []
for film in sys.argv[2:]:
    with tempfile.TemporaryDirectory() as d:
        when = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'frame=pts_time', '-of', 'csv=p=0', film], capture_output=True, text=True).stdout.split()
        subprocess.run(['ffmpeg', '-v', 'error', '-i', film, '-vsync', '0', d + '/%04d.png'], check=True); last, keep = None, []
        for i, name in enumerate(sorted(glob.glob(d + '/*.png'))):
            im = Image.open(name).convert('RGB')
            if last is not None and sum(ImageChops.difference(im, last).convert('L').histogram()[24:]) < 25: continue
            keep.append((float(when[i].strip(',')) if i < len(when) else -1, im)); last = im
    if not keep: continue
    w, h = keep[0][1].size; per = max(1, WIDE // (w + 6)); shown = keep[:MOST]; sheet = Image.new('RGB', (WIDE, 18 + -(-len(shown) // per) * (h + 20)), (40, 40, 60)); pen = ImageDraw.Draw(sheet)
    pen.text((4, 3), f'{os.path.basename(film)}: {len(when)} frames, {len(keep)} different', fill=(255, 220, 120))
    for i, (t, im) in enumerate(shown): x, y = i % per * (w + 6), 18 + i // per * (h + 20); sheet.paste(im, (x, y + 12)); pen.text((x + 2, y), f'{t:.2f}', fill=(200, 255, 200))
    rows.append(sheet); print(os.path.basename(film), len(when), 'frames,', len(keep), 'different')
big = Image.new('RGB', (WIDE, sum(r.height for r in rows))); y = 0
for r in rows: big.paste(r, (0, y)); y += r.height
big.save(sys.argv[1]); print(sys.argv[1], big.size)
