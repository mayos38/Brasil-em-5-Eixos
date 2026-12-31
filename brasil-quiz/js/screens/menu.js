/* ============================================================
 * Cinco Brasis — Módulo 8: menu principal
 * Responsabilidade: identidade inicial, entradas dos modos, perfil,
 * opções e indicação do progresso salvo.
 * Regras do jogo e persistência continuam nos módulos-base.
 * ============================================================ */
(function (global) {
  'use strict';

  var BQ5 = global.BQ5 = global.BQ5 || {};
  var initialized = false;
  var unsubscribers = [];
  var DEFAULT_PLAYER = 'Explorador';
  // Parte A (M20): placeholder do Blitz (M17). Desbloqueio permanente por aparelho:
  // o botão aparece após derrotar os 5 chefes do tier "normal" da campanha v2.
  var BLITZ_KEY = 'bq5_blitz_unlocked';

  function ui() { return BQ5.ui || null; }
  function config() { return BQ5.config || {}; }
  function storage() { return BQ5.storage || null; }

  function integer(value) {
    var number = Number(value);
    return isFinite(number) && number >= 0 ? Math.floor(number) : 0;
  }

  function readProfileData() {
    var cfg = config();
    var store = storage();
    var stages = Array.isArray(cfg.campaignStages) ? cfg.campaignStages.slice() : [];
    var progress = store && typeof store.getProgress === 'function'
      ? store.getProgress()
      : { done: {}, best: {} };
    if (!progress || typeof progress !== 'object') progress = { done: {}, best: {} };
    if (!progress.done || typeof progress.done !== 'object') progress.done = {};

    var done = stages.filter(function (stage) { return progress.done[stage] === true; }).length;
    var bestSolo = 0;
    var key = cfg.storageKeys && cfg.storageKeys.bestSolo;
    if (store && key && typeof store.getJSON === 'function') bestSolo = integer(store.getJSON(key, 0));

    var bankCount = BQ5.bank && typeof BQ5.bank.count === 'function' ? integer(BQ5.bank.count()) : 0;
    var bankLoaded = BQ5.bank && typeof BQ5.bank.loaded === 'function' ? BQ5.bank.loaded() : bankCount > 0;

    // Parte C (M20): apelido real do perfil local, quando o módulo existir.
    var profileApi = BQ5.profile && typeof BQ5.profile.get === 'function' ? BQ5.profile.get() : null;

    return {
      playerName: profileApi && profileApi.name ? profileApi.name : DEFAULT_PLAYER,
      bestSolo: bestSolo,
      stagesDone: done,
      stagesTotal: stages.length,
      progress: progress,
      bankCount: bankCount,
      bankLoaded: !!bankLoaded
    };
  }

  // Condição de desbloqueio do Blitz: todos os chefes das regiões de
  // config.campaignStages derrotados no tier "normal" (campanha v2).
  function normalBossesDone() {
    var store = storage();
    if (!store || typeof store.getCampaignV2 !== 'function') return false;
    var v2 = store.getCampaignV2();
    var tier = v2 && v2.tiers ? v2.tiers.normal : null;
    if (!tier || !tier.bosses) return false;
    var stages = Array.isArray(config().campaignStages) ? config().campaignStages : [];
    if (!stages.length) return false;
    for (var i = 0; i < stages.length; i++) if (tier.bosses[stages[i]] !== true) return false;
    return true;
  }

  function updateBlitzButton() {
    var btn = ui().el('#menu-item-blitz');
    if (!btn) return;
    var store = storage();
    var unlocked = !!(store && typeof store.getJSON === 'function' && store.getJSON(BLITZ_KEY, false));
    if (!unlocked && normalBossesDone()) {
      unlocked = true; // permanente: gravado uma única vez via BQ5.storage
      if (store && typeof store.setJSON === 'function') store.setJSON(BLITZ_KEY, true);
    }
    btn.hidden = !unlocked;
  }

  function setProgressBar(data) {
    var bar = ui().el('#menu-progress-bar');
    if (!bar) return;
    var total = data.stagesTotal;
    var ratio = total > 0 ? Math.max(0, Math.min(1, data.stagesDone / total)) : 0;
    bar.setAttribute('aria-valuemin', '0');
    bar.setAttribute('aria-valuemax', String(total));
    bar.setAttribute('aria-valuenow', String(data.stagesDone));
    bar.setAttribute('aria-valuetext', total > 0
      ? data.stagesDone + ' de ' + total + ' regiões concluídas'
      : 'Progresso da campanha ainda indisponível');
    if (bar.style && typeof bar.style.setProperty === 'function') bar.style.setProperty('--p', String(ratio));
  }

  function render() {
    var api = ui();
    if (!api) return { ok: false, code: 'NO_UI' };
    var data = readProfileData();

    api.text('#menu-player-name', data.playerName);
    api.text('#menu-player-rank', data.stagesDone > 0 ? 'Jornada em andamento' : 'Sua jornada começa aqui');
    api.text('#menu-progress-count', data.stagesTotal > 0
      ? data.stagesDone + '/' + data.stagesTotal
      : '—');
    api.text('#menu-progress-text', data.stagesTotal > 0
      ? 'Campanha: ' + data.stagesDone + ' de ' + data.stagesTotal + ' regiões concluídas'
      : 'Progresso da campanha ficará disponível quando os dados forem carregados.');
    /* Alpha #4: a contagem do banco saiu do menu principal (mantida na API readProfileData). */
    setProgressBar(data);
    updateBlitzButton();

    return { ok: true, profile: data };
  }

  function showNotReady(label, moduleNumber) {
    ui().toast(label + ' será conectado no Módulo ' + moduleNumber + '.', 'info');
  }

  function requestIntent(intent, label, moduleNumber) {
    var handled = ui().emit('intent:' + intent, { source: 'menu', intent: intent });
    if (!handled) showNotReady(label, moduleNumber);
  }

  // Parte C (M20): o botão Perfil abre a tela própria (#screen-profile).
  // O resumo em modal foi substituído; mantém-se fallback caso a tela suma.
  function openProfile() {
    var api = ui();
    if (api && typeof api.showScreen === 'function') {
      var result = api.showScreen('profile');
      if (result && result.ok) return;
    }
    toast('A tela de perfil está indisponível nesta versão.', 'error');
  }

  function openOptions() {
    ui().openModal({
      title: 'Opções',
      message: 'Ajustes disponíveis nesta versão:',
      contentTemplate: 'tpl-menu-options',
      confirmLabel: 'Concluir',
      showCancel: false
    });
    updateMotionControl();
    updateAudioControls();
    updateFullscreenControl();
  }

  // Alpha 24.10: tela cheia/sair da tela cheia nas opções do menu.
  // Fullscreen API padrão + prefixo webkit (Chrome/Samsung Android; Firefox usa o padrão).
  // Só age por gesto do usuário (clique) — requisito dos navegadores móveis.
  function docEl() { return global.document && global.document.documentElement ? global.document.documentElement : null; }

  function fsSupported() {
    var el = docEl();
    if (!el) return false;
    return typeof el.requestFullscreen === 'function' || typeof el.webkitRequestFullscreen === 'function';
  }

  function isFullscreen() {
    var d = global.document;
    if (!d) return false;
    return !!(d.fullscreenElement || d.webkitFullscreenElement);
  }

  function updateFullscreenControl() {
    var button = ui().el('[data-action="toggle-fullscreen"]');
    if (!button) return;
    var supported = fsSupported();
    if (!supported) {
      button.textContent = 'Tela cheia: indisponível neste dispositivo';
      button.disabled = true;
      button.setAttribute('aria-pressed', 'false');
      return;
    }
    var on = isFullscreen();
    button.disabled = false;
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
    button.textContent = 'Tela cheia: ' + (on ? 'ativada' : 'desativada');
  }

  function toggleFullscreen() {
    var d = global.document;
    var el = docEl();
    if (!d || !el) return;
    try {
      if (isFullscreen()) {
        var exit = typeof d.exitFullscreen === 'function' ? d.exitFullscreen : (typeof d.webkitExitFullscreen === 'function' ? d.webkitExitFullscreen : null);
        if (exit) { var pe = exit.call(d); if (pe && typeof pe.catch === 'function') pe.catch(function () {}); }
        return;
      }
      var enter = typeof el.requestFullscreen === 'function' ? el.requestFullscreen : (typeof el.webkitRequestFullscreen === 'function' ? el.webkitRequestFullscreen : null);
      if (!enter) { toast('Tela cheia indisponível neste navegador.', 'error'); updateFullscreenControl(); return; }
      var pp = enter.call(el, { navigationUI: 'hide' });
      if (pp && typeof pp.catch === 'function') pp.catch(function () {});
    } catch (e) { /* navegador recusou o gesto — mantém o rótulo atual */ }
  }

  function onFsChange() { updateFullscreenControl(); }

  // Módulo 21 (áudio): Alpha 25 — dois botões independentes nas opções do menu
  // (efeitos e músicas podem ser desligados separadamente ou juntos).
  function audio() { return BQ5.audio || null; }

  function updateSfxControl() {
    var button = ui().el('[data-action="toggle-sfx"]');
    if (!button) return;
    var api = audio();
    var muted = !!(api && typeof api.isSfxMuted === 'function' && api.isSfxMuted());
    var available = !api || typeof api.isAvailable !== 'function' || api.isAvailable();
    button.setAttribute('aria-pressed', muted ? 'true' : 'false');
    if (!available) {
      button.textContent = 'Efeitos sonoros: indisponíveis neste dispositivo';
      button.disabled = true;
      return;
    }
    button.disabled = false;
    button.textContent = 'Efeitos sonoros: ' + (muted ? 'desativados' : 'ativados');
  }

  function updateMusicControl() {
    var button = ui().el('[data-action="toggle-music"]');
    if (!button) return;
    var api = audio();
    var muted = !!(api && typeof api.isMusicMuted === 'function' && api.isMusicMuted());
    var available = !api || typeof api.isAvailable !== 'function' || api.isAvailable();
    button.setAttribute('aria-pressed', muted ? 'true' : 'false');
    if (!available) {
      button.textContent = 'Músicas: indisponíveis neste dispositivo';
      button.disabled = true;
      return;
    }
    button.disabled = false;
    button.textContent = 'Músicas: ' + (muted ? 'desativadas' : 'ativadas');
  }

  function updateAudioControls() { updateSfxControl(); updateMusicControl(); }

  function toggleSfx() {
    var api = audio();
    if (!api || typeof api.toggleSfxMuted !== 'function') {
      toast('O áudio ainda não está disponível nesta versão.', 'error');
      return;
    }
    var res = api.toggleSfxMuted();
    updateSfxControl();
    ui().toast(res && res.sfxMuted ? 'Efeitos sonoros desativados.' : 'Efeitos sonoros ativados.', 'success');
  }

  function toggleMusic() {
    var api = audio();
    if (!api || typeof api.toggleMusicMuted !== 'function') {
      toast('O áudio ainda não está disponível nesta versão.', 'error');
      return;
    }
    var res = api.toggleMusicMuted();
    updateMusicControl();
    ui().toast(res && res.musicMuted ? 'Músicas desativadas.' : 'Músicas ativadas.', 'success');
  }

  function updateMotionControl() {
    var button = ui().el('[data-action="toggle-motion"]');
    if (!button) return;
    var reduced = ui().isReducedMotion();
    button.setAttribute('aria-pressed', reduced ? 'true' : 'false');
    button.textContent = 'Reduzir animações: ' + (reduced ? 'ativado' : 'desativado');
  }

  var MOTION_KEY = 'bq5_motion_pref_v1';

  function saveMotionPref(reduced) {
    try {
      if (BQ5.storage && typeof BQ5.storage.setJSON === 'function') BQ5.storage.setJSON(MOTION_KEY, { reduced: !!reduced });
    } catch (e) {}
  }

  // Alpha 12: a preferência de animações fica no dispositivo (como o áudio), não na sessão.
  function restoreMotionPref() {
    try {
      if (!BQ5.storage || typeof BQ5.storage.getJSON !== 'function') return;
      var pref = BQ5.storage.getJSON(MOTION_KEY, null);
      if (pref && pref.reduced) ui().setReducedMotion(true);
    } catch (e) {}
  }

  function toggleMotion() {
    var next = !ui().isReducedMotion();
    ui().setReducedMotion(next);
    saveMotionPref(next);
    updateMotionControl();
    ui().toast(next ? 'Animações reduzidas.' : 'Animações padrão restauradas.', 'success');
  }

  function openCustomization() {
    ui().openModal({
      title: 'Personalização',
      message: 'A personalização está planejada para uma próxima etapa. Nome, avatar, companheiro e elementos visuais ainda não podem ser alterados nesta versão.',
      confirmLabel: 'Entendi',
      showCancel: false
    });
  }

  function bindActions() {
    unsubscribers.push(ui().onAction('go-solo', function () {
      requestIntent('solo', 'O modo Solo', 9);
    }));
    unsubscribers.push(ui().onAction('go-campaign', function () {
      requestIntent('campaign', 'A Campanha', 12);
    }));
    unsubscribers.push(ui().onAction('go-local', function () {
      requestIntent('local', 'O modo em grupo', 13);
    }));
    unsubscribers.push(ui().onAction('go-multiplayer', function () {
      requestIntent('multiplayer', 'O multiplayer 1x1', 13);
    }));
    unsubscribers.push(ui().onAction('go-blitz', function () {
      requestIntent('blitz', 'O modo Blitz', 17);
    }));
    unsubscribers.push(ui().onAction('open-profile', openProfile));
    unsubscribers.push(ui().onAction('open-options', openOptions));
    unsubscribers.push(ui().onAction('open-customization', openCustomization));
    unsubscribers.push(ui().onAction('toggle-motion', toggleMotion));
    unsubscribers.push(ui().onAction('toggle-sfx', toggleSfx));
    unsubscribers.push(ui().onAction('toggle-music', toggleMusic));
    unsubscribers.push(ui().onAction('toggle-fullscreen', toggleFullscreen));
    // Alpha 24.10: o rótulo acompanha a saída da tela cheia por gesto do sistema
    // (voltar do Android, Esc) — sem isso o botão ficaria com texto velho.
    if (global.document && typeof global.document.addEventListener === 'function') {
      global.document.addEventListener('fullscreenchange', onFsChange);
      global.document.addEventListener('webkitfullscreenchange', onFsChange);
    }
    unsubscribers.push(ui().on('screen:change', function (detail) {
      if (detail && detail.to === 'menu') render();
    }));
  }

  function init() {
    if (initialized) return { ok: true, alreadyInitialized: true };
    if (!BQ5.ui || typeof BQ5.ui.init !== 'function') return { ok: false, code: 'NO_UI' };
    var ready = BQ5.ui.init();
    if (!ready.ok) return ready;
    bindActions();
    restoreMotionPref();
    initialized = true;
    render();
    return { ok: true };
  }

  function show() {
    var ready = init();
    if (!ready.ok) return ready;
    render();
    return ui().showScreen('menu', { history: false, clearHistory: true });
  }

  var Menu = {
    init: init,
    render: render,
    show: show,
    refresh: render,
    // Alpha 24.10: exportado para testes estruturais/consumo futuro.
    toggleFullscreen: toggleFullscreen
  };

  BQ5.screens = BQ5.screens || {};
  BQ5.screens.menu = Menu;

  // O menu registra seus eventos ao ser carregado, mas não substitui o módulo 15:
  // o bootstrap decide quando o banco foi carregado e quando exibir a tela.
  if (global.document) init();
})(globalThis);
