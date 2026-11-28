#!/usr/bin/env python3
"""Walk the deck press by press with the layout audit on, and fail loudly on bad layout.

After every press: screenshot into shots/walk/NNN.png, read the boxes the canvas modules recorded
for the last frame (textBox, label, text, ft and zone in util.js record them while window.__AUDIT
is set), and report:
  GUTTER       type past the 140 px side gutters or the 96 / 1012 top and bottom lines
  SMALL        type under the 18 px floor
  TEXT x TEXT  two pieces of type touching
  TEXT x ZONE  type sitting on a graphic (a photo, a chart, a page). Type that is meant to sit on
               one names it: label(ctx, s, x, y, { on: 'zoneName' }) or ft(ctx, s, x, y, { on: 'zoneName' }).
Also reports page errors and any file that fails to load. Writes shots/walk.log (press -> Reveal
indices) and shots/audit.txt, and ends with "presses N  issues M". Target: issues 0.

Needs the static server: python3 -m http.server 8765 --bind 127.0.0.1
Usage: audit.py [wait_seconds]
Env:   ALLOW_MISSING=name1,name2   files allowed to 404 (an optional photograph not added yet)
       WORLD_SCALE=0.45            three.js scenes drawn smaller, since the test browser renders in software"""
import asyncio, os, sys
from playwright.async_api import async_playwright
BASE = os.environ.get('BASE', 'http://127.0.0.1:8765/index.html')
GUT = (140, 1780, 96, 1012)
FLOOR = 18
ALLOW = [s for s in os.environ.get('ALLOW_MISSING', '').split(',') if s]
SCALE = float(os.environ.get('WORLD_SCALE', '0.45'))
FLAGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']

def overlap(a, b, pad=1):
    return not (a['x'] + a['w'] - pad <= b['x'] + pad or b['x'] + b['w'] - pad <= a['x'] + pad or a['y'] + a['h'] - pad <= b['y'] + pad or b['y'] + b['h'] - pad <= a['y'] + pad)

def check(boxes):
    out = []
    texts = [b for b in boxes if b['kind'] == 'text']
    zones = [b for b in boxes if b['kind'] == 'zone']
    for i, a in enumerate(texts):
        if a['x'] < GUT[0] - 1 or a['x'] + a['w'] > GUT[1] + 1 or a['y'] < GUT[2] - 1 or a['y'] + a['h'] > GUT[3] + 1:
            out.append(f"  GUTTER  '{a['s']}' at ({a['x']:.0f},{a['y']:.0f}) {a['w']:.0f}x{a['h']:.0f}")
        if a.get('px', 99) < FLOOR:
            out.append(f"  SMALL   '{a['s']}' {a['px']}px")
        for b in texts[i + 1:]:
            if overlap(a, b):
                out.append(f"  TEXT x TEXT  '{a['s']}' ({a['x']:.0f},{a['y']:.0f})  <>  '{b['s']}' ({b['x']:.0f},{b['y']:.0f})")
        for z in zones:
            if overlap(a, z, 0) and a.get('on') != z['s']:
                out.append(f"  TEXT x ZONE  '{a['s']}' ({a['x']:.0f},{a['y']:.0f})  on  {z['s']} ({z['x']:.0f},{z['y']:.0f} {z['w']:.0f}x{z['h']:.0f})")
    return out

async def main():
    wait = float(sys.argv[1]) if len(sys.argv) > 1 else 2.6
    os.makedirs('shots/walk', exist_ok=True)
    for f in os.listdir('shots/walk'): os.remove(os.path.join('shots/walk', f))
    open('shots/walk.log', 'w').close()
    report = []
    async with async_playwright() as p:
        b = await p.chromium.launch(args=FLAGS)
        pg = await b.new_page(viewport={'width': 1920, 'height': 1080})
        await pg.add_init_script(f'window.__AUDIT = true; window.__WORLD_SCALE = {SCALE};')
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
        pg.on('response', lambda r: errs.append(f'{r.status} {r.url}') if r.status >= 400 and not any(s in r.url for s in ALLOW) and not r.url.endswith('favicon.ico') else None)
        await pg.goto(BASE); await pg.wait_for_timeout(2200)
        i = 0; total = 0
        async def snap(i):
            nonlocal total
            await pg.screenshot(path=f'shots/walk/{i:03d}.png', timeout=120000)
            state = await pg.evaluate('JSON.stringify(Reveal.getIndices())')
            boxes = await pg.evaluate('(() => { const B = window.__boxes || []; if (!B.length) return []; const f = Math.max(...B.map(b => b.f)); return B.filter(b => b.f === f); })()')
            issues = check(boxes)
            line = f'{i:03d} {state} boxes={len(boxes)}'
            report.append(line); open('shots/walk.log', 'a').write(f'{i} {state}\n')
            if issues:
                total += len(issues); report.extend(issues)
            print(line, ('ISSUES %d' % len(issues)) if issues else '', flush=True)
            return state
        await pg.wait_for_timeout(int(wait * 1000))
        last = await snap(0)
        while i < 400:
            await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(int(wait * 1000))
            state = await pg.evaluate('JSON.stringify(Reveal.getIndices())')
            if state == last: break
            i += 1; last = await snap(i)
        for e in errs: report.append('ERR ' + e); print('ERR', e)
        total += len(errs)
        await b.close()
    report.append(f'presses {i}  issues {total}')
    open('shots/audit.txt', 'w').write('\n'.join(report) + '\n')
    print(f'presses {i}  issues {total}')
asyncio.run(main())
