/* ============================================================
 * Cinco Brasis — Módulo 21: ÁUDIO (BQ5.audio)
 * Responsabilidade: música de fundo por tela com transições sequenciais,
 * preferências persistentes, desbloqueio no primeiro gesto e efeitos sonoros.
 *
 * Alpha 25 (sons):
 *   - duas preferências independentes: sfxMuted e musicMuted (ambas podem ser
 *     verdadeiras = silêncio total); migração automática do "muted" antigo;
 *   - cenas com array no catálogo = rotação: primeira entrada fixa, depois aleatória;
 *   - evento "audio:scene" ({scene}) aplica cena dinâmica (results-win/results-loss).
 *
 * Complemento Alpha 25 — floresta/cronômetro (sem número novo):
 *   - SFX em loop próprio do catálogo: item com "loop": true e "scenes" toca/para
 *     sozinho conforme a tela (floresta: menu/profile/campaign-map);
 *   - SFX dirigido por código: startLoopSfx(cue)/stopLoopSfx(cue) — usado pelo
 *     cronômetro, que roda enquanto o relógio efetivo da partida corre;
 *   - playSfx passa a aplicar o "gainDb" do item (som baixo sem competir com a música);
 *   - loops respeitam sfxMuted/desbloqueio/aba oculta e retomam ao voltar.
 *
 * Complemento Alpha 25 nº 3 (sem número novo):
 *   - leito de ambiente separado dos efeitos: itens da seção "ambient" do catálogo
 *     (hoje só a floresta) usam o fator interno AMBIENT_TRIM — controle de volume
 *     preciso só do ambiente, independente do META_SFX_GAIN; API pública inalterada;
 *   - fades de transição por cena via catálogo ("sceneFades"): partidas saem/entram
 *     rápido (menu -> partida ~2 s no total) e resultados encurtam a saída da faixa
 *     anterior; demais cenas mantêm os padrões do autor.
 *
 * Regra de transição (definida pelo autor):
 *   - entrada no jogo / primeira faixa: fade IN de 5 s;
 *   - troca de tela com música: fade OUT na faixa anterior, que é pausada ao final,
 *     e só então fade IN na nova. Padrões: saída 3,5 s / entrada seguinte 3 s — o
 *     catálogo pode encurtar por cena em "sceneFades" (complemento nº 3).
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

  /* Padrões do autor — o catálogo pode encurtar por cena em "sceneFades"
     (complemento nº 3: partidas e resultados trocam mais rápido). */
  var FADE_IN_FIRST_MS = 5000;   // primeira faixa da sessão
  var FADE_OUT_MS = 3500;        // saída de uma tela com música
  var FADE_IN_NEXT_MS = 3000;    // entrada na tela seguinte
  var TICK_MS = 60;              // resolução do fade
  var BASE_VOLUME = 0.85;
  /* Complemento alpha 25 nº 2 (pedido do usuário, "ligeiramente"): músicas um
     pouco mais baixas e efeitos um pouco mais altos. MUSIC_TRIM vale sobre o
     musicVolume salvo no aparelho (prefs antigas não mudam o resultado);
     META_SFX_GAIN vale para todos os SFX (clique/carta/floresta/cronômetro).
     Ajuste fino por faixa continua pelo gainDb do catálogo. */
  /* Complemento nº 3 adicional (pedido "ligeiramente"): músicas descem mais ~1,4 dB;
     META_SFX_GAIN permanece igual (clique/carta/cronômetro/dano seguem como estão). */
  var MUSIC_TRIM = 0.72;      // ≈ -2,8 dB nas músicas (era 0,85 no complemento nº 2)
  var META_SFX_GAIN = 0.72;   // ≈ +1,6 dB nos efeitos (inalterado no nº 3 adicional)
  /* Complemento nº 3: fator interno do LEITO DE AMBIENTE (itens da seção "ambient"
     do catálogo — hoje só a floresta). Separado do META_SFX_GAIN para dar controle de
     volume preciso apenas do ambiente; o gainDb por item continua sendo o ajuste fino. */
  /* Complemento nº 3 adicional: leito de ambiente SUBE ~1,4 dB (pedido "ligeiramente"). */
  var AMBIENT_TRIM = 0.85;    // era 0,72 — bed um pouco mais presente sob a música

  var state = {
    initialized: false,
    unlocked: false,
    sfxMuted: false,     // alpha 25: efeitos sonoros desligados
    musicMuted: false,   // alpha 25: músicas desligadas (independente dos efeitos)
    musicVolume: BASE_VOLUME,
    currentId: null,     // faixa em reprodução (ou em fade de saída)
    pendingScene: null,  // cena pedida antes do desbloqueio
    resolvedKey: null,   // grupo da última cena aplicada (distingue entrada nova de reaplicação)
    available: true
  };

  var nodes = {};        // trackId -> HTMLAudioElement
  /* Alpha 25 complemento — rotação por política do catálogo, com estado POR GRUPO
     de faixas (cenas que compartilham o mesmo array: menu/profile/campaign-map e
     play/mp-play/mp-alt-play). Transições DENTRO do grupo não re-sorteiam nem dão
     fade — a música continua sem corte (problema antigo já corrigido antes da
     alpha 25, restaurado); o sorteio novo só acontece ao entrar no grupo vindo de
     fora dele (ou reaplicar cena nova). */
  var groupState = {};   // chave (ids do array unidos por "|") -> { visited, idx }
  /* Complemento alpha 25 — SFX em loop (floresta/cronômetro): elemento por cue,
     "wanted" guarda a intenção de tocar (para retomar ao desbloquear/voltar à aba/
     reativar efeitos). Floresta é dirigida pelas cenas do catálogo; cronômetro,
     pelo código das telas via startLoopSfx/stopLoopSfx. */
  var loopEls = {};      // cue -> HTMLAudioElement
  var loopWanted = {};   // cue -> true enquanto deve tocar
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
    /* Alpha 25: migração do "muted" único — quem estava mudo fica com os dois desligados. */
    if (typeof saved.sfxMuted === 'boolean') state.sfxMuted = saved.sfxMuted;
    else if (saved.muted === true) state.sfxMuted = true;
    if (typeof saved.musicMuted === 'boolean') state.musicMuted = saved.musicMuted;
    else if (saved.muted === true) state.musicMuted = true;
    if (typeof saved.musicVolume === 'number' && saved.musicVolume >= 0 && saved.musicVolume <= 1) {
      state.musicVolume = saved.musicVolume;
    }
  }

  function savePrefs() {
    var store = storage();
    if (!store || typeof store.setJSON !== 'function') return false;
    try { store.setJSON(STORAGE_KEY, { sfxMuted: state.sfxMuted, musicMuted: state.musicMuted, musicVolume: state.musicVolume }); return true; }
    catch (e) { return false; }
  }

  /* ---------- trilhas ---------- */

  function findTrack(id) {
    var list = catalog().tracks || [];
    for (var i = 0; i < list.length; i++) { if (list[i] && list[i].id === id) return list[i]; }
    return null;
  }

  /* Alpha 25: o valor da cena pode ser um array (rotação). A política de cada
     cena vem de BQ5_AUDIO_CATALOG.sceneRotation (complemento alpha 25):
       'fixed-once' — fixa na primeira entrada da sessão; depois sorteia sem
                      repetir a fixa nem a anterior (menu/profile/mapa);
       'no-repeat'  — fixa só se o grupo ainda não tocou; senão sorteia sem
                      repetir a anterior, mesmo entre telas do mesmo grupo
                      (partida: uma trilha por partida até o final). */
  function sceneIds(scene) {
    var scenes = catalog().scenes || {};
    if (!Object.prototype.hasOwnProperty.call(scenes, scene)) return [];
    var value = scenes[scene];
    if (Array.isArray(value)) return value.length ? value : [];
    return value ? [value] : [];
  }

  function scenePolicy(scene) {
    var policies = catalog().sceneRotation || {};
    return Object.prototype.hasOwnProperty.call(policies, scene) ? policies[scene] : 'no-repeat';
  }

  /* Resolve/sorteia a faixa de uma cena. freshVisit=false (reaplicação da mesma
     cena/grupo — unlock repetindo a pendente, visibilidade, transição interna ao
     grupo) mantém a faixa sorteada sem fade. */
  function sceneTrack(scene, freshVisit) {
    var ids = sceneIds(scene);
    if (!ids.length) return null;
    var key = ids.join('|');
    var pol = scenePolicy(scene);
    var st = groupState[key];
    if (!st) st = groupState[key] = { visited: false, idx: -1 };

    function remember(idx) {
      st.visited = true; st.idx = idx;
      return findTrack(ids[idx]);
    }

    if (!freshVisit && st.visited) {          // mesma visita/grupo: não re-sorteia
      var cached = findTrack(ids[st.idx]);
      if (cached) return cached;
    }
    if (!st.visited) return remember(0);      // primeira entrada do grupo: faixa fixa
    var candidates = [];
    for (var i = 0; i < ids.length; i++) {
      if (i === st.idx) continue;                              // não repete a anterior
      if (pol === 'fixed-once' && i === 0) continue;           // fixa só ao abrir o jogo
      candidates.push(i);
    }
    if (!candidates.length) {                     // rede de segurança: qualquer uma ≠ anterior
      for (var j = 0; j < ids.length; j++) if (j !== st.idx) candidates.push(j);
    }
    if (!candidates.length) return findTrack(ids[Math.max(0, st.idx)]); // degenerado: mantém a atual
    return remember(candidates[Math.floor(Math.random() * candidates.length)]);
  }

  /* Só leitura (visibilidade e inspeção): devolve a faixa do grupo da cena sem sortear. */
  function trackForScene(scene) {
    var ids = sceneIds(scene);
    if (!ids.length) return null;
    var st = groupState[ids.join('|')];
    if (st && st.visited) return findTrack(ids[st.idx]);
    return findTrack(ids[0]);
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
    if (state.musicMuted || !state.unlocked) return 0;
    var base = typeof state.musicVolume === 'number' ? state.musicVolume : BASE_VOLUME;
    var db = track && typeof track.gainDb === 'number' ? track.gainDb : 0;
    /* MUSIC_TRIM (complemento nº 2): redução global das músicas, independente do
       valor salvo nas prefs do jogador. */
    return Math.max(0, Math.min(1, base * MUSIC_TRIM * Math.pow(10, db / 20)));
  }

  function applyAllVolumes() {
    Object.keys(nodes).forEach(function (id) {
      var el = nodes[id];
      if (!el) return;
      try { el.volume = id === state.currentId ? effectiveVolume(findTrack(id)) : 0; } catch (e) {}
    });
  }

  /* Complemento nº 3 — configuração de fade da cena no catálogo ("sceneFades");
     null quando a cena não tem entrada (cae nos padrões do autor). */
  function sceneFadeCfg(scene) {
    var map = catalog().sceneFades;
    if (!map || !scene || typeof map !== 'object') return null;
    var cfgv = map[scene];
    return (cfgv && typeof cfgv === 'object') ? cfgv : null;
  }

  function fadeNum(value, fallback) {
    return (typeof value === 'number' && isFinite(value) && value >= 0) ? value : fallback;
  }

  /* Itens da seção "ambient" do catálogo usam AMBIENT_TRIM; os demais SFX usam
     META_SFX_GAIN — separação que dá controle interno preciso por família. */
  function soundTrim(item) {
    var list = catalog().ambient || [];
    for (var i = 0; i < list.length; i++) { if (list[i] && item && list[i].cue === item.cue) return AMBIENT_TRIM; }
    return META_SFX_GAIN;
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

  /* Toca a faixa pedida. Sequência: sai a anterior (fade OUT — padrão 3,5 s ou o
     outMs de "sceneFades" para a cena de entrada), pausada no fim; entra a nova
     (fade IN — padrão 3 s / 5 s na primeira da sessão, ou o inMs da cena). */
  function pageHidden() { return !!(global.document && global.document.hidden); }

  /* Alpha 24.7: minimizado, o som para; ao voltar, retoma a cena pedida por último.
     Não toca em cronômetros do jogo (regra: não existe pausa). */
  function onVisibility() {
    if (pageHidden()) {
      ++gen;                       // cancela fades em andamento
      cancelTimer();
      Object.keys(nodes).forEach(function (id) { try { nodes[id].pause(); } catch (e) {} });
      Object.keys(loopEls).forEach(function (cue) { try { loopEls[cue].pause(); } catch (e) {} });
      return;
    }
    /* Alpha 24.7 + complemento alpha 25: ao voltar, retoma o que estava pedido —
       SFX em loop com intenção ativa (floresta se ainda estiver nos menus; cronômetro
       se a rodada ainda não encerrou — quem encerrou já chamou stopLoopSfx). */
    resumeWantedLoops();
    if (state.musicMuted || !state.unlocked || !state.lastScene) return;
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
    /* Complemento nº 3 — fades por cena (catálogo "sceneFades"): outMs vale para a
       faixa que sai ao entrar NESTA cena, inMs para a nova; ausentes caem nos padrões. */
    var fadeCfg = sceneFadeCfg(scene);
    var outMs = fadeCfg ? fadeNum(fadeCfg.outMs, FADE_OUT_MS) : FADE_OUT_MS;
    var inMs = isFirst ? FADE_IN_FIRST_MS : (fadeCfg ? fadeNum(fadeCfg.inMs, FADE_IN_NEXT_MS) : FADE_IN_NEXT_MS);

    function start() {
      if (myGen !== gen) return;
      state.currentId = track.id;
      try { el.volume = 0; } catch (e) {}
      /* Alpha 25 correção: a entrada NÃO depende só da promise de play() — em navegador
         real ela pode atrasar (buffer de arquivo grande) ou ser rejeitada (política de
         autoplay); os eventos reais do elemento ('canplay'/'playing') também disparam o
         fade-in. enter() é idempotente (roda uma única vez por tentativa). */
      var entered = false;
      function enter() {
        if (entered || myGen !== gen) return;
        entered = true;
        ramp(el, 0, target, inMs, myGen, function () {});
      }
      if (!el._bq5EnterWired) {
        el._bq5EnterWired = true;
        ['canplay', 'playing'].forEach(function (evt) {
          try { el.addEventListener(evt, function () { if (typeof el._bq5Enter === 'function') el._bq5Enter(); }); } catch (e2) {}
        });
      }
      el._bq5Enter = enter;
      var promise = null;
      try { promise = el.play(); } catch (e3) { promise = null; }
      if (promise && typeof promise.then === 'function') {
        promise.then(enter, function () {
          if (myGen !== gen) return;
          /* Alpha 25 correção: rejeição não pode ser beco sem saída — limpa o elemento e
             a faixa fantasma, reenfileira a cena pendente e REANEXA os gatilhos de
             desbloqueio para a próxima tentativa do jogador. */
          try { el.pause(); } catch (e4) {}
          state.currentId = null;
          state.unlocked = false;
          state.pendingScene = scene || null;
          addUnlockListeners();
        });
      } else { enter(); }
      emit('audio:change', { trackId: track.id, scene: scene || null });
      return { ok: true, trackId: track.id };
    }

    if (prevId && prevId !== track.id && nodes[prevId]) {
      var old = nodes[prevId];
      state.currentId = prevId;                       // mantém referência até pausar
      ramp(old, typeof old.volume === 'number' ? old.volume : target, 0, outMs, myGen, function () {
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

  /* Interrompe tudo (mute, stop): fade de saída curto e pausa garantida.
     outMsHint (complemento nº 3) permite à cena silenciosa encurtar a saída via
     "sceneFades" (ex.: results/results-win/results-loss em 1 s). */
  function stopPlayback(immediate, outMsHint) {
    ++gen;
    cancelTimer();
    var id = state.currentId;
    Object.keys(nodes).forEach(function (sid) { if (sid !== id) silence(nodes[sid]); });
    if (!id || !nodes[id]) { state.currentId = null; emit('audio:change', { trackId: null, scene: null }); return { ok: true }; }
    var el = nodes[id];
    if (immediate) { silence(el); state.currentId = null; emit('audio:change', { trackId: null, scene: null }); return { ok: true }; }
    ramp(el, typeof el.volume === 'number' ? el.volume : 0, 0, fadeNum(outMsHint, FADE_OUT_MS), gen, function (myGen) {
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
    /* Alpha 25 complemento: re-sorteio só em entrada NOVA de grupo (vindo de fora).
       Transições internas ao mesmo grupo (menu -> perfil -> mapa da campanha)
       mantêm a faixa sem fade nenhum; reaplicação (unlock repetindo a pendente do
       boot, visibilidade) também mantém — "uma trilha por partida até o final". */
    var sceneIdsNow = sceneIds(scene);
    var groupKey = sceneIdsNow.length ? sceneIdsNow.join('|') : null;
    var fresh = !(groupKey && groupKey === state.resolvedKey);
    state.pendingScene = scene || null;
    state.lastScene = scene || null;
    /* Complemento alpha 25: ambiente de cena (floresta) segue a tela — dentro do
       grupo dos menus continua sem corte; sair do grupo encerra. */
    syncAmbient(state.lastScene);
    if (pageHidden()) return { ok: true, deferred: true };
    if (!state.unlocked) return { ok: true, waitingUnlock: true };
    var track = scene ? sceneTrack(scene, fresh) : null;
    state.resolvedKey = groupKey;
    if (!track) {
      var fadeCfgSilent = sceneFadeCfg(scene);
      stopPlayback(false, fadeCfgSilent ? fadeCfgSilent.outMs : FADE_OUT_MS);
      emit('audio:silence', { scene: scene || null });
      return { ok: true, silent: true };
    }
    return playTrack(track, scene);
  }

  function unlock() {
    if (state.unlocked) return { ok: true, already: true };
    state.unlocked = true;
    removeUnlockListeners();
    var pending = state.pendingScene;
    state.pendingScene = null;
    var res = applyScene(pending);
    resumeWantedLoops();     // complemento alpha 25: loops adiados antes do gesto
    emit('audio:unlock', {});
    return res;
  }

  function addUnlockListeners() {
    if (!global.document || typeof global.document.addEventListener !== 'function') return;
    /* Alpha 25 correção: 'click'/'touchend' entram na lista — em alguns WebViews/iOS só
       estes contam como ativação confiável para play(); o primeiro gatilho que disparar
       vence ({once:true} + removeUnlockListeners evitam duplicidade). */
    ['pointerdown', 'click', 'touchstart', 'touchend', 'keydown'].forEach(function (evt) {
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

  function sfxGain(item) {
    var db = item && typeof item.gainDb === 'number' ? item.gainDb : 0;
    return Math.pow(10, db / 20);
  }

  function playSfx(item) {
    if (!hasAudioElement() || state.sfxMuted || !state.unlocked || pageHidden()) return null;
    try {
      var el = new global.Audio();
      el.src = item.src;
      /* Complemento alpha 25: gainDb do catálogo agora vale também para one-shots.
         Complemento nº 3: fator por família via soundTrim (ambient usa AMBIENT_TRIM). */
      el.volume = Math.max(0, Math.min(1, state.musicVolume * soundTrim(item) * sfxGain(item)));
      var p = el.play();
      if (p && typeof p.catch === 'function') p.catch(function () {});
      return el;
    } catch (e) { return null; }
  }

  /* ---------- SFX em loop (complemento alpha 25: floresta/cronômetro) ---------- */

  /* Complemento nº 3: efeitos ficam em "sfx"; o leito de ambiente (floresta) em
     "ambient". A busca cobre as duas listas — API pública e gates inalterados. */
  function findSfxItem(cue) {
    var lists = [catalog().sfx || [], catalog().ambient || []];
    for (var l = 0; l < lists.length; l++) {
      for (var i = 0; i < lists[l].length; i++) { if (lists[l][i] && lists[l][i].cue === cue) return lists[l][i]; }
    }
    return null;
  }

  function tryPlayLoop(item) {
    if (!item || !hasAudioElement()) return false;
    if (state.sfxMuted || !state.unlocked || pageHidden()) return false;
    var el = loopEls[item.cue];
    if (!el) {
      try { el = new global.Audio(); } catch (e) { return false; }
      el.preload = 'auto';
      el.loop = item.loop === true;
      el.src = item.src;
      el.volume = 0;
      el.setAttribute('data-bq5-sfx-loop', item.cue);
      el.addEventListener('error', function () {
        emit('audio:error', { cue: item.cue, code: 'LOAD_FAILED' });
      });
      loopEls[item.cue] = el;
    }
    if (!el.paused) return true;                    // já está tocando (reaplicação)
    try {
      /* Complemento nº 3: soundTrim aplica AMBIENT_TRIM aos itens de "ambient". */
      el.volume = Math.max(0, Math.min(1, state.musicVolume * soundTrim(item) * sfxGain(item)));
      var p = el.play();
      if (p && typeof p.catch === 'function') p.catch(function () {});
      emit('audio:sfxloop', { cue: item.cue });
      return true;
    } catch (e) { return false; }
  }

  /* Intenção de tocar: registrada mesmo quando os gates adiam (bloqueio, aba oculta,
     efeitos mudos) — resumeWantedLoops() toca assim que for possível. */
  function startLoopSfx(cue) {
    var item = findSfxItem(String(cue || ''));
    if (!item) return { ok: false, code: 'NO_SFX', cue: cue };
    loopWanted[item.cue] = true;
    var started = tryPlayLoop(item);
    return { ok: true, cue: item.cue, started: started };
  }

  function stopLoopSfx(cue) {
    var key = String(cue || '');
    delete loopWanted[key];
    var el = loopEls[key];
    if (!el) return { ok: true, cue: key, stopped: false };
    try { el.pause(); } catch (e) {}
    try { el.currentTime = 0; } catch (e) {}
    emit('audio:sfxloopstop', { cue: key });
    return { ok: true, cue: key, stopped: true };
  }

  function resumeWantedLoops() {
    Object.keys(loopWanted).forEach(function (cue) { tryPlayLoop(findSfxItem(cue)); });
  }

  /* Floresta (e futuros ambientes de cena): itens da seção "ambient" do catálogo com
     "loop": true e "scenes" tocam enquanto a tela atual estiver na lista — sem fio
     nas telas. (Complemento nº 3: a busca saiu de "sfx" para a seção própria.) */
  function syncAmbient(scene) {
    var list = catalog().ambient || [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!item || item.loop !== true || !Array.isArray(item.scenes)) continue;
      if (scene && item.scenes.indexOf(scene) >= 0) startLoopSfx(item.cue);
      else stopLoopSfx(item.cue);
    }
  }

  /* Só leitura/inspeção: cues com loop efetivamente em reprodução. */
  function activeLoops() {
    var out = [];
    Object.keys(loopEls).forEach(function (cue) { try { if (!loopEls[cue].paused) out.push(cue); } catch (e) {} });
    return out;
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
    if (api && typeof api.on === 'function') {
      api.on('screen:change', onScreenChange);
      api.on('sfx:play', onSfx);
      /* Alpha 25: cena dinâmica (results-win/results-loss emitidas por results.js). */
      api.on('audio:scene', function (detail) { if (detail && detail.scene) applyScene(detail.scene); });
    }
    addUnlockListeners();
    if (global.document && global.document.addEventListener) global.document.addEventListener('visibilitychange', onVisibility);
    emit('audio:init', { sfxMuted: state.sfxMuted, musicMuted: state.musicMuted, available: state.available });
    return { ok: true };
  }

  /* Alpha 25: dois interruptores independentes (efeitos e músicas). */
  function setSfxMuted(next, options) {
    var value = next === true;
    if (value === state.sfxMuted && !(options && options.force)) return { ok: true, sfxMuted: value, unchanged: true };
    state.sfxMuted = value;
    savePrefs();
    /* Complemento alpha 25: efeitos mudos silenciam os loops em andamento; ao
       reativar, o que ainda tinha intenção (floresta nos menus / rodada ativa) volta. */
    if (value) {
      Object.keys(loopEls).forEach(function (cue) { try { loopEls[cue].pause(); } catch (e) {} });
    } else {
      resumeWantedLoops();
    }
    emit('audio:sfxmute', { muted: value });
    return { ok: true, sfxMuted: value };
  }

  function setMusicMuted(next, options) {
    var value = next === true;
    if (value === state.musicMuted && !(options && options.force)) return { ok: true, musicMuted: value, unchanged: true };
    state.musicMuted = value;
    savePrefs();
    applyAllVolumes();
    if (value) stopPlayback(false);
    else {
      var scene = state.pendingScene || state.lastScene;
      if (scene && state.unlocked && !pageHidden()) applyScene(scene);
    }
    emit('audio:musicmute', { muted: value });
    return { ok: true, musicMuted: value };
  }

  function toggleSfxMuted() { return setSfxMuted(!state.sfxMuted); }
  function toggleMusicMuted() { return setMusicMuted(!state.musicMuted); }
  function isSfxMuted() { return state.sfxMuted; }
  function isMusicMuted() { return state.musicMuted; }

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
    setSfxMuted: setSfxMuted,
    setMusicMuted: setMusicMuted,
    toggleSfxMuted: toggleSfxMuted,
    toggleMusicMuted: toggleMusicMuted,
    isSfxMuted: isSfxMuted,
    isMusicMuted: isMusicMuted,
    setMusicVolume: setMusicVolume,
    stop: stop,
    currentTrackId: currentTrackId,
    currentScene: currentScene,
    isAvailable: isAvailable,
    isUnlocked: isUnlocked,
    trackForScene: trackForScene,
    startLoopSfx: startLoopSfx,
    stopLoopSfx: stopLoopSfx,
    activeLoops: activeLoops,
    onStateChange: function (fn) {
      if (typeof fn !== 'function') return function () {};
      listeners.push(fn);
      return function () { listeners = listeners.filter(function (f) { return f !== fn; }); };
    }
  };
})(typeof window !== 'undefined' ? window : this);
