#!/usr/bin/env python3
"""Render script.md (and bio.md, if there is one) to a printable A4 script.pdf in the deck's type.
Each `## key` heading becomes "N · Key (presses)", read from the matching <section data-slide="key">
in index.html. [→] in the script prints as a small boxed arrow: the moment to press.
`# ` lines are the document title."""
import asyncio, html, re, os
from playwright.async_api import async_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..')

def slide_map():
    page = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    out = {}
    for i, m in enumerate(re.finditer(r'<section data-slide="(\w+)"(.*?)</section>', page, re.S)):
        key, inner = m.group(1), m.group(2)
        n = inner.count('class="step fragment"')
        out[key] = f'{i + 1} · {key.replace("_", " ").capitalize()}' + (f' ({n} press{"es" if n != 1 else ""})' if n else '')
    return out
SLIDES = slide_map()

def md(path):
    full = os.path.join(ROOT, path)
    if not os.path.exists(full): return ''
    out = []
    for block in re.split(r'\n\s*\n', open(full, encoding='utf-8').read()):
        b = block.strip()
        if not b: continue
        if b.startswith('# '): out.append(f'<h1>{html.escape(b[2:])}</h1>')
        elif b.startswith('## '): key = b[3:].strip(); out.append(f'<h2>{html.escape(SLIDES.get(key, key))}</h2>')
        else: out.append('<p>' + html.escape(b).replace('[→]', '<span class="cue">→</span>').replace('\n', '<br>') + '</p>')
    return '\n'.join(out)

bio = md('bio.md')
body = md('script.md') + (('<div class="page"></div>' + bio) if bio else '')
fonts = os.path.abspath(os.path.join(ROOT, 'vendor/fonts'))
page = f"""<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:Display;src:url(file://{fonts}/bricolage-grotesque-latin-500-normal.woff2)}}
@font-face{{font-family:Geist;src:url(file://{fonts}/geist-sans-latin-400-normal.woff2)}}
@font-face{{font-family:Geist;font-weight:600;src:url(file://{fonts}/geist-sans-latin-600-normal.woff2)}}
@page{{size:A4;margin:22mm 20mm}} body{{font-family:Geist,sans-serif;font-size:11.5pt;line-height:1.5;color:#1a1a1a}}
h1{{font-family:Display,sans-serif;font-weight:500;font-size:26pt;letter-spacing:-0.02em;margin:0 0 6pt}} h2{{font-family:Geist;font-weight:600;font-size:9.5pt;letter-spacing:0.14em;text-transform:uppercase;color:#736f6c;margin:22pt 0 6pt;page-break-after:avoid}}
p{{margin:0 0 9pt}} .cue{{display:inline-block;border:1px solid #1a1a1a;border-radius:3px;padding:0 4px;font-size:9pt;margin-right:2px;vertical-align:1px}} .page{{page-break-after:always}}
</style></head><body>{body}</body></html>"""
tmp = os.path.join(ROOT, 'shots', 'script.html'); os.makedirs(os.path.dirname(tmp), exist_ok=True); open(tmp, 'w', encoding='utf-8').write(page)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page()
        await pg.goto('file://' + os.path.abspath(tmp)); await pg.wait_for_timeout(600)
        await pg.pdf(path=os.path.join(ROOT, 'script.pdf'), format='A4', print_background=True)
        await b.close()
asyncio.run(main()); print('wrote script.pdf')
