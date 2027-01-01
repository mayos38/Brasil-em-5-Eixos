/* ============================================================
 * Cinco Brasis — Módulo 12: telas da campanha (mapa + chefe)
 * Arquivo : js/screens/campaign.js
 * Responsabilidade: apresentar a campanha v2 e traduzir interações em
 * chamadas às APIs públicas de BQ5.campaign (regras), BQ5.engine (rodada
 * temática via engine.stage) e BQ5.screens.play/results. NÃO contém regras
 * de desbloqueio, pontuação, dano, HP, checkpoint ou sorteio de cartas:
 * tudo isso é autoridade de js/campaign.js.
 *
 * Fluxos:
 *   - intent:campaign (menu) -> mapa direto (#screen-campaign-map). Alpha #22:
 *     o hub da jornada (Iniciar/Continuar + Recomeçar) foi removido de vez.
 *   - results:campaign (botão Mapa) / chefe concluído -> mapa direto
 *     (#screen-campaign-map), com a região desbloqueada em foco.
 *   - Dificuldade: menu de opções (⚙) dentro do mapa; a escolha persiste em
 *     bq5_campaign_pref_v1 e nunca reseta o progresso das outras dificuldades.
 *   - Parada temática: engine.stage() -> play.show(); ao terminar, o
 *     resultado é registrado por campaign.recordStage() (a UI só repassa).
 *   - Chefe: campaign.startBoss() -> tela #screen-boss (cartas, pergunta,
 *     HP, strike, intervalo de sistema, nova tentativa, conclusão).
 *
 * SEM PAUSA (regra do produto): não existe pausa; sair do desafio descarta a
 * luta (abortFight). O cronômetro da pergunta não para enquanto houver modal.
 * ============================================================ */
(function (global) {
  'use strict';

  var BQ5 = global.BQ5 = global.BQ5 || {};
  var initialized = false;
  var unsubscribers = [];
  var OPTION_LABELS = ['A', 'B', 'C', 'D'];

  // Alpha #22 (P1): a primeira dificuldade NÃO é escolhida — padrão tier 2
  // ('normal'). A troca vive no pop-up de opções e persiste entre sessões.
  var PREF_KEY = 'bq5_campaign_pref_v1';
  var DEFAULT_TIER = 'normal';

  function readPrefTier() {
    var store = BQ5.storage;
    if (!store || typeof store.getJSON !== 'function') return DEFAULT_TIER;
    var data = null;
    try { data = store.getJSON(PREF_KEY, null); } catch (error) { data = null; }
    // Alpha #22.3: tiersOrder vive no DOMÍNIO (BQ5.campaign), não em BQ5.config.
    // Ler cfg().tiersOrder deixava a preferência invisível (bug do seletor).
    var order = C() ? C().tiersOrder() : null;
    if (data && typeof data.tier === 'string' && order &&
        order.indexOf(data.tier) !== -1) return data.tier;
    return DEFAULT_TIER;
  }

  function savePrefTier(tier) {
    var store = BQ5.storage;
    if (!store || typeof store.setJSON !== 'function') return false;
    try { store.setJSON(PREF_KEY, { versao: 1, tier: tier }); } catch (error) { return false; }
    return true;
  }

  var S = {
    tier: DEFAULT_TIER,   // dificuldade exibida no mapa (preferência salva no init)
    expanded: null,       // região com a lista de paradas aberta
    point: null,          // última parada temática iniciada {region,tier,id,theme}
    inFight: false,
    fightPhase: null,
    selected: null,       // alternativa selecionada no chefe (índice)
    revealEndAt: 0,       // instante (Date.now) em que o relógio da resposta começa
    answerEndAt: 0,       // instante em que o tempo da pergunta acaba
    timerId: null,
    lastOutcome: null,
    chooseEndAt: 0,        // Alpha 13: instante em que o tempo de escolher a carta acaba (5 s)
    chosen: null,          // índice da carta escolhida (jogador ou sorteio) durante a pausa verde
    holdTimerId: null      // timer do atraso antes de revelar a pergunta após a escolha
  };

  function ui() { return BQ5.ui || null; }
  function C() { return BQ5.campaign || null; }
  function engine() { return BQ5.engine || null; }
  function cfg() { return BQ5.config || {}; }
  function isInt(v) { return typeof v === 'number' && isFinite(v) && Math.floor(v) === v; }
  function lbl(map, key) { return map && map[key] != null ? String(map[key]) : String(key); }
  function tierLabel(t) { return lbl(cfg().tierLabels, t); }
  function regionLabel(r) { return lbl(cfg().regionLabels, r); }
  function themeLabel(t) { return lbl(cfg().themeLabels, t); }
  function perPoint() { var v = cfg().campaignV2; return v && isInt(v.questionsPerPoint) ? v.questionsPerPoint : 10; }
  function bossCfg() { var v = cfg().campaignV2; return (v && v.boss) || {}; }
  function setMeter(id, ratio) {
    var node = ui().el(id);
    if (!node) return;
    var r = Math.max(0, Math.min(1, ratio));
    if (node.style && typeof node.style.setProperty === 'function') node.style.setProperty('--p', String(r));
    node.setAttribute('aria-valuenow', String(Math.round(r * 100)));
  }
  function clear(node) { while (node && node.firstChild) node.removeChild(node.firstChild); }

  // ---------- mapa ----------

  function firstOpenTier() {
    var c = C();
    var order = c.tiersOrder();
    for (var i = 0; i < order.length; i++) {
      if (c.tierUnlocked(order[i]) && !c.allBossesDone(order[i])) return order[i];
    }
    return order[0];
  }

  // Alpha #22: S.tier é carregado da preferência salva (ou DEFAULT_TIER) no
  // primeiro init; aqui só normaliza contra o que existe/desbloqueia.
  function ensureTier() {
    var c = C();
    if (!c) return;
    // Alpha #22.3: era cfg().tiersOrder (inexistente em BQ5.config) — resetava
    // S.tier para o padrão a cada render, quebrando a troca de dificuldade.
    var order = c.tiersOrder();
    if (!order || order.indexOf(S.tier) === -1) S.tier = DEFAULT_TIER;
    if (!c.tierUnlocked(S.tier)) S.tier = firstOpenTier();
  }

  function renderTiers() {
    var api = ui();
    var c = C();
    var box = api.el('#campaign-tiers');
    if (!box) return;
    clear(box);
    c.tiersOrder().forEach(function (tier) {
      var unlocked = c.tierUnlocked(tier);
      var done = unlocked && c.allBossesDone(tier);
      var fragment = api.cloneTemplate('tpl-choice');
      var button = fragment && fragment.querySelector ? fragment.querySelector('.bq5-choice') : null;
      if (!button) {
        button = global.document.createElement('button');
        button.className = 'bq5-choice';
        button.setAttribute('type', 'button');
        button.setAttribute('role', 'radio');
      }
      var title = button.querySelector('.bq5-choice__label');
      var hint = button.querySelector('.bq5-choice__hint');
      if (title) title.textContent = tierLabel(tier); else button.textContent = tierLabel(tier);
      if (hint) hint.textContent = !unlocked ? 'Bloqueada' : (done ? 'Concluída' : '');
      button.setAttribute('data-action', 'campaign-tier');
      button.setAttribute('data-value', tier);
      var selected = tier === S.tier;
      button.setAttribute('aria-checked', selected ? 'true' : 'false');
      button.setAttribute('tabindex', selected ? '0' : '-1');
      if (!unlocked) { button.disabled = true; button.setAttribute('aria-disabled', 'true'); }
      else { button.disabled = false; button.removeAttribute('aria-disabled'); }
      box.appendChild(fragment && fragment.querySelector ? fragment : button);
    });
    var hintText = '';
    if (S.tier === 'geografo') hintText = 'Geógrafo: 3 paradas mistas por região, mais o desafio do chefe.';
    else hintText = '5 paradas (uma por eixo) por região, mais o desafio do chefe.';
    var next = c.tiersOrder();
    var locked = next.filter(function (t) { return !c.tierUnlocked(t); });
    if (locked.length) hintText += ' Conclua os 5 chefes de uma dificuldade para liberar a seguinte.';
    api.text('#campaign-tier-hint', hintText);
  }

  function bossName(info, region) {
    // Nomes pendentes de definição editorial não são inventados.
    return info && info.name ? info.name : ('Chefe de ' + regionLabel(region));
  }

  // Alpha 24.1: o multiplicador crítico do feedback acompanha a dificuldade
  // (Geógrafo 2x; Fácil/Padrão/Difícil 1,5x) — nada de "1,5x" fixo no texto.
  function critMultLabel(tier) {
    var boss = (cfg().campaignV2 || {}).boss || {};
    var crit = boss.crit || {};
    var m = tier === 'geografo' && typeof crit.multGeografo === 'number' ? crit.multGeografo
      : (typeof crit.mult === 'number' ? crit.mult : 1.5);
    return String(m).replace('.', ',') + 'x';
  }

  function renderRegion(entry, index) {
    var api = ui();
    var fragment = api.cloneTemplate('tpl-route-node');
    var node = fragment && fragment.querySelector ? fragment.querySelector('.bq5-route__node') : null;
    if (!node) return null;
    var state = !entry.unlocked ? 'locked' : (entry.bossDone ? 'done' : 'available');
    node.setAttribute('data-state', state);
    node.setAttribute('data-region', entry.region);
    // Alpha 13: menos é mais — o badge com número/✓ fica oculto; a linha alinha à esquerda.
    var badge = node.querySelector('.bq5-route__badge');
    if (badge) { badge.textContent = ''; badge.hidden = true; }
    node.setAttribute('data-nobadge', 'true');
    var bp = entry.bossProgress;
    node.querySelector('.bq5-route__best').textContent = entry.unlocked
      ? 'Acertos nas paradas: ' + bp.right + '/' + bp.total
      : 'Vença o chefe da região anterior';
    // Alpha 13: "Disponível" não aparece mais; só os estados informativos.
    node.querySelector('.bq5-route__state').textContent = state === 'locked' ? 'Bloqueada' : (state === 'done' ? 'Chefe vencido' : '');

    var card = node.querySelector('.bq5-route__card');
    var open = entry.unlocked && S.expanded === entry.region;
    card.setAttribute('data-value', entry.region);
    card.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (!entry.unlocked) { card.disabled = true; card.setAttribute('aria-disabled', 'true'); }

    var panel = node.querySelector('.bq5-route__points');
    panel.hidden = !open;
    if (open) {
      var list = node.querySelector('.bq5-route__list');
      entry.points.forEach(function (p) {
        var pf = api.cloneTemplate('tpl-route-point');
        var li = pf && pf.querySelector ? pf.querySelector('.bq5-point') : null;
        if (!li) return;
        li.setAttribute('data-state', p.best > 0 ? 'done' : 'available');
        li.querySelector('.bq5-point__name').textContent = p.label;
        li.querySelector('.bq5-point__best').textContent = p.best + '/' + perPoint();
        var b = li.querySelector('.bq5-point__btn');
        b.setAttribute('data-value', p.id);
        b.setAttribute('data-theme', p.theme || ''); /* Alpha 22.1: ícone do eixo */
        b.setAttribute('aria-label', p.label + ': melhor resultado ' + p.best + ' de ' + perPoint() + ' acertos');
        list.appendChild(pf);
      });
      var name = bossName(entry.boss, entry.region);
      var note = node.querySelector('.bq5-route__boss-note');
      var problem = entry.boss && entry.boss.problem ? ' — ' + entry.boss.problem : '';
      var vuln = entry.boss && entry.boss.vulnTheme ? ' Tema vulnerável: ' + themeLabel(entry.boss.vulnTheme) + '.' : '';
      note.textContent = bp.unlocked
        ? name + problem + '.' + vuln
        : name + problem + '. Libera com ' + bp.needed + ' acertos somados nas paradas (você tem ' + bp.right + ').';
      var boss = node.querySelector('.bq5-route__boss');
      boss.setAttribute('data-value', entry.region);
      boss.textContent = entry.bossDone ? 'Desafiar o chefe de novo' : 'Desafio do chefe';
      if (!bp.unlocked) { boss.disabled = true; boss.setAttribute('aria-disabled', 'true'); }
    }
    return fragment;
  }

  function regionState(entry) {
    return !entry.unlocked ? 'locked' : (entry.bossDone ? 'done' : 'available');
  }

  function stateText(state) {
    return state === 'locked' ? 'Bloqueada' : (state === 'done' ? 'Chefe vencido' : 'Disponível');
  }
  // Alpha #14/#14.1 (mapa pixel art): a região em foco é um recorte do asset "brasil-pixel.png"
  // feito só com CSS — cada classe .bq5-cmap__region-art--<regiao> já traz a caixa exata, o
  // sprite em escala inteira (k=2; k=1 em telas estreitas) e o clip-path que mostra SOMENTE a
  // região (vizinhas somem, como no mapa SVG antigo). Geometrias derivadas offline das máscaras.
  // Sem medição em tempo de execução (funciona com a tela oculta, sem getBBox/probe) e sem
  // estilo inline (regra do teste estrutural). A centralização vem do margin-inline: auto.
  var REGION_ART_CLASSES = {
    norte: 'bq5-cmap__region-art--norte',
    nordeste: 'bq5-cmap__region-art--nordeste',
    'centro-oeste': 'bq5-cmap__region-art--centro-oeste',
    sudeste: 'bq5-cmap__region-art--sudeste',
    sul: 'bq5-cmap__region-art--sul'
  };
  function renderRegionArtwork(region) {
    var api = ui();
    var host = api.el('#campaign-region-art');
    if (!host) return false;
    var cls = REGION_ART_CLASSES[region];
    if (!cls) return false;
    clear(host);
    host.setAttribute('class', 'bq5-cmap__region-art ' + cls);
    return true;
  }

  // Pinta o cabeçalho comum (tiers/lead/done/total/meter) e depois ramifica:
  // estado mapa (S.expanded === null) ou foco de região (S.expanded = chave da região).
  function renderMap() {
    var api = ui();
    var c = C();
    if (!c) return { ok: false, code: 'NO_CAMPAIGN' };
    ensureTier();
    var hub = c.hub(S.tier);
    renderTiers();

    var done = 0;
    hub.regions.forEach(function (r) { if (r.bossDone) done++; });
    var total = hub.regions.length;
    api.text('#campaign-done', done);
    api.text('#campaign-total', total);
    var bar = api.el('#campaign-progress');
    if (bar) {
      var ratio = total ? done / total : 0;
      bar.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
      if (bar.style && typeof bar.style.setProperty === 'function') bar.style.setProperty('--p', String(ratio));
    }

    var entry = null, idx = -1;
    if (S.expanded) {
      for (var i = 0; i < hub.regions.length; i++) {
        if (hub.regions[i].region === S.expanded) { entry = hub.regions[i]; idx = i; break; }
      }
    }
    // Alpha #22: os seletores de dificuldade saíram da tela (viraram pop-up ⚙);
    // o título "Campanha" só existe na visão do mapa — no foco da região o
    // cabeçalho próprio da região já identifica a tela.
    // Alpha 24.1: o marcador x/5 e o texto explicativo só existem no mapa
    // completo (decisão 3); no foco da região ficam ocultos.
    api.hidden('#campaign-title', !!entry);
    api.hidden('#campaign-progress-text', !!entry);
    api.hidden('#campaign-map-hint', !!entry);
    api.hidden('#campaign-back-map', !entry);
    // Alpha 24.11: no foco da região, "Sair da campanha" (agora seta vermelha à
    // esquerda) e o botão "dificuldade" somem — a seta #campaign-back-map devolve
    // ao mapa completo, onde os dois voltam a aparecer.
    api.hidden('#campaign-back-menu', !!entry);
    api.hidden('#campaign-options-btn', !!entry);

    var route = api.el('#campaign-route');
    clear(route);

    if (!entry) {
      // Estado mapa: PNG clicável visível, região em destaque oculta e rota vazia.
      S.expanded = null;
      api.hidden('#campaign-map-wrap', false);
      api.hidden('#campaign-region-head', true);
      var wrap = api.el('#campaign-map-wrap');
      if (wrap) {
        api.all('.bq5-cmap__region', wrap).forEach(function (p) {
          var key = p.getAttribute('data-regiao');
          var e = null;
          for (var j = 0; j < hub.regions.length; j++) if (hub.regions[j].region === key) { e = hub.regions[j]; break; }
          if (!e) return;
          p.setAttribute('data-state', regionState(e));
          p.setAttribute('aria-label', regionLabel(e.region) + ': ' + stateText(regionState(e)));
        });
      }
    } else {
      // Estado foco: mapa oculto, região em destaque com nome/estado e rota só da região.
      api.hidden('#campaign-map-wrap', true);
      api.hidden('#campaign-region-head', false);
      renderRegionArtwork(entry.region);
      api.text('#campaign-region-name', regionLabel(entry.region));
      // Alpha 13: a região em foco não mostra mais "Disponível".
      var rstate = regionState(entry);
      api.text('#campaign-region-state', rstate === 'available' ? '' : stateText(rstate));
      var f = renderRegion(entry, idx);
      if (f) route.appendChild(f);
    }
    return { ok: true, hub: hub };
  }

  // Alpha #22: hub/recomeçar removidos (P1/P2) — a campanha abre direto no mapa.
  function openMap() {
    var ready = init();
    if (!ready.ok) return ready;
    var c = C();
    if (!c) { ui().toast('O módulo da campanha não foi carregado.', 'error'); return { ok: false, code: 'NO_CAMPAIGN' }; }
    if (S.inFight) abortBoss(true);
    ensureTier();
    var rendered = renderMap();
    if (!rendered.ok) return rendered;
    // O histórico é limpo para o Voltar cair no menu — nunca apontar para uma
    // tela sem partida ativa.
    closeOptions(true);
    return ui().showScreen('campaign-map', { history: false, clearHistory: true });
  }

  // Alpha #22 (P1): trocar a dificuldade NÃO reseta o progresso das outras —
  // campaign.reset() só existia no antigo "Recomeçar" e some de vez (P2).
  function selectTier(value) {
    var c = C();
    if (!c || c.tiersOrder().indexOf(value) === -1 || !c.tierUnlocked(value)) return { ok: false, code: 'TIER_LOCKED' };
    S.tier = value;
    S.expanded = null;
    savePrefTier(value);
    var rendered = renderMap();
    closeOptions(true);
    ui().toast('Dificuldade: ' + tierLabel(value) + '.', 'info');
    return rendered;
  }

  // ---------- menu de opções (⚙ dentro do mapa) ----------

  var optionsOpen = false;
  var optionsOpener = null; // elemento focado antes de abrir (devolução do foco)

  function openOptions() {
    var api = ui();
    var box = api.el('#campaign-options-popup');
    if (!box) return { ok: false, code: 'NO_POPUP' };
    ensureTier();
    renderTiers();
    optionsOpener = global.document && global.document.activeElement ? global.document.activeElement : null;
    box.removeAttribute('hidden');
    optionsOpen = true;
    var tierBox = api.el('#campaign-tiers');
    var first = tierBox && tierBox.querySelector ? tierBox.querySelector('.bq5-choice:not([disabled])') : null;
    if (first && typeof first.focus === 'function') { try { first.focus(); } catch (error) { /* stub */ } }
    return { ok: true };
  }

  function closeOptions(silent) {
    var api = ui();
    var box = api.el('#campaign-options-popup');
    if (!box || !optionsOpen) return { ok: false, code: 'NOT_OPEN' };
    box.setAttribute('hidden', 'hidden');
    optionsOpen = false;
    if (!silent && optionsOpener && typeof optionsOpener.focus === 'function') {
      try { optionsOpener.focus(); } catch (error) { /* stub */ }
    }
    optionsOpener = null;
    return { ok: true };
  }

  function focusRegion(region) {
    var stages = cfg().campaignStages || [];
    if (stages.indexOf(region) === -1) return { ok: false, code: 'BAD_REGION' };
    S.expanded = region;
    return renderMap();
  }

  function cycleRegion(dir) {
    var stages = cfg().campaignStages || [];
    if (!S.expanded || stages.indexOf(S.expanded) === -1) return { ok: false, code: 'NOT_FOCUSED' };
    var idx = stages.indexOf(S.expanded);
    var next = stages[(idx + dir + stages.length) % stages.length];
    return focusRegion(next);
  }

  // Alpha #22 (P2): "Recomeçar jornada" foi removido de vez — sem HTML, sem ação.

  // ---------- paradas temáticas ----------

  function findPoint(pointId) {
    var region = String(pointId || '').split(':')[0];
    var list = C().pointsForRegion(region, S.tier);
    for (var i = 0; i < list.length; i++) if (list[i].id === pointId) return { region: region, point: list[i] };
    return null;
  }

  function startPoint(pointId) {
    var api = ui();
    var c = C();
    var e = engine();
    if (!c || !e) return { ok: false, code: 'NO_MODULES' };
    var found = findPoint(pointId);
    if (!found) { api.toast('Parada desconhecida.', 'error'); return { ok: false, code: 'BAD_POINT' }; }
    if (!c.tierUnlocked(S.tier) || !c.regionUnlocked(found.region, S.tier)) {
      api.toast('Esta região ainda está bloqueada.', 'error');
      return { ok: false, code: 'REGION_LOCKED' };
    }
    var started = e.stage({ region: found.region, theme: found.point.theme, tier: S.tier });
    if (!started || !started.ok) {
      api.toast(started && started.errors && started.errors.length ? started.errors.join(' ') : 'Não foi possível iniciar a parada.', 'error');
      return started || { ok: false, code: 'STAGE_FAILED' };
    }
    var play = BQ5.screens && BQ5.screens.play;
    if (!play || typeof play.show !== 'function') {
      if (typeof e.abort === 'function') e.abort();
      api.toast('A tela de partida ainda não foi carregada.', 'error');
      return { ok: false, code: 'NO_PLAY_SCREEN' };
    }
    var shown = play.show();
    if (!shown || shown.ok === false) {
      if (typeof e.abort === 'function') e.abort();
      api.toast('Não foi possível abrir a parada.', 'error');
      return shown || { ok: false, code: 'PLAY_SCREEN_FAILED' };
    }
    S.point = { region: found.region, tier: S.tier, id: pointId, theme: found.point.theme };
    api.emit('game:started', { mode: 'stage', theme: found.point.theme, diff: S.tier, region: found.region, count: perPoint() });
    return { ok: true, game: started.game };
  }

  // Chamado por results.replay() quando o resultado atual é de uma parada.
  function replayPoint() {
    if (!S.point) { ui().toast('Nenhuma parada para repetir.', 'info'); return { ok: false, code: 'NO_POINT' }; }
    S.tier = S.point.tier;
    return startPoint(S.point.id);
  }

  // A tela de partida emite game:finished com o MESMO objeto que depois entrega
  // aos resultados; aqui registramos a parada (regra de melhor resultado = campaign)
  // e anexamos o bloco "stage" para que results mostre o contexto da campanha.
  function onGameFinished(result) {
    if (!result || result.mode !== 'stage' || !S.point || !C()) return;
    var p = S.point;
    var rec = C().recordStage(p.region, p.tier, p.id, result);
    if (!rec || !rec.ok) {
      ui().toast('Não foi possível salvar o resultado da parada.', 'error');
      return;
    }
    var bp = rec.bossUnlocked;
    var text = 'Melhor resultado nesta parada: ' + rec.point.best + ' de ' + perPoint() + ' acertos' + (rec.replaced ? ' (novo melhor!)' : '') + '. ';
    text += bp.unlocked
      ? 'Desafio do chefe liberado!'
      : 'Chefe: ' + bp.right + ' de ' + bp.needed + ' acertos somados para liberar.';
    result.stage = { region: p.region, done: false, best: rec.point.best, allDone: false, title: 'Parada concluída', text: text };
    result.region = p.region;
    result.diff = p.tier;
    result.theme = p.theme;
  }

  // ---------- desafio do chefe ----------

  /* Complemento alpha 25 — SFX de cronômetro da batalha de chefe (volume baixo
     via gainDb do catálogo): toca somente enquanto o relógio EFETIVO corre — após
     os revealDelayMs (3 s) de revelação da carta. Para junto com a resposta
     registrada e em qualquer saída da luta (stopTimer é chamado por abort/quit/
     retry/finish/fim da batalha). */
  function cronometro(on) {
    var a = global.BQ5 && global.BQ5.audio;
    if (!a || typeof a.startLoopSfx !== 'function') return;
    try { if (on) a.startLoopSfx('cronometro'); else a.stopLoopSfx('cronometro'); } catch (e) {}
  }

  function stopTimer() {
    if (S.timerId !== null && typeof global.clearInterval === 'function') global.clearInterval(S.timerId);
    S.timerId = null;
    cronometro(false); // alpha 25 complemento: defesa — luta encerrada/saída da tela
  }

  function startTimer() {
    stopTimer();
    if (typeof global.setInterval === 'function') S.timerId = global.setInterval(tick, 100);
  }

  function startBoss(region) {
    var api = ui();
    var c = C();
    if (!c) return { ok: false, code: 'NO_CAMPAIGN' };
    var bp = c.bossUnlockProgress(region, S.tier);
    if (!bp.unlocked) { api.toast('O desafio do chefe ainda não foi liberado.', 'error'); return { ok: false, code: 'BOSS_LOCKED' }; }
    var res = c.startBoss(region, S.tier);
    if (!res || !res.ok) {
      api.toast(res && res.errors && res.errors.length ? res.errors.join(' ') : 'Não foi possível iniciar o desafio.', 'error');
      return res || { ok: false, code: 'BOSS_FAILED' };
    }
    S.inFight = true;
    S.selected = null;
    S.lastOutcome = null;
    var opened = api.showScreen('boss', { history: false, clearHistory: true });
    if (!opened || opened.ok === false) { c.abortFight(); S.inFight = false; return opened || { ok: false, code: 'SCREEN_FAILED' }; }
    /* Alpha 25 complemento nº 3: o chefe da região Norte (Tupã) tem trilha própria —
       cena dinâmica do catálogo. O screen:change já aplicou a música genérica 'boss';
       a reaplicação imediata de 'boss-norte' cancela o fade pendente (transição única
       até a faixa do Tupã) e mantém lastScene correto para a retomada ao voltar de aba
       oculta. Demais regiões seguem a rotação chefe-1/2. */
    if (region === 'norte') api.emit('audio:scene', { scene: 'boss-norte' });
    renderBoss(res.fight);
    startTimer();
    return { ok: true, fight: res.fight };
  }

  function abortBoss(silent) {
    stopTimer();
    resetChoice(); // Alpha 13: cancela atraso de escolha pendente
    if (C()) C().abortFight();
    S.inFight = false;
    S.fightPhase = null;
    S.selected = null;
    if (!silent) openMap();
    return { ok: true };
  }

  function quitBoss() {
    ui().openModal({
      title: 'Sair do desafio?',
      // Alpha 13: mensagem limpa — sem informação de checkpoint nem de ausência de pausa.
      message: 'Sair descarta esta luta e volta ao mapa. O progresso salvo da campanha não é apagado.',
      cancelLabel: 'Continuar lutando',
      confirmLabel: 'Sair do desafio',
      onConfirm: function () { abortBoss(false); }
    });
  }

  function setPhase(phase) {
    S.fightPhase = phase;
    var screen = ui().el('#screen-boss');
    if (screen) screen.setAttribute('data-phase', phase);
  }

  function renderBars(f) {
    var api = ui();
    api.text('#boss-player-hp', Math.round(f.playerHp));
    api.text('#boss-player-max', Math.round(f.playerMax));
    api.text('#boss-boss-hp', Math.round(f.bossHp));
    api.text('#boss-boss-max', Math.round(f.bossMax));
    setMeter('#boss-player-bar', f.playerMax ? f.playerHp / f.playerMax : 0);
    setMeter('#boss-boss-bar', f.bossMax ? f.bossHp / f.bossMax : 0);
    api.text('#boss-strike-count', f.strike);
    if (BQ5.fx) BQ5.fx.combo('#boss-strike', f.strike);
  }

  function renderHand(f, interactive) {
    var api = ui();
    var buttons = api.all('.bq5-boss__card', api.el('#boss-hand'));
    buttons.forEach(function (b, i) {
      var card = f.hand[i];
      if (!card) { b.hidden = true; return; }
      b.hidden = false;
      // Alpha 24.10: limpa o data-away usado no hold da escolha (markPicked).
      b.removeAttribute('data-away');
      var theme = b.querySelector('.bq5-boss__card-theme');
      var note = b.querySelector('.bq5-boss__card-note');
      if (theme) theme.textContent = themeLabel(card.theme);
      if (note) note.textContent = card.vulnerable ? 'Tema vulnerável: +0,5 de dano' : '';
      b.setAttribute('data-theme', card.theme);
      b.setAttribute('data-vulnerable', card.vulnerable ? 'true' : 'false');
      b.setAttribute('data-state', card.revealed ? 'chosen' : (interactive ? 'open' : 'closed'));
      b.disabled = !interactive;
      b.setAttribute('aria-label', 'Carta ' + (i + 1) + ': ' + themeLabel(card.theme) + (card.vulnerable ? ' (tema vulnerável)' : ''));
    });
  }

  function renderOptions(question, interactive) {
    var api = ui();
    var options = api.all('.bq5-option', api.el('#boss-options'));
    options.forEach(function (b, i) {
      var text = b.querySelector('.bq5-option__text');
      if (text) text.textContent = question && question.o[i] != null ? String(question.o[i]) : '';
      b.disabled = !interactive;
      b.removeAttribute('data-state');
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', OPTION_LABELS[i] + ': ' + (question ? question.o[i] : ''));
    });
  }

  function currentQuestion(f) {
    for (var i = 0; i < f.hand.length; i++) if (f.hand[i].revealed && f.hand[i].question) return f.hand[i].question;
    return null;
  }

  function setBossButtons(opts) {
    var api = ui();
    api.hidden('#boss-confirm', !opts.confirm);
    api.hidden('#boss-retry', !opts.retry);
    api.hidden('#boss-finish', !opts.finish);
    var confirm = api.el('#boss-confirm');
    if (confirm) confirm.disabled = !!opts.confirmDisabled;
  }

  function renderBoss(f) {
    var api = ui();
    if (!f) return;
    var info = f.boss || {};
    // Alpha 24.10: o título é fixo "Combate" (HTML estático — sem redundância com
    // o nome do chefe, que continua em #boss-name). O lead dourado mostra apenas
    // região · dificuldade; o "problem" editorial e o tema vulnerável saíram daqui.
    api.text('#boss-name', bossName(info, f.region));
    api.text('#boss-problem', regionLabel(f.region) + ' · ' + tierLabel(f.tier));
    renderBars(f);

    var box = api.el('#boss-question-box');
    var opts = api.el('#boss-options');
    var fb = api.el('#boss-feedback');
    var end = api.el('#boss-end');

    if (f.over) {
      setPhase('over');
      api.hidden('#boss-hand', true);
      if (box) box.hidden = true;
      if (opts) opts.hidden = true;
      api.hidden('#boss-end', false);
      end.setAttribute('data-outcome', f.over);
      if (f.over === 'win') {
        api.text('#boss-end-title', 'Vitória!');
        api.text('#boss-end-text', 'Você derrotou ' + bossName(info, f.region) + '. Conclua para salvar o progresso e liberar a próxima região.');
        setBossButtons({ finish: true });
      } else {
        var cp = f.checkpointHit ? ' O chefe recomeça em ' + f.checkpointPct + '% do HP (checkpoint desta sequência).' : ' O chefe recomeça com o HP cheio.';
        api.text('#boss-end-title', 'Você foi derrotado');
        api.text('#boss-end-text', 'Seu HP chegou a zero.' + cp);
        setBossButtons({ retry: true });
      }
      api.text('#boss-message', '');
      return;
    }

    api.hidden('#boss-end', true);
    var phase = f.phase;
    setPhase(phase);

    if (phase === 'choosing') {
      resetChoice(); // Alpha 13: contagem e escolha novas a cada mão
      api.hidden('#boss-hand', false);
      renderHand(f, true);
      if (box) box.hidden = true;
      if (opts) opts.hidden = true;
      api.hidden('#boss-feedback', true);
      api.text('#boss-message', 'Escolha uma carta antes que o tempo acabe.');
      setBossButtons({});
    } else if (phase === 'revealing' || phase === 'answering') {
      // Alpha 24.10: com a pergunta na tela a mão inteira some — mais espaço útil
      // para as alternativas (a carta escolhida já cumpriu seu papel no hold de 1s).
      api.hidden('#boss-hand', true);
      var q = currentQuestion(f);
      if (box) box.hidden = false;
      if (opts) opts.hidden = false;
      api.hidden('#boss-feedback', true);
      api.text('#boss-question', q ? q.txt : '');
      // Alpha 21: painel por eixo também no chefe (tema da questão atual).
      if (global.BQ5.screens && BQ5.screens.daily && typeof BQ5.screens.daily.applyEixoFrame === 'function') {
        BQ5.screens.daily.applyEixoFrame(String((q && q.t) || ''), '#screen-boss');
      }
      renderOptions(q, false);
      setBossButtons({ confirm: true, confirmDisabled: true });
      api.text('#boss-message', 'Leia a pergunta — o tempo começa em instantes.');
    } else if (phase === 'gap') {
      api.text('#boss-message', 'Preparando a próxima mão…');
    }
  }

  // Alpha 13: a carta é escolhida com destaque verde; a pergunta só aparece após
  // um leve atraso (chosenHoldMs). Sem escolha em chooseTimeoutMs, o sorteio cai
  // aleatoriamente entre as 3 cartas da mão.
  function chooseTimeoutMs() { var v = bossCfg().chooseTimeoutMs; return isInt(v) && v > 0 ? v : 5000; }
  // Alpha 24.10: fallback acompanha o config (1000ms).
  function chosenHoldMs() { var v = bossCfg().chosenHoldMs; return isInt(v) && v >= 0 ? v : 1000; }

  function resetChoice() {
    if (S.holdTimerId !== null && typeof global.clearTimeout === 'function') global.clearTimeout(S.holdTimerId);
    S.holdTimerId = null;
    S.chooseEndAt = 0;
    S.chosen = null;
  }

  // Alpha 24.10: ao escolher, só a carta escolhida permanece visível durante o
  // hold (~1s); as outras somem na hora (pedido do usuário após o teste).
  // data-away + CSS visibility preserva o slot no grid — a carta não "pula"
  // de posição durante o hold (estilo inline é proibido pela regra estrutural).
  function markPicked(index) {
    var api = ui();
    api.all('.bq5-boss__card', api.el('#boss-hand')).forEach(function (b, i) {
      if (i === index) { b.setAttribute('data-state', 'picked'); return; }
      b.disabled = true;
      b.setAttribute('data-away', 'true');
    });
  }

  function commitCard(index) {
    var c = C();
    var res = c.selectCard(index);
    if (!res || !res.ok) {
      ui().toast(res && res.errors ? res.errors.join(' ') : 'Não foi possível escolher a carta.', 'error');
      S.chosen = null;
      return res || { ok: false };
    }
    var now = Date.now();
    S.revealEndAt = now + (isInt(bossCfg().revealDelayMs) ? bossCfg().revealDelayMs : 3000);
    S.answerEndAt = S.revealEndAt + res.fight.limitMs;
    S.selected = null;
    renderBoss(res.fight);
    tick();
    return res;
  }

  function selectCard(index, byTimeout) {
    var c = C();
    if (!S.inFight || S.fightPhase !== 'choosing') return { ok: false, code: 'BAD_PHASE' };
    if (S.chosen !== null) return { ok: false, code: 'ALREADY_CHOSEN' };
    var f0 = c.fightSnapshot();
    var hand = f0 && Array.isArray(f0.hand) ? f0.hand : [];
    if (!isInt(index) || index < 0 || index >= hand.length) return { ok: false, code: 'BAD_CARD' };
    S.chosen = index;
    markPicked(index);
    if (!byTimeout) ui().emit('sfx:play', { cue: 'card-pick' }); // Alpha 25: carta do chefe (sorteio por tempo não emite)
    var label = themeLabel(hand[index].theme);
    ui().text('#boss-message', byTimeout
      ? 'Tempo esgotado — carta sorteada: ' + label + '.'
      : 'Carta escolhida: ' + label + '. Preparando a pergunta…');
    if (S.holdTimerId !== null && typeof global.clearTimeout === 'function') global.clearTimeout(S.holdTimerId);
    S.holdTimerId = global.setTimeout(function () {
      S.holdTimerId = null;
      if (!S.inFight || S.fightPhase !== 'choosing' || S.chosen !== index) return;
      commitCard(index);
    }, chosenHoldMs());
    return { ok: true, index: index };
  }

  function selectAnswer(index) {
    if (!S.inFight || S.fightPhase !== 'answering' || !isInt(index) || index < 0 || index > 3) return false;
    S.selected = index;
    var api = ui();
    api.all('.bq5-option', api.el('#boss-options')).forEach(function (b, i) {
      if (i === index) { b.setAttribute('data-state', 'selected'); b.setAttribute('aria-pressed', 'true'); }
      else { b.removeAttribute('data-state'); b.setAttribute('aria-pressed', 'false'); }
    });
    setBossButtons({ confirm: true, confirmDisabled: false });
    return true;
  }

  function submit(choice) {
    var api = ui();
    var c = C();
    if (!S.inFight || (S.fightPhase !== 'answering' && S.fightPhase !== 'revealing')) return { ok: false, code: 'BAD_PHASE' };
    var f0 = c.fightSnapshot();
    var q = f0 ? currentQuestion(f0) : null;
    var res = c.answer(choice);
    if (!res || !res.ok) {
      if (res && res.code === 'TOO_EARLY') return res;
      api.toast(res && res.errors ? res.errors.join(' ') : 'Não foi possível registrar a resposta.', 'error');
      return res || { ok: false };
    }
    cronometro(false); // alpha 25 complemento: resposta registrada (ou tempo esgotado)
    // Alpha 24.12: sobe a tela para o topo antes do resultado.
    scrollFightToTop();
    // revela gabarito
    var buttons = api.all('.bq5-option', api.el('#boss-options'));
    buttons.forEach(function (b, i) {
      b.disabled = true;
      if (q && i === q.a) b.setAttribute('data-state', 'correct');
      else if (!res.timedOut && i === choice) b.setAttribute('data-state', 'wrong');
      else b.setAttribute('data-state', 'dimmed');
    });
    var fb = api.el('#boss-feedback');
    if (fb) {
      fb.hidden = false;
      fb.setAttribute('data-kind', res.timedOut ? 'timeout' : (res.correct ? 'correct' : 'wrong'));
      fb.setAttribute('data-crit', res.critToBoss || res.critToPlayer ? 'true' : 'false');
    }
    var title = res.timedOut ? 'Tempo esgotado!' : (res.correct ? 'Acerto!' : 'Errou.');
    if (res.critToBoss) title = 'Acerto crítico!';
    else if (res.critToPlayer) title += ' Dano crítico!';
    api.text('#boss-feedback-title', title);
    // Alpha 24.1: o multiplicador do feedback acompanha a dificuldade (Geógrafo 2x, demais 1,5x).
    var critLabel = critMultLabel(S.tier);
    var line = res.correct
      ? 'Você causou ' + Math.round(res.dealtToBoss) + ' de dano ao chefe' + (res.critToBoss ? ' (crítico, ' + critLabel + ')' : '') + '. Sequência: ' + res.strike + '.'
      : 'Você perdeu ' + Math.round(res.dealtToPlayer) + ' de HP' + (res.critToPlayer ? ' (crítico, ' + critLabel + ')' : '') + '. A sequência foi zerada.';
    if (q && !res.correct) line += ' Resposta correta: ' + q.o[q.a] + '.';
    if (q && q.e) line += ' ' + q.e;
    api.text('#boss-feedback-text', line);
    api.emit('sfx:play', { cue: res.correct ? 'correct' : (res.timedOut ? 'timeout' : 'wrong') });
    /* Alpha 25 complemento nº 3: som de dano aplicado — dispara no momento em que o
       dano é aplicado na batalha do chefe (acerto fere o chefe; erro/tempo fere o
       jogador), junto do fx.hit abaixo. Um único arquivo para os dois lados. */
    api.emit('sfx:play', { cue: 'dano' });
    if (BQ5.fx) {
      BQ5.fx.urgent(null);
      // alpha #11: acerto fere o chefe; erro/tempo fere o jogador (visual apenas)
      if (res.critToBoss) BQ5.fx.vignette('gold');
      else if (!res.correct) BQ5.fx.vignette('red');
      if (res.correct) BQ5.fx.hit('#boss-boss-slot', { crit: !!res.critToBoss, text: '-' + Math.round(res.dealtToBoss) });
      else BQ5.fx.hit('#boss-player-slot', { crit: !!res.critToPlayer, text: '-' + Math.round(res.dealtToPlayer) });
    }
    // Alpha #22: dano animado no personagem quando o jogador é ferido.
    if (!res.correct && BQ5.art && typeof BQ5.art.flash === 'function') {
      try { BQ5.art.flash('#boss-player-slot'); } catch (error) { /* arte é opcional */ }
    }
    S.selected = null;
    renderBars(res.fight);
    setBossButtons({ confirm: false });
    if (res.over) {
      stopTimer();
      // alpha 12: som de derrota — dispara uma única vez ao definir a derrota e
      // corta a música da batalha na hora (audio.js trata o corte; a faixa só
      // volta após o jogador sair desta tela). Solo nunca chega aqui.
      if (res.fight.over !== 'win') api.emit('sfx:play', { cue: 'defeat' });
      else {
        /* Complemento alpha 25 nº 2 (pedido do usuário): a trilha da vitória toca
           no momento em que o chefe é derrotado e fica até o jogador voltar ao
           mapa — finish() chama openMap(), e a troca de tela devolve a música do
           grupo dos menus normalmente (fade sequencial do audio.js). */
        api.emit('audio:scene', { scene: 'results-win' });
      }
      // mantém a pergunta/feedback visíveis por um instante só no estado final: mostra o painel final por cima
      renderBoss(res.fight);
      api.hidden('#boss-feedback', false);
      if (BQ5.fx) {
        BQ5.fx.result(res.fight.over, {
          gold: res.fight.over === 'win',
          delay: 900,
          title: res.fight.over === 'win' ? 'Vitória!' : 'Você foi derrotado',
          text: res.fight.over === 'win' ? 'O chefe caiu!' : 'Seu HP chegou a zero. Tente de novo!',
          // Alpha 24.10 (foto do usuário): na derrota o "Continuar" usa a arte vermelha.
          red: res.fight.over !== 'win'
        });
      }
    } else {
      setPhase('gap');
      api.text('#boss-message', 'Próxima mão em instantes…');
    }
    return res;
  }

  // Alpha 24.12: puxa a tela do combate para o topo antes de revelar o
  // resultado — o dano sendo aplicado fica visível (animação inalterada).
  function scrollFightToTop() {
    var screen = ui().el('#screen-boss');
    if (screen && typeof screen.scrollIntoView === 'function') {
      try { screen.scrollIntoView({ block: 'start' }); } catch (error) { /* sem rolagem no ambiente */ }
    }
    if (typeof global.scrollTo === 'function') global.scrollTo(0, 0);
  }

  function confirm() {
    if (S.selected === null) return { ok: false, code: 'NO_SELECTION' };
    return submit(S.selected);
  }

  function retry() {
    var res = C().retry();
    if (!res || !res.ok) {
      ui().toast(res && res.errors ? res.errors.join(' ') : 'Não foi possível reiniciar a luta.', 'error');
      return res || { ok: false };
    }
    S.selected = null;
    ui().hidden('#boss-feedback', true);
    renderBoss(res.fight);
    startTimer();
    return res;
  }

  function finish() {
    var res = C().completeFight();
    if (!res || !res.ok) {
      ui().toast(res && res.errors ? res.errors.join(' ') : 'Não foi possível concluir o desafio.', 'error');
      return res || { ok: false };
    }
    stopTimer();
    resetChoice(); // Alpha 13
    S.inFight = false;
    S.fightPhase = null;
    var r = res.result;
    var msg = r.allDone
      ? 'Dificuldade ' + tierLabel(r.tier) + ' concluída! Todos os chefes foram vencidos.'
      : (r.nextRegion ? 'Região desbloqueada: ' + regionLabel(r.nextRegion) + '.' : 'Região concluída.');
    ui().toast(msg, 'success');
    S.expanded = r.nextRegion || null;
    openMap();
    return res;
  }

  // Relógio da luta: a UI só observa; as regras estão em campaign.js.
  function tick() {
    if (!S.inFight) return;
    var c = C();
    var f = c.fightSnapshot();
    if (!f || f.over) { stopTimer(); return; }
    var api = ui();
    var now = Date.now();

    // Alpha 13: escolha da carta com contagem regressiva; ao esgotar, sorteio entre as 3.
    if (f.phase === 'choosing') {
      if (!S.chooseEndAt) S.chooseEndAt = now + chooseTimeoutMs();
      var totalChoose = chooseTimeoutMs();
      var leftChoose = Math.max(0, S.chooseEndAt - now);
      var secsChoose = Math.ceil(leftChoose / 1000);
      BQ5.util.timer(api.el('#boss-timer'), api.el('#boss-time-left'), leftChoose, totalChoose);
      if (S.chosen === null) {
        api.text('#boss-message', 'Escolha uma carta em ' + secsChoose + ' s…');
        if (leftChoose <= 0 && f.hand && f.hand.length) selectCard(Math.floor(Math.random() * f.hand.length), true);
      } else if (f.hand && f.hand[S.chosen]) {
        api.text('#boss-message', 'Carta escolhida: ' + themeLabel(f.hand[S.chosen].theme) + '. Preparando a pergunta…');
      }
      return;
    }

    if (f.phase === 'revealing' || f.phase === 'answering') {
      if (S.fightPhase === 'revealing') {
        if (now < S.revealEndAt) {
          var wait = Math.ceil((S.revealEndAt - now) / 1000);
          api.text('#boss-time-left', Math.round(f.limitMs / 1000) + ' s');
          setMeter('#boss-timer', 1);
          api.text('#boss-message', 'Leia a pergunta — o tempo começa em ' + wait + ' s.');
          return;
        }
        // fim da pausa de revelação: libera as alternativas e inicia o relógio da resposta
        api.all('.bq5-option', api.el('#boss-options')).forEach(function (b) { b.disabled = false; });
        setPhase('answering');
        cronometro(true); // alpha 25 complemento: relógio efetivo do chefe correndo
        api.text('#boss-message', 'Selecione uma alternativa e confirme.');
      }
      if (S.fightPhase === 'answering') {
        var remaining = Math.max(0, S.answerEndAt - now);
        BQ5.util.timer(api.el('#boss-timer'), api.el('#boss-time-left'), remaining, f.limitMs);
        if (BQ5.fx) BQ5.fx.urgent(remaining);
        if (remaining <= 0) submit(-1); // tempo esgotado
      }
      return;
    }

    if (f.phase === 'gap') {
      var left = c.remainingMs();
      if (left !== null && left <= 0) {
        var next = c.nextHand();
        if (next && next.ok) {
          S.selected = null;
          api.hidden('#boss-feedback', true);
          renderBoss(next.fight);
        }
      }
    }
  }

  // ---------- inicialização ----------

  function bindActions() {
    var api = ui();
    // Alpha #22: o menu leva direto ao mapa (o hub foi removido).
    unsubscribers.push(api.on('intent:campaign', function () { openMap(); }));
    unsubscribers.push(api.on('results:campaign', function () { openMap(); }));
    unsubscribers.push(api.on('game:finished', onGameFinished));
    unsubscribers.push(api.onAction('campaign-tier', function (d) { selectTier(d.value); }));
    unsubscribers.push(api.onAction('campaign-stage', function (d) { focusRegion(d.value); }));
    unsubscribers.push(api.onAction('campaign-point', function (d) { startPoint(d.value); }));
    unsubscribers.push(api.onAction('campaign-boss', function (d) { startBoss(d.value); }));
    unsubscribers.push(api.onAction('campaign-options-open', function () { return openOptions(); }));
    unsubscribers.push(api.onAction('campaign-options-close', function () { closeOptions(false); return { ok: true }; }));
    unsubscribers.push(api.onAction('campaign-region-prev', function () { cycleRegion(-1); }));
    unsubscribers.push(api.onAction('campaign-region-next', function () { cycleRegion(1); }));
    unsubscribers.push(api.onAction('campaign-map-back', function () { S.expanded = null; renderMap(); }));
    unsubscribers.push(api.onAction('campaign-back', function () { return ui().showScreen('menu', { history: false, clearHistory: true }); }));
    unsubscribers.push(api.onAction('boss-card', function (d) { selectCard(Number(d.value)); }));
    unsubscribers.push(api.onAction('boss-confirm', confirm));
    unsubscribers.push(api.onAction('boss-quit', quitBoss));
    unsubscribers.push(api.onAction('boss-retry', retry));
    unsubscribers.push(api.onAction('boss-finish', finish));
    unsubscribers.push(api.on('screen:change', function (detail) {
      if (!detail) return;
      // Outro módulo trocou a tela durante a luta: descarta a luta (sem persistir).
      if (S.inFight && detail.from === 'boss' && detail.to !== 'boss') abortBoss(true);
      // Alpha #22: o pop-up de opções nunca sobrevive à saída do mapa.
      if (detail.from === 'campaign-map' && detail.to !== 'campaign-map') closeOptions(true);
    }));
    var options = api.el('#boss-options');
    if (options && options.addEventListener) {
      options.addEventListener('click', function (event) {
        var target = event && event.target;
        if (!target) return;
        if (target.nodeType === 3) target = target.parentElement;
        var button = target && target.closest ? target.closest('.bq5-option[data-index]') : null;
        if (!button || button.disabled) return;
        selectAnswer(Number(button.getAttribute('data-index')));
      });
    }
    // Regiões clicáveis do mapa pixel art: <button> nativos (clique + Enter/Espaço já são
    // tratados pelo navegador); o fallback role/tabindex/keydown vale só para formas não-nativas.
    var wrap = api.el('#campaign-map-wrap');
    if (wrap && wrap.querySelectorAll) {
      var paths = wrap.querySelectorAll('.bq5-cmap__region');
      for (var k = 0; k < paths.length; k++) (function (p) {
        var native = (p.tagName || '').toUpperCase() === 'BUTTON';
        if (!native) {
          p.setAttribute('role', 'button');
          p.setAttribute('tabindex', '0');
        }
        function go() { focusRegion(p.getAttribute('data-regiao')); }
        if (p.addEventListener) {
          p.addEventListener('click', go);
          if (!native) {
            p.addEventListener('keydown', function (ev) {
              if (!ev || (ev.key !== 'Enter' && ev.key !== ' ')) return;
              if (typeof ev.preventDefault === 'function') ev.preventDefault();
              go();
            });
          }
        }
      })(paths[k]);
    }
  }

  function init() {
    if (initialized) return { ok: true, alreadyInitialized: true };
    if (!ui() || typeof ui().onAction !== 'function') return { ok: false, code: 'NO_UI' };
    S.tier = readPrefTier(); // Alpha #22: preferência de dificuldade entre sessões
    bindActions();
    initialized = true;
    return { ok: true };
  }

  var Campaign = {
    init: init,
    openMap: openMap,
    openOptions: openOptions,
    closeOptions: function (silent) { return closeOptions(silent !== false); },
    focusRegion: focusRegion,
    cycleRegion: cycleRegion,
    render: renderMap,
    selectTier: selectTier,
    startPoint: startPoint,
    replayPoint: replayPoint,
    startBoss: startBoss,
    selectCard: selectCard,
    selectAnswer: selectAnswer,
    confirm: confirm,
    tick: tick,
    state: function () {
      return { tier: S.tier, expanded: S.expanded, inFight: S.inFight, fightPhase: S.fightPhase, point: S.point ? { region: S.point.region, tier: S.point.tier, id: S.point.id } : null };
    },
    destroy: function () {
      stopTimer();
      unsubscribers.forEach(function (off) { if (typeof off === 'function') off(); });
      unsubscribers = [];
      initialized = false;
      return { ok: true };
    }
  };

  BQ5.screens = BQ5.screens || {};
  BQ5.screens.campaign = Campaign;
  if (global.document) init();
})(globalThis);
