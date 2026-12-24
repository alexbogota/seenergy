#!/usr/bin/env python3
"""Preview pictures for social networks (public/og/*.png, 1200 x 630), made from the built site in dist/.
Run after `npm run build` when pages were added or renamed, then build again:  python3 scripts/make-og.py [part of a path]
Needs Python with playwright and Pillow, and Google Chrome. Not part of the build on GitHub: the pictures are in the repository.
"""
import base64, functools, http.server, io, os, pathlib, sys, threading
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST, OUT = ROOT / 'dist', ROOT / 'public' / 'og'
OUT.mkdir(parents=True, exist_ok=True)
only = sys.argv[1] if len(sys.argv) > 1 else ''
font = base64.b64encode((ROOT / 'node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2').read_bytes()).decode()

class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=str(DIST)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{srv.server_address[1]}'

SKY = {'day': ('#dceff6', '#0f2a33', '#f6b73c', '#0f2a33', '#0f2a33'), 'golden': ('#ffc940', '#0f2a33', '#ffffff', '#0f2a33', '#0f2a33'), 'night': ('#0f2a33', '#ecf4f5', '#f6b73c', 'none', '#ecf4f5')}
pages = sorted('/' + str(p.parent.relative_to(DIST)).replace('.', '') + ('/' if p.parent != DIST else '') for p in DIST.rglob('index.html'))
pages = [('/' if p in ('/', '//') else p) for p in pages if '/go/' not in p]

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    src = b.new_page(viewport={'width': 1360, 'height': 900})
    card = b.new_page(viewport={'width': 1200, 'height': 630})
    for path in pages:
        if only and only not in path: continue
        src.goto(base + path, wait_until='networkidle')
        d = src.evaluate("""() => { const h = document.querySelector('h1').textContent.trim(); const sky = document.body.className;
          const a = document.querySelector('.artfig svg, #sunbox svg, .suns svg, .prose .scale svg, #art svg, .scale .row svg, #bld, #day svg, #sq svg, .idx svg, .three svg');
          let s = ''; if (a) { const c = a.cloneNode(true); c.removeAttribute('style'); c.removeAttribute('width'); c.removeAttribute('height'); s = c.outerHTML; }
          const v = a ? a.viewBox.baseVal : null; return { h, sky, s, w: v ? v.width : 0, hh: v ? v.height : 0 }; }""")
        if not d['s']:  # text pages: the stairs of the site icon
            q = ''.join(f'<path class="make" d="M{x * 14} {y * 14}h12v12h-12z"/>' for x, y in [(0, 5), (1, 5), (2, 5), (3, 5), (4, 5), (5, 5), (1, 4), (2, 4), (3, 4), (4, 4), (5, 4), (2, 3), (3, 3), (4, 3), (5, 3), (3, 2), (4, 2), (5, 2), (4, 1), (5, 1), (5, 0)])
            d.update(s=f'<svg viewBox="-1 -1 84 84">{q}</svg>', w=84, hh=84)
        bg, fg, make, edge, used = SKY.get(d['sky'], SKY['day'])
        title = d['h']
        size = 92 if len(title) < 24 else 78 if len(title) < 40 else 64 if len(title) < 60 else 56
        # a drawing keeps its proportions inside a box of 430 x 430
        k = min(430 / d['w'], 430 / d['hh']) if d['w'] else 0
        k = min(k, 3.4)
        mark = ''.join(f'<span style="font-stretch:{round(62 + i / 9 * 63)}%">{c if c != " " else "&nbsp;"}</span>' for i, c in enumerate('See Energy'))
        card.set_content(f"""<html><head><style>@font-face{{font-family:A;src:url(data:font/woff2;base64,{font}) format('woff2');font-weight:100 900;font-stretch:62% 125%}}
          *{{box-sizing:border-box}}body{{margin:0;width:1200px;height:630px;background:{bg};color:{fg};font-family:A;position:relative;overflow:hidden}}
          .t{{position:absolute;left:64px;top:60px;width:{640 if d['s'] else 1060}px;font-size:{size}px;line-height:1;font-weight:750;font-stretch:120%;letter-spacing:-.025em;text-wrap:balance}}
          .m{{position:absolute;left:64px;bottom:54px;font-size:40px;font-weight:760}} .u{{position:absolute;right:64px;bottom:58px;font-size:26px;font-stretch:88%;opacity:.8}}
          .a{{position:absolute;right:64px;top:0;height:560px;width:430px;display:flex;align-items:center;justify-content:flex-end}} .a svg{{display:block;width:{d['w'] * k}px;height:{d['hh'] * k}px;overflow:visible}}
          .use{{fill:{used}}} .make,.store,.lit{{fill:{make};stroke:{edge};stroke-width:1}} .off,.gone{{fill:none;stroke:{fg};stroke-opacity:.45}} .lost{{fill:{fg};fill-opacity:.25}} .case{{fill:none;stroke:{fg};stroke-width:2}} .no{{fill:none;stroke:{fg};stroke-opacity:.4}}</style></head>
          <body><div class="t">{title}</div><div class="a">{d['s']}</div><div class="m">{mark}</div><div class="u">seenergy.com</div></body></html>""")
        card.evaluate('document.fonts.ready')
        card.wait_for_timeout(60)
        im = Image.open(io.BytesIO(card.screenshot())).convert('RGB').quantize(96, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        name = path.strip('/').replace('/', '--') or 'home'
        im.save(OUT / f'{name}.png', optimize=True)
        print(name, (OUT / f'{name}.png').stat().st_size // 1024, 'KB')
    b.close()
