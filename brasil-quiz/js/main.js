/* ============================================================
 * Cinco Brasis — Módulo 15: bootstrap final e roteamento (BQ5.main)
 * Responsabilidades: validar a árvore ao carregar, inicializar as camadas
 *   visual/sonora (quando existirem), carregar o banco oficial
 *   (data/questions.json), exibir o menu, oferecer um único caminho de
 *   nova tentativa em caso de falha e mapear o botão físico "voltar"
 *   quando rodando empacotado via Capacitor.
 * NÃO contém regras de jogo, persistência ou telas — vivem nos M1–M20.
 * Regra 9: não existe pausa; nada aqui congela timers em visibilitychange.
 * Recursos: nenhum setInterval/setTimeout/requestAnimationFrame neste
 *   módulo; todos os listeners são registrados uma única vez (guardados)
 *   e as listas de erro substituem o conteúdo anterior em vez de acumular.
 * O preview de desenvolvimento (dev/integrated-preview.js) delega para
 *   boot() passando o contexto de caminhos dele; a página real usa os
 *   padrões relativos (basePath '' e 'data/questions.json').
 * ============================================================ */
(function (global) {
  'use strict';

  var BQ5 = global.BQ5 = global.BQ5 || {};

  // Mesma lista obrigatória do preview integrado (dev/verify_integrated_preview.py):
  // módulos-base + telas essenciais à navegação. Os demais módulos são opcionais
  // e se autoinicializam ao carregar (assinando o barramento de eventos da UI).
  var REQUIRED_MODULES = ['config', 'util', 'storage', 'bank', 'engine', 'ui'];
  var REQUIRED_SCREENS = ['menu', 'daily', 'profile', 'setup', 'play', 'results']; // alpha 21: tela do desafio diário

  // Telas com sessão ativa: o voltar físico delega à ação de saída já existente
  // (que pede confirmação e segue as regras do motor). Nunca desempilha a pilha
  // aqui — isso deixaria timers da partida correndo em segundo plano.
  var GAME_EXIT_ACTIONS = {
    'play': 'quit-game',
    'mp-play': 'mp-quit',
    'mp-alt-play': 'mp-alt-quit',
    'boss': 'boss-quit'
  };

  var DEFAULT_BANK_URL = 'data/questions.json';

  var phase = 'idle'; // idle | loading | ready | error
  var attempts = 0;
  var lastErrors = [];
  var retryBound = false;
  var autoStartDone = false;
  var platformBound = false;
  var lastOptions = null; // opções do último boot (retry preserva o contexto — ex.: preview em /dev/)
  var basePath = ''; // prefixo dos assets de arte ('' na página real)
  var bankUrl = DEFAULT_BANK_URL;
  var hooks = { onError: null, onReady: null };

  function ui() { return BQ5.ui || null; }

  function log(message) {
    if (global.console && typeof global.console.info === 'function') {
      global.console.info('[M15] ' + message);
    }
  }

  function el(id) {
    return global.document && typeof global.document.getElementById === 'function'
      ? global.document.getElementById(id)
      : null;
  }

  function bankCount() {
    var bank = BQ5.bank;
    return bank && typeof bank.count === 'function' ? bank.count() : 0;
  }

  function missingModules() {
    var missing = [];
    REQUIRED_MODULES.forEach(function (name) { if (!BQ5[name]) missing.push(name); });
    var screens = BQ5.screens || {};
    REQUIRED_SCREENS.forEach(function (name) { if (!screens[name]) missing.push('screens.' + name); });
    return missing;
  }

  function clearNode(node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
  }

  // Estado da tela de boot: 'loading' | 'error' — mesmos IDs da seção 1 do contrato.
  function setBoot(state, details) {
    var screen = el('screen-boot');
    if (!screen || typeof screen.setAttribute !== 'function') return;
    screen.setAttribute('data-state', state === 'error' ? 'error' : 'loading');
    var list = el('boot-error-details');
    clearNode(list);
    if (state !== 'error' || !details || !Array.isArray(details)) return;
    if (!global.document || typeof global.document.createElement !== 'function') return;
    details.forEach(function (text) {
      var item = global.document.createElement('li');
      item.textContent = String(text);
      if (list && typeof list.appendChild === 'function') list.appendChild(item);
    });
  }

  function fileProtocolHint() {
    var loc = global.location;
    if (loc && loc.protocol === 'file:') {
      return ['página aberta via file:// — o banco precisa de HTTP local (ex.: python -m http.server) ou do empacotamento Capacitor'];
    }
    return [];
  }

  function finishError(details) {
    var list = [];
    (details || []).forEach(function (text) {
      if (text != null && String(text)) list.push(String(text));
    });
    if (!list.length) list.push('falha desconhecida ao iniciar');
    lastErrors = list; // substitui, nunca acumula (disciplina de memória)
    phase = 'error';
    setBoot('error', list);
    log('boot falhou: ' + list.join(' | '));
    if (typeof hooks.onError === 'function') {
      try { hooks.onError(list.slice(0)); } catch (e) { /* gancho do preview não pode quebrar o boot */ }
    }
  }

  // Listener único: boots repetidos nunca acumulam handlers no barramento.
  function bindRetry(api) {
    if (retryBound) return;
    retryBound = true;
    if (typeof api.hasListeners === 'function' && api.hasListeners('action:retry-boot')) return;
    api.onAction('retry-boot', function () { boot(); });
  }

  // M16 (plano, fase 1, item 5): a inicialização de arte/áudio migrou do preview
  // provisório para cá. Ambas são guardadas: a ausência não impede o jogo.
  function initVisual() {
    if (BQ5.art && typeof BQ5.art.init === 'function') {
      try { BQ5.art.init({ basePath: basePath }); }
      catch (e) { log('art.init falhou (seguindo sem arte): ' + String((e && e.message) || e)); }
    }
    if (BQ5.audio && typeof BQ5.audio.init === 'function') {
      try { BQ5.audio.init(); }
      catch (e) { log('audio.init falhou (seguindo sem áudio): ' + String((e && e.message) || e)); }
    }
  }

  function loadBank() {
    var bank = BQ5.bank;
    if (!bank || typeof bank.load !== 'function') {
      finishError(['módulo do banco indisponível (BQ5.bank.load)']);
      return { ok: false, code: 'NO_BANK', errors: lastErrors.slice(0) };
    }
    phase = 'loading';
    attempts += 1;
    setBoot('loading');
    log('tentativa de boot #' + attempts + ': carregando ' + bankUrl);
    var pending = null;
    try { pending = bank.load(bankUrl); }
    catch (e) {
      finishError(['erro inesperado ao carregar o banco: ' + String((e && e.message) || e)].concat(fileProtocolHint()));
      return { ok: false, code: 'LOAD_THREW', errors: lastErrors.slice(0) };
    }
    if (!pending || typeof pending.then !== 'function') {
      finishError(['ambiente sem Promises/fetch — o banco não pôde ser carregado por fetch'].concat(fileProtocolHint()));
      return { ok: false, code: 'NO_PROMISES', errors: lastErrors.slice(0) };
    }
    pending.then(function (res) { onLoaded(res); }, function (e) {
      finishError(['falha inesperada ao carregar o banco: ' + String((e && e.message) || e)].concat(fileProtocolHint()));
    });
    return { ok: true };
  }

  function onLoaded(res) {
    var api = ui();
    if (!res || res.ok !== true) {
      var details = [];
      if (res && res.code === 'HTTP' && typeof res.status === 'number') {
        details.push('servidor respondeu HTTP ' + res.status + ' ao buscar ' + bankUrl);
      } else if (res && Array.isArray(res.errors) && res.errors.length) {
        res.errors.forEach(function (text) { details.push(String(text)); });
      } else if (res && res.code) {
        details.push('código: ' + String(res.code));
      } else {
        details.push('resposta inesperada do carregamento');
      }
      finishError(details.concat(fileProtocolHint()));
      return;
    }
    var count = bankCount();
    if (api && typeof api.toast === 'function' && Array.isArray(res.warnings) && res.warnings.length) {
      api.toast('Banco carregado com ' + res.warnings.length + ' aviso(s): ' + String(res.warnings[0]), 'info');
    }
    var menu = BQ5.screens && BQ5.screens.menu;
    if (!menu || typeof menu.show !== 'function') {
      finishError(['tela do menu indisponível (BQ5.screens.menu.show)']);
      return;
    }
    var shown = menu.show();
    if (!shown || shown.ok !== true) {
      finishError(['não foi possível exibir o menu: ' + String((shown && shown.code) || 'desconhecido')]);
      return;
    }
    phase = 'ready';
    installPlatformHooks(); // Capacitor (guardado; no-op fora do empacotamento)
    maybeOpenWelcome();     // Alpha #22: primeira entrada sem perfil salvo
    log('banco carregado (' + count + ' questões) — menu exibido');
    if (typeof hooks.onReady === 'function') {
      try { hooks.onReady({ count: count }); } catch (e) { /* gancho opcional */ }
    }
  }

  // Alpha #22: na primeira execução (sem perfil salvo) o pop-up de identidade
  // abre automaticamente sobre o menu. Guardado: ausência do módulo não é erro.
  function maybeOpenWelcome() {
    var welcome = BQ5.screens && BQ5.screens.welcome;
    var profile = BQ5.profile;
    if (!welcome || typeof welcome.open !== 'function') return;
    if (typeof welcome.init === 'function') { try { welcome.init(); } catch (e) { /* ações já ligadas */ } }
    if (profile && typeof profile.hasSetup === 'function' && profile.hasSetup()) return;
    try { welcome.open(); } catch (e) { log('pop-up de boas-vindas falhou: ' + String((e && e.message) || e)); }
  }

  // Boot completo. options (todos opcionais):
  //   basePath — prefixo dos assets de arte ('' na página real;
  //              o preview em /dev/ passa '../brasil-quiz/')
  //   bankUrl  — URL do banco (padrão 'data/questions.json', relativo à página)
  //   onError(details) / onReady({count}) — ganchos para o preview e testes
  function boot(options) {
    // Sem opções explícitas (retry interno), reusa o contexto do último boot —
    // senão basePath/bankUrl/ganchos voltariam ao padrão e quebrariam o preview.
    var opts = options || lastOptions || {};
    if (phase === 'loading') return { ok: false, code: 'ALREADY_LOADING' };
    var bank = BQ5.bank;
    if (phase === 'ready' && bank && typeof bank.loaded === 'function' && bank.loaded()) {
      return { ok: true, alreadyReady: true, count: bankCount() }; // idempotente
    }
    hooks.onError = typeof opts.onError === 'function' ? opts.onError : null;
    hooks.onReady = typeof opts.onReady === 'function' ? opts.onReady : null;
    lastOptions = { basePath: opts.basePath, bankUrl: opts.bankUrl, onError: hooks.onError, onReady: hooks.onReady };
    basePath = typeof opts.basePath === 'string' ? opts.basePath : '';
    bankUrl = typeof opts.bankUrl === 'string' && opts.bankUrl ? opts.bankUrl : DEFAULT_BANK_URL;

    var api = ui();
    if (!api || typeof api.init !== 'function') {
      finishError(['BQ5.ui indisponível — a interface base não carregou']);
      return { ok: false, code: 'NO_UI', errors: lastErrors.slice(0) };
    }
    var missing = missingModules();
    if (missing.length) {
      finishError(missing.map(function (name) { return 'módulo ausente: ' + name; }));
      return { ok: false, code: 'MISSING_MODULES', errors: lastErrors.slice(0) };
    }
    var initResult = api.init();
    if (!initResult || initResult.ok !== true) {
      finishError(['não foi possível inicializar a interface: ' + String((initResult && initResult.code) || 'desconhecido')]);
      return { ok: false, code: (initResult && initResult.code) || 'UI_INIT_FAILED', errors: lastErrors.slice(0) };
    }
    bindRetry(api);
    initVisual();
    return loadBank();
  }

  // ---- Plataforma empacotada (Capacitor) ------------------------------------
  // O bridge só existe dentro do app; em navegador comum tudo abaixo é no-op.

  function capacitorApp() {
    var Cap = global.Capacitor;
    if (!Cap || !Cap.Plugins || !Cap.Plugins.App) return null;
    var app = Cap.Plugins.App;
    if (typeof app.addListener !== 'function' && typeof app.exitApp !== 'function') return null;
    return app;
  }

  function exitApp() {
    var app = capacitorApp();
    if (!app || typeof app.exitApp !== 'function') return false;
    try {
      var pending = app.exitApp();
      if (pending && typeof pending.catch === 'function') pending.catch(function () {});
      return true;
    } catch (e) { return false; }
  }

  // Botão físico "voltar" (Android): em sessão ativa reutiliza a ação de saída
  // existente (confirmação + regras do motor); fora delas navega com segurança;
  // no menu encerra o app. Nunca pausa nem congela timers (regra 9).
  function handleHardwareBack() {
    var api = ui();
    if (!api || typeof api.currentScreen !== 'function') return false;
    var current = api.currentScreen() || '';
    var exitAction = GAME_EXIT_ACTIONS[current];
    if (exitAction) {
      if (typeof api.hasListeners === 'function' && !api.hasListeners('action:' + exitAction)) return false;
      api.emit('action:' + exitAction, { action: exitAction, source: 'hardware-back' });
      return true;
    }
    if (current === 'menu' || current === 'boot') return exitApp();
    if (typeof api.back === 'function' && api.back()) return true;
    return exitApp();
  }

  // Registro único do listener de backButton (sem vazamento em re-boots).
  function installPlatformHooks() {
    if (platformBound) return { ok: true, alreadyInstalled: true };
    var app = capacitorApp();
    if (!app || typeof app.addListener !== 'function') return { ok: false, code: 'NO_CAPACITOR' };
    try {
      platformBound = true;
      app.addListener('backButton', function () { handleHardwareBack(); });
      log('botão físico (Capacitor) mapeado para navegação segura');
      return { ok: true };
    } catch (e) {
      platformBound = false;
      return { ok: false, code: 'BACK_BIND_FAILED' };
    }
  }

  // ---- Auto-início ----------------------------------------------------------
  // Na página real o script é o último do <body>: se o DOM ainda está em
  // parsing, espera DOMContentLoaded uma única vez. No preview de dev a flag
  // __BQ5_IP_BOOTED__ (definida antes da injeção) manda o bootstrap para lá.
  function autoStart() {
    if (autoStartDone) return;
    autoStartDone = true;
    if (global.__BQ5_IP_BOOTED__) return;
    var doc = global.document;
    if (!doc) return;
    if (doc.readyState === 'loading' && typeof doc.addEventListener === 'function') {
      var fired = false;
      doc.addEventListener('DOMContentLoaded', function () {
        if (fired) return;
        fired = true;
        boot();
      });
    } else {
      boot();
    }
  }

  BQ5.main = {
    boot: boot,
    retry: function () { return boot(); },
    state: function () {
      return {
        phase: phase,
        attempts: attempts,
        errors: lastErrors.slice(0),
        retryBound: retryBound,
        platformBound: platformBound,
        count: bankCount()
      };
    },
    missingModules: missingModules,
    handleHardwareBack: handleHardwareBack,
    installPlatformHooks: installPlatformHooks
  };

  autoStart();
})(globalThis);
