#!/usr/bin/env python3
"""Place real photographs into the deck.
Usage: photos.py slot=/path/to/file [slot=/path ...]
Slot names are whatever the modules ask for in slot(); press X in the deck to see a frame for any that is missing.
Each file is resized to at most 1800 px on the long side, and saved
as assets/photos/<slot>.jpg."""
import sys, os
from PIL import Image, ImageOps
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'assets', 'photos')
os.makedirs(OUT, exist_ok=True)
for arg in sys.argv[1:]:
    slot, path = arg.split('=', 1)
    im = Image.open(path)
    im = ImageOps.exif_transpose(im)
    if im.mode in ('RGBA', 'LA', 'P'):
        bg = Image.new('RGB', im.size, (255, 255, 235)); bg.paste(im.convert('RGBA'), mask=im.convert('RGBA').split()[-1]); im = bg
    im = im.convert('RGB')
    w, h = im.size
    k = min(1.0, 1800 / max(w, h))
    if k < 1: im = im.resize((round(w * k), round(h * k)), Image.LANCZOS)
    ext = 'jpg'
    out = os.path.join(OUT, f'{slot}.{ext}')
    if ext == 'png': im.save(out, optimize=True)
    else: im.convert('RGB').save(out, quality=88, optimize=True)
    print(slot, im.size, os.path.getsize(out))
