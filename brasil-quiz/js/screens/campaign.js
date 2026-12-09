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
 *   - intent:campaign (menu) -> hub da jornada (#screen-campaign-hub).
 *   - results:campaign (botão Mapa) / chefe concluído -> mapa direto
 *     (#screen-campaign-map), com a região desbloqueada em foco.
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

  var S = {
    tier: 'edu',          // dificuldade exibida no mapa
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
  function renderRegionArtwork(region) {
  var api = ui();
  var host = api.el('#campaign-region-art');
  var mapWrap = api.el('#campaign-map-wrap');

  if (!host || !mapWrap) return false;

  clear(host);

  var sourceSvg = mapWrap.querySelector('svg');
  if (!sourceSvg) return false;

  var paths = sourceSvg.querySelectorAll('path.bq5-cmap__region');
  var ns = 'http://www.w3.org/2000/svg';

  var svg = global.document.createElementNS(ns, 'svg');
  var group = global.document.createElementNS(ns, 'g');

  svg.setAttribute('width', '260');
  svg.setAttribute('height', '160');
  svg.setAttribute('viewBox', sourceSvg.getAttribute('viewBox') || '0 0 612 639');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Recorte geográfico da região ' + regionLabel(region));

  var count = 0;

  for (var i = 0; i < paths.length; i++) {
    if (paths[i].getAttribute('data-regiao') !== region) continue;

    var clone = paths[i].cloneNode(true);

    // Evita IDs duplicados e reaproveitamento dos estilos interativos do mapa.
    clone.removeAttribute('id');
    clone.removeAttribute('data-state');
    clone.removeAttribute('aria-label');
    clone.setAttribute('class', 'bq5-cmap__region-slice');
    clone.setAttribute('pointer-events', 'none');

    group.appendChild(clone);
    count++;
  }

  if (!count) return false;

  svg.appendChild(group);
  host.appendChild(svg);

  // Enquadra somente os estados copiados. A medida é feita num SVG auxiliar sempre
  // renderizado (fora da tela): a tela da campanha pode ainda estar oculta aqui e
  // getBBox() devolveria 0 ou lançaria erro, deixando o recorte invisível.
  var bounds = regionBounds(region, paths);
  if (bounds) {
    var padding = Math.max(4, Math.max(bounds.width, bounds.height) * 0.025);
    svg.setAttribute('viewBox', [
      bounds.x - padding,
      bounds.y - padding,
      bounds.width + padding * 2,
      bounds.height + padding * 2
    ].join(' '));
  }
  // Sem medida válida o recorte continua visível, no enquadramento do mapa inteiro.
  return true;
}
  var regionBoundsCache = {};
  function regionBounds(region, paths) {
    if (regionBoundsCache[region]) return regionBoundsCache[region];
    var ns = 'http://www.w3.org/2000/svg';
    var doc = global.document;
    var probe = doc.createElementNS(ns, 'svg');
    probe.setAttribute('width', '10');
    probe.setAttribute('height', '10');
    probe.setAttribute('aria-hidden', 'true');
    probe.setAttribute('class', 'bq5-cmap__probe');
    var g = doc.createElementNS(ns, 'g');
    for (var i = 0; i < paths.length; i++) {
      if (paths[i].getAttribute('data-regiao') === region) g.appendChild(paths[i].cloneNode(true));
    }
    probe.appendChild(g);
    doc.body.appendChild(probe);
    var box = null;
    try {
      var b = g.getBBox();
      if (b && b.width > 0 && b.height > 0) box = { x: b.x, y: b.y, width: b.width, height: b.height };
    } catch (error) { box = null; }
    doc.body.removeChild(probe);
    if (box) regionBoundsCache[region] = box;
    return box;
  }
  // Pinta o cabeçalho comum (tiers/lead/done/total/meter) e depois ramifica:
  // estado mapa (S.expanded === null) ou foco de região (S.expanded = chave da região).
  function renderMap() {
    var api = ui();
    var c = C();
    if (!c) return { ok: false, code: 'NO_CAMPAIGN' };
    if (!c.tierUnlocked(S.tier)) S.tier = firstOpenTier();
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
    // Seletor de dificuldade e título "Campanha" só existem na visão do mapa;
    // no foco da região o cabeçalho próprio da região já identifica a tela.
    api.hidden('#campaign-tiers-section', !!entry);
    api.hidden('#campaign-title', !!entry);
    api.hidden('#campaign-back-map', !entry);

    var route = api.el('#campaign-route');
    clear(route);

    if (!entry) {
      // Estado mapa: SVG visível, região em destaque oculta e rota vazia.
      S.expanded = null;
      api.hidden('#campaign-map-wrap', false);
      api.hidden('#campaign-region-head', true);
      var wrap = api.el('#campaign-map-wrap');
      if (wrap) {
        api.all('path.bq5-cmap__region', wrap).forEach(function (p) {
          var key = p.getAttribute('data-regiao');
          var e = null;
          for (var j = 0; j < hub.regions.length; j++) if (hub.regions[j].region === key) { e = hub.regions[j]; break; }
          if (!e) return;
          p.setAttribute('data-state', regionState(e));
          p.setAttribute('aria-label', regionLabel(e.region) + ': ' + stateText(regionState(e)));
        });
      }
    } else {
      // Estado foco: SVG oculto, região em destaque com nome/estado e rota só da região.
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

  // Jornada ativa e recuperável: alguma dificuldade desbloqueada, ainda não
  // concluída, com progresso salvo (parada com acertos ou chefe vencido).
  // Lê apenas o progresso já persistido pelo módulo da campanha.
  function hasActiveJourney() {
    var c = C();
    if (!c) return false;
    return c.tiersOrder().some(function (tier) {
      if (!c.tierUnlocked(tier)) return false;
      var h = c.hub(tier);
      if (h.allDone) return false;
      return h.regions.some(function (r) {
        return r.bossDone || r.points.some(function (p) { return p.best > 0; });
      });
    });
  }

  function renderHub() {
    var api = ui();
    var c = C();
    if (!c) return { ok: false, code: 'NO_CAMPAIGN' };
    api.text('#campaign-continue-btn', hasActiveJourney() ? 'Continuar jornada' : 'Iniciar campanha');
    if (!c.tierUnlocked(S.tier)) S.tier = firstOpenTier();
    var hub = c.hub(S.tier);
    var done = 0;
    hub.regions.forEach(function (r) { if (r.bossDone) done++; });
    return { ok: true, hub: hub };
  }

  function openHub() {
    var ready = init();
    if (!ready.ok) return ready;
    var c = C();
    if (!c) { ui().toast('O módulo da campanha não foi carregado.', 'error'); return { ok: false, code: 'NO_CAMPAIGN' }; }
    if (S.inFight) abortBoss(true);
    if (!c.tierUnlocked(S.tier)) S.tier = firstOpenTier();
    var rendered = renderHub();
    if (!rendered.ok) return rendered;
    return ui().showScreen('campaign-hub');
  }

  function openMap() {
    var ready = init();
    if (!ready.ok) return ready;
    var c = C();
    if (!c) { ui().toast('O módulo da campanha não foi carregado.', 'error'); return { ok: false, code: 'NO_CAMPAIGN' }; }
    if (S.inFight) abortBoss(true);
    if (!c.tierUnlocked(S.tier)) S.tier = firstOpenTier();
    var rendered = renderMap();
    if (!rendered.ok) return rendered;
    // Vindo do hub, o Voltar retorna ao hub; vindo de resultados/chefe, o histórico é
    // limpo (o Voltar cai no menu) para nunca apontar para uma tela sem partida ativa.
    var fromHub = ui().currentScreen() === 'campaign-hub';
    return fromHub ? ui().showScreen('campaign-map') : ui().showScreen('campaign-map', { history: false, clearHistory: true });
  }

  function selectTier(value) {
    var c = C();
    if (!c || c.tiersOrder().indexOf(value) === -1 || !c.tierUnlocked(value)) return { ok: false, code: 'TIER_LOCKED' };
    S.tier = value;
    S.expanded = null;
    return renderMap();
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

  function restartCampaign() {
    var api = ui();
    api.openModal({
      title: 'Recomeçar campanha?',
      message: 'O progresso da dificuldade ' + tierLabel(S.tier) + ' (paradas e chefes) será apagado. Recorde do modo solo e histórico não são afetados. Esta ação não pode ser desfeita.',
      cancelLabel: 'Cancelar',
      confirmLabel: 'Recomeçar',
      onConfirm: function () {
        C().reset(S.tier);
        S.expanded = null;
        renderHub();
        api.toast('Progresso da dificuldade ' + tierLabel(S.tier) + ' reiniciado.', 'success');
      }
    });
  }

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

  function stopTimer() {
    if (S.timerId !== null && typeof global.clearInterval === 'function') global.clearInterval(S.timerId);
    S.timerId = null;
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
    api.text('#boss-title', bossName(info, f.region));
    api.text('#boss-name', bossName(info, f.region));
    api.text('#boss-problem', (info.problem ? info.problem + ' · ' : '') + regionLabel(f.region) + ' · ' + tierLabel(f.tier)
      + (info.vulnTheme ? ' · Vulnerável: ' + themeLabel(info.vulnTheme) : ''));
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
      api.hidden('#boss-hand', false);
      renderHand(f, false);
      var q = currentQuestion(f);
      if (box) box.hidden = false;
      if (opts) opts.hidden = false;
      api.hidden('#boss-feedback', true);
      api.text('#boss-question', q ? q.txt : '');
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
  function chosenHoldMs() { var v = bossCfg().chosenHoldMs; return isInt(v) && v >= 0 ? v : 900; }

  function resetChoice() {
    if (S.holdTimerId !== null && typeof global.clearTimeout === 'function') global.clearTimeout(S.holdTimerId);
    S.holdTimerId = null;
    S.chooseEndAt = 0;
    S.chosen = null;
  }

  function markPicked(index) {
    var api = ui();
    api.all('.bq5-boss__card', api.el('#boss-hand')).forEach(function (b, i) {
      if (i === index) b.setAttribute('data-state', 'picked');
      else b.disabled = true;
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
    var line = res.correct
      ? 'Você causou ' + Math.round(res.dealtToBoss) + ' de dano ao chefe' + (res.critToBoss ? ' (crítico, 1,5x)' : '') + '. Sequência: ' + res.strike + '.'
      : 'Você perdeu ' + Math.round(res.dealtToPlayer) + ' de HP' + (res.critToPlayer ? ' (crítico, 1,5x)' : '') + '. A sequência foi zerada.';
    if (q && !res.correct) line += ' Resposta correta: ' + q.o[q.a] + '.';
    if (q && q.e) line += ' ' + q.e;
    api.text('#boss-feedback-text', line);
    api.emit('sfx:play', { cue: res.correct ? 'correct' : (res.timedOut ? 'timeout' : 'wrong') });
    if (BQ5.fx) {
      BQ5.fx.urgent(null);
      // alpha #11: acerto fere o chefe; erro/tempo fere o jogador (visual apenas)
      if (res.correct) BQ5.fx.hit('#boss-boss-slot', { crit: !!res.critToBoss, text: '-' + Math.round(res.dealtToBoss) });
      else BQ5.fx.hit('#boss-player-slot', { crit: !!res.critToPlayer, text: '-' + Math.round(res.dealtToPlayer) });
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
      // mantém a pergunta/feedback visíveis por um instante só no estado final: mostra o painel final por cima
      renderBoss(res.fight);
      api.hidden('#boss-feedback', false);
      if (BQ5.fx) {
        BQ5.fx.result(res.fight.over, {
          delay: 900,
          title: res.fight.over === 'win' ? 'Vitória!' : 'Você foi derrotado',
          text: res.fight.over === 'win' ? 'O chefe caiu!' : 'Seu HP chegou a zero. Tente de novo!'
        });
      }
    } else {
      setPhase('gap');
      api.text('#boss-message', 'Próxima mão em instantes…');
    }
    return res;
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
      api.text('#boss-time-left', secsChoose + ' s');
      setMeter('#boss-timer', totalChoose > 0 ? leftChoose / totalChoose : 0);
      if (S.chosen === null) {
        var ct = api.el('#boss-timer');
        if (ct) ct.setAttribute('data-level', leftChoose < totalChoose * 0.2 ? 'danger' : (leftChoose < totalChoose * 0.5 ? 'warn' : 'ok'));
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
        api.text('#boss-message', 'Selecione uma alternativa e confirme.');
      }
      if (S.fightPhase === 'answering') {
        var remaining = Math.max(0, S.answerEndAt - now);
        var ratio = f.limitMs > 0 ? remaining / f.limitMs : 0;
        var timer = api.el('#boss-timer');
        var secs = Math.ceil(remaining / 1000);
        if (timer) {
          timer.setAttribute('data-level', ratio < 0.2 ? 'danger' : (ratio < 0.5 ? 'warn' : 'ok'));
          timer.setAttribute('aria-label', 'Tempo restante: ' + secs + ' segundos');
        }
        setMeter('#boss-timer', ratio);
        api.text('#boss-time-left', secs + ' s');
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
    unsubscribers.push(api.on('intent:campaign', function () { openHub(); }));
    unsubscribers.push(api.on('results:campaign', function () { openMap(); }));
    unsubscribers.push(api.on('game:finished', onGameFinished));
    unsubscribers.push(api.onAction('campaign-tier', function (d) { selectTier(d.value); }));
    unsubscribers.push(api.onAction('campaign-stage', function (d) { focusRegion(d.value); }));
    unsubscribers.push(api.onAction('campaign-point', function (d) { startPoint(d.value); }));
    unsubscribers.push(api.onAction('campaign-boss', function (d) { startBoss(d.value); }));
    unsubscribers.push(api.onAction('campaign-continue', function () { S.expanded = null; openMap(); }));
    unsubscribers.push(api.onAction('campaign-restart', restartCampaign));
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
    // Regiões clicáveis do mapa inline (clique + Enter/Espaço).
    var wrap = api.el('#campaign-map-wrap');
    if (wrap && wrap.querySelectorAll) {
      var paths = wrap.querySelectorAll('path.bq5-cmap__region');
      for (var k = 0; k < paths.length; k++) (function (p) {
        p.setAttribute('role', 'button');
        p.setAttribute('tabindex', '0');
        function go() { focusRegion(p.getAttribute('data-regiao')); }
        if (p.addEventListener) {
          p.addEventListener('click', go);
          p.addEventListener('keydown', function (ev) {
            if (!ev || (ev.key !== 'Enter' && ev.key !== ' ')) return;
            if (typeof ev.preventDefault === 'function') ev.preventDefault();
            go();
          });
        }
      })(paths[k]);
    }
  }

  function init() {
    if (initialized) return { ok: true, alreadyInitialized: true };
    if (!ui() || typeof ui().onAction !== 'function') return { ok: false, code: 'NO_UI' };
    bindActions();
    initialized = true;
    return { ok: true };
  }

  var Campaign = {
    init: init,
    openHub: openHub,
    openMap: openMap,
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
