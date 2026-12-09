# -*- coding: utf-8 -*-
"""Suíte do MÓDULO 15 — js/main.js (bootstrap final). Uso (a partir da raiz):
    python tests/run_main.py
Roda em V8 real via py-mini-racer. Banco/UI são stubados dentro de test_main.js:
os testes verificam a máquina de estados do bootstrap, idempotência, caminhos de
erro estruturados e o mapeamento do botão físico (Capacitor), sem DOM real.
A guarda __BQ5_IP_BOOTED__ é definida ANTES de carregar main.js para neutralizar
o autoStart — cada teste decide quando boot() roda."""
import sys, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from harness import make_ctx, load_js, run_tests_async, check  # noqa: E402

def read(p):
    return open(os.path.join(ROOT, p.replace('/', os.sep)), encoding='utf-8').read()

# ---- Parte A: lógica do bootstrap em V8 ---------------------------------------
ctx = make_ctx()
ctx.eval('globalThis.__BQ5_IP_BOOTED__ = true;')  # autoStart no-op: testes controlam o boot
load_js(ctx, 'brasil-quiz/js/main.js')
total, failed = run_tests_async(
    ctx, read('tests/js/test_main.js'), 'main — módulo 15 (bootstrap)')

# ---- Parte B: checagens estáticas dos arquivos reais ---------------------------
html = read('brasil-quiz/index.html')
main_js = read('brasil-quiz/js/main.js')
preview_js = read('dev/integrated-preview.js')

static_failed = []

def expect(label, cond):
    if cond:
        print('  ok:', label)
    else:
        static_failed.append(label)
        print('  FALHOU:', label)

# index.html: main.js ativo como último script; ui-preview desativado (regra 9).
scripts = re.findall(r'<script src="([^"]+)"></script>', html)
expect('index.html carrega js/main.js', 'js/main.js' in scripts)
expect('js/main.js é o último script do index.html', bool(scripts) and scripts[-1] == 'js/main.js')
expect('dev/ui-preview.js fora dos scripts ativos do index.html',
       not any('ui-preview' in s for s in scripts))

# main.js: disciplina de recursos (regra 9 + sem vazamento).
code = re.sub(r'/\*.*?\*/', '', main_js, flags=re.S)
code = re.sub(r'//[^\n]*', '', code)
expect('sem setInterval/setTimeout/requestAnimationFrame em main.js',
       not re.search(r'\b(setInterval|setTimeout|requestAnimationFrame)\s*\(', code))
expect('autoStart protegido pela guarda __BQ5_IP_BOOTED__', '__BQ5_IP_BOOTED__' in main_js)
expect('listener de retry registrado com guarda única', 'retryBound' in main_js and 'hasListeners' in main_js)
expect('listener do backButton com registro único', 'platformBound' in main_js)

# preview: delegação ao bootstrap oficial mantida.
expect('preview integrado delega para BQ5.main.boot()', 'BQ5.main.boot(' in preview_js)
expect('preview passa basePath ../brasil-quiz/ na delegação', "'../brasil-quiz/'" in preview_js)

v8_ok = failed == 0
static_ok = not static_failed
print(f'--- estáticas: {len(static_failed)} falha(s) ---')
ok = check(total, failed) and static_ok
sys.exit(0 if ok else 1)
