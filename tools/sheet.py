#!/usr/bin/env python3
"""Contact sheet of named frames: sheet.py out.png dir A B C ... (3 across, letter in the corner)."""
import sys
from PIL import Image, ImageDraw
out, d, names = sys.argv[1], sys.argv[2], sys.argv[3:]
W, H, C = 640, 360, 3; rows = (len(names) + C - 1) // C
sh = Image.new('RGB', (C * W + (C + 1) * 6, rows * H + (rows + 1) * 6), (40, 40, 40))
for k, n in enumerate(names):
    im = Image.open(f'{d}/{n}.png').convert('RGB').resize((W, H)); dr = ImageDraw.Draw(im)
    dr.rectangle([0, 0, 8 + 8 * len(n), 18], fill=(220, 0, 0)); dr.text((5, 3), n, fill=(255, 255, 255))
    sh.paste(im, (6 + (k % C) * (W + 6), 6 + (k // C) * (H + 6)))
sh.save(out)
