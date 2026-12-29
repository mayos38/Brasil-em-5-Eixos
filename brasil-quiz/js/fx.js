/* ============================================================
 * Cinco Brasis — Efeitos visuais (alpha #11): BQ5.fx
 * Feedback puramente visual, sem regra de jogo. Só CSS + DOM, sem libs.
 *   fx.hit(alvo, {crit, text})  dano = sprite do usuário (fx-dano[-critico].png) + número flutuante
 *                               (Alpha 15.2: tremor/piscar/risco antigos removidos — substituídos pelos PNGs)
 *   fx.float(alvo, texto, {kind}) número/texto subindo e esmaecendo ('dmg' | 'crit' | 'heal')
 *   fx.pop(alvo)                pulinho de acerto (feedback positivo leve)
 *   fx.result(desfecho, {title, text, delay}) pop-up com a tela esmaecida:
 *                               'win' = confete · 'loss' = vinheta vermelha · 'draw' = neutro
 *   fx.combo(alvo, n)           sequência de acertos: brilho/chama por faixa (2, 4, 6+) + pulinho ao subir
 *   fx.urgent(msRestantes)      últimos 5 s: vinheta vermelha pulsando (null/0/>5000 desliga)
 *   fx.count(alvo, valor, {ms}) contador de pontos rolando de 0 até o valor (valor final sempre exato)
 *   fx.curtain()                cortina pixelada que se dissolve ao trocar de tela (automática)
 *   fx.confetti(n) / fx.clear() / fx.reduced()
 * `alvo` = elemento ou seletor CSS. Seguro se o alvo não existir (retorna false).
 * Movimento reduzido (ui.setReducedMotion ou prefers-reduced-motion): sem tremor/confete;
 * fica só o piscar/pop-up estático. Sem pausa: nenhum efeito congela o jogo.
 * ============================================================ */
(function (global) {
  'use strict';

  var BQ5 = global.BQ5 = global.BQ5 || {};
  var doc = global.document;
  var MAX_CONFETTI = 80;
  var banner = null;
  var bannerTimer = null;
  var liveConfetti = [];

  function ui() { return BQ5.ui || null; }

  function reduced() {
    try {
      if (ui() && typeof ui().isReducedMotion === 'function' && ui().isReducedMotion()) return true;
      return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) { return false; }
  }

  function resolve(target) {
    if (!doc || !target) return null;
    if (typeof target === 'string') return doc.querySelector(target);
    return target.nodeType === 1 ? target : null;
  }

  function host() { return doc.getElementById('bq5-app') || doc.body; }

  // Remove no animationend do próprio nó, com rede de segurança por tempo.
  // animationend borbulha: ignorar eventos dos filhos evita que a primeira
  // partícula/bloco encerrado remova a camada inteira antes das demais.
  function autoRemove(node, ms) {
    var done = false;
    function onEnd(ev) {
      if (ev.target !== node) return;
      kill();
    }
    function kill() {
      if (done) return;
      done = true;
      node.removeEventListener('animationend', onEnd);
      if (node.parentNode) node.parentNode.removeChild(node);
    }
    node.addEventListener('animationend', onEnd);
    global.setTimeout(kill, ms);
  }

  function restart(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth; // reflow: permite repetir o efeito em golpes seguidos
    el.classList.add(cls);
  }

  function float(target, text, opts) {
    var el = resolve(target);
    if (!el || text == null || text === '') return false;
    var r = el.getBoundingClientRect();
    if (!r.width && !r.height) return false;
    var n = doc.createElement('span');
    var kind = (opts && opts.kind) || 'dmg';
    n.className = 'bq5-fx-float bq5-fx-float--' + kind;
    n.setAttribute('aria-hidden', 'true');
    n.textContent = String(text);
    // sprite de impacto (assets/art/ui/fx-dano[-critico].png) junto ao número em dmg/crit
    if ((kind === 'dmg' || kind === 'crit') && !reduced()) {
      var spr = doc.createElement('i');
      spr.className = 'bq5-fx-sprite';
      n.appendChild(spr);
    }
    // posição via custom properties --p (x) e --c (y), em px (regra: JS só escreve --p/--c)
    n.style.setProperty('--p', String(Math.round(r.left + r.width / 2)));
    n.style.setProperty('--c', String(Math.round(r.top + r.height * 0.35)));
    host().appendChild(n);
    autoRemove(n, 1400);
    return true;
  }

  function hit(target, opts) {
    var el = resolve(target);
    if (!el) return false;
    opts = opts || {};
    // Alpha 15.2 hotfix: o dano agora é só o sprite do usuário + número flutuante.
    // O efeito antigo (tremor bq5-fx-hit + piscar vermelho + risco quadriculado) foi
    // removido a pedido — os PNGs fx-dano*.png o substituem. Alvo sem texto vira no-op.
    if (opts.text != null) float(el, opts.text, { kind: opts.crit ? 'crit' : 'dmg' });
    return true;
  }

  // Alpha 24.8: vinheta de tela ('red' = dano sofrido; 'gold' = crítico no chefe, com tremor).
  function vignette(kind) {
    if (!doc) return false;
    var v = doc.createElement('div');
    v.className = 'bq5-vignette bq5-vignette--' + kind;
    v.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(v);
    autoRemove(v, 700);
    if (kind === 'gold' && !reduced()) {
      var screen = doc.querySelector('.bq5-screen:not([hidden])');
      if (screen) {
        restart(screen, 'bq5-quake');
        global.setTimeout(function () { screen.classList.remove('bq5-quake'); }, 400);
      }
    }
    return true;
  }

  function pop(target) {
    var el = resolve(target);
    if (!el) return false;
    restart(el, 'bq5-fx-pop');
    el.addEventListener('animationend', function done(ev) {
      if (ev.target !== el) return;
      el.classList.remove('bq5-fx-pop');
      el.removeEventListener('animationend', done);
    });
    return true;
  }

  function confetti(count) {
    if (!doc || reduced()) return 0;
    var n = Math.max(0, Math.min(MAX_CONFETTI, count == null ? 60 : count | 0));
    var layer = doc.createElement('div');
    layer.className = 'bq5-fx-confetti';
    layer.setAttribute('aria-hidden', 'true');
    // variação (posição, cor, queda) vem de :nth-child no CSS: nenhum estilo inline
    for (var i = 0; i < n; i++) {
      var c = doc.createElement('i');
      c.className = 'bq5-fx-confetto';
      layer.appendChild(c);
    }
    host().appendChild(layer);
    liveConfetti.push(layer);
    autoRemove(layer, 5200);
    return n;
  }

  function dismiss() {
    if (bannerTimer !== null) { global.clearTimeout(bannerTimer); bannerTimer = null; }
    if (banner && banner.parentNode) banner.parentNode.removeChild(banner);
    banner = null;
  }

  function clear() {
    dismiss();
    while (liveConfetti.length) {
      var l = liveConfetti.pop();
      if (l && l.parentNode) l.parentNode.removeChild(l);
    }
  }

  function build(outcome, opts) {
    var title = opts.title || (outcome === 'win' ? 'Vitória!' : (outcome === 'loss' ? 'Derrota' : 'Empate'));
    var root = doc.createElement('div');
    root.className = 'bq5-modal bq5-fx-result';
    root.setAttribute('data-outcome', outcome);
    var panel = doc.createElement('div');
    panel.className = 'bq5-modal__panel bq5-fx-result__panel';
    panel.setAttribute('role', 'alertdialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', title);
    var h = doc.createElement('h2');
    h.className = 'bq5-modal__title bq5-fx-result__title';
    h.textContent = title;
    panel.appendChild(h);
    if (opts.text) {
      var p = doc.createElement('p');
      p.className = 'bq5-modal__text';
      p.textContent = opts.text;
      panel.appendChild(p);
    }
    var b = doc.createElement('button');
    b.type = 'button';
    // Alpha 24.10: opt-in `red` — na derrota do chefe o "Continuar" usa a arte
    // vermelha (pedido do usuário); vitória segue dourada, demais casos inalterados.
    var btnCls = opts && opts.red ? 'bq5-btn--red' : (opts && opts.gold ? 'bq5-btn--gold' : 'bq5-btn--primary');
    b.className = 'bq5-btn ' + btnCls;
    b.textContent = 'Continuar';
    b.addEventListener('click', dismiss);
    panel.appendChild(b);
    root.appendChild(panel);
    root.addEventListener('click', function (ev) { if (ev.target === root) dismiss(); });
    root._focus = b;
    return root;
  }

  function show(outcome, opts) {
    dismiss();
    banner = build(outcome, opts);
    host().appendChild(banner);
    if (outcome === 'win') confetti(60);
    try { banner._focus.focus({ preventScroll: true }); } catch (e) { /* sem foco: segue */ }
  }

  // Pop-up de desfecho. Só age em 'win' | 'loss' | 'draw'; outro valor é ignorado
  // (vitória/derrota nunca são inventadas onde não há desfecho).
  function result(outcome, opts) {
    if (!doc || (outcome !== 'win' && outcome !== 'loss' && outcome !== 'draw')) return false;
    opts = opts || {};
    var delay = opts.delay > 0 ? opts.delay : 0;
    if (bannerTimer !== null) global.clearTimeout(bannerTimer);
    if (!delay) { show(outcome, opts); return true; }
    bannerTimer = global.setTimeout(function () { bannerTimer = null; show(outcome, opts); }, delay);
    return true;
  }

  // ---- sequência (combo) ----
  function combo(target, n) {
    var el = resolve(target);
    if (!el) return false;
    n = n > 0 ? n | 0 : 0;
    var tier = n >= 6 ? 3 : (n >= 4 ? 2 : (n >= 2 ? 1 : 0));
    var prev = el._fxCombo | 0;
    el._fxCombo = n;
    if (tier) el.setAttribute('data-combo', String(tier)); else el.removeAttribute('data-combo');
    if (n > prev && tier) pop(el);
    return true;
  }

  // ---- timer crítico (últimos 5 s): só visual, não mexe no relógio do jogo ----
  var urgentNode = null;
  var urgentTimer = null;
  function urgentOff() {
    if (urgentTimer !== null) { global.clearTimeout(urgentTimer); urgentTimer = null; }
    var app = doc && doc.getElementById('bq5-app');
    if (app) app.removeAttribute('data-urgent');
    if (urgentNode) urgentNode.setAttribute('data-on', 'false');
  }
  function urgent(ms) {
    if (!doc) return false;
    if (typeof ms !== 'number' || !(ms > 0) || ms > 5000) { urgentOff(); return false; }
    if (!urgentNode) {
      urgentNode = doc.createElement('div');
      urgentNode.className = 'bq5-fx-urgent';
      urgentNode.setAttribute('aria-hidden', 'true');
      urgentNode.setAttribute('data-on', 'false');
      doc.body.appendChild(urgentNode);
    }
    var app = doc.getElementById('bq5-app');
    if (app && app.getAttribute('data-urgent') !== 'true') app.setAttribute('data-urgent', 'true');
    if (urgentNode.getAttribute('data-on') !== 'true') urgentNode.setAttribute('data-on', 'true');
    // rede de segurança: se os ticks pararem (resposta/saída), desliga sozinho
    if (urgentTimer !== null) global.clearTimeout(urgentTimer);
    urgentTimer = global.setTimeout(urgentOff, 1500);
    return true;
  }

  // ---- contador de pontos ----
  function count(target, value, opts) {
    var el = resolve(target);
    if (!el || typeof value !== 'number' || !isFinite(value)) return false;
    var final = String(Math.round(value));
    var suffix = (opts && opts.suffix) || '';
    var ms = (opts && opts.ms) || 900;
    el._fxCountId = (el._fxCountId | 0) + 1;
    var id = el._fxCountId;
    if (reduced() || value <= 0 || typeof global.requestAnimationFrame !== 'function') {
      el.textContent = final + suffix;
      return true;
    }
    var start = null;
    el.setAttribute('data-counting', 'true');
    function step(ts) {
      if (el._fxCountId !== id) return; // substituído por outra contagem
      if (start === null) start = ts;
      var t = Math.min(1, (ts - start) / ms);
      var eased = 1 - Math.pow(1 - t, 3);
      if (t >= 1) {
        el.textContent = final + suffix;
        el.removeAttribute('data-counting');
        return;
      }
      el.textContent = String(Math.round(value * eased)) + suffix;
      global.requestAnimationFrame(step);
    }
    el.textContent = '0' + suffix;
    global.requestAnimationFrame(step);
    return true;
  }

  // ---- cortina pixelada: grade que se dissolve em diagonal (não bloqueia cliques) ----
  var CURTAIN_COLS = 6;
  var CURTAIN_ROWS = 10;
  function curtain() {
    if (!doc || reduced()) return false;
    var old = doc.querySelector('.bq5-fx-curtain');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var layer = doc.createElement('div');
    layer.className = 'bq5-fx-curtain';
    layer.setAttribute('aria-hidden', 'true');
    for (var r = 0; r < CURTAIN_ROWS; r++) {
      for (var c = 0; c < CURTAIN_COLS; c++) {
        var cell = doc.createElement('i');
        cell.className = 'bq5-fx-cell';
        cell.style.setProperty('--p', String(r + c)); // ordem diagonal -> atraso no CSS
        layer.appendChild(cell);
      }
    }
    host().appendChild(layer);
    autoRemove(layer, 1100);
    return true;
  }

  // limpa efeitos e abre a cortina ao trocar de tela (nada vaza para outra tela)
  function init() {
    var api = ui();
    if (!api || typeof api.on !== 'function') return false;
    api.on('screen:change', function (detail) {
      clear();
      urgentOff();
      if (detail && detail.from) curtain();
    });
    return true;
  }

  BQ5.fx = {
    hit: hit, vignette: vignette, float: float, pop: pop, confetti: confetti, result: result, clear: clear, reduced: reduced,
    combo: combo, urgent: urgent, count: count, curtain: curtain, init: init
  };
  init();
})(typeof window !== 'undefined' ? window : this);
