/* ============================================================
 * Cinco Brasis — Módulo 21: ÁUDIO | CATÁLOGO EDITÁVEL
 *
 * ESTE É O ARQUIVO QUE VOCÊ EDITA NO DIA A DIA.
 * 1. Coloque a faixa em brasil-quiz/assets/audio/music/...
 * 2. Altere/adicione um item abaixo, mantendo "id" único.
 * 3. Atualize "revision" quando substituir um arquivo pelo mesmo caminho
 *    (evita que o navegador sirva versão antiga do cache).
 *
 * Caminhos sempre relativos à pasta brasil-quiz/. Sem URL remota nem "../".
 * Loudness de referência do projeto: -20,3 LUFS-I (padrão definido pelo autor).
 * ============================================================ */
(function (global) {
  'use strict';

  global.BQ5_AUDIO_CATALOG = {
    version: 1,
    revision: 2,

    /* Procedência e licença (docs/ASSET_CATALOG.md §1 e GDD de áudio §6). */
    author: 'Lucas Da Silva Coelho',
    license: 'all-rights-reserved',
    attributionRequired: false,
    tools: 'Nightloop (padrão embutido da ferramenta) + assistência de IA na edição do MIDI, com revisão final do autor.',

    /* Trilhas. "loop" pode ser null (arquivo inteiro em loop) ou
       { startSec, endSec } para um trecho específico — ainda não usado. */
    tracks: [
      {
        id: 'musica-menu-1',
        name: 'Tema de menu 1',
        purpose: 'menu e telas de navegação',
        src: 'assets/audio/music/musica-menu-1.ogg',
        durationSec: 174.9,
        lufs: -20.31,
        gainDb: 0,
        loop: null,
        sha256: '92be99ec881d9a7436245623a382c36fda344da8942acee9ccd72b4663a6c060',
        sources: 'dev/audio-src/menu/musica-menu-1.{wav,mid}'
      },
      {
        id: 'musica-lobby-1',
        name: 'Lobby de partida',
        purpose: 'criação e definições da sala de jogo (multiplayer)',
        src: 'assets/audio/music/musica-lobby-1.ogg',
        durationSec: 56.8,
        lufs: -20.35,
        gainDb: 0,
        loop: null,
        sha256: '78d5bb9c04fa812a797c5b3030648ba6220d48cbfd539dfd71abfb8ae9826780',
        sources: 'dev/audio-src/multiplayer/musica-lobby-1.{wav,mid}'
      },
      {
        id: 'musica-chefe-sudeste',
        name: 'Chefe do Sudeste',
        purpose: 'confronto com o chefe da região sudeste (campanha)',
        src: 'assets/audio/music/musica-chefe-sudeste.ogg',
        durationSec: 92.3,
        lufs: -20.29,
        gainDb: 0,
        loop: null,
        sha256: '1b75f79c978eca286bd227b4f3603f0c434138d4e67d7aebffc109825d4e0630',
        sources: 'dev/audio-src/chefes/musica-chefe-sudeste.{mid,wav}'
      }
    ],

    /* Tela -> faixa. null = silêncio (a cena ainda não tem música própria).
       A música da partida multiplayer ainda não existe; por isso as telas de
       jogo ficam mudas em vez de tocar a faixa errada. */
    scenes: {
      menu: 'musica-menu-1',
      profile: 'musica-menu-1',
      /* Alpha #22: 'campaign-hub' saiu (a campanha abre direto no mapa). */
      'campaign-map': 'musica-menu-1',
      'mp-mode': 'musica-lobby-1',
      'mp-setup': 'musica-lobby-1',
      'mp-theme': 'musica-lobby-1',
      'mp-wait': 'musica-lobby-1',
      boss: 'musica-chefe-sudeste',
      boot: null,
      setup: null,
      play: null,
      handoff: null,
      results: null,
      'profile-history': null,
      'match-detail': null,
      lan: null,
      'mp-play': null,
      'mp-alt-pick': null,
      'mp-alt-play': null,
      'mp-alt-end': null,
      'mp-alt-msg': null
    },

    /* Efeitos sonoros. Os gatilhos "correct", "wrong" e "timeout" já são
       emitidos pelo código (sfx:play); quando houver arquivos, basta cadastrar
       aqui com o mesmo cue. "stopMusic": corta a faixa corrente IMEDIATAMENTE
       antes de tocar (alpha 12 — som de derrota) e repetições do mesmo cue em
       menos de 2 s são ignoradas (dispara uma única vez). */
    sfx: [
      {
        cue: 'defeat',
        name: 'Som de derrota',
        purpose: 'one-shot disparado quando a derrota é definida (chefe da campanha e multiplayer 1x1); nunca no modo solo',
        src: 'assets/audio/sfx/som-derrota-1.ogg',
        durationSec: 13.3,
        lufs: -20.4,
        gainDb: 0,
        stopMusic: true,
        sha256: 'aebd640d4a40c21dadeb956df72ad18bc28c2246bbc3f44f733dbdf6b1b65412',
        sources: 'dev/audio-src/Derrota.wav'
      }
    ]
  };
})(typeof window !== 'undefined' ? window : this);
