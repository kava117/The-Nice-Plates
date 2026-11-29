#!/usr/bin/env python3
"""deck-backup.pdf: one page per slide, each slide at rest on its last press, at full quality.
This is the file to keep on a USB stick and to upload anywhere that takes slides as pictures.

A slide whose last state is not the one to print (a cold open that ends on black, say) picks its
press with data-backup="N" on its <section>. A slide that shows several pictures in turn lists the
presses to print, one page each: data-backup="2,4,6".
A slide whose module holds pictures that no press reaches (the demo's fallback) says how many with
data-stills="4", and the module's still(n) lays each one out; they print after the slide's own pages.
Needs the static server: python3 -m http.server 8765 --bind 127.0.0.1"""
import asyncio, os
from playwright.async_api import async_playwright
from PIL import Image
BASE = os.environ.get('BASE', 'http://127.0.0.1:8765/index.html')
FLAGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
async def main():
    os.makedirs('shots/backup', exist_ok=True)
    for old in os.listdir('shots/backup'): os.remove(os.path.join('shots/backup', old))
    async with async_playwright() as p:
        b = await p.chromium.launch(args=FLAGS)
        pg = await b.new_page(viewport={'width': 1920, 'height': 1080})
        await pg.add_init_script('window.__MANUAL = true;')          # frame by frame: every slide is stepped to rest before its picture
        await pg.goto(BASE); await pg.wait_for_timeout(2500)
        n = await pg.evaluate('Reveal.getTotalSlides()'); frames = []
        for h in range(n):
            fs = await pg.evaluate(f'(() => {{ const s = Reveal.getSlide({h}); const k = s.querySelectorAll(".fragment").length; return s.dataset.backup != null ? s.dataset.backup.split(",").map(v => parseInt(v, 10) - 1) : [k - 1]; }})()')
            for f in fs:
                await pg.evaluate(f'Reveal.slide({h}, 0, {f})'); await pg.wait_for_timeout(1400)
                await pg.evaluate('window.__advance(18, 1 / 30)'); await pg.wait_for_timeout(300)
                path = f'shots/backup/{h:02d}_{f + 1}.png'; await pg.screenshot(path=path, timeout=180000); frames.append(path); print(h, f + 1, flush=True)
            for k in range(1, await pg.evaluate(f'parseInt(Reveal.getSlide({h}).dataset.stills || "0", 10)') + 1):
                await pg.evaluate(f'window.__deck.active().still({k})'); await pg.evaluate('window.__advance(1, 1 / 30)'); await pg.wait_for_timeout(300)
                path = f'shots/backup/{h:02d}_s{k}.png'; await pg.screenshot(path=path, timeout=180000); frames.append(path); print(h, f'still {k}', flush=True)
        await b.close()
    ims = [Image.open(f).convert('RGB') for f in frames]
    ims[0].save('deck-backup.pdf', save_all=True, append_images=ims[1:], resolution=144)
    print('pages', len(ims))
asyncio.run(main())
