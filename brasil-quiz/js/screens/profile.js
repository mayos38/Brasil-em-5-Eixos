/* ============================================================
 * Cinco Brasis — Módulo 20 (Parte C): tela de perfil
 * Responsabilidade: editar a identidade local (apelido, avatar e
 * mascote) e exportar/importar o perfil. Não contém regras de
 * jogo nem persistência própria: apelido via BQ5.profile e arte
 * via BQ5.art (M16). Sem dados pessoais, conta ou servidor.
 * Carregar depois de ui.js, art.js e profile.js (dependências);
 * a posição exata em index.html não importa enquanto isso for respeitado.
 * ============================================================ */
(function (global) {
  'use strict';

  var BQ5 = global.BQ5 = global.BQ5 || {};
  var initialized = false;
  var importOpen = false;
  // Alpha #10: pop-ups do perfil ('loadout' | 'name' | null) e o histórico
  // oficial em memória (as telas de histórico/detalhe leem dele por índice).
  var popupOpen = null;
  var lastHistory = [];

  // Rótulos de modo do histórico. O engine grava paradas da campanha como
  // 'stage' e os duelos como '1v1'/'local'/'lan'; tudo é só apresentação.
  var MODE_LABELS = {
    solo: 'Solo', campaign: 'Campanha', stage: 'Campanha',
    multiplayer: 'Multiplayer', local: 'Multiplayer', lan: 'Multiplayer LAN',
    '1v1': 'Duelo 1x1'
  };

  // Modos de campanha no histórico (paradas da campanha v2 usam 'stage').
  function isCampaignMode(mode) {
    return mode === 'stage' || mode === 'campaign';
  }
  function modeLabel(mode) {
    return MODE_LABELS[mode] || String(mode || 'Partida');
  }

  // Mensagens amigáveis para os códigos devolvidos por profile.js.
  var MESSAGES = {
    EMPTY_NAME: 'Escreva um apelido antes de salvar.',
    NAME_TOO_LONG: 'O apelido pode ter no máximo 16 caracteres.',
    NAME_HTML: 'O apelido não pode conter sinais de HTML.',
    NOT_TEXT: 'Cole o texto do perfil exportado.',
    TOO_LARGE: 'Arquivo muito grande (máximo ~4 KB).',
    INVALID_JSON: 'Texto inválido: não é um JSON de perfil.',
    NOT_OBJECT: 'Conteúdo inválido: era esperado um objeto de perfil.',
    BAD_VERSION: 'Versão de perfil não reconhecida.',
    UNKNOWN_CHARACTER: 'Avatar inexistente no catálogo atual.',
    UNKNOWN_MASCOT: 'Mascote inexistente no catálogo atual.',
    NO_ART: 'Artes indisponíveis neste momento.',
    ART_REJECTED: 'As artes recusaram a seleção.'
  };

  function ui() { return BQ5.ui || null; }
  function profileApi() { return BQ5.profile || null; }
  function artApi() { return BQ5.art || null; }
  function storageApi() { return BQ5.storage || null; }
  function configApi() { return BQ5.config || {}; }

  // Histórico oficial do Módulo 11 (resumos já gravados; nada é recalculado aqui).
  function resultsApi() {
    var api = BQ5.screens && BQ5.screens.results;
    return api && typeof api.getHistory === 'function' ? api : null;
  }

  // Leitura do progresso salvo (mesmas chaves públicas que o menu usa):
  // recorde solo + regiões concluídas. Nenhuma regra de jogo é duplicada.
  function readProgress() {
    var cfg = configApi();
    var store = storageApi();
    var stages = Array.isArray(cfg.campaignStages) ? cfg.campaignStages : [];
    var progress = store && typeof store.getProgress === 'function' ? store.getProgress() : null;
    if (!progress || typeof progress !== 'object') progress = { done: {} };
    if (!progress.done || typeof progress.done !== 'object') progress.done = {};
    var done = 0;
    for (var i = 0; i < stages.length; i++) if (progress.done[stages[i]] === true) done++;
    var bestSolo = 0;
    var key = cfg.storageKeys && cfg.storageKeys.bestSolo;
    if (store && key && typeof store.getJSON === 'function') {
      var value = Number(store.getJSON(key, 0));
      bestSolo = isFinite(value) && value > 0 ? Math.floor(value) : 0;
    }
    return { done: done, total: stages.length, bestSolo: bestSolo };
  }

  // Posição cosmética do cartão (só apresentação; deriva das regiões concluídas).
  function rankFor(done, total) {
    if (!(total > 0)) return 'Explorador';
    if (done <= 0) return 'Explorador';
    if (done < Math.ceil(total / 2)) return 'Viajante';
    if (done < total) return 'Cartógrafo';
    return 'Mestre Cartógrafo';
  }

  function formatDate(iso) {
    var date = new Date(String(iso || ''));
    if (isNaN(date.getTime())) return '';
    try { return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); }
    catch (error) { return ''; }
  }
  function el(selector) {
    var api = ui();
    if (!api || typeof api.el !== 'function') return null;
    try { return api.el(selector); } catch (error) { return null; }
  }

  function messageFor(code) {
    return MESSAGES[code] || ('Não foi possível concluir a ação (' + code + ').');
  }

  function currentProfile() {
    var api = profileApi();
    if (api && typeof api.get === 'function') {
      try { return api.get(); } catch (error) { /* abaixo: padrão */ }
    }
    return { name: 'Jogador', characterId: null, mascotId: null };
  }

  function setStatus(text, kind) {
    var node = el('#profile-status');
    if (!node) return;
    node.textContent = text || '';
    node.setAttribute('data-kind', kind === 'success' || kind === 'error' ? kind : 'info');
    node.hidden = !text;
  }

  function toast(text, kind) {
    var api = ui();
    if (api && typeof api.toast === 'function') api.toast(text, kind);
  }

  // Mosaicos de avatar/mascote com miniatura da arte, a partir do catálogo
  // oficial (BQ5.art.list/render). Nenhum ID é inventado aqui.
  function renderPicker(containerId, group, selectedId, action) {
    var box = el(containerId);
    if (!box || typeof box.removeChild !== 'function') return;
    var art = artApi();
    while (box.firstChild) box.removeChild(box.firstChild);
    var items = [];
    try { items = (art && typeof art.list === 'function' ? art.list(group) : []) || []; }
    catch (error) { items = []; }
    if (!items.length) {
      var note = global.document.createElement('span');
      note.className = 'bq5-profile__empty';
      note.textContent = 'Catálogo de artes indisponível.';
      box.appendChild(note);
      return;
    }
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      if (!item || typeof item.id !== 'string') continue;
      var button = global.document.createElement('button');
      button.type = 'button';
      button.className = 'bq5-profile__tile';
      button.setAttribute('data-action', action);
      button.setAttribute('data-value', item.id);
      button.setAttribute('aria-pressed', item.id === selectedId ? 'true' : 'false');
      var thumb = global.document.createElement('span');
      thumb.className = 'bq5-profile__tile-art';
      if (art && typeof art.render === 'function') {
        try { art.render(thumb, group, item.id); } catch (error) { /* arte é opcional */ }
      }
      var label = global.document.createElement('span');
      label.className = 'bq5-profile__tile-name';
      label.textContent = item.name || item.id;
      button.appendChild(thumb);
      button.appendChild(label);
      box.appendChild(button);
    }
  }

  // Re-renderiza a arte da tela (mascote no slot data-bq5-art-slot).
  function applyArt() {
    var art = artApi();
    var section = el('#screen-profile');
    if (!art || typeof art.apply !== 'function' || !section) return;
    try { art.apply(section); } catch (error) { /* arte é opcional */ }
  }

  function setText(selector, text) {
    var node = el(selector);
    if (node) node.textContent = text;
  }

  // Trilha do explorador: recorde solo, regiões, partidas e aproveitamento.
  // Tudo lido das APIs oficiais; aproveitamento geral = soma right/total dos
  // resumos do histórico (agregação de apresentação, sem regra de jogo).
  function renderStats(history) {
    var progress = readProgress();
    setText('#profile-stat-best', progress.bestSolo.toLocaleString('pt-BR'));
    setText('#profile-stat-regions', progress.total > 0 ? progress.done + ' / ' + progress.total : '—');
    setText('#profile-stat-matches', String(history.length));
    var right = 0, total = 0;
    for (var i = 0; i < history.length; i++) {
      var entry = history[i];
      if (!entry || typeof entry !== 'object') continue;
      right += Number(entry.right) || 0;
      total += Number(entry.total) || 0;
    }
    setText('#profile-stat-pct', total > 0 ? Math.round((right / total) * 100) + '%' : '—');
    return progress;
  }

  // Alpha #10: monta uma entrada de histórico. Solo mostra só a pontuação;
  // campanha mostra acertos/total; duelos com desfecho oficial ganham selo
  // Vitória/Derrota/Empate. Toda entrada é clicável (abre os detalhes da partida).
  // `inner` aplica .painel-interno (moldura pixel art) apenas na tela de Perfil;
  // a tela completa do histórico (#screen-profile-history) não é tocada.
  function buildMatchItem(entry, index, inner) {
    var doc = global.document;
    var li = doc.createElement('li');
    var button = doc.createElement('button');
    button.type = 'button';
    button.className = 'bq5-profile__match' + (inner ? ' painel-interno' : '');
    button.setAttribute('data-action', 'profile-match-open');
    button.setAttribute('data-value', String(index));

    var meta = doc.createElement('span');
    meta.className = 'bq5-profile__match-meta';
    var modeName = doc.createElement('b');
    modeName.textContent = modeLabel(entry.mode);
    var when = formatDate(entry.playedAt);
    meta.appendChild(modeName);
    if (when) meta.appendChild(doc.createTextNode(' · ' + when));

    var outcome = entry.outcome === 'win' || entry.outcome === 'loss' || entry.outcome === 'draw'
      ? entry.outcome : null;
    var rightSlot;
    if (outcome) {
      // Desfecho oficial (multiplayer): selo colorido + pontuação discreta.
      rightSlot = doc.createElement('span');
      rightSlot.className = 'bq5-profile__match-side';
      var badge = doc.createElement('span');
      badge.className = 'bq5-profile__badge bq5-num';
      badge.setAttribute('data-outcome', outcome);
      badge.textContent = outcome === 'win' ? 'Vitória' : (outcome === 'loss' ? 'Derrota' : 'Empate');
      var pts = doc.createElement('span');
      pts.className = 'bq5-profile__match-score bq5-num';
      pts.textContent = (Number(entry.score) || 0).toLocaleString('pt-BR') + ' pts';
      rightSlot.appendChild(badge);
      rightSlot.appendChild(pts);
    } else if (isCampaignMode(entry.mode)) {
      // Campanha: número de acertos/total de questões (alpha #10).
      rightSlot = doc.createElement('span');
      rightSlot.className = 'bq5-profile__match-score bq5-num';
      rightSlot.textContent = (Number(entry.right) || 0) + '/' + (Number(entry.total) || 0);
    } else {
      // Solo: apenas a pontuação, como antes.
      rightSlot = doc.createElement('span');
      rightSlot.className = 'bq5-profile__match-score bq5-num';
      rightSlot.textContent = (Number(entry.score) || 0).toLocaleString('pt-BR') + ' pts';
    }

    var pct = Math.max(0, Math.min(100, Number(entry.pct) || 0));
    var meter = doc.createElement('span');
    meter.className = 'bq5-profile__meter';
    meter.setAttribute('role', 'img');
    meter.setAttribute('aria-label', 'Aproveitamento de ' + pct + '%');
    var fill = doc.createElement('span');
    fill.className = 'bq5-profile__meter-fill';
    if (meter.style && typeof meter.style.setProperty === 'function') {
      meter.style.setProperty('--p', String(pct / 100));
    }
    meter.appendChild(fill);

    button.appendChild(meta);
    button.appendChild(rightSlot);
    button.appendChild(meter);
    li.appendChild(button);
    return li;
  }

  function fillHistoryList(listId, emptyId, items, inner) {
    var list = el(listId);
    var empty = el(emptyId);
    if (!list || typeof list.removeChild !== 'function') return;
    while (list.firstChild) list.removeChild(list.firstChild);
    if (empty) empty.hidden = items.length > 0;
    for (var i = 0; i < items.length; i++) {
      list.appendChild(buildMatchItem(items[i] || {}, i, inner));
    }
  }

  // Últimas partidas: até 8 resumos do histórico oficial, com barra de
  // aproveitamento (mesma convenção --p do resto da interface).
  function renderHistory(history) {
    fillHistoryList('#profile-history-list', '#profile-history-empty', history.slice(0, 8), true);
    var more = el('#profile-history-more');
    if (more) more.hidden = history.length === 0;
  }

  // Alpha #10: tela completa do histórico (até 60 partidas).
  function renderFullHistory(history) {
    fillHistoryList('#profile-full-history-list', '#profile-full-empty', history);
  }

  // ---- estatísticas por tema (alpha #10) -------------------------------
  // Agregação de apresentação sobre o `performance` já gravado no histórico:
  // nenhum cálculo novo de regra, só soma right/total por eixo e uma votação
  // da dificuldade das partidas em que cada eixo apareceu.
  function themeAggregates(history) {
    var cfg = configApi();
    var tierLabels = cfg.tierLabels || {};
    var axes = Object.create(null);
    function axisFor(key) {
      if (!axes[key]) axes[key] = { total: 0, right: 0, diffs: Object.create(null) };
      return axes[key];
    }
    for (var i = 0; i < history.length; i++) {
      var entry = history[i];
      if (!entry || typeof entry !== 'object' || entry.mode === 'daily') continue; // Alpha 21: diário fora das estatísticas de eixo
      var diffLabel = tierLabels[entry.diff] != null ? String(tierLabels[entry.diff]) : null;
      var perf = Array.isArray(entry.performance) ? entry.performance : null;
      if (perf && perf.length) {
        for (var j = 0; j < perf.length; j++) {
          var p = perf[j];
          if (!p || !p.axis) continue;
          var box = axisFor(String(p.axis));
          box.total += Number(p.total) || 0;
          box.right += Number(p.right) || 0;
          if (diffLabel) box.diffs[diffLabel] = (box.diffs[diffLabel] || 0) + (Number(p.total) || 0);
        }
      } else if (entry.theme && entry.theme !== 'all') {
        // Entradas antigas sem desempenho por eixo: atribui à partida inteira.
        var single = axisFor(String(entry.theme));
        single.total += Number(entry.total) || 0;
        single.right += Number(entry.right) || 0;
        if (diffLabel) single.diffs[diffLabel] = (single.diffs[diffLabel] || 0) + (Number(entry.total) || 0);
      }
    }
    return axes;
  }

  function dominantDiff(box) {
    var best = null, bestCount = 0;
    for (var label in box.diffs) {
      if (!Object.prototype.hasOwnProperty.call(box.diffs, label)) continue;
      if (box.diffs[label] > bestCount) { bestCount = box.diffs[label]; best = label; }
    }
    return best;
  }

  function themeLabelOf(key) {
    var labels = configApi().themeLabels || {};
    return labels[key] != null ? String(labels[key]) : String(key);
  }

  // Linha por tema (reaproveita o visual das partidas: nome + valor + barra).
  function buildThemeRow(key, box) {
    var doc = global.document;
    var pct = box.total > 0 ? Math.round((box.right / box.total) * 100) : 0;
    var li = doc.createElement('li');
    // Linha por tema na tela de Perfil: mesma moldura pixel art das partidas.
    li.className = 'bq5-profile__match painel-interno';

    var meta = doc.createElement('span');
    meta.className = 'bq5-profile__match-meta';
    var name = doc.createElement('b');
    name.textContent = themeLabelOf(key);
    meta.appendChild(name);

    var score = doc.createElement('span');
    score.className = 'bq5-profile__match-score bq5-num';
    score.textContent = box.right + '/' + box.total + ' · ' + pct + '%';

    var meter = doc.createElement('span');
    meter.className = 'bq5-profile__meter';
    meter.setAttribute('role', 'img');
    meter.setAttribute('aria-label', themeLabelOf(key) + ': ' + pct + '% de acerto');
    var fill = doc.createElement('span');
    fill.className = 'bq5-profile__meter-fill';
    if (meter.style && typeof meter.style.setProperty === 'function') {
      meter.style.setProperty('--p', String(pct / 100));
    }
    meter.appendChild(fill);

    li.appendChild(meta);
    li.appendChild(score);
    li.appendChild(meter);
    return li;
  }

  // Alpha 12: estatísticas de carreira persistentes (agregado em results.js:
  // modo mais jogado e taxa de vitórias no multiplayer).
  var CAREER_MODE_LABELS = { solo: 'Solo', campaign: 'Campanha', '1x1': 'Multiplayer 1x1' };

  function renderCareerStats() {
    try {
      var res = BQ5.results;
      if (!res || typeof res.getCareer !== 'function') return;
      var career = res.getCareer() || {};
      var modes = career.modes && typeof career.modes === 'object' ? career.modes : {};
      var topKey = null, topCount = 0;
      Object.keys(modes).forEach(function (key) {
        if ((Number(modes[key]) || 0) > topCount) { topCount = Number(modes[key]) || 0; topKey = key; }
      });
      setText('#profile-stat-top-mode', topKey ? (CAREER_MODE_LABELS[topKey] || topKey) : '—');
      setText('#profile-stat-top-mode-note', topKey
        ? topCount + (topCount === 1 ? ' partida' : ' partidas')
        : 'Jogue uma partida para começar');
      var mp = career.multiplayer && typeof career.multiplayer === 'object' ? career.multiplayer : {};
      var played = Number(mp.played) || 0;
      if (played > 0) {
        var wins = Number(mp.wins) || 0;
        setText('#profile-stat-mp-wins', Math.round((wins / played) * 100) + '%');
        setText('#profile-stat-mp-note', wins + (wins === 1 ? ' vitória' : ' vitórias') + ' em ' + played + (played === 1 ? ' duelo' : ' duelos'));
      } else {
        setText('#profile-stat-mp-wins', '—');
        setText('#profile-stat-mp-note', 'Sem duelos registrados ainda');
      }
    } catch (error) { /* perfil segue funcionando sem as estatísticas */ }
  }

  // Cartão "Estatísticas por tema": onde mais erra, onde mais acerta (bruto,
  // % e dificuldade predominante) e o detalhe de cada eixo.
  function renderThemeStats(history) {
    // Alpha 21: fonte primária é o acumulador infinito (results.getAxisStats);
    // o histórico de 60 partidas só serve de fallback/migração.
    var axes = null;
    try {
      if (BQ5.results && typeof BQ5.results.getAxisStats === 'function') {
        var stored = BQ5.results.getAxisStats();
        if (stored && stored.axes && Object.keys(stored.axes).some(function (k) { return (Number(stored.axes[k].total) || 0) > 0; })) axes = stored.axes;
      }
    } catch (error) { /* cai no fallback abaixo */ }
    if (!axes) axes = themeAggregates(history);
    var keys = Object.keys(axes).filter(function (key) { return axes[key].total > 0; });
    var empty = el('#profile-theme-empty');
    var list = el('#profile-theme-list');
    if (!keys.length) {
      setText('#profile-stat-worst-theme', '—');
      setText('#profile-stat-worst-note', '');
      setText('#profile-stat-best-theme', '—');
      setText('#profile-stat-best-note', '');
      if (list && typeof list.removeChild === 'function') {
        while (list.firstChild) list.removeChild(list.firstChild);
      }
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;

    // Alpha 21: melhor/pior por APROVEITAMENTO (%), só com >=5 questões no eixo;
    // se houver 2+ elegíveis, o mesmo eixo nunca é os dois (empate resolve pelo
    // segundo colocado). Com 0 ou 1 elegível, mostra '—' no outro cartão.
    var eligible = keys.filter(function (key) { return axes[key].total >= 5; });
    function pctOf(key) { return axes[key].total ? (axes[key].right / axes[key].total) : 0; }
    var ranked = eligible.slice().sort(function (a, b) {
      if (pctOf(b) !== pctOf(a)) return pctOf(b) - pctOf(a);
      return themeLabelOf(a).localeCompare(themeLabelOf(b), 'pt-BR');
    });
    var best = ranked.length ? ranked[0] : null;
    var worst = ranked.length > 1 ? ranked[ranked.length - 1] : null;
    if (!best || !worst) {
      setText('#profile-stat-worst-theme', worst ? themeLabelOf(worst) : '—');
      setText('#profile-stat-best-theme', best ? themeLabelOf(best) : '—');
      setText('#profile-stat-worst-note', '');
      setText('#profile-stat-best-note', '');
    }
    var worstBox = worst ? axes[worst] : null, bestBox = best ? axes[best] : null;
    if (worstBox && bestBox) {
      var worstWrong = Math.max(0, worstBox.total - worstBox.right);
      setText('#profile-stat-worst-theme', themeLabelOf(worst));
      setText('#profile-stat-worst-note', worstWrong > 0
        ? worstWrong + (worstWrong === 1 ? ' erro' : ' erros') + ' em ' + worstBox.total + ' questões'
        : 'Nenhum erro registrado até agora');
      var bestPct = bestBox.total > 0 ? Math.round((bestBox.right / bestBox.total) * 100) : 0;
      setText('#profile-stat-best-theme', themeLabelOf(best));
      var bestDiff = dominantDiff(bestBox);
      setText('#profile-stat-best-note', bestBox.right + ' acertos · ' + bestPct + '%'
        + (bestDiff ? ' · dificuldade predominante: ' + bestDiff : ''));
    }

    if (list && typeof list.removeChild === 'function') {
      while (list.firstChild) list.removeChild(list.firstChild);
      var sorted = keys.slice().sort(function (a, b) {
        return themeLabelOf(a).localeCompare(themeLabelOf(b), 'pt-BR');
      });
      for (var j = 0; j < sorted.length; j++) {
        list.appendChild(buildThemeRow(sorted[j], axes[sorted[j]]));
      }
    }
  }

  // ---- detalhes de uma partida específica (alpha #10) -------------------
  function formatDateTime(iso) {
    var date = new Date(String(iso || ''));
    if (isNaN(date.getTime())) return '';
    try {
      return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' })
        + ' ' + date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    } catch (error) { return ''; }
  }

  function renderMatchDetail(entry) {
    var cfg = configApi();
    var outcome = entry.outcome === 'win' || entry.outcome === 'loss' || entry.outcome === 'draw'
      ? entry.outcome : null;
    setText('#profile-md-title', outcome === 'win' ? 'Vitória' : (outcome === 'loss' ? 'Você perdeu' : (outcome === 'draw' ? 'Empate' : 'Resultado da partida')));

    var parts = [modeLabel(entry.mode)];
    var when = formatDateTime(entry.playedAt);
    if (when) parts.push(when);
    if (entry.theme && entry.theme !== 'all') {
      parts.push((cfg.themeLabels || {})[entry.theme] != null ? String(cfg.themeLabels[entry.theme]) : String(entry.theme));
    }
    if (entry.diff && (cfg.tierLabels || {})[entry.diff] != null) parts.push(String(cfg.tierLabels[entry.diff]));
    if (entry.region && (cfg.regionLabels || {})[entry.region] != null) parts.push(String(cfg.regionLabels[entry.region]));
    setText('#profile-md-context', parts.join(' · '));

    var right = Number(entry.right) || 0;
    var total = Number(entry.total) || 0;
    setText('#profile-md-score', (Number(entry.score) || 0).toLocaleString('pt-BR'));
    setText('#profile-md-right', String(right));
    setText('#profile-md-wrong', String(Math.max(0, Number(entry.wrong) || (total - right))));
    var pct = Math.max(0, Math.min(100, Number(entry.pct) || 0));
    setText('#profile-md-pct', total > 0 ? pct + '%' : '—');

    var list = el('#profile-md-performance');
    if (list && typeof list.removeChild === 'function') {
      while (list.firstChild) list.removeChild(list.firstChild);
      var perf = Array.isArray(entry.performance) ? entry.performance : [];
      for (var i = 0; i < perf.length; i++) {
        var p = perf[i];
        if (!p || !p.axis) continue;
        list.appendChild(buildThemeRow(String(p.axis), {
          total: Number(p.total) || 0,
          right: Number(p.right) || 0
        }));
      }
    }
    var mdEmpty = el('#profile-md-empty');
    if (mdEmpty) mdEmpty.hidden = !!(list && list.children && list.children.length > 0);
  }

  function openMatch(index) {
    var entry = lastHistory[index];
    if (!entry) return;
    renderMatchDetail(entry);
    var api = ui();
    if (api && typeof api.showScreen === 'function') api.showScreen('match-detail');
  }

  function backToProfile() {
    var api = ui();
    if (!api) return;
    if (typeof api.back === 'function' && api.back()) return;
    if (typeof api.showScreen === 'function') api.showScreen('profile', { history: false, clearHistory: true });
  }

  function render() {
    var profile = currentProfile();
    var input = el('#profile-name-input');
    if (input && typeof input.value === 'string') {
      // value só é escrito; nunca innerHTML em lugar nenhum do módulo.
      try { input.value = profile.name || ''; } catch (error) { /* stub sem value */ }
    }
    setText('#profile-hero-name', profile.name || 'Jogador');

    var history = [];
    var results = resultsApi();
    if (results) {
      try { history = results.getHistory(60) || []; } catch (error) { history = []; }
    }
    var progress = renderStats(history);
    setText('#profile-hero-rank', rankFor(progress.done, progress.total));
    lastHistory = history;
    renderHistory(history);
    renderThemeStats(history);
    renderCareerStats();

    renderPicker('#profile-avatar-list', 'characters', profile.characterId, 'profile-pick-character');
    renderPicker('#profile-mascot-list', 'mascots', profile.mascotId, 'profile-pick-mascot');
    setPopup(popupOpen);
    setImportAreaVisible(importOpen);
  }

  // Alpha #10: pop-ups do perfil. O restante da tela esmaece (classe
  // bq5-profile--popup-open) enquanto um painel está aberto.
  function setPopup(name) {
    popupOpen = name || null;
    var root = el('#profile-popup');
    if (root) root.hidden = !popupOpen;
    var loadoutPanel = el('#profile-popup-loadout');
    if (loadoutPanel) loadoutPanel.hidden = popupOpen !== 'loadout';
    var namePanel = el('#profile-popup-name');
    if (namePanel) namePanel.hidden = popupOpen !== 'name';
    var screen = el('#screen-profile');
    if (screen && screen.classList && typeof screen.classList.add === 'function') {
      if (popupOpen) screen.classList.add('bq5-profile--popup-open');
      else screen.classList.remove('bq5-profile--popup-open');
    }
    var pin = el('[data-action="profile-edit-name"]');
    if (pin) pin.setAttribute('aria-expanded', popupOpen === 'name' ? 'true' : 'false');
    if (popupOpen === 'name') {
      var input = el('#profile-name-input');
      if (input && typeof input.focus === 'function') {
        try { input.focus(); } catch (error) { /* stub */ }
      }
    }
  }

  function toggleNamePopup() {
    setPopup(popupOpen === 'name' ? null : 'name');
  }

  function openFullHistory() {
    renderFullHistory(lastHistory);
    var api = ui();
    if (api && typeof api.showScreen === 'function') api.showScreen('profile-history');
  }

  function setImportAreaVisible(visible) {
    var area = el('#profile-import-area');
    if (!area) return;
    area.hidden = !visible;
    var toggle = el('[data-action="profile-import-toggle"]');
    if (toggle) toggle.setAttribute('aria-expanded', visible ? 'true' : 'false');
  }

  function saveName() {
    var api = profileApi();
    var input = el('#profile-name-input');
    if (!api || typeof api.setName !== 'function') { setStatus(messageFor('NO_ART'), 'error'); return; }
    var value = input && typeof input.value === 'string' ? input.value : '';
    var result = api.setName(value);
    if (result && result.ok) {
      setPopup(null);
      setStatus('Apelido salvo.', 'success');
      toast('Apelido atualizado.', 'success');
      render();
    } else {
      setStatus(messageFor(result && result.code), 'error');
    }
  }

  function pick(kind, value) {
    var art = artApi();
    if (!art || typeof art.setSelection !== 'function' || !value) return;
    var patch = {};
    patch[kind === 'character' ? 'characterId' : 'mascotId'] = value;
    var result = art.setSelection(patch);
    if (result && result.ok) {
      setStatus(kind === 'character' ? 'Avatar atualizado.' : 'Mascote atualizado.', 'success');
      render();
      applyArt();
    } else {
      setStatus(messageFor(result && result.code), 'error');
    }
  }

  function exportProfile() {
    var api = profileApi();
    if (!api || typeof api.exportProfile !== 'function') return;
    var text = '';
    try { text = api.exportProfile(); } catch (error) { text = ''; }
    if (!text) { setStatus('Não foi possível gerar o texto do perfil.', 'error'); return; }
    var nav = global.navigator;
    if (nav && nav.clipboard && typeof nav.clipboard.writeText === 'function') {
      try {
        var promise = nav.clipboard.writeText(text);
        if (promise && typeof promise.then === 'function') {
          promise.then(function () {
            setStatus('Perfil copiado para a área de transferência.', 'success');
          }, function () { showExportFallback(text); });
          return;
        }
        setStatus('Perfil copiado para a área de transferência.', 'success');
        return;
      } catch (error) { /* cai no fallback abaixo */ }
    }
    showExportFallback(text);
  }

  // Fallback sem Clipboard API: modal com o texto selecionável.
  function showExportFallback(text) {
    var api = ui();
    if (api && typeof api.openModal === 'function') {
      api.openModal({
        title: 'Exportar perfil',
        message: text,
        confirmLabel: 'Fechar',
        showCancel: false
      });
      setStatus('Copie o texto exibido e guarde-o com segurança.', 'info');
      return;
    }
    setStatus(text, 'info');
  }

  function toggleImport() {
    importOpen = !importOpen;
    setImportAreaVisible(importOpen);
    var area = el('#profile-import-text');
    if (importOpen && area && typeof area.focus === 'function') {
      try { area.focus(); } catch (error) { /* stub */ }
    }
  }

  function confirmImport() {
    var api = profileApi();
    var box = el('#profile-import-text');
    if (!api || typeof api.importProfile !== 'function') return;
    var text = box && typeof box.value === 'string' ? box.value : '';
    var result;
    try { result = api.importProfile(text); } catch (error) { result = null; }
    if (result && result.ok) {
      importOpen = false;
      setStatus('Perfil importado.', 'success');
      toast('Perfil importado.', 'success');
      render();
      applyArt();
    } else {
      setStatus(messageFor(result && result.code), 'error');
    }
  }

  function cancelImport() {
    importOpen = false;
    var box = el('#profile-import-text');
    if (box && typeof box.value === 'string') { try { box.value = ''; } catch (error) { /* stub */ } }
    setImportAreaVisible(false);
    setStatus('', 'info');
  }

  function bindActions() {
    var api = ui();
    if (!api || typeof api.onAction !== 'function') return;
    api.onAction('profile-back', function () {
      if (typeof api.back === 'function') api.back();
      else api.showScreen('menu', { history: false, clearHistory: true });
    });
    api.onAction('profile-edit-name', toggleNamePopup);
    api.onAction('profile-save-name', saveName);
    // Alpha #10: pop-up de personagem/mascote e navegação do histórico.
    api.onAction('profile-loadout-open', function () { setPopup('loadout'); });
    api.onAction('profile-popup-close', function () { setPopup(null); });
    api.onAction('profile-history-open', openFullHistory);
    api.onAction('profile-history-back', backToProfile);
    api.onAction('profile-match-open', function (detail) {
      openMatch(parseInt(detail && detail.value, 10));
    });
    api.onAction('profile-match-back', backToProfile);
    // Placeholder oficial do Módulo 19: sem dados, sem tela, sem promessas.
    api.onAction('profile-achievements', function () {
      toast('Em breve — conquistas e marcos chegam no Módulo 19.', 'info');
    });
    api.onAction('profile-pick-character', function (detail) { pick('character', detail && detail.value); });
    api.onAction('profile-pick-mascot', function (detail) { pick('mascot', detail && detail.value); });
    api.onAction('profile-export', exportProfile);
    api.onAction('profile-import-toggle', toggleImport);
    api.onAction('profile-import-confirm', confirmImport);
    api.onAction('profile-import-cancel', cancelImport);
    api.on('screen:change', function (detail) {
      if (!detail || detail.to !== 'profile') return;
      setPopup(null);
      render();
      applyArt();
    });
  }

  function init() {
    if (initialized) return { ok: true, alreadyInitialized: true };
    var api = ui();
    if (!api || typeof api.init !== 'function') return { ok: false, code: 'NO_UI' };
    var ready = api.init();
    if (!ready || !ready.ok) return ready;
    bindActions();
    initialized = true;
    render();
    return { ok: true };
  }

  function show() {
    var ready = init();
    if (!ready || !ready.ok) return ready;
    render();
    applyArt();
    var api = ui();
    return api.showScreen('profile');
  }

  var ProfileScreen = {
    init: init,
    render: render,
    show: show
  };

  BQ5.screens = BQ5.screens || {};
  BQ5.screens.profile = ProfileScreen;

  // Mesma convenção do menu (M8): registra eventos ao carregar; o
  // bootstrap decide quando exibir a tela.
  if (global.document) init();
})(globalThis);
