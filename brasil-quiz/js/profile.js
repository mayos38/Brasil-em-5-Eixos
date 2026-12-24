/* ============================================================
 * Cinco Brasis — Módulo 20: Sistema de Perfil
 * Responsabilidade: identidade local do jogador (um perfil por
 * aparelho). Guarda apenas o apelido; avatar e mascote são a
 * seleção do BQ5.art (não existe segunda cópia aqui).
 * Sem dados pessoais, sem conta, sem servidor e sem rastreamento.
 * Persistência somente via BQ5.storage (chave config.storageKeys.profile).
 * Carregar depois de storage.js e art.js; antes dos módulos de tela.
 * ============================================================ */
(function (global) {
  'use strict';

  var BQ5 = global.BQ5 = global.BQ5 || {};
  var DEFAULT_NAME = 'Jogador';
  var FALLBACK_KEY = 'bq5_profile_v1';
  var MAX_NAME_LENGTH = 16;
  var MAX_IMPORT_CHARS = 4096; // ~4 KB: acima disso o arquivo é rejeitado

  function storage() { return BQ5.storage || null; }
  function art() { return BQ5.art || null; }

  function profileKey() {
    var keys = BQ5.config && BQ5.config.storageKeys ? BQ5.config.storageKeys : null;
    var key = keys && typeof keys.profile === 'string' ? keys.profile : '';
    return key || FALLBACK_KEY;
  }

  // Normaliza o apelido: remove caracteres de controle, colapsa espaços
  // internos e aparas nas pontas. Não usa innerHTML em lugar nenhum do módulo.
  function normalizeName(text) {
    if (typeof text !== 'string') return null;
    var cleaned = text.replace(/[\u0000-\u001F\u007F]/g, '');
    cleaned = cleaned.replace(/\s+/g, ' ').trim();
    return cleaned;
  }

  function validateName(text) {
    var name = normalizeName(text);
    if (!name) return { ok: false, code: 'EMPTY_NAME' };
    if (name.length > MAX_NAME_LENGTH) return { ok: false, code: 'NAME_TOO_LONG' };
    if (/[<>]/.test(name)) return { ok: false, code: 'NAME_HTML' };
    return { ok: true, name: name };
  }

  function readSaved() {
    var store = storage();
    if (!store || typeof store.getJSON !== 'function') return null;
    var data = store.getJSON(profileKey(), null);
    return data && typeof data === 'object' ? data : null;
  }

  function currentName() {
    var saved = readSaved();
    if (saved && typeof saved.nome === 'string') {
      var check = validateName(saved.nome);
      if (check.ok) return check.name;
    }
    return DEFAULT_NAME;
  }

  // Avatar e mascote: delegação total ao BQ5.art (fonte única da seleção).
  function artSelection() {
    var api = art();
    if (!api || typeof api.selection !== 'function') return { characterId: null, mascotId: null };
    var sel = api.selection() || {};
    return {
      characterId: typeof sel.characterId === 'string' ? sel.characterId : null,
      mascotId: typeof sel.mascotId === 'string' ? sel.mascotId : null
    };
  }

  function firstIdsOf(group) {
    var api = art();
    if (!api || typeof api.list !== 'function') return null;
    var list = api.list(group);
    return list && list.length && list[0] && typeof list[0].id === 'string' ? list[0].id : null;
  }

  var Profile = {};

  // Alpha #22: true quando o jogador JÁ passou pela primeira entrada (existe
  // perfil salvo). Sem isso o bootstrap abre o pop-up de identidade.
  Profile.hasSetup = function () {
    return readSaved() !== null;
  };

  // { name, characterId, mascotId } — somente leitura; nunca muta estado.
  Profile.get = function () {
    var sel = artSelection();
    return { name: currentName(), characterId: sel.characterId, mascotId: sel.mascotId };
  };

  Profile.setName = function (text) {
    var check = validateName(text);
    if (!check.ok) return check;
    var store = storage();
    if (!store || typeof store.setJSON !== 'function') return { ok: false, code: 'NO_STORAGE' };
    store.setJSON(profileKey(), { versao: 1, nome: check.name });
    return { ok: true, name: check.name };
  };

  Profile.setAvatar = function (characterId) {
    var api = art();
    if (!api || typeof api.setSelection !== 'function') return { ok: false, code: 'NO_ART' };
    var result = api.setSelection({ characterId: characterId });
    if (!result || !result.ok) return result || { ok: false, code: 'ART_REJECTED' };
    return { ok: true, characterId: characterId };
  };

  Profile.setMascot = function (mascotId) {
    var api = art();
    if (!api || typeof api.setSelection !== 'function') return { ok: false, code: 'NO_ART' };
    var result = api.setSelection({ mascotId: mascotId });
    if (!result || !result.ok) return result || { ok: false, code: 'ART_REJECTED' };
    return { ok: true, mascotId: mascotId };
  };

  // Volta o apelido ao padrão e avatar/mascote ao primeiro item do catálogo.
  // Não toca em progresso de campanha nem em recorde (outros módulos).
  Profile.reset = function () {
    var store = storage();
    if (store && typeof store.setJSON === 'function') {
      store.setJSON(profileKey(), { versao: 1, nome: DEFAULT_NAME });
    }
    var api = art();
    if (api && typeof api.setSelection === 'function') {
      var patch = {};
      var characterId = firstIdsOf('characters');
      var mascotId = firstIdsOf('mascots');
      if (characterId) patch.characterId = characterId;
      if (mascotId) patch.mascotId = mascotId;
      if (patch.characterId || patch.mascotId) api.setSelection(patch);
    }
    return { ok: true, profile: Profile.get() };
  };

  // Texto JSON pronto para salvar em arquivo .json (Parte D):
  // { versao: 1, nome, characterId, mascotId }. Nunca inclui progresso.
  Profile.exportProfile = function () {
    var data = Profile.get();
    return JSON.stringify({
      versao: 1,
      nome: data.name,
      characterId: data.characterId,
      mascotId: data.mascotId
    });
  };

  // Importa apenas identidade validada; o arquivo é dado inerte (JSON.parse,
  // sem eval/Function) e campos desconhecidos são ignorados.
  Profile.importProfile = function (text) {
    if (typeof text !== 'string') return { ok: false, code: 'NOT_TEXT' };
    if (text.length > MAX_IMPORT_CHARS) return { ok: false, code: 'TOO_LARGE' };
    var data;
    try { data = JSON.parse(text); } catch (error) { return { ok: false, code: 'INVALID_JSON' }; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, code: 'NOT_OBJECT' };
    if (data.versao !== 1) return { ok: false, code: 'BAD_VERSION' };
    var nameCheck = validateName(data.nome);
    if (!nameCheck.ok) return nameCheck;
    var api = art();
    if (!api || typeof api.get !== 'function') return { ok: false, code: 'NO_ART' };
    if (typeof data.characterId !== 'string' || !api.get('characters', data.characterId)) {
      return { ok: false, code: 'UNKNOWN_CHARACTER' };
    }
    if (typeof data.mascotId !== 'string' || !api.get('mascots', data.mascotId)) {
      return { ok: false, code: 'UNKNOWN_MASCOT' };
    }
    var nameResult = Profile.setName(nameCheck.name);
    if (!nameResult.ok) return nameResult;
    var artResult = api.setSelection({ characterId: data.characterId, mascotId: data.mascotId });
    if (!artResult || !artResult.ok) return { ok: false, code: 'ART_REJECTED' };
    return { ok: true, profile: Profile.get() };
  };

  BQ5.profile = Profile;
})(typeof window !== 'undefined' ? window : globalThis);
