"""Teste rápido do app inteiro. Uso: pip install playwright && playwright install chromium && python3 tests/smoke.py"""
import functools, hashlib, http.server, pathlib, re, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{server.server_port}/'
fails, errors = [], []

def ok(name, cond, info=''):
    print(('ok    ' if cond else 'FALHA ') + name + ('' if cond else f' | {info}'))
    if not cond: fails.append(name)

# tudo que o app usa precisa estar no service worker, e o nome do cache muda junto com o conteúdo
sw = (ROOT / 'sw.js').read_text(encoding='utf-8')
shell = re.findall(r"'([^']+)'", re.search(r'const F=\[(.*?)\]', sw).group(1))[1:]
used = re.findall(r'(?:src|href)="((?:js|css)/[^"]+)"', (ROOT / 'index.html').read_text(encoding='utf-8'))
files = [f.relative_to(ROOT).as_posix() for d in ('css', 'js') for f in (ROOT / d).rglob('*.*')]
ok('todos os arquivos no index.html', sorted(used) == sorted(files), set(files) ^ set(used))
ok('todos os arquivos no sw.js', set(files) <= set(shell), set(files) - set(shell))
digest = hashlib.sha1(b''.join((ROOT / f).read_bytes() for f in shell + ['assets/models/musculos-v1.glb'])).hexdigest()[:10]
ok('nome do cache atualizado', f"const C='carga-{digest}'" in sw, f"use 'carga-{digest}' no sw.js")

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    ctx = browser.new_context(viewport={'width': 384, 'height': 832})
    p = ctx.new_page(); p.set_default_timeout(8000)
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('response', lambda r: r.status >= 400 and errors.append(f'{r.status} {r.url}'))
    p.goto(URL); p.wait_for_timeout(1800)
    p.click('[data-a=wskip]'); p.click('[data-a=tpl][data-id=ppl]')

    for s in p.evaluate('Object.keys(screens)'):
        if s in ('split', 'day', 'session', 'review'): continue
        before = len(errors); p.evaluate('s => go(s)', s); p.wait_for_timeout(80)
        ok(f'tela {s}', len(errors) == before and p.inner_text('#view') != '', errors[before:])

    for theme in p.evaluate('Object.keys(THEMES)'):
        p.evaluate('t => { S.theme = t; save(); applyTheme() }', theme)
        ok(f'tema {theme}', p.evaluate('document.documentElement.dataset.theme') == theme)

    p.evaluate("go('train')")
    p.click('#view [data-a=start][data-id]:not([data-id=""])'); p.wait_for_timeout(400)
    p.fill('[data-f=w][data-i="0"][data-j="0"]', '40'); p.fill('[data-f=r][data-i="0"][data-j="0"]', '8')
    p.click('[data-a=check][data-i="0"][data-j="0"]'); p.click('[data-rest=skip]')
    p.click('#act [data-a=finish]'); p.click('#mbody [data-i="0"]'); p.wait_for_timeout(500)
    ok('treino salvo', p.evaluate('S.sessions.length') == 1)
    p.reload(); p.wait_for_timeout(1800)
    ok('dados continuam depois de reabrir', p.evaluate('S.sessions.length') == 1)

    p.evaluate("go('importer')"); p.fill('#itext', 'Segunda - Push\nSupino reto 3x8-12\nElevação lateral 3x15'); p.wait_for_timeout(300)
    ok('importar treino por texto', 'Supino' in p.inner_text('#prev'))
    ok('biblioteca', p.evaluate('LIB.length') > 60)

    p.evaluate("go('muscles')"); p.wait_for_timeout(300)
    three = p.locator('#view button', has_text='3D')
    ok('botão 3D presente', three.count() > 0)
    if three.count():
        three.first.click(); p.wait_for_timeout(2500)
        ok('modelo 3D carrega', p.evaluate('M3.parts.length') > 0)

    p.wait_for_function('() => !!navigator.serviceWorker.controller', timeout=15000)
    p.wait_for_timeout(800)
    ctx.set_offline(True); before = len(errors)
    p.reload(); p.wait_for_timeout(1800)
    ok('abre sem internet', p.locator('nav button').count() == 4 and len(errors) == before, errors[before:])
    browser.close()

server.shutdown()
print('FALHAS:', fails); print('ERROS:', errors)
raise SystemExit(bool(fails or errors))
