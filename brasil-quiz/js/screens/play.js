/* ============================================================
 * Cinco Brasis — Módulo 10: tela/loop de partida solo
 * Responsabilidade: apresentar a partida e traduzir interações do jogador
 * em chamadas à API pública do engine. Não contém regras de pontuação,
 * sorteio, gabarito, persistência ou seleção de questões.
 *
 * O motor é a autoridade: question(), answer(), next(), state() e
 * remainingMs(). A UI confirma explicitamente uma alternativa selecionada.
 *
 * SEM PAUSA (regra explícita do produto): não criar pausa, botão pause,
 * estado paused, evento pause/resume, congelamento por visibilitychange,
 * retomada ou atalho de pausa. Sair abandona a partida; o cronômetro não pausa.
 * ============================================================ */
(function (global) {
  'use strict';

  var BQ5 = global.BQ5 = global.BQ5 || {};
  var initialized = false;
  var timerId = null;
  var durationMs = 15000;
  var selectedChoice = null;
  var stage = 'idle'; // idle | choosing | revealed
  var currentQuestion = null;
  var lastAnswer = null;
  var unsubscribers = [];
  var OPTION_LABELS = ['A', 'B', 'C', 'D'];

  function ui() { return BQ5.ui || null; }
  function engine() { return BQ5.engine || null; }
  function config() { return BQ5.config || {}; }
  function isInt(value) { return typeof value === 'number' && isFinite(value) && Math.floor(value) === value; }
  function safeNumber(value, fallback) { return typeof value === 'number' && isFinite(value) ? value : fallback; }
  function label(map, key, fallback) { return map && map[key] != null ? String(map[key]) : (fallback == null ? String(key) : String(fallback)); }

  function stopTimer() {
    if (timerId !== null && typeof global.clearInterval === 'function') global.clearInterval(timerId);
    timerId = null;
  }

  function effectiveDuration(stateSnapshot) {
    if (stateSnapshot && isInt(stateSnapshot.timeLimitMs) && stateSnapshot.timeLimitMs > 0) return stateSnapshot.timeLimitMs;
    var value = config().questionTimeMs;
    if (isInt(value) && value > 0) return value;
    if (value && typeof value === 'object') {
      var diff = stateSnapshot && stateSnapshot.diff;
      var found = value[diff];
      if (isInt(found) && found > 0) return found;
      var tiers = (config().tiers || {})[diff];
      if (Array.isArray(tiers)) {
        for (var i = 0; i < tiers.length; i++) {
          found = value[tiers[i]];
          if (isInt(found) && found > 0) return found;
        }
      }
    }
    return 15000;
  }

  function setProgress(stateSnapshot, answered) {
    var api = ui();
    var root = api.el('#play-progress');
    if (!root) return;
    var total = stateSnapshot.total || 0;
    var completed = stateSnapshot.index + (answered ? 1 : 0);
    root.setAttribute('aria-valuemin', '0');
    root.setAttribute('aria-valuemax', String(total));
    root.setAttribute('aria-valuenow', String(completed));
    root.setAttribute('aria-valuetext', answered
      ? completed + ' de ' + total + ' perguntas respondidas'
      : 'Pergunta ' + (stateSnapshot.index + 1) + ' de ' + total);
    while (root.firstChild) root.removeChild(root.firstChild);
    var review = BQ5.engine && BQ5.engine.review ? BQ5.engine.review() : [];
    for (var i = 0; i < total; i++) {
      var pip = global.document.createElement('span');
      pip.className = 'bq5-progress-pip';
      pip.setAttribute('aria-hidden', 'true');
      var status = 'pending';
      if (i < stateSnapshot.index) {
        status = review && review[i] && review[i].ok ? 'correct' : 'wrong';
      } else if (i === stateSnapshot.index) {
        status = answered ? (lastAnswer && lastAnswer.correct ? 'correct' : 'wrong') : 'current';
      }
      pip.setAttribute('data-state', status);
      root.appendChild(pip);
    }
    // Alpha 24.9 hotfix: encolhe a barra proporcionalmente quando não cabe na
    // tela (telas de 320–380px estouravam com 10+ pips de largura fixa).
    if (typeof api.fitProgress === 'function') api.fitProgress(root);
  }

  function formatTheme(theme) {
    if (!theme || theme === 'all') return 'Todos os eixos';
    return label(config().themeLabels, theme, theme);
  }

  // Alpha 24.1: extrai a CHAVE do tier (para a inicial solta F/P/D/G); o rótulo
  // continua saindo de reverseTierForDifficulty (tag de nome completo).
  function tierKeyForDifficulty(questionDifficulty, selectedTier) {
    var tiers = config().tiers || {};
    var selectedValues = tiers[selectedTier];
    if (Array.isArray(selectedValues) && selectedValues.indexOf(questionDifficulty) !== -1) {
      return selectedTier;
    }
    var keys = Object.keys(tiers);
    for (var i = 0; i < keys.length; i++) {
      if (Array.isArray(tiers[keys[i]]) && tiers[keys[i]].indexOf(questionDifficulty) !== -1) {
        return keys[i];
      }
    }
    return null;
  }

  function reverseTierForDifficulty(questionDifficulty, selectedTier) {
    var key = tierKeyForDifficulty(questionDifficulty, selectedTier);
    return key ? label(config().tierLabels, key, key) : 'Nível ' + questionDifficulty;
  }

  function renderTags(question, snapshot) {
    var api = ui();
    var themeNode = api.el('#play-tag-theme');
    var regionNode = api.el('#play-tag-region');
    var diffNode = api.el('#play-tag-diff');
    if (themeNode) {
      themeNode.textContent = formatTheme(question.t);
      themeNode.setAttribute('data-theme', question.t || '');
      themeNode.setAttribute('data-subtopic', question.subtopic === 'clima' ? 'clima' : '');
    }
    if (regionNode) {
      regionNode.textContent = label(config().regionLabels, question.reg, question.reg || 'Brasil');
      regionNode.setAttribute('data-region', question.reg || '');
    }
    if (diffNode) diffNode.textContent = reverseTierForDifficulty(question.d, snapshot.diff);
    // Alpha 24.1: iniciais soltas ao lado do ícone do eixo (decisão 2); a cor da
    // de região vem do token [data-region]; sem valor, o span fica oculto.
    var initialRegion = api.el('#play-initial-region');
    if (initialRegion) {
      var rInit = (config().regionInitials || {})[question.reg] || '';
      initialRegion.textContent = rInit;
      if (rInit) { initialRegion.setAttribute('data-region', question.reg || ''); initialRegion.removeAttribute('hidden'); }
      else { initialRegion.removeAttribute('data-region'); initialRegion.setAttribute('hidden', ''); }
    }
    var initialDiff = api.el('#play-initial-diff');
    if (initialDiff) {
      var tKey = tierKeyForDifficulty(question.d, snapshot.diff);
      var dInit = tKey ? (config().tierInitials || {})[tKey] || '' : '';
      initialDiff.textContent = dInit;
      if (dInit) { initialDiff.setAttribute('data-tier', tKey); initialDiff.removeAttribute('hidden'); }
      else { initialDiff.removeAttribute('data-tier'); initialDiff.setAttribute('hidden', ''); }
    }
  }

  function renderOptions() {
    var api = ui();
    var root = api.el('#play-options');
    if (!root) return;
    var options = api.all('.bq5-option', root);
    options.forEach(function (button, index) {
      var text = button.querySelector('.bq5-option__text');
      if (text) text.textContent = currentQuestion && currentQuestion.o[index] != null ? String(currentQuestion.o[index]) : '';
      else button.textContent = currentQuestion && currentQuestion.o[index] != null ? String(currentQuestion.o[index]) : '';
      button.disabled = false;
      button.removeAttribute('data-state');
      button.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-label', OPTION_LABELS[index] + ': ' + (currentQuestion ? currentQuestion.o[index] : ''));
    });
  }

  var curMode = 'solo';

  function renderHud(snapshot, answered) {
    var api = ui();
    api.text('#play-index', snapshot.index + 1);
    api.text('#play-total', snapshot.total);
    api.text('#play-score', snapshot.score);
    curMode = snapshot.mode || 'solo';
    var scoreNode = api.el('#play-score');
    if (scoreNode && scoreNode.parentNode) scoreNode.parentNode.hidden = curMode !== 'solo';
    setProgress(snapshot, answered);
  }

  function announce(message) {
    ui().text('#play-live', message);
  }

  function updateTimerDisplay(remaining) {
    var api = ui();
    BQ5.util.timer(api.el('#play-timer'), api.el('#play-time-left'), remaining, durationMs);
    if (BQ5.fx) BQ5.fx.urgent(remaining);
  }

  function startTimer(snapshot) {
    stopTimer();
    durationMs = effectiveDuration(snapshot);
    var tick = function () {
      if (stage !== 'choosing') { stopTimer(); return; }
      var remaining = engine().remainingMs();
      if (remaining == null) { stopTimer(); return; }
      updateTimerDisplay(remaining);
      if (remaining <= 0) {
        stopTimer();
        submitAnswer(-1, true);
      }
    };
    tick();
    if (stage === 'choosing' && typeof global.setInterval === 'function') timerId = global.setInterval(tick, 100);
  }

  function setMood(mood, message) {
    var api = ui();
    var cast = api.el('#play-cast');
    var bubble = api.el('#play-bubble');
    if (cast) cast.setAttribute('data-mood', mood || 'idle');
    if (bubble) {
      bubble.textContent = message || '';
      bubble.hidden = !message;
    }
  }

  function revealOptions(choice, timedOut) {
    var api = ui();
    var buttons = api.all('.bq5-option', api.el('#play-options'));
    buttons.forEach(function (button, index) {
      button.disabled = true;
      button.setAttribute('aria-pressed', index === choice ? 'true' : 'false');
      if (index === currentQuestion.a && (curMode !== 'daily' || index === choice)) button.setAttribute('data-state', 'correct');
      else if (!timedOut && index === choice) button.setAttribute('data-state', 'wrong');
      else button.setAttribute('data-state', 'dimmed');
    });
  }

  function showFeedback(result) {
    var api = ui();
    var box = api.el('#play-feedback');
    var title = api.el('#play-feedback-title');
    var points = api.el('#play-feedback-points');
    var text = api.el('#play-feedback-text');
    var correctText = currentQuestion.o[currentQuestion.a];
    var kind = result.timedOut ? 'timeout' : (result.correct ? 'correct' : 'wrong');
    // Alpha 24.12: a campanha (modo "stage") não mostra mais o painel de
    // feedback na partida — a alternativa verde/vermelha já é o feedback.
    if (box) {
      box.hidden = curMode === 'stage';
      box.setAttribute('data-kind', kind);
    }
    if (curMode !== 'stage') {
      if (title) title.textContent = result.timedOut ? 'Tempo esgotado!' : (result.correct ? 'Muito bem!' : 'Não foi dessa vez.');
      if (points) points.hidden = curMode !== 'solo';
      if (points) points.textContent = result.points > 0 ? '+' + result.points + ' pontos' : '0 pontos';
      var explanation = currentQuestion.e || 'Continue explorando os cinco eixos da Geografia do Brasil.';
      if (!result.correct && curMode === 'daily') explanation = 'Essa não é a alternativa correta.';
      else if (!result.correct) explanation = 'Resposta correta: ' + correctText + '. ' + explanation;
      if (text) text.textContent = explanation;
    }

    setMood(result.correct ? 'happy' : 'sad', result.correct ? 'Mandou bem! 🧭' : (result.timedOut ? 'O tempo acabou. Vamos à próxima!' : 'Aprender também é corrigir a rota.'));
    api.emit('sfx:play', { cue: result.correct ? 'correct' : (result.timedOut ? 'timeout' : 'wrong') });
    // Solo não tem HP: erro NÃO dispara fx.hit (parecia dano). Feedback fica com painel/clima/sfx.
    if (BQ5.fx) { BQ5.fx.urgent(null); if (result.correct) BQ5.fx.pop('#play-player-slot'); }
    if (points && points.classList && !api.isReducedMotion()) {
      points.classList.remove('bq5-anim-pop');
      void points.offsetWidth;
      points.classList.add('bq5-anim-pop');
    }
    if (curMode !== 'solo') {
      // Alpha 24.12: na campanha o announce também dispensa o gabarito.
      announce(result.correct ? 'Resposta correta.'
        : (curMode === 'stage' ? 'Resposta incorreta.'
          : (curMode === 'daily' ? 'Resposta incorreta.' : 'Resposta incorreta. A resposta correta era ' + correctText + '.')));
      return;
    }
    announce(result.timedOut
      ? 'Tempo esgotado. A resposta correta era ' + correctText + '. Zero pontos.'
      : (result.correct ? 'Resposta correta. Você ganhou ' + result.points + ' pontos.' : 'Resposta incorreta. A resposta correta era ' + correctText + '.'));
  }

  function updateNextButton(revealed, last) {
    var button = ui().el('#play-next');
    if (!button) return;
    button.disabled = !revealed && selectedChoice === null;
    button.textContent = revealed ? (last ? 'Ver resultado' : 'Próxima pergunta') : 'Confirmar';
    button.setAttribute('data-state', revealed ? 'revealed' : 'choosing');
  }

  function submitAnswer(choice, timedOut) {
    if (stage !== 'choosing') return { ok: false, code: 'ALREADY_ANSWERED' };
    if (!timedOut && (!isInt(choice) || choice < 0 || choice > 3)) return { ok: false, code: 'BAD_CHOICE' };
    stopTimer();
    var result = engine().answer(choice);
    if (!result || !result.ok) {
      ui().toast(result && result.errors ? result.errors.join(' ') : 'Não foi possível registrar a resposta.', 'error');
      return result || { ok: false, code: 'ANSWER_FAILED' };
    }
    cronometro(false); // alpha 25 complemento: resposta registrada (ou tempo esgotado)
    selectedChoice = timedOut ? null : choice;
    lastAnswer = result;
    stage = 'revealed';
    revealOptions(timedOut ? -1 : choice, !!result.timedOut);
    showFeedback(result);
    var snapshot = engine().state();
    renderHud(snapshot, true);
    updateNextButton(true, !!result.last);
    return result;
  }

  function selectAnswer(choice) {
    if (stage !== 'choosing' || !isInt(choice) || choice < 0 || choice > 3) return false;
    selectedChoice = choice;
    var buttons = ui().all('.bq5-option', ui().el('#play-options'));
    buttons.forEach(function (button, index) {
      button.disabled = false;
      if (index === choice) {
        button.setAttribute('data-state', 'selected');
        button.setAttribute('aria-pressed', 'true');
      } else {
        button.removeAttribute('data-state');
        button.setAttribute('aria-pressed', 'false');
      }
    });
    updateNextButton(false, false);
    return true;
  }

  function clickOption(event) {
    if (!event || !event.target) return;
    var target = event.target.nodeType === 3 ? event.target.parentElement : event.target;
    var button = target && target.closest ? target.closest('.bq5-option[data-index]') : null;
    if (!button || button.disabled) return;
    var index = Number(button.getAttribute('data-index'));
    if (selectAnswer(index) && typeof button.focus === 'function') button.focus();
  }

  // Alpha 12: nomes oficiais do personagem/mascote selecionados (catálogo de
  // arte) nos cartões do elenco, em vez de rótulos genéricos.
  function artName(group, key, fallback) {
    try {
      var art = global.BQ5 && global.BQ5.art;
      if (!art || typeof art.get !== 'function' || typeof art.selection !== 'function') return fallback;
      var sel = art.selection() || {};
      var item = art.get(group, sel[key]);
      return (item && item.name) || fallback;
    } catch (error) { return fallback; }
  }

  // Alpha 13: na tela de partida o cartão mostra o nome real do jogador (perfil)
  // e o nome completo do mascote — sem abreviar; nomes longos encolhem a fonte.
  function profileName() {
    try {
      var p = global.BQ5 && global.BQ5.profile && typeof global.BQ5.profile.get === 'function' ? global.BQ5.profile.get() : null;
      if (p && p.name) return String(p.name);
    } catch (error) {}
    return 'Jogador';
  }

  function fitName(node) {
    if (!node || !node.classList) return;
    var len = String(node.textContent || '').length;
    node.classList.remove('bq5-companion__name--fit', 'bq5-companion__name--tiny');
    if (len > 20) node.classList.add('bq5-companion__name--tiny');
    else if (len > 13) node.classList.add('bq5-companion__name--fit');
  }

  function renderCastNames() {
    var pn = ui().el('#play-player-name');
    ui().text('#play-player-name', profileName());
    ui().text('#play-pet-name', artName('mascots', 'mascotId', 'Companheiro'));
    fitName(pn);
    fitName(ui().el('#play-pet-name'));
  }

  /* Complemento alpha 25 — SFX de cronômetro da partida (volume baixo via gainDb
     do catálogo): toca enquanto o relógio EFETIVO corre (solo/diário/stage) e para
     quando a resposta é registrada ou o tempo esgota (submitAnswer). */
  function cronometro(on) {
    var a = global.BQ5 && global.BQ5.audio;
    if (!a || typeof a.startLoopSfx !== 'function') return;
    try { if (on) a.startLoopSfx('cronometro'); else a.stopLoopSfx('cronometro'); } catch (e) {}
  }

  function renderQuestion() {
    var e = engine();
    var snapshot = e && e.state ? e.state() : null;
    var question = e && e.question ? e.question() : null;
    if (!snapshot || !question) return { ok: false, code: 'NO_QUESTION' };
    currentQuestion = question;
    // Alpha 21: painel dinâmico por eixo (corte seco, sem transição).
    if (BQ5.screens && BQ5.screens.daily && typeof BQ5.screens.daily.applyEixoFrame === 'function') {
      BQ5.screens.daily.applyEixoFrame();
    }
    selectedChoice = null;
    lastAnswer = null;
    stage = 'choosing';

    ui().hidden('#play-feedback', true);
    ui().text('#play-feedback-title', '');
    ui().text('#play-feedback-points', '');
    ui().text('#play-feedback-text', '');
    ui().text('#play-question', question.txt || '');
    renderTags(question, snapshot);
    renderOptions();
    renderHud(snapshot, false);
    setMood('idle', '');
    renderCastNames();
    updateNextButton(false, false);

    var main = ui().el('#screen-play');
    if (main && !ui().isReducedMotion() && main.classList) {
      main.classList.remove('bq5-is-entering');
      main.classList.add('bq5-is-entering');
    }
    startTimer(snapshot);
    cronometro(true); // alpha 25 complemento: relógio efetivo correndo
    announce('Pergunta ' + (snapshot.index + 1) + ' de ' + snapshot.total + '. Selecione uma alternativa e confirme.');
    return { ok: true, question: question, state: snapshot };
  }

  function showTemporaryResult(result) {
    var message = 'Partida concluída!\nPontuação: ' + result.score + ' pontos.\nAcertos: ' + result.right + ' de ' + result.total + '.\n\nA tela completa de resultados e revisão será integrada no Módulo 11.';
    if (result.record && result.record.best > result.record.prev) message += '\nNovo recorde pessoal!';
    ui().openModal({
      title: 'Fim da partida',
      message: message,
      cancelLabel: 'Fechar',
      confirmLabel: 'Voltar ao menu principal',
      showCancel: false,
      onConfirm: function () {
        ui().showScreen('menu', { history: false, clearHistory: true });
      }
    });
  }

  function advance() {
    var e = engine();
    if (stage === 'choosing') {
      if (selectedChoice === null) return { ok: false, code: 'NO_SELECTION' };
      return submitAnswer(selectedChoice, false);
    }
    if (stage !== 'revealed') return { ok: false, code: 'BAD_STAGE' };
    var result = e.next();
    if (!result || !result.ok) {
      ui().toast(result && result.errors ? result.errors.join(' ') : 'Não foi possível avançar.', 'error');
      return result || { ok: false, code: 'NEXT_FAILED' };
    }
    if (result.finished) {
      stopTimer();
      stage = 'idle';
      ui().emit('game:finished', result.result);
      // Alpha 21: fim de UMA tentativa diária — finishAttempt já roteia
      // (<3 tentativas volta à tela do dia; esgotou as 3 vai aos resultados).
      if (result.result && result.result.mode === 'daily' && BQ5.screens && BQ5.screens.daily &&
          typeof BQ5.screens.daily.finishAttempt === 'function') {
        BQ5.screens.daily.finishAttempt(result.result);
        return result;
      }
      if (BQ5.screens && BQ5.screens.results && typeof BQ5.screens.results.show === 'function') {
        BQ5.screens.results.show(result.result);
      } else {
        showTemporaryResult(result.result);
      }
      return result;
    }
    renderQuestion();
    return result;
  }

  function quit() {
    ui().openModal({
      title: 'Sair da partida?',
      message: 'Seu progresso nesta partida não será salvo. Não existe pausa: sair encerra a sessão atual. O cronômetro continua correndo enquanto esta confirmação estiver aberta.',
      cancelLabel: 'Não sair',
      confirmLabel: 'Sair da partida',
      onConfirm: function () {
        var st = engine() && typeof engine().state === 'function' ? engine().state() : null;
        var fromCampaign = !!(st && st.mode === 'stage');
        stopTimer();
        cronometro(false); // alpha 25 complemento: saiu no meio da rodada
        if (engine() && typeof engine().abort === 'function') engine().abort();
        stage = 'idle';
        currentQuestion = null;
        // Alpha 21: sair no meio do desafio diário CONTA como tentativa.
        if (st && st.mode === 'daily' && BQ5.screens && BQ5.screens.daily &&
            typeof BQ5.screens.daily.onAbandon === 'function') {
          BQ5.screens.daily.onAbandon(st);
          return;
        }
        // Parada da campanha: volta à tela anterior (região com paradas/chefe).
        var campaign = BQ5.screens && BQ5.screens.campaign;
        if (fromCampaign && campaign && typeof campaign.openMap === 'function') {
          var back = campaign.openMap();
          if (back && back.ok !== false) return;
        }
        ui().showScreen('menu', { history: false, clearHistory: true });
      }
    });
  }

  function bindActions() {
    var api = ui();
    unsubscribers.push(api.onAction('next', advance));
    unsubscribers.push(api.onAction('quit-game', quit));
    unsubscribers.push(api.on('screen:change', function (detail) {
      if (!detail || detail.from !== 'play' || detail.to === 'play') return;
      stopTimer();
      cronometro(false); // alpha 25 complemento: defesa — outra tela assumiu
      var snapshot = engine() && engine().state ? engine().state() : null;
      // Se outro módulo trocar a tela durante uma partida ainda ativa, descartar
      // a sessão; se já finalizou, preservar result()/review() para o Módulo 11.
      if (snapshot && !snapshot.finished && engine().abort) engine().abort();
      stage = 'idle';
    }));
  }

  function init() {
    if (initialized) return { ok: true, alreadyInitialized: true };
    if (!ui() || typeof ui().onAction !== 'function') return { ok: false, code: 'NO_UI' };
    var options = ui().el('#play-options');
    if (options && options.addEventListener) options.addEventListener('click', clickOption);
    bindActions();
    initialized = true;
    return { ok: true };
  }

  function show() {
    var ready = init();
    if (!ready.ok) return ready;
    var snapshot = engine() && engine().state ? engine().state() : null;
    if (!snapshot || snapshot.finished) return { ok: false, code: 'NO_ACTIVE_GAME' };
    var opened = ui().showScreen('play', { history: false, clearHistory: true });
    if (!opened || opened.ok === false) return opened || { ok: false, code: 'SCREEN_FAILED' };
    return renderQuestion();
  }

  function getState() {
    var snapshot = engine() && engine().state ? engine().state() : null;
    return {
      stage: stage,
      selectedChoice: selectedChoice,
      durationMs: durationMs,
      timerActive: timerId !== null,
      engine: snapshot
    };
  }

  var Play = {
    init: init,
    show: show,
    start: show,
    render: renderQuestion,
    select: selectAnswer,
    confirm: function () { return stage === 'choosing' ? submitAnswer(selectedChoice, false) : { ok: false, code: 'BAD_STAGE' }; },
    next: advance,
    quit: quit,
    tick: function () { if (stage === 'choosing') updateTimerDisplay(engine().remainingMs()); },
    stopTimer: stopTimer,
    state: getState
  };

  BQ5.screens = BQ5.screens || {};
  BQ5.screens.play = Play;
  if (global.document) init();
})(globalThis);
