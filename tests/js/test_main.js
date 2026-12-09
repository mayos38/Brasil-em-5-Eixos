// Testes do MÓDULO 15 — js/main.js (BQ5.main: bootstrap final).
// Executado em V8 real com stubs de banco/UI. O autoStart é neutralizado pela
// guarda __BQ5_IP_BOOTED__ (definida pelo runner), então cada teste controla
// exatamente quando boot() roda. Os testes assíncronos formam UMA sequência
// encadeada: o guard ALREADY_LOADING impede dois boots simultâneos por design,
// e cada passo instala seus stubs logo antes do próprio boot.
// Convenção de nomes idêntica à do ui.js real: onAction('x') registra em
// 'action:x'; hasListeners recebe o nome completo.

function makeUiStub() {
  var listeners = {};
  return {
    initCalls: 0, toastCalls: [], emitted: [], backs: 0, _screen: 'boot',
    init: function () { this.initCalls++; return { ok: true }; },
    onAction: function (name, fn) { var k = 'action:' + name; (listeners[k] = listeners[k] || []).push(fn); },
    hasListeners: function (name) { return !!(listeners[name] && listeners[name].length); },
    emit: function (name, detail) { this.emitted.push({ name: name, detail: detail }); },
    currentScreen: function () { return this._screen; },
    back: function () { this.backs++; return true; },
    toast: function (msg, kind) { this.toastCalls.push([String(msg), String(kind)]); }
  };
}

function makeBankStub(responder) {
  var s = { loadCalls: 0, urls: [], loadedOk: false };
  s.load = function (url) { s.loadCalls++; s.urls.push(String(url)); return responder(s); };
  s.count = function () { return 648; };
  s.loaded = function () { return s.loadedOk; };
  return s;
}

function installEnv(uiStub, bankStub, screensMenu) {
  BQ5.config = {}; BQ5.util = {}; BQ5.storage = {}; BQ5.engine = {};
  BQ5.ui = uiStub;
  BQ5.bank = bankStub;
  BQ5.screens = { menu: screensMenu || { showCalls: 0, show: function () { this.showCalls++; return { ok: true }; } }, profile: {}, setup: {}, play: {}, results: {} };
}

// ---- síncronos ----------------------------------------------------------------

test('guarda __BQ5_IP_BOOTED__: carregar main.js não dispara boot sozinho', function () {
  assert(BQ5.main && typeof BQ5.main.boot === 'function', 'BQ5.main.boot ausente');
  var st = BQ5.main.state();
  assert(st.phase === 'idle', 'phase deveria ser idle, é ' + st.phase);
  assert(st.attempts === 0, 'nenhuma tentativa de carga sem boot explícito');
});

test('missingModules lista módulos-base e telas obrigatórias', function () {
  BQ5.config = {}; BQ5.util = {}; // presentes; o resto (e as telas) falta
  var missing = BQ5.main.missingModules();
  assert(missing.indexOf('storage') >= 0 && missing.indexOf('bank') >= 0, 'storage/bank deveriam faltar');
  assert(missing.indexOf('engine') >= 0 && missing.indexOf('ui') >= 0, 'engine/ui deveriam faltar');
  assert(missing.indexOf('screens.menu') >= 0, 'screens.menu deveria faltar');
  assert(missing.length === 9, 'esperava 4 módulos-base + 5 telas = 9; obtido: ' + missing.join(','));
});

test('boot sem BQ5.ui falha com NO_UI e reporta erro estruturado', function () {
  delete BQ5.screens; // garante o pior cenário: sem UI E sem telas
  var got = null;
  var res = BQ5.main.boot({ onError: function (list) { got = list; } });
  assert(res && res.ok === false && res.code === 'NO_UI', 'code esperado NO_UI, obtido ' + (res && res.code));
  assert(got && got.length === 1 && /BQ5\.ui indisponível/.test(got[0]), 'onError recebe o detalhe da UI');
  assert(BQ5.main.state().phase === 'error', 'phase deveria ser error');
});

test('boot com módulos ausentes falha com MISSING_MODULES sem tocar a UI', function () {
  var uiStub = makeUiStub();
  BQ5.ui = uiStub; // ui presente, mas storage/bank/engine e telas ainda faltam
  delete BQ5.screens;
  var got = null;
  var res = BQ5.main.boot({ onError: function (list) { got = list; } });
  assert(res && res.ok === false && res.code === 'MISSING_MODULES', 'code esperado MISSING_MODULES');
  assert(got && got.length >= 8, 'deveria listar storage/bank/engine + 5 telas ausentes');
  assert(uiStub.initCalls === 0, 'ui.init não deve rodar quando módulos faltam');
});

test('voltar físico em sessão ativa delega à ação de saída existente', function () {
  var uiStub = makeUiStub();
  uiStub._screen = 'play';
  BQ5.ui = uiStub;
  var exits = [];
  globalThis.Capacitor = { Plugins: { App: { addListener: function () {}, exitApp: function () { exits.push(1); } } } };
  try {
    // sem a ação de saída registrada: NÃO emite nem desempilha (devolve false);
    // preferimos ignorar o voltar a destruir uma partida em curso sem confirmação.
    assert(BQ5.main.handleHardwareBack() === false, 'sem listener de quit-game -> não trata (segurança)');
    assert(uiStub.emitted.length === 0 && uiStub.backs === 0 && exits.length === 0, 'nenhum efeito colateral sem listener');
    // registra a ação como as telas de partida fazem e tenta de novo
    uiStub.onAction('quit-game', function () {});
    assert(BQ5.main.handleHardwareBack() === true, 'com o listener presente, trata o voltar');
    assert(uiStub.emitted.length === 1 && uiStub.emitted[0].name === 'action:quit-game', 'emite action:quit-game');
    assert(uiStub.emitted[0].detail.source === 'hardware-back', 'detalhe identifica a origem');
    assert(exits.length === 0, 'não encerra o app durante sessão ativa');
    assert(uiStub.backs === 0, 'não desempilha a pilha em jogo (evita timer órfão)');
  } finally { globalThis.Capacitor = undefined; }
});

test('voltar físico no menu encerra o app; em tela comum usa ui.back()', function () {
  var uiStub = makeUiStub();
  BQ5.ui = uiStub;
  var exits = [];
  globalThis.Capacitor = { Plugins: { App: { addListener: function () {}, exitApp: function () { exits.push(1); return Promise.resolve(); } } } };
  try {
    uiStub._screen = 'menu';
    assert(BQ5.main.handleHardwareBack() === true, 'trata o voltar no menu');
    assert(exits.length === 1, 'exitApp chamado uma vez');
    uiStub._screen = 'profile';
    assert(BQ5.main.handleHardwareBack() === true, 'trata voltar em tela comum');
    assert(uiStub.backs === 1 && exits.length === 1, 'usa ui.back e não encerra o app');
  } finally { globalThis.Capacitor = undefined; }
});

test('installPlatformHooks registra backButton uma única vez', function () {
  var added = [];
  globalThis.Capacitor = { Plugins: { App: { addListener: function (name) { added.push(name); }, exitApp: function () {} } } };
  try {
    var first = BQ5.main.installPlatformHooks();
    var second = BQ5.main.installPlatformHooks();
    assert(first.ok === true && second.ok === true, 'ambas as chamadas sem erro');
    assert(added.length === 1 && added[0] === 'backButton', 'listener único de backButton');
    assert(second.alreadyInstalled === true, 'segunda chamada é no-op declarado');
    assert(BQ5.main.state().platformBound === true, 'estado reflete o registro');
  } finally { globalThis.Capacitor = undefined; }
});

test('fora do Capacitor: handleHardwareBack navega com segurança (ui.back)', function () {
  var uiStub = makeUiStub();
  uiStub._screen = 'setup';
  BQ5.ui = uiStub;
  assert(BQ5.main.handleHardwareBack() === true, 'usa ui.back como fallback de navegação');
  assert(uiStub.backs === 1, 'ui.back chamado uma vez');
});

// ---- sequência assíncrona encadeada: boot feliz -> HTTP 404/retry -> warnings --
testAsync('ciclo completo de boot: sucesso, idempotência, retry com contexto e toasts', function () {

  // passo 1 — caminho feliz
  var uiA = makeUiStub();
  var artArgs = [];
  BQ5.art = { init: function (opts) { artArgs.push(opts); } };
  var bankA = makeBankStub(function () { return Promise.resolve({ ok: true, count: 648, warnings: [] }); });
  installEnv(uiA, bankA);

  function bootHappy() {
    return new Promise(function (res, rej) {
      BQ5.main.boot({
        basePath: 'ctx/',
        onError: function (l) { rej(new Error('erro inesperado no boot feliz: ' + l.join(' | '))); },
        onReady: function (info) { res(info); }
      });
    });
  }

  // passo 2 — HTTP 404 + retry interno sem opções: detalhes substituem, contexto persiste.
  // O coletor resolve só após o SEGUNDO erro (o retry reutiliza os mesmos ganchos).
  var bankB = makeBankStub(function () { return Promise.resolve({ ok: false, code: 'HTTP', status: 404 }); });
  function httpStep() {
    var lists = [];
    return new Promise(function (res) {
      BQ5.main.boot({
        basePath: '../brasil-quiz/', bankUrl: 'custom/bank.json',
        onError: function (l) {
          lists.push(l.slice(0));
          if (lists.length === 1) {
            var r = BQ5.main.boot(); // retry sem opções -> deve reusar o contexto
            assert(r && r.ok === true, 'retry recarrega o banco a partir do estado de erro');
          } else {
            res({ lists: lists });
          }
        },
        onReady: function () { throw new Error('não esperava sucesso com HTTP 404'); }
      });
    });
  }

  // passo 3 — warnings viram um único toast
  var uiC = makeUiStub();
  var bankC = makeBankStub(function () { return Promise.resolve({ ok: true, count: 10, warnings: ['aviso A', 'aviso B'] }); });
  function bootWarnings() {
    return new Promise(function (res) {
      BQ5.main.boot({ onError: function () { res(null); }, onReady: function () { res(uiC); } });
    });
  }

  return bootHappy().then(function (info) {
    assert(uiA.initCalls === 1, 'ui.init chamado uma vez');
    assert(bankA.loadCalls === 1 && bankA.urls[0] === 'data/questions.json', 'URL padrão do banco respeitada');
    assert(BQ5.screens.menu.showCalls === 1, 'menu.show chamado uma vez');
    assert(info && info.count === 648, 'onReady informa a contagem dinâmica');
    var st = BQ5.main.state();
    assert(st.phase === 'ready' && st.attempts === 1, 'phase ready após sucesso');
    assert(st.retryBound === true && uiA.hasListeners('action:retry-boot'), 'listener retry-boot registrado uma vez');
    assert(artArgs.length === 1 && artArgs[0].basePath === 'ctx/', 'art.init recebe o basePath do contexto');
    // idempotência: novo boot com banco pronto não re-busca nem reinicializa
    bankA.loadedOk = true;
    var again = BQ5.main.boot();
    assert(again && again.ok === true && again.alreadyReady === true, 'segundo boot é idempotente');
    assert(bankA.loadCalls === 1 && uiA.initCalls === 1, 'boot idempotente não re-busca nem reinicia');

    // passo 2: erro HTTP + retry interno — o retry (sem opções) deve preservar
    // bankUrl/basePath/ganchos e substituir (não acumular) os detalhes.
    BQ5.art = undefined; // ausência de arte não pode quebrar o boot
    installEnv(makeUiStub(), bankB);
    return httpStep().then(function (outcome) {
      var first = outcome.lists[0], second = outcome.lists[1];
      assert(/HTTP 404/.test(first.join(' ')), 'detalhe HTTP presente no primeiro erro');
      assert(JSON.stringify(first) === JSON.stringify(second), 'detalhes idênticos: substituem, não acumulam');
      var st = BQ5.main.state();
      assert(st.attempts === 3 && st.phase === 'error', 'três tentativas no total (1 sucesso + 2 falhas HTTP)');
      assert(JSON.stringify(st.errors) === JSON.stringify(first), 'estado público espelha os detalhes');
      assert(bankB.urls.length === 2 && bankB.urls[0] === 'custom/bank.json' && bankB.urls[1] === 'custom/bank.json', 'retry preserva o bankUrl do contexto original');

      // passo 3: warnings -> um único toast informativo
      installEnv(uiC, bankC);
      return bootWarnings();
    }).then(function (uiResolved) {
      assert(uiResolved === uiC, 'boot de warnings concluiu com sucesso');
      assert(uiC.toastCalls.length === 1, 'um único toast de warning');
      assert(/2 aviso/.test(uiC.toastCalls[0][0]), 'toast menciona a quantidade de avisos');
    });
  });
});
