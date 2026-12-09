'use strict';
/* Executor em Node da suíte do Módulo 12 (tests/js/test_campaign.js).
 * Equivale a tests/run_campaign.py, mas sem py-mini-racer: usa o módulo vm do Node.
 * Uso (a partir da raiz): node tests/run_campaign.js */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const MODULES = ['config', 'util', 'storage', 'bank', 'engine', 'hp', 'campaign'].map((m) => 'brasil-quiz/js/' + m + '.js');

const sandbox = { console };
sandbox.window = sandbox; sandbox.globalThis = sandbox;
sandbox.__tests = [];
sandbox.test = (name, fn) => { try { fn(); sandbox.__tests.push([name, true, null]); } catch (e) { sandbox.__tests.push([name, false, String((e && e.message) || e)]); } };
sandbox.assert = (cond, msg) => { if (!cond) throw new Error(msg || 'assert falhou'); };
vm.createContext(sandbox);
MODULES.forEach((m) => vm.runInContext(read(m), sandbox, { filename: m }));
sandbox.__BANK_FILE = read('brasil-quiz/data/questions.json');
vm.runInContext(read('tests/js/test_campaign.js'), sandbox, { filename: 'tests/js/test_campaign.js' });

const failed = sandbox.__tests.filter((r) => !r[1]);
console.log(`--- campanha v2 — Módulo 12 (Node vm): ${sandbox.__tests.length - failed.length}/${sandbox.__tests.length} passaram ---`);
sandbox.__tests.forEach(([name, ok, err]) => console.log((ok ? '  PASS ' : '  FAIL ') + name + (ok ? '' : '   -> ' + err)));
process.exit(failed.length ? 1 : 0);
