# -*- coding: utf-8 -*-
"""Suíte do MÓDULO 20 — js/profile.js (identidade local). Uso (a partir da raiz):
    python tests/run_profile.py
Roda em V8 real via py-mini-racer (mesmo harness dos módulos-base). O BQ5.art é
stubado dentro de test_profile.js: os testes verificam a delegação ao art e a
validação do apelido, sem depender de DOM/catálogo reais.
"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from harness import make_ctx, load_js, run_tests, check  # noqa: E402

MODULES = ['brasil-quiz/js/config.js', 'brasil-quiz/js/util.js',
           'brasil-quiz/js/storage.js', 'brasil-quiz/js/profile.js']

def read(p):
    return open(os.path.join(ROOT, p.replace('/', os.sep)), encoding='utf-8').read()

LOCALSTORAGE_SHIM = """
window.localStorage = {
  _d: {},
  getItem: function (k) { return Object.prototype.hasOwnProperty.call(this._d, k) ? this._d[k] : null; },
  setItem: function (k, v) { this._d[k] = String(v); },
  removeItem: function (k) { delete this._d[k]; }
};
"""

ctx = make_ctx()
for m in MODULES:
    load_js(ctx, m)
ctx.eval(LOCALSTORAGE_SHIM)
total, failed = run_tests(ctx, read('tests/js/test_profile.js'), 'profile — módulo 20')

# ---- Parte C: checagens estáticas da tela de perfil (arquivos reais) ----
html = read('brasil-quiz/index.html')
screen_js = read('brasil-quiz/js/screens/profile.js')
menu_js = read('brasil-quiz/js/screens/menu.js')
css = read('brasil-quiz/css/style.css')

static_failed = []

def expect(label, cond):
    if cond:
        print('  ok:', label)
    else:
        static_failed.append(label)
        print('  FALHOU:', label)

expect('index.html carrega js/screens/profile.js', 'src="js/screens/profile.js"' in html)
expect('tela screen-profile existe no HTML', 'id="screen-profile"' in html and 'data-screen="profile"' in html)
expect('módulo da tela registra BQ5.screens.profile', 'BQ5.screens.profile = ProfileScreen' in screen_js)
# O slot de mascote vive no HTML; o JS só chama art.apply() — sem segunda cópia
# (nem setAttribute do slot, nem innerHTML). Comentários são removidos antes.
import re as _re
screen_code = _re.sub(r'/\*.*?\*/', '', screen_js, flags=_re.S)
screen_code = _re.sub(r'//[^\n]*', '', screen_code)
expect('módulo da tela não duplica o slot de arte',
       "setAttribute('data-bq5-art-slot'" not in screen_code and 'innerHTML' not in screen_code)
expect('menu navega para a tela de perfil', "showScreen('profile')" in menu_js)
expect('CSS .bq5-profile presente', '.bq5-profile' in css)
# A tela é um cartão de jogador: histórico oficial, estatísticas e posição.
expect('tela lê o histórico oficial (results.getHistory)', 'getHistory' in screen_code)
expect('tela mostra recorde/regions/aproveitamento',
       all(token in screen_code for token in ('bestSolo', 'profile-stat-pct', 'rankFor')))
expect('sem texto técnico de módulo no código da tela', '(M16)' not in screen_code)

ok_v8 = (failed == 0)  # o RESULT impresso abaixo consolida V8 + checagens estáticas
ok = ok_v8 and not static_failed
print('RESULT:', 'OK' if ok else 'FAIL')
sys.exit(0 if ok else 1)
