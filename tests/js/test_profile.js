// Testes do MÓDULO 20 — js/profile.js (BQ5.profile).
// O BQ5.art é stubado aqui: o módulo real exige DOM/catálogo e estes testes
// verificam a DELEGAÇÃO (chamadas corretas, sem segunda cópia da seleção).

// ---- stub mínimo do BQ5.art com espionagem de chamadas ----
var _artCalls = [];
BQ5.art = {
  _selection: { characterId: 'explorador', mascotId: 'capivara-cartografica' },
  selection: function () {
    return { characterId: this._selection.characterId, mascotId: this._selection.mascotId };
  },
  setSelection: function (patch) {
    _artCalls.push(patch);
    var known = { characterId: 'explorador', mascotId: 'capivara-cartografica' };
    if (patch.characterId != null && patch.characterId !== known.characterId) return { ok: false, code: 'UNKNOWN_ASSET' };
    if (patch.mascotId != null && patch.mascotId !== known.mascotId) return { ok: false, code: 'UNKNOWN_ASSET' };
    if (patch.characterId) this._selection.characterId = patch.characterId;
    if (patch.mascotId) this._selection.mascotId = patch.mascotId;
    return { ok: true, selection: this.selection() };
  },
  get: function (group, id) {
    var known = { characters: ['explorador'], mascots: ['capivara-cartografica'] };
    return known[group] && known[group].indexOf(id) >= 0 ? { id: id } : null;
  },
  list: function (group) {
    if (group === 'characters') return [{ id: 'explorador' }];
    if (group === 'mascots') return [{ id: 'capivara-cartografica' }];
    return [];
  }
};

function profileKey() { return BQ5.config.storageKeys.profile; }
function savedRaw() { return BQ5.storage.getJSON(profileKey(), null); }

// ---- API pública ----
test('BQ5.profile expõe a API pública combinada', function () {
  assert(BQ5.profile && typeof BQ5.profile.get === 'function', 'get ausente');
  ['setName', 'setAvatar', 'setMascot', 'reset', 'exportProfile', 'importProfile'].forEach(function (name) {
    assert(typeof BQ5.profile[name] === 'function', name + ' ausente');
  });
});

test('padrão: apelido "Jogador" e seleção lida do BQ5.art (sem cópia própria)', function () {
  var p = BQ5.profile.get();
  assert(p.name === 'Jogador', 'padrão inesperado: ' + p.name);
  assert(p.characterId === 'explorador' && p.mascotId === 'capivara-cartografica', 'seleção do art não delegada');
});

// ---- apelido ----
test('setName normaliza espaços e persiste via BQ5.storage (chave config)', function () {
  var r = BQ5.profile.setName('  Ana   Maria ');
  assert(r.ok === true && r.name === 'Ana Maria', 'normalização falhou: ' + JSON.stringify(r));
  var saved = savedRaw();
  assert(saved && saved.nome === 'Ana Maria' && saved.versao === 1, 'não persistiu na chave do config');
  assert(BQ5.profile.get().name === 'Ana Maria', 'get não reflete o apelido salvo');
});

test('setName rejeita vazio, só espaços, não texto e HTML', function () {
  assert(BQ5.profile.setName('').code === 'EMPTY_NAME', 'vazio aceito');
  assert(BQ5.profile.setName('   ').code === 'EMPTY_NAME', 'só espaços aceito');
  assert(BQ5.profile.setName(123).code === 'EMPTY_NAME', 'não texto aceito');
  assert(BQ5.profile.setName(null).code === 'EMPTY_NAME', 'null aceito');
  var html = BQ5.profile.setName('<b>Zé</b>');
  assert(html.ok === false && html.code === 'NAME_HTML', 'HTML não rejeitado: ' + JSON.stringify(html));
});

test('setName limita a 16 caracteres (após normalização)', function () {
  var okName = 'A'.repeat(16);
  assert(BQ5.profile.setName(okName).ok === true, '16 chars deveria passar');
  var tooLong = BQ5.profile.setName('A'.repeat(17));
  assert(tooLong.ok === false && tooLong.code === 'NAME_TOO_LONG', '17 chars passou');
  // espaços contam após normalização: "A x 14" -> 16 ok; 17 -> rejeitado
  assert(BQ5.profile.setName('  B' + ' '.repeat(3) + 'C  ').ok === true, 'espaços extras não contados');
});

// ---- delegação avatar/mascote ----
test('setAvatar/setMascot delegam ao BQ5.art e não gravam segunda cópia', function () {
  _artCalls.length = 0;
  assert(BQ5.profile.setAvatar('explorador').ok === true, 'setAvatar falhou');
  assert(_artCalls.length === 1 && _artCalls[0].characterId === 'explorador' && !('mascotId' in _artCalls[0]), 'chamada ao art inesperada');
  assert(BQ5.profile.setMascot('capivara-cartografica').ok === true, 'setMascot falhou');
  var saved = savedRaw();
  assert(!saved || (('characterId' in saved) === false && ('mascotId' in saved) === false), 'segunda cópia da seleção detectada no storage');
});

test('setAvatar propaga rejeição do catálogo (UNKNOWN_ASSET)', function () {
  var r = BQ5.profile.setAvatar('dragao-do-cep');
  assert(r.ok === false && r.code === 'UNKNOWN_ASSET', 'rejeição não propagada: ' + JSON.stringify(r));
});

// ---- reset ----
test('reset volta o apelido ao padrão e a seleção ao primeiro item do catálogo', function () {
  BQ5.profile.setName('Zé');
  BQ5.art._selection = { characterId: 'outro-provisorio', mascotId: 'capivara-cartografica' };
  var r = BQ5.profile.reset();
  assert(r.ok === true, 'reset falhou');
  assert(BQ5.profile.get().name === 'Jogador', 'apelido não voltou ao padrão');
  assert(BQ5.art._selection.characterId === 'explorador', 'avatar não restaurado via list()');
});

// ---- exportar/importar ----
test('exportProfile gera texto JSON {versao, nome, characterId, mascotId}', function () {
  BQ5.profile.setName('Viajante');
  var text = BQ5.profile.exportProfile();
  assert(typeof text === 'string', 'export não é texto');
  var data = JSON.parse(text);
  assert(data.versao === 1 && data.nome === 'Viajante', 'conteúdo do export inesperado: ' + text);
  assert(data.characterId === 'explorador' && data.mascotId === 'capivara-cartografica', 'ids não vieram do art');
});

test('importProfile faz ida e volta completa após reset', function () {
  var text = BQ5.profile.exportProfile(); // Viajante
  BQ5.profile.reset();
  assert(BQ5.profile.get().name === 'Jogador', 'preparação falhou');
  var r = BQ5.profile.importProfile(text);
  assert(r.ok === true, 'import falhou: ' + JSON.stringify(r));
  var p = BQ5.profile.get();
  assert(p.name === 'Viajante' && p.characterId === 'explorador' && p.mascotId === 'capivara-cartografica', 'estado pós-import inesperado');
});

test('importProfile rejeita entradas inválidas com códigos claros', function () {
  var good = JSON.parse(BQ5.profile.exportProfile());
  BQ5.profile.setName('Original');
  function expect(text, code) {
    var r = BQ5.profile.importProfile(text);
    assert(r.ok === false && r.code === code, 'esperado ' + code + ', veio ' + JSON.stringify(r));
  }
  expect(123, 'NOT_TEXT');
  expect(null, 'NOT_TEXT');
  expect(new Array(4100).join('x'), 'TOO_LARGE');           // 4099 chars > limite de 4 KB
  expect('{isso nao e json', 'INVALID_JSON');
  expect('[1,2,3]', 'NOT_OBJECT');
  expect(JSON.stringify({ versao: 2, nome: 'X', characterId: 'explorador', mascotId: 'capivara-cartografica' }), 'BAD_VERSION');
  expect(JSON.stringify({ versao: 1, nome: '', characterId: 'explorador', mascotId: 'capivara-cartografica' }), 'EMPTY_NAME');
  expect(JSON.stringify({ versao: 1, nome: '<i>x</i>', characterId: 'explorador', mascotId: 'capivara-cartografica' }), 'NAME_HTML');
  expect(JSON.stringify({ versao: 1, nome: 'X', characterId: 'inexistente', mascotId: 'capivara-cartografica' }), 'UNKNOWN_CHARACTER');
  expect(JSON.stringify({ versao: 1, nome: 'X', characterId: 'explorador', mascotId: 'inexistente' }), 'UNKNOWN_MASCOT');
  // nada foi aplicado pelas rejeições acima:
  assert(BQ5.profile.get().name === 'Original', 'importação inválida alterou o perfil');
});

test('importProfile ignora campos desconhecidos e nunca executa conteúdo do arquivo', function () {
  var payload = JSON.stringify({
    versao: 1, nome: 'Inerte', characterId: 'explorador', mascotId: 'capivara-cartografica',
    onerror: 'alert(1)', codigo: '</script><script>alert(2)</script>'
  });
  var r = BQ5.profile.importProfile(payload);
  assert(r.ok === true, 'campos extras deveriam ser ignorados: ' + JSON.stringify(r));
  assert(BQ5.profile.get().name === 'Inerte', 'nome não aplicado');
});
