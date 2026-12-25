/* ============================================================
 * Cinco Brasis — Alpha #22: pop-up de primeira entrada
 * Responsabilidade: na PRIMEIRA execução do jogo (sem perfil salvo),
 * abrir automaticamente um pop-up bloqueante pedindo apelido + escolha
 * obrigatória de personagem. Só sai confirmando; depois disso a troca
 * fica em Perfil → Personalização.
 * Não contém regras de jogo nem persistência própria: apelido via
 * BQ5.profile e arte via BQ5.art (mesma fonte do picker do perfil).
 * Carregar depois de ui.js, art.js e profile.js; antes de main.js,
 * que chama open() no gancho onLoaded quando BQ5.profile.hasSetup()
 * devolve false.
 * ============================================================ */
(function (global) {
  'use strict';

  var BQ5 = global.BQ5 = global.BQ5 || {};
  BQ5.screens = BQ5.screens || {};

  var initialized = false;
  var openState = false;      // pop-up visível?
  var selectedId = null;      // personagem escolhido (null até clicar)
  var lastFocused = null;     // elemento focado antes de abrir (devolução do foco)

  function ui() { return BQ5.ui || null; }
  function profileApi() { return BQ5.profile || null; }
  function artApi() { return BQ5.art || null; }

  function el(id) {
    return global.document && typeof global.document.getElementById === 'function'
      ? global.document.getElementById(id)
      : null;
  }

  function overlay() { return el('welcome-overlay'); }

  function setStatus(text) {
    var node = el('welcome-status');
    if (node) node.textContent = String(text || '');
  }

  // Mosaicos de personagem com miniatura da arte (mesmo padrão do picker do
  // perfil). Nenhum ID é inventado aqui: tudo vem do catálogo oficial.
  function renderTiles() {
    var box = el('welcome-tiles');
    if (!box || typeof box.removeChild !== 'function') return;
    var art = artApi();
    while (box.firstChild) box.removeChild(box.firstChild);
    var items = [];
    try { items = (art && typeof art.list === 'function' ? art.list('characters') : []) || []; }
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
      button.setAttribute('role', 'radio');
      button.setAttribute('data-action', 'welcome-pick-character');
      button.setAttribute('data-value', item.id);
      button.setAttribute('aria-checked', item.id === selectedId ? 'true' : 'false');
      var thumb = global.document.createElement('span');
      thumb.className = 'bq5-profile__tile-art';
      if (art && typeof art.render === 'function') {
        try { art.render(thumb, 'characters', item.id); } catch (error) { /* arte é opcional */ }
      }
      var label = global.document.createElement('span');
      label.className = 'bq5-profile__tile-name';
      label.textContent = item.name || item.id;
      button.appendChild(thumb);
      button.appendChild(label);
      box.appendChild(button);
    }
  }

  function syncConfirm() {
    var btn = el('welcome-confirm');
    if (!btn) return;
    // Só habilita com personagem escolhido (escolha obrigatória, P4).
    if (selectedId) btn.removeAttribute('disabled');
    else btn.setAttribute('disabled', 'disabled');
  }

  function pick(value) {
    selectedId = typeof value === 'string' && value ? value : null;
    var tiles = el('welcome-tiles');
    if (tiles && tiles.querySelectorAll) {
      var buttons = tiles.querySelectorAll('[data-action="welcome-pick-character"]');
      for (var i = 0; i < buttons.length; i++) {
        buttons[i].setAttribute('aria-checked', buttons[i].getAttribute('data-value') === selectedId ? 'true' : 'false');
      }
    }
    syncConfirm();
    setStatus('');
  }

  function open() {
    var box = overlay();
    if (!box || typeof box.setAttribute !== 'function') return { ok: false, code: 'NO_OVERLAY' };
    if (openState) return { ok: true, alreadyOpen: true };
    // Estado inicial: sem perfil salvo nada está escolhido; com perfil salvo
    // (ex.: importação anterior) o personagem atual vem pré-selecionado.
    var prof = profileApi();
    selectedId = null;
    if (prof && typeof prof.hasSetup === 'function' && prof.hasSetup()) {
      var art = artApi();
      var sel = art && typeof art.selection === 'function' ? art.selection() : null;
      if (sel && typeof sel.characterId === 'string') selectedId = sel.characterId;
    }
    var input = el('welcome-name-input');
    if (input && typeof prof !== 'undefined' && prof && typeof prof.get === 'function') {
      try { input.value = prof.get().name || ''; } catch (error) { /* stub */ }
    }
    renderTiles();
    syncConfirm();
    setStatus('');
    box.removeAttribute('hidden');
    openState = true;
    lastFocused = global.document && global.document.activeElement ? global.document.activeElement : null;
    if (input && typeof input.focus === 'function') {
      try { input.focus(); } catch (error) { /* stub */ }
    }
    return { ok: true };
  }

  function close() {
    var box = overlay();
    if (!box || !openState) return { ok: false, code: 'NOT_OPEN' };
    box.setAttribute('hidden', 'hidden');
    openState = false;
    if (lastFocused && typeof lastFocused.focus === 'function') {
      try { lastFocused.focus(); } catch (error) { /* stub */ }
    }
    lastFocused = null;
    return { ok: true };
  }

  function confirmSelection() {
    var prof = profileApi();
    if (!prof || typeof prof.setName !== 'function' || typeof prof.setAvatar !== 'function') {
      setStatus('Identidade indisponível neste momento.');
      return { ok: false, code: 'NO_PROFILE' };
    }
    if (!selectedId) { setStatus('Escolha um personagem para continuar.'); return { ok: false, code: 'NO_CHARACTER' }; }
    var input = el('welcome-name-input');
    var text = input && typeof input.value === 'string' ? input.value : '';
    var nameResult = prof.setName(text);
    if (!nameResult || !nameResult.ok) {
      setStatus(nameResult && nameResult.code === 'EMPTY_NAME'
        ? 'Escreva um apelido antes de confirmar.'
        : 'O apelido pode ter no máximo 16 caracteres e não pode conter sinais de HTML.');
      return { ok: false, code: (nameResult && nameResult.code) || 'BAD_NAME' };
    }
    var artResult = prof.setAvatar(selectedId);
    if (!artResult || !artResult.ok) {
      setStatus('As artes recusaram a seleção.');
      return { ok: false, code: 'ART_REJECTED' };
    }
    close();
    // Alpha #23.4: o menu principal fica visível atrás do pop-up; sem re-render
    // o apelido novo só apareceria na próxima troca de tela (bug visual).
    var menu = BQ5.screens && BQ5.screens.menu;
    if (menu && typeof menu.refresh === 'function') {
      try { menu.refresh(); } catch (error) { /* refresh é melhor esforço */ }
    }
    var api = ui();
    if (api && typeof api.toast === 'function') api.toast('Boas-vindas, ' + nameResult.name + '!', 'info');
    return { ok: true, profile: prof.get() };
  }

  // Ações registradas uma única vez (guardado por initialized).
  function bindActions() {
    var api = ui();
    if (!api || typeof api.onAction !== 'function') return;
    api.onAction('welcome-pick-character', function (detail) {
      pick(detail && detail.value);
    });
    api.onAction('welcome-confirm', confirmSelection);
  }

  BQ5.screens.welcome = {
    open: open,
    close: close,
    isOpen: function () { return openState; },
    init: function () {
      if (initialized) return;
      initialized = true;
      bindActions();
    }
  };

  // Auto-inicialização defensiva: se a UI já existir, liga as ações agora;
  // main.js também chama init() no gancho antes do primeiro open().
  if (BQ5.ui && typeof BQ5.ui.onAction === 'function') {
    try { BQ5.screens.welcome.init(); } catch (error) { /* bootstrap cuida */ }
  }
})(typeof window !== 'undefined' ? window : globalThis);
