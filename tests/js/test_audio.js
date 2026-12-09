test('audio-catalog declara as tres trilhas do alpha com id unico', function () {
  var cat = BQ5_AUDIO_CATALOG;
  assert(cat && Array.isArray(cat.tracks), 'catalogo de trilhas ausente');
  var ids = cat.tracks.map(function (t) { return t.id; });
  assert(ids.length === 3, 'esperadas 3 trilhas, encontradas ' + ids.length);
  var seen = {};
  ids.forEach(function (id) { assert(!seen[id], 'id duplicado: ' + id); seen[id] = true; });
  ['musica-menu-1', 'musica-lobby-1', 'musica-chefe-sudeste'].forEach(function (id) {
    assert(seen[id], 'trilha ausente do catalogo: ' + id);
  });
});

test('catalogo registra autoria, licenca e ferramenta conforme ASSET_CATALOG.md', function () {
  var cat = BQ5_AUDIO_CATALOG;
  assert(cat.author === 'Lucas Da Silva Coelho', 'autor incorreto: ' + cat.author);
  assert(cat.license === 'all-rights-reserved', 'licença deve ser "todos os direitos reservados"');
  assert(cat.attributionRequired === false, 'licenca A nao exige atribuição');
  assert(typeof cat.tools === 'string' && cat.tools.indexOf('Nightloop') >= 0, 'ferramenta não declarada');
});

test('toda trilha aponta para assets/audio/music e tem metadados de loudness', function () {
  BQ5_AUDIO_CATALOG.tracks.forEach(function (t) {
    assert(/^assets\/audio\/music\/[a-z0-9-]+\.ogg$/.test(t.src), 'caminho fora da convenção: ' + t.src);
    assert(typeof t.durationSec === 'number' && t.durationSec > 0, 'duração ausente em ' + t.id);
    assert(typeof t.lufs === 'number' && t.lufs < -15 && t.lufs > -25, 'loudness fora do padrão em ' + t.id);
    assert(/^[a-f0-9]{64}$/.test(t.sha256), 'sha256 ausente/inválido em ' + t.id);
  });
});

test('cenas de jogo mapeiam para as trilhas corretas e o resto fica silencioso', function () {
  var a = BQ5.audio;
  assert(a && typeof a.trackForScene === 'function', 'BQ5.audio.trackForScene ausente');
  assert(a.trackForScene('menu').id === 'musica-menu-1', 'menu deve tocar o tema de menu');
  assert(a.trackForScene('mp-setup').id === 'musica-lobby-1', 'lobby de partida deve tocar a faixa do lobby');
  assert(a.trackForScene('boss').id === 'musica-chefe-sudeste', 'chefe deve tocar a faixa do chefe');
  assert(a.trackForScene('play') === null, 'partida ainda não tem música própria: deve ficar muda');
  assert(a.trackForScene('tela-inexistente') === null, 'cena desconhecida não pode tocar nada');
});

test('BQ5.audio publica a API esperada pelo menu e pelo bootstrap', function () {
  var a = BQ5.audio;
  ['init', 'applyScene', 'setMuted', 'toggleMuted', 'isMuted', 'stop', 'currentTrackId'].forEach(function (fn) {
    assert(typeof a[fn] === 'function', 'BQ5.audio.' + fn + ' ausente');
  });
});

test('init carrega preferencia salva e nao quebra sem storage', function () {
  BQ5.storage.setJSON('bq5_audio_prefs_v1', { muted: true, musicVolume: 0.5 });
  var res = BQ5.audio.init();
  assert(res && res.ok === true, 'init falhou');
  assert(BQ5.audio.isMuted() === true, 'preferência de mute não foi carregada');
  assert(BQ5.audio.init().alreadyInitialized === true, 'init deve ser idempotente');
});

test('mute persiste e volta a valer depois de recarregar as preferências', function () {
  BQ5.audio.setMuted(false);
  var saved = BQ5.storage.getJSON('bq5_audio_prefs_v1', null);
  assert(saved && saved.muted === false, 'mute não foi persistido');
  BQ5.audio.toggleMuted();
  assert(BQ5.audio.isMuted() === true, 'toggleMuted não inverteu o estado');
  assert(BQ5.storage.getJSON('bq5_audio_prefs_v1', {}).muted === true, 'toggle não persistiu');
});

test('sem desbloqueio do usuario nenhuma cena toca (politica de autoplay)', function () {
  BQ5.audio.setMuted(false);
  var res = BQ5.audio.applyScene('menu');
  assert(res && res.ok === true, 'applyScene deve responder ok');
  assert(res.waitingUnlock === true, 'antes do gesto o usuario a cena deve ficar em espera');
  assert(BQ5.audio.currentTrackId() === null, 'nenhuma trilha pode tocar antes do desbloqueio');
});

test('desbloquear aplica a cena pendente e cena sem musica para o silencio', function () {
  BQ5.audio.applyScene('menu');
  var res = BQ5.audio.unlock();
  assert(res && res.ok === true, 'unlock falhou');
  assert(BQ5.audio.isUnlocked() === true, 'estado de desbloqueio não mudou');
  var silent = BQ5.audio.applyScene('play');
  assert(silent && silent.silent === true, 'cena sem trilha deve reportar silencio');
  assert(BQ5.audio.currentTrackId() === null, 'cena muda nao pode deixar trilha ativa');
});

test('evento sfx:play com cue inexistente e silencioso (cue "correct" ainda sem arquivo)', function () {
  var before = BQ5.audio.currentTrackId();
  assert(BQ5.ui.emit('sfx:play', { cue: 'correct' }) >= 0, 'evento deve ser entregue sem erro');
  assert(BQ5.audio.currentTrackId() === before, 'sfx nao pode trocar a trilha de fundo');
});

test('catalogo registra o som de derrota (alpha 12) com corte imediato', function () {
  var cat = BQ5_AUDIO_CATALOG;
  assert(Array.isArray(cat.sfx), 'lista de sfx ausente');
  var d = null;
  cat.sfx.forEach(function (s) { if (s && s.cue === 'defeat') d = s; });
  assert(d, 'cue "defeat" nao cadastrado no catalogo');
  assert(/^assets\/audio\/sfx\/[a-z0-9-]+\.ogg$/.test(d.src), 'caminho fora da convenção: ' + d.src);
  assert(d.stopMusic === true, 'som de derrota deve cortar a musica imediatamente');
  assert(/^[a-f0-9]{64}$/.test(d.sha256), 'sha256 ausente/inválido em defeat');
});

test('cue defeat corta a trilha da batalha na hora (campanha/multiplayer)', function () {
  BQ5.audio.setMuted(false);
  BQ5.audio.applyScene('boss');
  assert(BQ5.audio.currentTrackId() === 'musica-chefe-sudeste', 'preparação: faixa do chefe deveria estar tocando (obteve ' + BQ5.audio.currentTrackId() + ')');
  BQ5.ui.emit('sfx:play', { cue: 'defeat' });
  assert(BQ5.audio.currentTrackId() === null, 'cue defeat deve cortar a musica imediatamente');
});

test('stop interrompe a cena e limpa o estado corrente', function () {
  BQ5.audio.applyScene('boss');
  BQ5.audio.stop();
  assert(BQ5.audio.currentTrackId() === null, 'stop não limpou a trilha atual');
});
