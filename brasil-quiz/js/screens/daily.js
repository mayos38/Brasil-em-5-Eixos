/* ============================================================
 * Cinco Brasis — Alpha 21: tela do Desafio Diário (BQ5.screens.daily)
 * Responsabilidades: exibir o tema/do dia, gerenciar as até 3 tentativas,
 * iniciar a partida diária pelo motor (modo 'daily' com quiz pré-montado),
 * registrar desfechos e rotear o fluxo de saída/retorno.
 * Regras fixas da alpha 21 (ver docs/ALPHA21_CONTINUIDADE.txt):
 *   - ciclo de 30 dias; cada tema cobre os dias k e k+15 na ordem do arquivo;
 *   - semente única por dia => mesmo quiz nas 3 tentativas (rejogável);
 *   - sair no meio CONTA como tentativa (recordAbandon com o dia de início);
 *   - esgotou as 3 => tela de resultados mostra resumo das três + detalhe da última.
 * NÃO contém regras de questão/pontuação: vivem em engine/daily-core.
 * Sem timers próprios; carrega data/daily-questions.json uma vez (cache).
 * ============================================================ */
(function (global) {
  'use strict';

  var BQ5 = global.BQ5 = global.BQ5 || {};
  function ui() { return BQ5.ui || null; }
  function daily() { return BQ5.daily || null; }
  function engine() { return BQ5.engine || null; }

  var initialized = false;
  var unsubscribers = [];
  // Estado da tela: dia em jogo (para registrar no dia certo ao sair/terminar)
  var state = { dayKey: '', dataReady: false, loadFailed: '' };

  function el(sel) { return ui() && typeof ui().el === 'function' ? ui().el(sel) : null; }
  function setText(node, text) { if (node) node.textContent = String(text == null ? '' : text); }

  /** URL dos dados diários relativa à raiz do jogo (funciona na página real e no preview /dev/).
   * Corta em '/js/' com lastIndexOf: o corte anterior por regex NÃO casava
   * em `.../js/screens/daily.js` (há '/' após 'js/') e gerava `daily.jsdata/...` (404). */
  function resolveDataUrl() {
    try {
      var s = global.document && document.currentScript;
      if (s && typeof s.src === 'string' && s.src) {
        var idx = s.src.lastIndexOf('/js/');
        if (idx >= 0) return s.src.slice(0, idx) + '/data/daily-questions.json';
      }
    } catch (e) { /* sem currentScript — cai no padrão */ }
    return 'data/daily-questions.json';
  }

  function ensureData(cb) {
    var D = daily();
    if (!D) { if (cb) cb({ ok: false, code: 'NO_MODULE' }); return; }
    if (state.dataReady || D.loaded()) { state.dataReady = true; render(); if (cb) cb({ ok: true }); return; }
    var p = D.load(resolveDataUrl());
    if (!p || typeof p.then !== 'function') { // ambiente sem Promise/fetch — usa dados já adotados, se houver
      state.loadFailed = 'dados diários indisponíveis neste contexto'; render();
      if (cb) cb({ ok: false, code: 'NO_FETCH' }); return;
    }
    p.then(function (res) {
      if (res && res.ok === true) { state.dataReady = true; state.loadFailed = ''; }
      else { state.loadFailed = String((res && ((res.errors || [])[0] || res.code)) || 'falha ao carregar dados'); }
      render(); // re-renderiza se a tela já estava visível (showScreen anterior)
      if (cb) cb(res || { ok: false });
    }, function () { state.loadFailed = 'erro de rede nos dados diários'; render(); if (cb) cb({ ok: false, code: 'FETCH' }); });
  }

  // ----renderização da tela do dia -----------------------------------------

  /** Preenche tema do dia + barra/informativo das tentativas restantes. */
  function render() {
    var D = daily();
    var errBoxEl = el('.bq5-daily-card__error');
    var btn0 = el('#daily-start');
    if (!D || !state.dataReady) { // sem dados: mostra o erro e bloqueia Desafie-me
      if (errBoxEl) errBoxEl.hidden = false;
      setText(el('#daily-error-text'), state.loadFailed || 'Não foi possível carregar os desafios do dia.');
      if (btn0) { btn0.disabled = true; setText(btn0, 'Desafie-me'); }
      return;
    }
    var today = D.today(); // inclui state de tentativas do dia (reset automático na virada)

    if (!today.ok) {
      if (errBoxEl) errBoxEl.hidden = false;
      setText(el('#daily-error-text'), String(((today.errors || [])[0]) || today.code || 'indisponível'));
      if (btn0) { btn0.disabled = true; setText(btn0, 'Desafie-me'); }
      return;
    }
    if (errBoxEl) errBoxEl.hidden = true;

    // Tema do dia + posição no ciclo (informativo pequeno pedido na spec)
    var themeLabel = el('#daily-theme-label');
    setText(themeLabel, today.theme.label);
    var cycleHint = el('#daily-cycle-hint');
    setText(cycleHint, 'Desafio de hoje — tema fixo do dia; as 3 tentativas usam o mesmo quiz.');

    // Tentativas: pips reutilizando a arte da barra (pending/correct/wrong) + texto
    var bar = el('#daily-attempts-bar');
    if (bar) {
      while (bar.firstChild) bar.removeChild(bar.firstChild);
      for (var i = 0; i < D.MAX_ATTEMPTS; i++) {
        var pip = global.document ? document.createElement('span') : { setAttribute: function () {}, className: '' };
        if (pip.setAttribute) {
          pip.className = 'bq5-progress-pip bq5-daily__attempt';
          var usedIdx = today.state.used; // tentativas já consumidas seguem a ordem cronológica gravada
          var att = today.state.attempts[i];
          var stt = !att ? (i < usedIdx ? 'pending' : 'current') : (att.aborted || Number(att.wrong) > 0 && Number(att.right) === 0 ? 'wrong' : Number(att.pct) >= 60 ? 'correct' : 'wrong');
          pip.setAttribute('data-state', stt);
        }
        bar.appendChild(pip);
      }
    }
    setText(el('#daily-attempts-note'), today.state.used + ' de ' + D.MAX_ATTEMPTS + ' tentativas usadas hoje.');

    var btn = el('#daily-start');
    if (btn) {
      var exhausted = !D.canPlay(today.dayKey);
      btn.disabled = !!exhausted;
      setText(btn, exhausted ? 'Volte amanhã' : 'Desafie-me');
    }
  }

  // ----ações -----------------------------------------------------------------

  function show() {
    var r = ui().showScreen('daily'); // navega PRIMEIRO: a tela nunca depende do fetch dos dados
    ensureData(); // carrega (ou reusa cache) e renderiza quando pronto
    return r;
  }

  function startAttempt() {
    var D = daily(), E2 = engine();
    if (!D || !E2) return { ok: false, code: 'NO_MODULE' };
    // Espera o fetch terminar ANTES de montar o quiz (antes, D.today() rodava
    // sincronamente e caía em "dados não carregados" enquanto o fetch voava).
    if (state.dataReady && D.loaded()) return beginAttempt(D, E2);
    ensureData(function (res) {
      if (!res || res.ok !== true) { toast(state.loadFailed || 'Não foi possível carregar os desafios do dia.', 'error'); render(); return; }
      beginAttempt(D, E2);
    });
    return { ok: true, pending: true };
  }

  function beginAttempt(D, E2) {
    var today = D.today();
    if (!today.ok) { toast(String(((today.errors || [])[0]) || today.code), 'error'); return today; }
    if (!D.canPlay(today.dayKey)) { toast('As 3 tentativas de hoje já foram usadas. Volte amanhã!', 'info'); return { ok: false, code: 'EXHAUSTED' }; }

    var started = E2.start({ mode: 'daily', quiz: today.questions });
    if (!started || !started.ok) { toast('Não foi possível iniciar o desafio diário.', 'error'); return started; }
    state.dayKey = today.dayKey; // dia de INÍCIO — usado ao sair/terminar mesmo cruzando a meia-noite
    // Como no solo: play.show() abre a tela E renderiza a 1ª pergunta (alternativas,
    // timer, painel por eixo). Só showScreen('play') deixava a partida vazia.
    if (!BQ5.screens || !BQ5.screens.play || typeof BQ5.screens.play.show !== 'function') {
      toast('Tela de partida indisponível.', 'error'); return { ok: false, code: 'NO_PLAY_SCREEN' };
    }
    var shown = BQ5.screens.play.show();
    if (!shown || shown.ok === false) { toast('Não foi possível abrir a partida do desafio diário.', 'error'); return shown || { ok: false, code: 'PLAY_FAILED' }; }
    return started;
  }

  /** Painel dinâmico por eixo: troca a moldura conforme o tema/eixo da questão atual.
   * Sem argumentos, lê a questão do engine e aplica em #screen-play (solo/diário).
   * Com (eixo, seletor), aplica diretamente na tela indicada (mp-play, mp-alt-play, boss). */
  function applyEixoFrame(eixoArg, rootSel) {
    var eixo = typeof eixoArg === 'string' ? eixoArg : '';
    var root = rootSel ? el(rootSel) : null;
    if (!rootSel) { // comportamento original: questão atual do engine em #screen-play
      var E2 = engine(); if (!E2 || typeof E2.state !== 'function') return;
      if (!E2.state()) return;
      var q = (typeof E2.question === 'function' ? E2.question() : null);
      eixo = String((q && (q.t || q.theme)) || '');
      root = el('#screen-play');
    }
    if (root && typeof root.setAttribute === 'function') {
      // data-eixo vazio => sem moldura extra (modos com região/eixo estático não trocam nada)
      if (eixo) root.setAttribute('data-eixo', eixo); else root.removeAttribute('data-eixo');
    }
  }

  /** Fim natural de UMA tentativa: registra; <3 volta à tela do dia, =3 vai aos resultados. */
  function finishAttempt(result) {
    var D = daily(); if (!D || !result) return { ok: false };
    var res = D.recordAttempt({ dayKey: state.dayKey, right: Number(result.right) || 0, wrong: (Number(result.total) || 5) - (Number(result.right) || 0), total: Number(result.total) || 5, pct: result.pct == null ? null : Math.round(Number(result.pct)), score: Number(result.score) || 0 });
    var st = res.state;
    if (!st || st.used < D.MAX_ATTEMPTS) {
      ui().toast('Tentativa registrada. Restam ' + (D.MAX_ATTEMPTS - (st ? st.used : 3)) + ' hoje.', 'success');
      show(); // barra de acertos + informativo das restantes na tela do dia (regra #5 da conversa)
      return { ok: true, moreAttempts: !!st && st.used < D.MAX_ATTEMPTS };
    }
    // esgotou as 3 => resultados com resumo geral + detalhe da última partida
    var today = D.today();
    var summary = { themeLabel: (today.ok && today.theme.label) || '', attempts: st.attempts.slice(), dayKey: state.dayKey };
    if (BQ5.screens && BQ5.screens.results && typeof BQ5.screens.results.show === 'function') {
      return BQ5.screens.results.show(Object.assign({}, result, { dailySummary: summary }));
    }
    show();
    return { ok: true };
  }

  /** Saída no meio da partida diária: conta como tentativa e volta à tela do dia. */
  function onAbandon(engineSnapshot) {
    var D = daily(); if (!D) return;
    D.recordAbandon(state.dayKey, engineSnapshot); // dayKey de INÍCIO (não o relógio atual)
    toast('Saída registrada como tentativa (' + D.getState(state.dayKey).used + '/3 hoje).', 'info');
    show();
  }

  function isDailyGame() { var E2 = engine(); if (!E2 || typeof E2.state !== 'function') return false; var s = E2.state(); return !!(s && s.mode === 'daily'); }

  function toast(msg, kind) { if (ui() && typeof ui().toast === 'function') ui().toast(String(msg), String(kind || 'info')); }

  // ----ciclo de vida ----------------------------------------------------------

  function bindActions() {
    unsubscribers.push(ui().onAction('go-daily', show));
    unsubscribers.push(ui().onAction('daily-back', function () { return ui().showScreen('menu', { history: false, clearHistory: true }); }));
    unsubscribers.push(ui().onAction('daily-start', startAttempt));
    unsubscribers.push(ui().onAction('daily-reload', function () { state.dataReady = false; ensureData(); }));
  }

  function init() {
    if (initialized) return { ok: true, alreadyInitialized: true };
    if (!ui() || typeof ui().onAction !== 'function') return { ok: false, code: 'NO_UI' };
    bindActions();
    initialized = true;
    ensureData(); // pré-carrega os dados do dia para abrir a tela instantânea depois
    return { ok: true };
  }

  var DailyScreen = { init: init, show: show, render: render, startAttempt: startAttempt, finishAttempt: finishAttempt, onAbandon: onAbandon, applyEixoFrame: applyEixoFrame, isDailyGame: isDailyGame, state: function () { return Object.assign({}, state); } };
  BQ5.screens = BQ5.screens || {};
  BQ5.screens.daily = DailyScreen;
  if (global.document) init();
})(typeof window !== 'undefined' ? window : globalThis);
