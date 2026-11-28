#!/usr/bin/env python3
"""Inject script.md sections into <aside class="notes" data-script="..."> in index.html."""
import re, html
script = open('script.md').read()
sections = {}
for m in re.finditer(r'^## (\w+)\n(.*?)(?=^## |\Z)', script, re.S | re.M):
    sections[m.group(1)] = m.group(2).strip()
page = open('index.html').read()
def repl(m):
    key = m.group(1)
    body = sections.get(key, '')
    paras = [f'<p>{html.escape(p).replace("[→]", "<b>→</b>")}</p>' for p in body.split('\n\n') if p.strip()]
    return f'<aside class="notes" data-script="{key}">' + ''.join(paras) + '</aside>'
page2, n = re.subn(r'<aside class="notes" data-script="(\w+)">.*?</aside>', repl, page, flags=re.S)
open('index.html', 'w').write(page2)
print('injected', n, 'notes; missing:', [k for k in re.findall(r'data-script="(\w+)"', page) if k not in sections])
