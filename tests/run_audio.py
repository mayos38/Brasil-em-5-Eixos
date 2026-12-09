# -*- coding: utf-8 -*-
"""Testes V8 do Módulo 21 (áudio): catálogo + motor BQ5.audio.

Uso, na raiz do projeto: python tests/run_audio.py
Os stubs cobrem apenas o DOM/localStorage necessário; não substituem teste em
navegador real (autoplay, decodificação e crossfade precisam de prova manual).
"""
from __future__ import print_function
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from harness import make_ctx, load_js, run_tests, check  # noqa: E402

MODULES = [
    'brasil-quiz/js/config.js',
    'brasil-quiz/js/util.js',
    'brasil-quiz/js/storage.js',
    'brasil-quiz/js/ui.js',
    'brasil-quiz/js/audio-catalog.js',
    'brasil-quiz/js/audio.js',
]


# Stub mínimo de HTMLAudioElement: o V8 do harness não tem Web Audio/API de mídia.
AUDIO_STUB = r"""
(function () {
  function FakeAudio() {
    this.src = ''; this.volume = 1; this.loop = false; this.preload = '';
    this.paused = true; this.currentTime = 0; this._attrs = {}; this._handlers = {};
  }
  FakeAudio.prototype.setAttribute = function (k, v) { this._attrs[k] = String(v); };
  FakeAudio.prototype.getAttribute = function (k) { return Object.prototype.hasOwnProperty.call(this._attrs, k) ? this._attrs[k] : null; };
  FakeAudio.prototype.addEventListener = function (name, fn) { (this._handlers[name] || (this._handlers[name] = [])).push(fn); };
  FakeAudio.prototype.play = function () {
    this.paused = false;
    return { then: function (ok) { try { ok && ok(); } catch (e) {} return this; }, catch: function () { return this; } };
  };
  FakeAudio.prototype.pause = function () { this.paused = true; };
  globalThis.Audio = FakeAudio;
})();
"""


def read(path):
    with open(os.path.join(ROOT, path.replace('/', os.sep)), encoding='utf-8') as stream:
        return stream.read()


ctx = make_ctx()
ctx.eval(AUDIO_STUB)
for module in MODULES:
    load_js(ctx, module)

total, failed = run_tests(ctx, read('tests/js/test_audio.js'), 'Módulo 21 — áudio (catálogo + motor)')
ok = check(total, failed)
sys.exit(0 if ok else 1)
