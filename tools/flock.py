#!/usr/bin/env python3
"""Every painted bird on contact sheets, to look each one in the eye: flock.py  ->  shots/flock-1.png ..."""
import json, os, re, sys
from PIL import Image, ImageDraw
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = json.load(open(os.path.join(R, 'tools/painted.json'))); N = dict(re.findall(r"id:'(\w\w)',\s*name:'((?:[^'\\\\]|\\\\.)*)'", open(os.path.join(R, 'src/cards.js')).read()))
ids = sorted(D); cols, rows, w = 8, 7, 230
for pg in range((len(ids) - 1) // (cols * rows) + 1):
    im = Image.new('RGB', (cols * w, rows * w), '#8fa09a'); d = ImageDraw.Draw(im)
    for k, i in enumerate(ids[pg * cols * rows:(pg + 1) * cols * rows]):
        x, y, bw, bh = D[i]['at']['p'][:4]; b = Image.open(os.path.join(R, f'bird-{i}.webp')).convert('RGBA').crop((int(x), int(y), int(x + bw), int(y + bh))); b.thumbnail((w - 14, w - 28), Image.LANCZOS); X, Y = k % cols * w, k // cols * w
        im.paste(b, (X + (w - b.width) // 2, Y + w - 20 - b.height), b); d.text((X + 6, Y + w - 15), f'{i} {N.get(i, "")}', fill='#1b2a2a')
    im.save(os.path.join(R, f'shots/flock-{pg + 1}.png'))
print('sheets', pg + 1)
