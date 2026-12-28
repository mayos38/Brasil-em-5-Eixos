/* ============================================================
 * Cinco Brasis — Módulo 21: ÁUDIO (BQ5.audio)
 * Responsabilidade: música de fundo por tela com transições sequenciais,
 * mute persistente, desbloqueio no primeiro gesto e efeitos sonoros.
 *
 * Regra de transição (definida pelo autor):
 *   - entrada no jogo / primeira faixa: fade IN de 5 s;
 *   - troca de tela com música: fade OUT de 5 s na faixa anterior, que é
 *     pausada ao final, e só então fade IN de 3 s na nova faixa.
 * Nunca há duas faixas soando ao mesmo tempo.
 *
 * NÃO contém regras de jogo, pontuação ou fluxo de telas.
 * Depende de BQ5.ui (screen:change / sfx:play) e usa BQ5.storage quando existir.
 * Carregar depois de ui.js, storage.js e audio-catalog.js.
 * ============================================================ */
(function (global) {
  'use strict';

  var BQ5 = global.BQ5 = global.BQ5 || {};
  var CATALOG = global.BQ5_AUDIO_CATALOG || { tracks: [], scenes: {}, sfx: [] };
  var STORAGE_KEY = 'bq5_audio_prefs_v1';

  var FADE_IN_FIRST_MS = 5000;   // primeira faixa da sessão
  var FADE_OUT_MS = 3500;        // saída de uma tela com música
  var FADE_IN_NEXT_MS = 3000;    // entrada na tela seguinte
  var TICK_MS = 60;              // resolução do fade
  var BASE_VOLUME = 0.85;
  var META_SFX_GAIN = 0.6;

  var state = {
    initialized: false,
    unlocked: false,
    muted: false,
    musicVolume: BASE_VOLUME,
    currentId: null,     // faixa em reprodução (ou em fade de saída)
    pendingScene: null,  // cena pedida antes do desbloqueio
    available: true
  };

  var nodes = {};        // trackId -> HTMLAudioElement
  var unlockFns = {};
  var listeners = [];
  var gen = 0;           // geração da sequência de transição (cancela fades velhos)
  var handle = null;     // timer corrente

  function ui() { return BQ5.ui || null; }
  function storage() { return BQ5.storage || null; }
  function catalog() { return global.BQ5_AUDIO_CATALOG || CATALOG; }

  function emit(name, detail) {
    var api = ui();
    if (api && typeof api.emit === 'function') { try { api.emit(name, detail); } catch (e) {} }
    listeners.forEach(function (fn) { try { fn(detail || {}); } catch (e) {} });
  }

  /* ---------- preferências ---------- */

  function loadPrefs() {
    var store = storage();
    if (!store || typeof store.getJSON !== 'function') return;
    var saved = null;
    try { saved = store.getJSON(STORAGE_KEY, null); } catch (e) { saved = null; }
    if (!saved || typeof saved !== 'object') return;
    state.muted = saved.muted === true;
    if (typeof saved.musicVolume === 'number' && saved.musicVolume >= 0 && saved.musicVolume <= 1) {
      state.musicVolume = saved.musicVolume;
    }
  }

  function savePrefs() {
    var store = storage();
    if (!store || typeof store.setJSON !== 'function') return false;
    try { store.setJSON(STORAGE_KEY, { muted: state.muted, musicVolume: state.musicVolume }); return true; }
    catch (e) { return false; }
  }

  /* ---------- trilhas ---------- */

  function findTrack(id) {
    var list = catalog().tracks || [];
    for (var i = 0; i < list.length; i++) { if (list[i] && list[i].id === id) return list[i]; }
    return null;
  }

  function trackForScene(scene) {
    var scenes = catalog().scenes || {};
    var id = Object.prototype.hasOwnProperty.call(scenes, scene) ? scenes[scene] : null;
    return id ? findTrack(id) : null;
  }

  function hasAudioElement() { return typeof global.Audio === 'function' && global.document !== undefined; }

  /* ---------- timers tolerantes ---------- */

  function hasTimers() { return typeof global.setTimeout === 'function' && typeof global.clearTimeout === 'function'; }
  function later(fn, ms) { if (!hasTimers()) return null; try { return global.setTimeout(fn, ms); } catch (e) { return null; } }
  function cancelTimer() {
    if (!handle || !hasTimers()) { handle = null; return; }
    try { global.clearTimeout(handle); } catch (e) {}
    handle = null;
  }

  /* ---------- volume ---------- */

  function effectiveVolume(track) {
    if (state.muted || !state.unlocked) return 0;
    var base = typeof state.musicVolume === 'number' ? state.musicVolume : BASE_VOLUME;
    var db = track && typeof track.gainDb === 'number' ? track.gainDb : 0;
    return Math.max(0, Math.min(1, base * Math.pow(10, db / 20)));
  }

  function applyAllVolumes() {
    Object.keys(nodes).forEach(function (id) {
      var el = nodes[id];
      if (!el) return;
      try { el.volume = id === state.currentId ? effectiveVolume(findTrack(id)) : 0; } catch (e) {}
    });
  }

  /* ---------- fade sequencial ---------- */

  function ramp(el, from, to, ms, myGen, onDone) {
    if (!hasTimers() || ms <= 0) {           // ambiente sem timer: salta para o fim
      try { el.volume = to; } catch (e) {}
      onDone(myGen);
      return;
    }
    var t0 = Date.now();
    function step() {
      if (myGen !== gen) return;             // transição cancelada por troca de tela
      var k = Math.min(1, (Date.now() - t0) / ms);
      try { el.volume = from + (to - from) * k; } catch (e) {}
      if (k < 1) { handle = later(step, TICK_MS); return; }
      onDone(myGen);
    }
    step();
  }

  function silence(el) {
    if (!el) return;
    try { el.pause(); } catch (e) {}
    try { el.currentTime = 0; } catch (e) {}
    try { el.volume = 0; } catch (e) {}
  }

  /* Toca a faixa pedida. Sequência: sai a anterior (5 s, pausada no fim),
     entra a nova (3 s; 5 s se for a primeira da sessão). */
  function pageHidden() { return !!(global.document && global.document.hidden); }

  /* Alpha 24.7: minimizado, o som para; ao voltar, retoma a cena pedida por último.
     Não toca em cronômetros do jogo (regra: não existe pausa). */
  function onVisibility() {
    if (pageHidden()) {
      ++gen;                       // cancela fades em andamento
      cancelTimer();
      Object.keys(nodes).forEach(function (id) { try { nodes[id].pause(); } catch (e) {} });
      return;
    }
    if (state.muted || !state.unlocked || !state.lastScene) return;
    var wanted = trackForScene(state.lastScene);
    if (state.currentId && (!wanted || wanted.id !== state.currentId)) {
      silence(nodes[state.currentId]);
      state.currentId = null;
    }
    applyScene(state.lastScene);
  }

  function playTrack(track, scene) {
    if (pageHidden()) return { ok: true, deferred: true, trackId: track && track.id };
    if (!track) return stopPlayback(false);

    var myGen = ++gen;
    cancelTimer();

    var el = nodeFor(track);
    if (!el) return { ok: false, code: 'NO_AUDIO', trackId: track.id };

    /* Mesma trilha em telas diferentes (menu -> perfil -> menu, modo -> criacao
       de partida): a musica continua sem fade nenhum. So troca quando o id muda. */
    if (state.currentId === track.id && nodes[track.id] && !nodes[track.id].paused) {
      emit('audio:continue', { trackId: track.id, scene: scene || null });
      return { ok: true, trackId: track.id, unchanged: true };
    }

    var prevId = state.currentId;
    var isFirst = !prevId || prevId === track.id;
    var target = effectiveVolume(track);

    function start() {
      if (myGen !== gen) return;
      state.currentId = track.id;
      try { el.volume = 0; } catch (e) {}
      var promise = null;
      try { promise = el.play(); } catch (e) { promise = null; }
      function enter() {
        if (myGen !== gen) return;
        ramp(el, 0, target, isFirst ? FADE_IN_FIRST_MS : FADE_IN_NEXT_MS, myGen, function () {});
      }
      if (promise && typeof promise.then === 'function') {
        promise.then(enter, function () { if (myGen !== gen) return; state.unlocked = false; state.pendingScene = scene || null; });
      } else { enter(); }
      emit('audio:change', { trackId: track.id, scene: scene || null });
      return { ok: true, trackId: track.id };
    }

    if (prevId && prevId !== track.id && nodes[prevId]) {
      var old = nodes[prevId];
      state.currentId = prevId;                       // mantém referência até pausar
      ramp(old, typeof old.volume === 'number' ? old.volume : target, 0, FADE_OUT_MS, myGen, function () {
        silence(old);                                 // faixa anterior para de verdade
        if (myGen !== gen) return;
        state.currentId = null;
        start();
      });
      emit('audio:transition', { from: prevId, to: track.id, scene: scene || null });
      return { ok: true, trackId: track.id, transitioning: true };
    }

    return start();
  }

  function nodeFor(track) {
    if (!track) return null;
    if (nodes[track.id]) return nodes[track.id];
    if (!hasAudioElement()) { state.available = false; return null; }
    var el;
    try {
      el = new global.Audio();
      el.preload = 'auto';
      el.loop = true;                       // loop natural do arquivo inteiro
      el.src = track.src;
      el.volume = 0;
      el.setAttribute('data-bq5-track', track.id);
    } catch (e) { state.available = false; return null; }
    el.addEventListener('error', function () {
      state.available = false;
      emit('audio:error', { trackId: track.id, code: 'LOAD_FAILED' });
    });
    nodes[track.id] = el;
    return el;
  }

  /* Interrompe tudo (mute, stop): fade de saída curto e pausa garantida. */
  function stopPlayback(immediate) {
    ++gen;
    cancelTimer();
    var id = state.currentId;
    Object.keys(nodes).forEach(function (sid) { if (sid !== id) silence(nodes[sid]); });
    if (!id || !nodes[id]) { state.currentId = null; emit('audio:change', { trackId: null, scene: null }); return { ok: true }; }
    var el = nodes[id];
    if (immediate) { silence(el); state.currentId = null; emit('audio:change', { trackId: null, scene: null }); return { ok: true }; }
    ramp(el, typeof el.volume === 'number' ? el.volume : 0, 0, FADE_OUT_MS, gen, function (myGen) {
      silence(el);
      if (myGen !== gen) return;
      state.currentId = null;
      emit('audio:change', { trackId: null, scene: null });
    });
    return { ok: true };
  }

  /* ---------- cena / desbloqueio ---------- */

  function applyScene(scene) {
    if (!state.initialized) return { ok: false, code: 'NOT_INITIALIZED' };
    state.pendingScene = scene || null;
    state.lastScene = scene || null;
    if (pageHidden()) return { ok: true, deferred: true };
    if (!state.unlocked) return { ok: true, waitingUnlock: true };
    var track = trackForScene(scene);
    if (!track) { stopPlayback(false); emit('audio:silence', { scene: scene || null }); return { ok: true, silent: true }; }
    return playTrack(track, scene);
  }

  function unlock() {
    if (state.unlocked) return { ok: true, already: true };
    state.unlocked = true;
    removeUnlockListeners();
    var pending = state.pendingScene;
    state.pendingScene = null;
    var res = applyScene(pending);
    emit('audio:unlock', {});
    return res;
  }

  function addUnlockListeners() {
    if (!global.document || typeof global.document.addEventListener !== 'function') return;
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (evt) {
      var fn = function () { unlock(); };
      try { global.document.addEventListener(evt, fn, { once: true, passive: true }); } catch (e) {}
      unlockFns[evt] = fn;
    });
  }

  function removeUnlockListeners() {
    if (!global.document || typeof global.document.removeEventListener !== 'function') return;
    Object.keys(unlockFns).forEach(function (evt) {
      try { global.document.removeEventListener(evt, unlockFns[evt]); } catch (e) {}
    });
    unlockFns = {};
  }

  function onScreenChange(detail) { if (detail && detail.to) applyScene(detail.to); }

  function playSfx(item) {
    if (!hasAudioElement() || state.muted || !state.unlocked || pageHidden()) return null;
    try {
      var el = new global.Audio();
      el.src = item.src;
      el.volume = Math.max(0, Math.min(1, state.musicVolume * META_SFX_GAIN));
      var p = el.play();
      if (p && typeof p.catch === 'function') p.catch(function () {});
      return el;
    } catch (e) { return null; }
  }

  var lastCue = { id: '', at: 0 };   // deduplicação do cue "dispara uma única vez"

  function onSfx(detail) {
    var cue = detail && detail.cue ? String(detail.cue) : '';
    var list = catalog().sfx || [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!item || item.cue !== cue) continue;
      /* alpha 12: cue com stopMusic corta a faixa corrente na hora e limpa a
         cena pendente — a música só volta a tocar quando o jogador sair da tela
         (próximo screen:change reaplica a cena). Repetições do mesmo cue em
         menos de 2 s são ignoradas, garantindo o disparo único. */
      if (item.stopMusic) {
        var now = Date.now();
        if (cue === lastCue.id && now - lastCue.at < 2000) return;
        lastCue = { id: cue, at: now };
        stopPlayback(true);
        state.pendingScene = null;
        state.lastScene = null;      // não volta ao reabrir o app
      }
      playSfx(item);
      return;
    }
    /* cue sem arquivo cadastrado: silencioso de propósito */
  }

  /* ---------- API pública ---------- */

  function init(options) {
    if (state.initialized) return { ok: true, alreadyInitialized: true };
    loadPrefs();
    state.initialized = true;
    var api = ui();
    if (api && typeof api.on === 'function') { api.on('screen:change', onScreenChange); api.on('sfx:play', onSfx); }
    addUnlockListeners();
    if (global.document && global.document.addEventListener) global.document.addEventListener('visibilitychange', onVisibility);
    emit('audio:init', { muted: state.muted, available: state.available });
    return { ok: true };
  }

  function setMuted(next, options) {
    var value = next === true;
    if (value === state.muted && !(options && options.force)) return { ok: true, muted: state.muted, unchanged: true };
    state.muted = value;
    savePrefs();
    applyAllVolumes();
    if (value) stopPlayback(false);
    else if (state.pendingScene) applyScene(state.pendingScene);
    emit('audio:mute', { muted: value });
    return { ok: true, muted: value };
  }

  function toggleMuted() { return setMuted(!state.muted); }
  function isMuted() { return state.muted; }

  function setMusicVolume(value) {
    var v = Number(value);
    if (!isFinite(v)) return { ok: false, code: 'BAD_VOLUME' };
    state.musicVolume = Math.max(0, Math.min(1, v));
    savePrefs();
    applyAllVolumes();
    emit('audio:volume', { volume: state.musicVolume });
    return { ok: true, volume: state.musicVolume };
  }

  function stop() { state.pendingScene = null; return stopPlayback(true); }

  function currentTrackId() { return state.currentId; }
  function currentScene() { return state.pendingScene; }
  function isAvailable() { return state.available && hasAudioElement(); }
  function isUnlocked() { return state.unlocked; }

  BQ5.audio = {
    init: init,
    applyScene: applyScene,
    unlock: unlock,
    setMuted: setMuted,
    toggleMuted: toggleMuted,
    isMuted: isMuted,
    setMusicVolume: setMusicVolume,
    stop: stop,
    currentTrackId: currentTrackId,
    currentScene: currentScene,
    isAvailable: isAvailable,
    isUnlocked: isUnlocked,
    trackForScene: trackForScene,
    onStateChange: function (fn) {
      if (typeof fn !== 'function') return function () {};
      listeners.push(fn);
      return function () { listeners = listeners.filter(function (f) { return f !== fn; }); };
    }
  };
})(typeof window !== 'undefined' ? window : this);
