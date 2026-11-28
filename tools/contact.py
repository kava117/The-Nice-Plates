#!/usr/bin/env python3
"""Contact sheet: many frames on one image, each labelled with its file name, so a whole slide's
motion (or the whole walk) can be checked at a glance. Look at the full-size frames as well:
a contact sheet hides 4 px overlaps, thin hairlines and soft type.
Usage: contact.py out.png frame1.png frame2.png ...    (or: contact.py out.png shots/walk/*.png)
Env:   COLS=4  WIDTH=480 (width of each tile)"""
import os, sys
from PIL import Image, ImageDraw
out, files = sys.argv[1], sys.argv[2:]
cols = int(os.environ.get('COLS', '4')); w = int(os.environ.get('WIDTH', '480')); h = w * 9 // 16; pad = 28
rows = (len(files) + cols - 1) // cols
sheet = Image.new('RGB', (cols * (w + 8) + 8, rows * (h + pad + 8) + 8), (40, 40, 42))
d = ImageDraw.Draw(sheet)
for i, f in enumerate(files):
    im = Image.open(f).convert('RGB').resize((w, h), Image.LANCZOS)
    x = 8 + (i % cols) * (w + 8); y = 8 + (i // cols) * (h + pad + 8)
    sheet.paste(im, (x, y + pad)); d.text((x + 2, y + 6), os.path.basename(f), fill=(230, 230, 225))
sheet.save(out); print('wrote', out, len(files), 'frames')
