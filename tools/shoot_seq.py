#!/usr/bin/env python3
"""Play one slide like a speaker would and take pictures along the way.
Usage: shoot_seq.py out_dir slide token ...
Tokens: p (press right arrow), w<seconds> (wait in real time), s<name> (screenshot to out_dir/<name>.png),
        a (print window.__audio.level(), if a module exposes one),
        t<seconds> (frame-by-frame mode: advance the scene's clock by this much, paint the last frame).
Env: MANUAL=1 turns on frame-by-frame mode (use t, not w). Q=0.5 renders any three.js scene at half size (modules read window.__WORLD_SCALE).
     STEP=0.0333 is the clock step in frame-by-frame mode.
Example: MANUAL=1 shoot_seq.py shots/seq 0 t2 sA p t3 sB p t4 sC p t6 sD"""
import asyncio, os, sys, json
from playwright.async_api import async_playwright
BASE = 'http://127.0.0.1:8765/index.html'
MANUAL = os.environ.get('MANUAL') == '1'; Q = float(os.environ.get('Q', '1')); STEP = float(os.environ.get('STEP', '0.0333'))
async def main():
    out, slide, toks = sys.argv[1], sys.argv[2], sys.argv[3:]
    os.makedirs(out, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width': 1920, 'height': 1080})
        await pg.add_init_script(f"window.__MANUAL = {'true' if MANUAL else 'false'}; window.__WORLD_SCALE = {Q};")
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and '404' not in m.text else None)
        await pg.goto(f'{BASE}#/{slide}'); await pg.wait_for_timeout(1500)
        for t in toks:
            if t == 'p': await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(60)
            elif t == 'a': print('audio', json.dumps(await pg.evaluate('window.__audio ? window.__audio.level() : null')))
            elif t[0] == 'w': await pg.wait_for_timeout(int(float(t[1:]) * 1000))
            elif t[0] == 't': await pg.evaluate(f'window.__advance({float(t[1:])}, {STEP})'); await pg.wait_for_timeout(120)
            elif t[0] == 's': await pg.screenshot(path=f'{out}/{t[1:]}.png', timeout=120000)
        for e in errs: print('ERR', e)
        await b.close()
asyncio.run(main())
