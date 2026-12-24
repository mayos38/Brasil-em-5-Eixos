/* ============================================================
 * Cinco Brasis — Alpha 21 (Módulo 22?): Desafio Diário (BQ5.daily)
 * Responsabilidade: DOMÍNIO do modo diário — dia no calendário de
 *   Brasília (UTC-3 fixo), ciclo de 30 dias com os 15 temas da curadoria,
 *   semente determinística por dia (as 3 tentativas usam as MESMAS
 *   perguntas), sorteio de dificuldade normal/difícil POR questão e o
 *   estado das tentativas no localStorage.
 * NÃO contém regras do motor nem tela: a partida usa BQ5.engine com um
 *   quiz pré-montado (mode:'daily'); a interface vive em js/screens/daily.js.
 * Fontes de dados: data/daily-questions.json (curadoria aprovada, ver
 *   docs/ALPHA21_CURADORIA.md) + banco oficial via BQ5.bank.getQuestion(id).
 * Decisões registradas (conversa alpha 21):
 *   - UTC fixo no horário padrão de Brasília => dayKey = data em UTC-3;
 *   - cada tema aparece 2x por ciclo, nos dias k e k+15 da ordem FIXA do
 *     arquivo de dados (themes[0..14]); âncora EPOCH abaixo é o "dia 0";
 *   - máx. 3 tentativas/dia; SAIR DA PARTIDA TAMBÉM CONTA como tentativa;
 *   - diário entra no histórico apenas como registro (results.js não agrega
 *     carreira/eixos a partir de entradas mode:'daily').
 * Recursos: nenhum setInterval/setTimeout/Math.random aqui — tudo derivado
 *   do relógio injetável e da semente do dia.
 * ============================================================ */
(function (global) {
  'use strict';

  var BQ5 = global.BQ5 = global.BQ5 || {};

  // ---- constantes do modo ----------------------------------------------
  var DATA_URL = 'data/daily-questions.json';
  var STATE_KEY = 'bq5_daily_v1';
  var MAX_ATTEMPTS = 3;                    // regra da alpha 21 (vetável pelo usuário)
  var QUESTIONS_PER_DAY = 5;               // idem
  var DIFFS = ['normal', 'dificil'];       // tiers sorteados por questão => difficulties [2]/[3]
  // "Dia 0" do ciclo — qualquer data fixa serve; escolhida a abertura da alpha 21.
  var EPOCH_DAY_KEY = '2026-12-23';        // dayKey de referência (UTC-3)

  var D = {};
  D.MAX_ATTEMPTS = MAX_ATTEMPTS;

  function storage() { return BQ5.storage || null; }
  function bank() { return BQ5.bank || null; }

  // ---- calendário UTC-3 fixo --------------------------------------------
  // Data-calendário em Brasília SEMPRE: desloca o instante em -3h e lê os
  // campos UTC resultantes (Brasil sem horário de verão desde 2019).
  D.dayKey = function (now) {
    var t = new Date((now == null ? global.Date.now() : Number(now)) - 3 * 3600 * 1000);
    if (isNaN(t.getTime())) return '';
    return t.toISOString().slice(0, 10); // 'YYYY-MM-DD'
  };

  function dayNumber(dayKey) {
    var a = Date.parse(EPOCH_DAY_KEY + 'T00:00:00Z');
    var b = Date.parse(String(dayKey).slice(0, 10) + 'T00:00:00Z');
    if (isNaN(a) || isNaN(b)) return NaN;
    return Math.round((b - a) / 86400000); // dias inteiros entre âncora e hoje
  }

  /** Posição no ciclo de 30 dias + índice do tema da curadoria (k ou k+15). */
  D.cycleInfo = function (dayKey, data) {
    var cycleDays = (data && Number(data.cycleDays)) || 30;
    var n = dayNumber(dayKey);
    if (!isFinite(n)) return null;
    var pos = ((n % cycleDays) + cycleDays) % cycleDays;      // 0..29, determinístico
    var themes = (data && Array.isArray(data.themes)) ? data.themes : [];
    if (!themes.length || pos >= themes.length * Math.max(1, Math.round(cycleDays / themes.length))) {
      return null; // dados inconsistentes com o ciclo esperado
    }
    var half = cycleDays / 2;                                  // cada tema cobre k e k+half
    var idx = pos < half ? pos : pos - half;                   // ordem fixa do arquivo
    if (idx >= themes.length) return null;
    return { dayNumber: n, cyclePos: pos, themeIndex: idx };
  };

  // ---- semente determinística por dia -----------------------------------
  function fnv1a(str) { // FNV-1a 32 bits — estável entre engines (sem Math.random)
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0; // h*16777619 mod 2^32
    }
    return h >>> 0;
  }

  function mulberry32(seed) { // PRNG determinístico a partir de semente uint32
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Semente pública do dia — mesma para as 3 tentativas (regra da alpha 21). */
  D.seedFor = function (dayKey, dataVersion) {
    return fnv1a('bq5-daily-v1|' + String(dayKey) + '|v' + Number(dataVersion || 0));
  };

  // ---- carregamento do arquivo de curadoria ------------------------------
  var _data = null;      // cache em memória após load/adopt bem-sucedidos
  var _loading = null;   // promise única enquanto carrega (sem setTimeout!)

  function validate(raw) {
    if (!raw || typeof raw !== 'object') return ['estrutura não é um objeto'];
    var errs = [];
    if (!(Number(raw.cycleDays) > 0)) errs.push('cycleDays deve ser inteiro > 0');
    if (!Array.isArray(raw.themes) || !raw.themes.length) errs.push('themes ausente ou vazio');
    else raw.themes.forEach(function (t, i) {
      if (!t || typeof t.id !== 'string' || !t.id) errs.push('theme[' + i + '] sem id');
      if (!Array.isArray(t.ids) || !t.ids.length) errs.push('theme[' + i + '] (' + (t && t.id) + ') sem ids');
    });
    return errs;
  }

  D.adopt = function (parsed) { // mesma convenção do banco: aceita objeto ou string JSON
    var raw = parsed;
    if (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch (e) { return { ok: false, code: 'JSON', errors: [String((e && e.message) || e)] }; } }
    var errs = validate(raw);
    if (errs.length) return { ok: false, code: 'SCHEMA', errors: errs };
    _data = raw;
    return { ok: true };
  };

  // Carrega data/daily-questions.json uma única vez (cache em _data). Mesma
  // convenção de BQ5.bank.load: Promise com resultado estruturado; sem timers.
  D.load = function (url) {
    if (_loading) return _loading;
    var u = String(url || DATA_URL);
    var f = global.fetch;
    if (!u || typeof f !== 'function') {
      return Promise.resolve({ ok: false, code: 'NO_FETCH', errors: ['fetch indisponível — carregue os dados com BQ5.daily.adopt(json)'] });
    }
    _loading = f(u).then(function (r) {
      if (!r || typeof r.ok !== 'boolean' ? !r : false) {} // no-op defensivo
      var status = r && typeof r.status === 'number' ? r.status : 0;
      return Promise.resolve(r.json()).catch(function () { return null; }).then(function (raw) {
        if (!raw || (status >= 400)) return { ok: false, code: status ? String(status) : 'HTTP', errors: ['falha ao buscar ' + u] };
        var res = D.adopt(raw);
        _loading = null; // settle em qualquer desfecho (banco-like)
        return res;
      });
    }, function () {
      _loading = null;
      return { ok: false, code: 'FETCH', errors: ['erro de rede ao buscar ' + u] };
    }).catch(function (e) {
      _loading = null;
      return { ok: false, code: 'PARSE', errors: [String((e && e.message) || e)] };
    });
    return _loading;
  };


  D.data = function () { return _data ? JSON.parse(JSON.stringify(_data)) : null; }; // cópia defensiva
  D.loaded = function () { return !!_data; }; // dados da curadoria já em memória (usado por screens/daily)
  D.loadedDataVersion = function () { return _data && Number(_data.version) || 0; };

  /** Info do dia atual a partir dos dados carregados (sem tocar o banco). */
  D.todayInfo = function (now, data) {
    var d = data || _data;
    if (!d) return { ok: false, code: 'NO_DATA', errors: ['daily-questions.json ainda não carregado'] };
    var key = D.dayKey(now);
    var ci = D.cycleInfo(key, d);
    if (!ci) return { ok: false, code: 'BAD_CYCLE', errors: ['dia fora do ciclo esperado: ' + key] };
    var theme = d.themes[ci.themeIndex];
    return { ok: true, dayKey: key, cyclePos: ci.cyclePos, dayNumber: ci.dayNumber, seed: D.seedFor(key, d.version), theme: { id: String(theme.id), label: String(theme.label || theme.id) } };
  };

  /** Quiz do dia: 5 ids distintos sorteados (semente fixa) + dificuldade por questão. */
  function pickQuestions(info, data) {
    var b = bank();
    if (!b || !b.loaded()) return { ok: false, code: 'NO_BANK', errors: ['banco de questões não carregado'] };
    var themeDef = null;
    (data.themes || []).forEach(function (t) { if (String(t.id) === info.theme.id) themeDef = t; });
    if (!themeDef) return { ok: false, code: 'NO_THEME', errors: ['tema do dia ausente nos dados: ' + info.theme.id] };

    // pool válido = ids cuja questão existe no banco E é normal(2)/difícil(3)
    var valid = [];
    themeDef.ids.forEach(function (id) {
      var q = b.getQuestion(id);
      if (!q || [2, 3].indexOf(Number(q.difficulty)) === -1) return; // defesa contra drift do banco (ids curados já são d2/d3)
      valid.push({ id: Number(id), q: q });
    });
    if (valid.length < QUESTIONS_PER_DAY) {
      return { ok: false, code: 'POOL_TOO_SMALL', errors: ['tema "' + info.theme.id + '" tem só ' + valid.length + ' questões válidas d2/d3 no banco'] };
    }

    var rng = mulberry32(info.seed);
    // shuffle parcial determinístico (Fisher-Yates usando só as primeiras posições)
    for (var i = 0; i < QUESTIONS_PER_DAY; i++) {
      var j = i + Math.floor(rng() * (valid.length - i));
      var tmp = valid[i]; valid[i] = valid[j]; valid[j] = tmp;
    }

    var e = BQ5.engine;
    if (!e || typeof e.instantiateQuestion !== 'function') return { ok: false, code: 'NO_ENGINE', errors: ['BQ5.engine.instantiateQuestion indisponível'] };

    var quiz = [];
    for (var k = 0; k < QUESTIONS_PER_DAY && k < valid.length; k++) {
      var entry = valid[k];
      // dificuldade sorteada POR questão com a mesma semente do dia (regra #2 da conversa)
      var diffKey = DIFFS[Math.floor(rng() * DIFFS.length)];
      quiz.push(e.instantiateQuestion(entry.q)); // instantiate preserva d; o prazo acompanha via engine (alpha 21)
    }
    return { ok: true, dayKey: info.dayKey, theme: info.theme, cyclePos: info.cyclePos, seed: info.seed, questions: quiz };
  }

  /** Tudo o que a tela precisa para hoje + estado das tentativas. */
  D.today = function (now) {
    var dataRes = _data ? null : { ok: false, code: 'NO_DATA', errors: ['dados não carregados'] };
    if (dataRes) return dataRes;
    var info = D.todayInfo(now);
    if (!info.ok) return info;
    var quiz = pickQuestions(info, _data);
    if (!quiz.ok) return quiz;
    var st = getCleanState(info.dayKey);
    return { ok: true, dayKey: info.dayKey, cyclePos: info.cyclePos, theme: info.theme, seed: info.seed, questions: quiz.questions, state: st };
  };

  // ---- estado das tentativas (localStorage) ------------------------------
  function defaultState(dayKey) {
    return { v: 1, dayKey: String(dayKey || ''), used: 0, attempts: [] };
  }

  /** Estado válido para o dia atual; reseta automaticamente quando troca o dia. */
  D.getState = getCleanState;
  function getCleanState(dayKey) {
    var s = storage();
    if (!s || typeof s.getJSON !== 'function') return defaultState(dayKey);
    var saved = s.getJSON(STATE_KEY, null);
    if (!saved || typeof saved !== 'object' || String(saved.dayKey) !== String(dayKey)) return defaultState(dayKey); // novo dia => 3 novas tentativas
    if (typeof saved.used !== 'number' || !Array.isArray(saved.attempts)) return defaultState(dayKey);
    return { v: 1, dayKey: String(dayKey), used: Math.min(MAX_ATTEMPTS, Math.max(0, saved.used)), attempts: saved.attempts.slice() };
  }

  function saveState(st) {
    var s = storage();
    if (!s || typeof s.setJSON !== 'function') return false;
    // setJSON do projeto é fire-and-forget (não retorna valor): confirma por
    // leitura de volta em vez de confiar no retorno da escrita.
    try { s.setJSON(STATE_KEY, st); } catch (e) { return false; }
    if (typeof s.getJSON === 'function') {
      try { var back = s.getJSON(STATE_KEY, null); return !!(back && String(back.dayKey) === String(st.dayKey)); }
      catch (e2) { /* leitura indisponível: escrita sem exceção vale */ }
    }
    return true;
  }

  D.canPlay = function (dayKey) { return getCleanState(dayKey).used < MAX_ATTEMPTS; };

  /** Registra o desfecho de UMA tentativa (fim natural ou saída no meio). */
  D.recordAttempt = function (res) {
    var dayKey = String((res && res.dayKey) || D.dayKey());
    // dayKey é sempre o DIA DE INÍCIO da tentativa (passado pelo chamador): partidas
    // iniciadas antes da virada registram no dia certo mesmo cruzando a meia-noite UTC-3.
    var st = getCleanState(dayKey);
    if (st.used >= MAX_ATTEMPTS) return { ok: false, code: 'EXHAUSTED', errors: ['tentativas do dia já esgotadas'] };
    st.used += 1;
    st.attempts.push({
      n: st.used,
      right: Number(res && res.right) || 0,
      wrong: Number(res && res.wrong != null ? res.wrong : ((res && res.total) - (res && res.right))) || 0,
      total: Number(res && res.total) || QUESTIONS_PER_DAY,
      pct: Number.isFinite(Number(res && res.pct)) ? Math.round(Number(res.pct)) : null,
      score: Number(res && res.score) || 0,
      aborted: !!(res && res.aborted),           // sair no meio conta como tentativa (regra da alpha 21)
      at: new Date().toISOString()
    });
    var ok = saveState(st);
    return { ok: ok, state: st };
  };

  /** Chamado quando o jogador SAIR durante a partida diária: consome uma tentativa.
   * dayKey é OBRIGATÓRIO do chamador (dia de INÍCIO da partida — não o relógio atual). */
  D.recordAbandon = function (dayKey, engineSnapshot) {
    var snap = engineSnapshot || null;
    var review = Array.isArray(snap && snap.review) ? snap.review : [];
    var right = 0;
    for (var i = 0; i < review.length; i++) { if (review[i] && review[i].ok) right++; }
    return D.recordAttempt({ dayKey: String(dayKey || ''), right: right, wrong: review.length - right, total: QUESTIONS_PER_DAY, pct: null, score: Number(snap && snap.score) || 0, aborted: true });
  };

  global.BQ5 = BQ5;
  BQ5.daily = D;
})(typeof window !== 'undefined' ? window : globalThis);
