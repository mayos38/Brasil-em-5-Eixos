/* ============================================================
 * Cinco Brasis — Módulo 16: Arte
 * Responsabilidade: catálogo, seleção visual, renderização de artes,
 * temas visuais e preferências locais.
 *
 * NÃO contém regras de jogo, pontuação, questões, cronômetro ou fluxo de telas.
 * Depende apenas do catálogo; usa BQ5.storage quando disponível.
 * Carregar depois de storage.js e de art-catalog.js.
 * ============================================================ */
(function (global) {
  'use strict';

  var BQ5 = global.BQ5 = global.BQ5 || {};
  var CATALOG = global.BQ5_ART_CATALOG || {};
  var STORAGE_KEY = 'bq5_art_selection_v1';
  var FALLBACK = 'assets/art/fallback.svg';
  var GROUPS = {
    character: 'characters', characters: 'characters',
    mascot: 'mascots', mascots: 'mascots',
    background: 'backgrounds', backgrounds: 'backgrounds',
    logo: 'logos', logos: 'logos',
    icon: 'icons', icons: 'icons',
    illustration: 'illustrations', illustrations: 'illustrations'
  };
  var SELECTION_KEYS = {
    characters: 'characterId', mascots: 'mascotId', backgrounds: 'backgroundId',
    logos: 'logoId', icons: 'iconId', illustrations: 'illustrationId'
  };
  var DEFAULT_SELECTION = {
    characterId: 'explorador', mascotId: 'capivara-cartografica',
    backgroundId: 'noite-cartografica', logoId: 'marca-base',
    iconId: 'cultura', illustrationId: 'mapa-brasil-esquematico',
    themeId: 'noite-cartografica'
  };
  var current = null;
  var initialized = false;
  // Base de resolução dos caminhos do catálogo (relativos a brasil-quiz/).
  // Páginas servidas fora da raiz do jogo (ex.: dev/) passam basePath no init().
  var basePath = '';
  var listeners = [];

  function own(object, key) { return Object.prototype.hasOwnProperty.call(object || {}, key); }
  function copy(object) {
    var result = {};
    Object.keys(object || {}).forEach(function (key) { result[key] = object[key]; });
    return result;
  }
  function groupName(type) { return GROUPS[String(type || '').toLowerCase()] || null; }
  function entries(type) {
    var group = groupName(type);
    return group && Array.isArray(CATALOG[group]) ? CATALOG[group] : [];
  }
  function find(type, id) {
    var list = entries(type);
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i];
    return null;
  }
  function validId(value) { return typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(value); }
  function validLocalPath(value) {
    return typeof value === 'string' && value.indexOf('assets/art/') === 0 &&
      value.indexOf('..') === -1 && value.indexOf('\\') === -1 &&
      value.indexOf(':') === -1 && value.indexOf('?') === -1 && value.indexOf('#') === -1;
  }
  function assetPath(item, mood) {
    if (!item) return FALLBACK;
    var source = item.src;
    if (mood && item.moods && typeof item.moods === 'object' && item.moods[mood]) {
      var state = item.moods[mood];
      source = typeof state === 'string' ? state : (state && (state.src || state.image)) || source;
    }
    if (!validLocalPath(source)) source = FALLBACK;
    var revision = Number(CATALOG.revision) || Number(CATALOG.version) || 1;
    return source + '?v=' + encodeURIComponent(String(revision));
  }
  function storage() { return BQ5.storage || null; }
  function themeExists(id) {
    var themes = Array.isArray(CATALOG.themes) ? CATALOG.themes : [];
    for (var i = 0; i < themes.length; i++) if (themes[i] && themes[i].id === id) return true;
    return false;
  }
  function defaults() {
    var result = copy(DEFAULT_SELECTION);
    Object.keys(result).forEach(function (key) {
      if (CATALOG.defaults && typeof CATALOG.defaults[key] === 'string') result[key] = CATALOG.defaults[key];
    });
    return result;
  }
  function validSelection(input) {
    var result = defaults();
    var source = input && typeof input === 'object' ? input : {};
    Object.keys(SELECTION_KEYS).forEach(function (group) {
      var key = SELECTION_KEYS[group];
      var wanted = source[key];
      if (typeof wanted === 'string' && find(group, wanted)) result[key] = wanted;
      else if (!find(group, result[key]) && entries(group).length) result[key] = entries(group)[0].id;
    });
    if (typeof source.themeId === 'string' && themeExists(source.themeId)) result.themeId = source.themeId;
    if (!themeExists(result.themeId)) result.themeId = (CATALOG.themes && CATALOG.themes[0] && CATALOG.themes[0].id) || '';
    return result;
  }
  function save() {
    var store = storage();
    if (!store || typeof store.setJSON !== 'function') return false;
    try { store.setJSON(STORAGE_KEY, copy(current || defaults())); return true; }
    catch (error) { return false; }
  }
  function emitChange(reason) {
    var detail = { selection: copy(current || defaults()), reason: reason || 'update' };
    listeners.slice().forEach(function (listener) {
      try { listener(detail); } catch (error) {
        if (global.console && global.console.error) global.console.error('[BQ5.art] listener error', error);
      }
    });
    if (BQ5.ui && typeof BQ5.ui.emit === 'function') BQ5.ui.emit('art:change', detail);
    apply(global.document);
    return detail;
  }
  function resolveTarget(target) {
    if (!target) return null;
    if (typeof target === 'string') return global.document ? global.document.querySelector(target) : null;
    return target;
  }
  function clear(node) { while (node && node.firstChild) node.removeChild(node.firstChild); }

  // ---------- Alpha #22: folhas de sprites animadas (idle/dano) ----------
  // O catálogo pode declarar `animations` por item: { src, fw, fh, frames[], fps, once }.
  // Cada quadro é uma célula fw×fh em ordem row-major; o elemento mostra UM quadro
  // preenchendo a caixa e um timer avança o background-position. O zoom/centralização
  // reusa as variáveis --bq5-sprite-* (mesma matemática das imagens estáticas).
  function reducedMotion() {
    try {
      if (BQ5.ui && typeof BQ5.ui.isReducedMotion === 'function' && BQ5.ui.isReducedMotion()) return true;
      return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (error) { return false; }
  }
  function sheetAnim(item, mood) {
    var anims = item && item.animations && typeof item.animations === 'object' ? item.animations : null;
    if (!anims) return null;
    var a = anims[mood || 'idle'];
    if (!a || !validLocalPath(a.src) || !(Number(a.fw) > 0) || !(Number(a.fh) > 0) || !Array.isArray(a.frames) || !a.frames.length) return null;
    var frames = a.frames.filter(function (i) { return isFiniteInt(i) && i >= 0; });
    if (!frames.length) return null;
    return { src: a.src, fw: Number(a.fw), fh: Number(a.fh), frames: frames, fps: Number(a.fps) > 0 ? Number(a.fps) : 4, once: !!a.once };
  }
  function isFiniteInt(v) { return typeof v === 'number' && isFinite(v) && Math.floor(v) === v; }
  // Alpha 24.6: sprite de tela oculta não mantém timer; fica estacionado até voltar.
  var parked = [];
  var boundsCache = {}; // área útil medida uma única vez por folha
  function park(span) {
    var state = span._bq5anim;
    global.clearInterval(state.timer); state.timer = null;
    parked.push(span);
  }
  function resumeParked() {
    var list = parked; parked = [];
    list.forEach(function (span) {
      if (span.isConnected === false) return; // descartado: não volta
      if (!span.getClientRects().length) { parked.push(span); return; }
      span._bq5anim.start();
    });
  }
  function stopSheet(node) {
    if (!node || !node.querySelectorAll) return;
    var sheets = node.querySelectorAll('.bq5-art__sheet');
    for (var i = 0; i < sheets.length; i++) {
      var el = sheets[i];
      if (el._bq5anim && el._bq5anim.timer != null) { global.clearInterval(el._bq5anim.timer); el._bq5anim.timer = null; }
    }
  }
  function sheetUrl(anim) {
    var revision = Number(CATALOG.revision) || Number(CATALOG.version) || 1;
    return anim.src + '?v=' + encodeURIComponent(String(revision));
  }
  // Mede a área não transparente do quadro inicial (sub-região da folha).
  function measureFrame(img, fw, fh) {
    try {
      var c = global.document.createElement('canvas');
      c.width = fw; c.height = fh;
      var g = c.getContext('2d');
      g.drawImage(img, 0, 0, fw, fh, 0, 0, fw, fh);
      var d = g.getImageData(0, 0, fw, fh).data;
      var x0 = fw, y0 = fh, x1 = -1, y1 = -1;
      for (var y = 0; y < fh; y++) for (var x = 0; x < fw; x++) {
        if (d[(y * fw + x) * 4 + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
      return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    } catch (error) { return null; }
  }
  function renderSheet(node, item, anim, mood, opts) {
    var span = global.document.createElement('span');
    span.className = 'bq5-art__sheet bq5-art__image--pixel';
    span.setAttribute('role', 'img');
    span.setAttribute('aria-label', item.alt || item.name || 'Arte do jogo Cinco Brasis');
    var url = sheetUrl(anim);
    span.style.backgroundImage = 'url("' + ((opts && opts.basePath) || '') + url + '")';
    // estado da animação (preenchido quando a folha carrega)
    span._bq5anim = { timer: null, i: 0, frames: anim.frames, fps: anim.fps, once: anim.once, fw: anim.fw, fh: anim.fh };
    var probe = global.document.createElement('img');
    probe.decoding = 'async';
    probe.onload = function () {
      if (!span.parentNode) return; // nó já substituído
      var nw = probe.naturalWidth, nh = probe.naturalHeight;
      if (!nw || !nh) return;
      var cols = Math.max(1, Math.round(nw / anim.fw)), rows = Math.max(1, Math.round(nh / anim.fh));
      span.style.backgroundSize = (cols * 100) + '% ' + (rows * 100) + '%';
      var applyFrame = function (index) {
        var fx = (index % cols) * anim.fw, fy = Math.floor(index / cols) * anim.fh;
        span.style.backgroundPosition = (cols > 1 ? (fx / (nw - anim.fw)) * 100 : 0) + '% ' + (rows > 1 ? (fy / (nh - anim.fh)) * 100 : 0) + '%';
      };
      applyFrame(anim.frames[0]);
      var key = url + '|' + anim.fw + 'x' + anim.fh;
      var bounds = boundsCache[key] || (boundsCache[key] = measureFrame(probe, anim.fw, anim.fh));
      if (bounds) {
        var inFrame = node.closest && node.closest('.bq5-companion');
        setSprite(span, anim.fw, bounds, inFrame ? undefined : SPRITE_FILL_ROUND);
      }
      span.classList.add('bq5-art__sheet--ready');
      if (reducedMotion()) return; // movimento reduzido: quadro estático
      var state = span._bq5anim;
      var step = function () {
        // removido do documento (ex.: lista refeita): encerra — era o vazamento
        if (span.isConnected === false) { global.clearInterval(state.timer); state.timer = null; return; }
        if (span.getClientRects && !span.getClientRects().length) { park(span); return; }
        state.i += 1;
        if (state.i >= state.frames.length) {
          if (!anim.once) { state.i = 0; applyFrame(state.frames[0]); return; }
          // ciclo único (dano): termina na pose normal e para
          global.clearInterval(state.timer); state.timer = null;
          applyFrame(state.frames[0]);
          return;
        }
        applyFrame(state.frames[state.i]);
      };
      state.start = function () { if (state.timer == null) state.timer = global.setInterval(step, Math.round(1000 / anim.fps)); };
      state.start();
    };
    probe.onerror = function () { node.setAttribute('data-art-error', 'true'); };
    probe.src = (opts && opts.basePath || '') + url;
    clear(node);
    stopSheet(node);
    node.appendChild(span);
    return span;
  }
  // Alpha #22: animação de dano sofrido — liga o mood "dano" no slot e volta ao idle.
  function flash(target) {
    var node = resolveTarget(target);
    if (!node || !current) return { ok: false, code: 'NO_TARGET' };
    var artNode = node.matches && node.matches('.bq5-companion__art') ? node : (node.querySelector ? node.querySelector('.bq5-companion__art') : null);
    if (!artNode) return { ok: false, code: 'NO_ART_NODE' };
    var id = artNode.getAttribute('data-bq5-art-id') || selectedId('characters');
    if (!find('characters', id)) return { ok: false, code: 'UNKNOWN_CHARACTER' };
    var item = find('characters', id);
    if (!sheetAnim(item, 'dano')) return { ok: false, code: 'NO_ANIMATION' };
    var figure = artNode.closest ? artNode.closest('.bq5-companion') : null;
    if (figure) figure.setAttribute('data-mood', 'dano');
    render(artNode, 'characters', id, 'dano', { basePath: basePath });
    if (node._bq5FlashTimer != null) global.clearTimeout(node._bq5FlashTimer);
    node._bq5FlashTimer = global.setTimeout(function () {
      node._bq5FlashTimer = null;
      if (!artNode.parentNode) return;
      if (figure && figure.getAttribute('data-mood') === 'dano') figure.setAttribute('data-mood', 'idle');
      render(artNode, 'characters', id, 'idle', { basePath: basePath });
    }, 900);
    return { ok: true };
  }
  function render(target, type, id, mood, options) {
    var node = resolveTarget(target);
    if (!node || !global.document || typeof global.document.createElement !== 'function') return { ok: false, code: 'NO_TARGET' };
    var item = find(type, id);
    if (!item) return { ok: false, code: 'UNKNOWN_ASSET', type: type, id: id };
    var opts = options || {};
    // Alpha #22: mood com folha de sprites declarada no catálogo → animação.
    stopSheet(node);
    var anim = sheetAnim(item, mood || 'idle');
    if (anim && !opts.still) { /* Alpha 22.1: still=true desliga a animação */
      renderSheet(node, item, anim, mood || 'idle', opts);
      node.setAttribute('data-art-rendered', groupName(type) || 'unknown');
      node.removeAttribute('data-art-error');
      return { ok: true, item: copy(item), animated: true };
    }
    var img = global.document.createElement('img');
    var path = assetPath(item, mood || 'idle');
    img.className = 'bq5-art__image' + ((opts.fit || item.fit) === 'cover' ? ' bq5-art__image--cover' : '');
    img.alt = item.alt || item.name || 'Arte do jogo Cinco Brasis';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.draggable = false;
    img.onerror = function () {
      if (img.getAttribute('data-fallback') === 'used') {
        img.hidden = true;
        node.setAttribute('data-art-error', 'true');
        return;
      }
      img.setAttribute('data-fallback', 'used');
      img.src = (opts.basePath || '') + FALLBACK + '?v=' + (Number(CATALOG.revision) || 1);
    };
    img.src = (opts.basePath || '') + path;
    applySprite(img, item);
    clear(node);
    node.appendChild(img);
    node.setAttribute('data-art-rendered', groupName(type) || 'unknown');
    node.removeAttribute('data-art-error');
    node.setAttribute('aria-label', item.alt || item.name || 'Arte');
    return { ok: true, item: copy(item), src: img.src, element: img };
  }
  // Sprites pixel art pequenos: renderização sem interpolação e ampliação do
  // conteúdo útil (descontada a margem transparente) dentro do contêiner circular.
  var SPRITE_FILL = 0.96; // fração da moldura ocupada pela maior dimensão do conteúdo
  var SPRITE_FILL_ROUND = 0.78; // contêineres circulares (ex.: avatar do menu)
  function spriteStyle(size, b, fill) {
    var scale = fill * size / Math.max(b.w, b.h);
    scale = Math.min(4, Math.max(1, Math.round(scale * 100) / 100));
    var cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    return {
      s: scale,
      x: Math.round(-(cx - size / 2) / size * scale * 1000) / 1000,
      y: Math.round(-(cy - size / 2) / size * scale * 1000) / 1000
    };
  }
  function setSprite(img, size, bounds, fillOverride) {
    var inFrame = img.closest && img.closest('.bq5-companion');
    var v = spriteStyle(size, bounds, fillOverride != null ? fillOverride : (inFrame ? SPRITE_FILL : SPRITE_FILL_ROUND));
    img.style.setProperty('--bq5-sprite-s', String(v.s));
    img.style.setProperty('--bq5-sprite-x', String(v.x));
    img.style.setProperty('--bq5-sprite-y', String(v.y));
  }
  function measureBounds(img) {
    try {
      var c = global.document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      var g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      var d = g.getImageData(0, 0, c.width, c.height).data;
      var x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
      for (var y = 0; y < c.height; y++) for (var x = 0; x < c.width; x++) {
        if (d[(y * c.width + x) * 4 + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
      return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    } catch (error) { return null; } // canvas "tainted" (file://): usa só pixelated
  }
  // Vale para qualquer imagem raster do personagem/mascote, de qualquer tamanho:
  // ao carregar, usa os limites declarados no catálogo (só se o tamanho declarado
  // bater com o da imagem real) ou mede a área não transparente, e então centraliza
  // e amplia o conteúdo no círculo. Se não for possível medir, mantém o padrão
  // (imagem inteira, contida e centralizada). Imagens vetoriais não são alteradas.
  function applySprite(img, item) {
    var sprite = item && item.sprite && typeof item.sprite === 'object' ? item.sprite : null;
    img.addEventListener('load', function () {
      var raster = /\.(png|gif|webp|jpe?g)(\?|$)/i.test(img.getAttribute('src') || '');
      var nw = img.naturalWidth, nh = img.naturalHeight;
      if (!raster || !nw || !nh) return;
      var side = Math.max(nw, nh); // a imagem é contida num quadrado de lado = maior dimensão
      var declared = sprite && sprite.size === side && sprite.bounds ? sprite.bounds : null;
      var pixel = sprite && typeof sprite.pixel === 'boolean' ? sprite.pixel : side <= 64;
      var src = img.getAttribute('src');
      var bounds = declared || boundsCache[src] || (boundsCache[src] = measureBounds(img));
      if (pixel) img.classList.add('bq5-art__image--pixel');
      if (!bounds) return;
      // desloca para o quadrado de contenção (imagens não quadradas ficam centradas)
      setSprite(img, side, { x: bounds.x + (side - nw) / 2, y: bounds.y + (side - nh) / 2, w: bounds.w, h: bounds.h });
    });
  }
  function selectedId(group) {
    var key = SELECTION_KEYS[group];
    return key && current ? current[key] : null;
  }
  function apply(root) {
    var base = root || global.document;
    if (!base || typeof base.querySelectorAll !== 'function') return { ok: false, code: 'NO_ROOT', applied: 0 };
    if (!current) current = validSelection(null);
    var count = 0;
    var slots = base.querySelectorAll('[data-bq5-art-slot]');
    for (var i = 0; i < slots.length; i++) {
      var node = slots[i];
      var requested = node.getAttribute('data-bq5-art-slot');
      var group = groupName(requested);
      if (!group) continue;
      var id = node.getAttribute('data-bq5-art-id') || selectedId(group);
      var mood = node.getAttribute('data-bq5-art-mood') || 'idle';
      /* Alpha 22.1: data-bq5-art-static="true" trava o retrato na imagem (sem idle). */
      var still = node.getAttribute('data-bq5-art-static') === 'true';
      if (render(node, group, id, mood, { basePath: basePath, still: still }).ok) count++;
    }
    /* Compatibilidade com os espaços já previstos no Módulo 6/M11. */
    var legacyCharacter = base.querySelectorAll('.bq5-player-card__avatar');
    for (var c = 0; c < legacyCharacter.length; c++) {
      if (legacyCharacter[c].getAttribute('data-bq5-art-slot')) continue;
      /* Alpha 22.2: o avatar do menu também respeita data-bq5-art-static (fica estático). */
      var legacyStill = legacyCharacter[c].getAttribute('data-bq5-art-static') === 'true';
      if (render(legacyCharacter[c], 'characters', selectedId('characters'), 'idle', { basePath: basePath, still: legacyStill }).ok) count++;
    }
    var companions = base.querySelectorAll('.bq5-companion__art');
    for (var j = 0; j < companions.length; j++) {
      var parent = companions[j].closest ? companions[j].closest('.bq5-companion') : null;
      var slot = parent && parent.getAttribute('data-slot');
      var kind = slot === 'companion' || slot === 'mascot' ? 'mascots' : (slot === 'player' ? 'characters' : null);
      /* Alpha 22.2: companions também respeitam data-bq5-art-static (mascote do perfil estático). */
      var compStill = companions[j].getAttribute('data-bq5-art-static') === 'true';
      if (kind && render(companions[j], kind, selectedId(kind), parent.getAttribute('data-mood') || 'idle', { basePath: basePath, still: compStill }).ok) count++;
    }
    return { ok: true, applied: count };
  }
  function select(type, id) {
    var group = groupName(type);
    if (!group || !find(group, id)) return { ok: false, code: 'UNKNOWN_ASSET', type: type, id: id };
    if (!current) current = validSelection(null);
    current[SELECTION_KEYS[group]] = id;
    save();
    emitChange('selection');
    return { ok: true, selection: copy(current), item: copy(find(group, id)) };
  }
  function selectTheme(id) {
    if (!themeExists(id)) return { ok: false, code: 'UNKNOWN_THEME', id: id };
    if (!current) current = validSelection(null);
    current.themeId = id;
    if (global.document && global.document.documentElement) {
      global.document.documentElement.setAttribute('data-bq5-theme', id);
    }
    save();
    emitChange('theme');
    return { ok: true, themeId: id };
  }
  function setSelection(patch) {
    var source = patch && typeof patch === 'object' ? patch : {};
    var next = copy(current || defaults());
    var map = [
      ['characters', 'characterId'], ['mascots', 'mascotId'],
      ['backgrounds', 'backgroundId'], ['logos', 'logoId'],
      ['icons', 'iconId'], ['illustrations', 'illustrationId']
    ];
    for (var i = 0; i < map.length; i++) {
      var key = map[i][1];
      if (source[key] != null) {
        if (!find(map[i][0], source[key])) return { ok: false, code: 'UNKNOWN_ASSET', type: map[i][0], id: source[key] };
        next[key] = source[key];
      }
    }
    if (source.themeId != null) {
      if (!themeExists(source.themeId)) return { ok: false, code: 'UNKNOWN_THEME', id: source.themeId };
      next.themeId = source.themeId;
    }
    current = next;
    if (global.document && global.document.documentElement) global.document.documentElement.setAttribute('data-bq5-theme', current.themeId);
    save();
    emitChange('selection');
    return { ok: true, selection: selection() };
  }
  function selection() { return copy(current || defaults()); }
  function reset() {
    current = validSelection(null);
    if (global.document && global.document.documentElement) global.document.documentElement.setAttribute('data-bq5-theme', current.themeId);
    save();
    emitChange('reset');
    return { ok: true, selection: selection() };
  }
  function init(options) {
    var opts = options || {};
    if (initialized && !opts.force) return { ok: true, alreadyInitialized: true, selection: selection() };
    basePath = typeof opts.basePath === 'string' ? opts.basePath : '';
    var store = storage();
    var saved = store && typeof store.getJSON === 'function' ? store.getJSON(STORAGE_KEY, null) : null;
    current = validSelection(saved);
    if (global.document && global.document.documentElement) global.document.documentElement.setAttribute('data-bq5-theme', current.themeId);
    initialized = true;
    if (BQ5.ui && typeof BQ5.ui.on === 'function' && !init._uiBound) {
      BQ5.ui.on('screen:change', function (detail) {
        // Alpha 24.6: redesenha só a tela exibida e retoma sprites estacionados.
        var shown = detail && detail.to && global.document.getElementById(['screen', detail.to].join('-'));
        apply(shown || global.document);
        resumeParked();
      });
      init._uiBound = true;
    }
    apply(global.document);
    return { ok: true, selection: selection() };
  }
  function list(type) { return entries(type).map(function (item) { return copy(item); }); }
  function get(type, id) { var item = find(type, id); return item ? copy(item) : null; }
  function themes() { return (Array.isArray(CATALOG.themes) ? CATALOG.themes : []).map(function (item) { return copy(item); }); }
  function onChange(handler) {
    if (typeof handler !== 'function') return function () {};
    listeners.push(handler);
    return function () { var index = listeners.indexOf(handler); if (index >= 0) listeners.splice(index, 1); };
  }
  function check() {
    var errors = [];
    Object.keys(GROUPS).forEach(function (key) {
      if (key !== GROUPS[key]) return;
      entries(key).forEach(function (item) {
        if (!item || !validId(item.id)) errors.push('ID inválido em ' + key);
        if (!item || !validLocalPath(item.src)) errors.push('Caminho inválido em ' + key + ': ' + (item && item.id));
        if (item && item.moods) Object.keys(item.moods).forEach(function (mood) {
          var value = item.moods[mood];
          var src = typeof value === 'string' ? value : value && (value.src || value.image);
          if (!validLocalPath(src)) errors.push('Caminho inválido no estado ' + mood + ' de ' + item.id);
        });
      });
    });
    return { ok: errors.length === 0, errors: errors, groups: Object.keys(SELECTION_KEYS).length, revision: Number(CATALOG.revision) || 1 };
  }

  BQ5.art = {
    init: init,
    list: list,
    get: get,
    themes: themes,
    selection: selection,
    select: select,
    selectTheme: selectTheme,
    setSelection: setSelection,
    reset: reset,
    render: render,
    apply: apply,
    flash: flash,
    onChange: onChange,
    check: check,
    assetPath: assetPath
  };
})(typeof window !== 'undefined' ? window : globalThis);
