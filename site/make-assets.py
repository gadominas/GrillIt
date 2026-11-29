#!/usr/bin/env python3
"""Refreshes the site's images from the repository site's output (run from the repository root)."""
import os, subprocess
from PIL import Image
import qrcode, qrcode.image.svg

S = 'site/assets/'
for d in ('screens', 'cards', 'media'): os.makedirs(S + d, exist_ok=True)
for n in ['01-feed', '02-grill', '03-card', '04-review', '05-regrill', '06-comments', '07-channels', '13-dark', '09-launch']:
    Image.open('docs/site/raw/' + n + '.png').convert('RGB').save(S + 'screens/' + n + '.webp', 'WEBP', quality=86, method=6)
for n in sorted(os.listdir('docs/screenshots')):
    Image.open('docs/screenshots/' + n).convert('RGBA').save(S + 'cards/' + n.replace('.png', '.webp'), 'WEBP', quality=88, method=6)
qrcode.make('https://gadominas.github.io/GrillIt/#install', image_factory=qrcode.image.svg.SvgPathImage, border=1).save(S + 'qr-install.svg')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '31.5', '-i', 'docs/media/intro.mp4', '-frames:v', '1', '-q:v', '3', S + 'media/poster.jpg'], check=True)
print('site assets refreshed')
