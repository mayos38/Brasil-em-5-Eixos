/* ============================================================
 * Cinco Brasis — Módulo 21: ÁUDIO | CATÁLOGO EDITÁVEL (rev. 5 — Alpha 25 + floresta/cronômetro)
 *
 * ESTE É O ARQUIVO QUE VOCÊ EDITA NO DIA A DIA.
 * 1. Coloque a faixa em brasil-quiz/assets/audio/music/...
 * 2. Altere/adicione um item abaixo, mantendo "id" único.
 * 3. Atualize "revision" quando substituir um arquivo pelo mesmo caminho
 *    (evita que o navegador sirva versão antiga do cache).
 *
 * Caminhos sempre relativos à pasta brasil-quiz/. Sem URL remota nem "../".
 * Loudness de referência do projeto: -20,3 LUFS-I (padrão das produções internas;
 * faixas Pixabay têm "lufs": null — não normalizadas nesta etapa).
 *
 * Alpha 25 (sons): menu/combate/chefe/vitória/derrota com trilhas do Pixabay;
 * SFX de clique e escolha de carta; lobby do MP mudo por decisão do usuário.
 * Cenas com VALOR ARRAY = rotação, conforme "sceneRotation" abaixo
 * (implementação em js/audio.js).
 *
 * Complemento Alpha 25 (sem número novo — pedido do usuário):
 *   - batalha: uma trilha é sorteada por partida e fica até o final; partidas
 *     consecutivas não repetem a mesma ('no-repeat');
 *   - menu: a faixa fixa (trilha-menu-2) toca apenas ao abrir o jogo; ao voltar
 *     à tela, sorteia outra sem repetir a fixa nem a anterior ('fixed-once').
 *
 * Complemento Alpha 25 — floresta/cronômetro (sem número novo — pedido do usuário):
 *   - SFX "floresta": ambiente em LOOP nas cenas de menu (menu/profile/campaign-map,
 *     inclusive região em foco); fora de resultados e partidas; volume baixo via gainDb.
 *   - SFX "cronometro": tocada por rodada nos modos de partida enquanto o relógio
 *     EFETIVO corre (após os 3 s de revelação no chefe; nas variações do multiplayer),
 *     encerrando com a resposta registrada ou o tempo esgotado — dirigida pelo código
 *     das telas via BQ5.audio.startLoopSfx('cronometro')/stopLoopSfx('cronometro').
 * ============================================================ */
(function (global) {
  'use strict';

  global.BQ5_AUDIO_CATALOG = {
    version: 1,
    revision: 5,

    /* Produção interna (M16-A): autoria/licença do que foi criado pelo autor. */
    author: 'Lucas Da Silva Coelho',
    license: 'all-rights-reserved',
    attributionRequired: false,
    tools: 'Nightloop (padrão embutido da ferramenta) + assistência de IA na edição do MIDI, com revisão final do autor.',

    /* Trilhas. "loop" pode ser null (arquivo inteiro em loop) ou
       { startSec, endSec } para um trecho específico — ainda não usado. */
    tracks: [
      {
        id: 'trilha-menu-1',
        name: 'Pixel Drift',
        purpose: 'menu e telas de navegação (rotação)',
        src: 'assets/audio/music/trilha-menu-1-thatlofishow-pixel-drift-pixel-dreams-313460.mp3',
        durationSec: 162.8,
        lufs: null,
        gainDb: 0,
        loop: null,
        license: 'pixabay-content-license',
        origin: 'Pixabay — thatlofishow, "Pixel Drift (Pixel Dreams)" (faixa 313460)',
        sha256: 'dc1356fbd155403990e39260dde3781ea3fc7cc517b76cdea41fb9152ed9812c'
      },
      {
        id: 'trilha-menu-2',
        name: 'Pixel Escape',
        purpose: 'menu e telas de navegação (rotação; FIXA na primeira entrada da sessão — decisão do usuário)',
        src: 'assets/audio/music/trilha-menu-2-thatlofishow-pixel-escape-pixel-dreams-313353.mp3',
        durationSec: 197.4,
        lufs: null,
        gainDb: 0,
        loop: null,
        license: 'pixabay-content-license',
        origin: 'Pixabay — thatlofishow, "Pixel Escape (Pixel Dreams)" (faixa 313353)',
        sha256: 'eab78a9f7f84280203022eca8784d72aaa5f77ef7021d883fcece0e82456a0d4'
      },
      {
        id: 'trilha-menu-3',
        name: 'Pixel Echo',
        purpose: 'menu e telas de navegação (rotação)',
        src: 'assets/audio/music/trilha-menu-3-thatlofishow-pixel-echo-pixel-dreams-313357.mp3',
        durationSec: 221.8,
        lufs: null,
        gainDb: 0,
        loop: null,
        license: 'pixabay-content-license',
        origin: 'Pixabay — thatlofishow, "Pixel Echo (Pixel Dreams)" (faixa 313357)',
        sha256: 'cad2b33c5b348f3e44ca6b3bf3e74d5f1954cff8b9d8eafae82616511814feb6'
      },
      {
        id: 'trilha-menu-4',
        name: 'Waiting Time',
        purpose: 'menu e telas de navegação (rotação)',
        src: 'assets/audio/music/trilha-menu-4-lesiakower-waiting-time-175800.mp3',
        durationSec: 134.9,
        lufs: null,
        gainDb: 0,
        loop: null,
        license: 'pixabay-content-license',
        origin: 'Pixabay — lesiakower, "Waiting Time" (faixa 175800)',
        sha256: '6b055457cbbef6dbddbd2ac6d95c12179235c8da0dae8babbd30749054797356'
      },
      {
        id: 'trilha-combate-1',
        name: 'Video Game Pixel',
        purpose: 'telas de partida (solo, MP clássico e alternativo) — rotação',
        src: 'assets/audio/music/trilha-combate-1-alex-morgan-video-game-pixel-chiptune-music-583271.mp3',
        durationSec: 146.9,
        lufs: null,
        gainDb: 0,
        loop: null,
        license: 'pixabay-content-license',
        origin: 'Pixabay — Alex Morgan, "Video Game Pixel (chiptune music)" (faixa 583271)',
        sha256: '89a0a2587b752a6fb54855d185a405905cdf7e3b4ef63fc98d6b25b5e038167b'
      },
      {
        id: 'trilha-combate-2',
        name: '416 — 8-bit chiptune instrumental for games',
        purpose: 'telas de partida (solo, MP clássico e alternativo) — rotação',
        src: 'assets/audio/music/trilha-combate-2-nickpanek-416-8-bit-chiptune-instrumental-for-games-339237.mp3',
        durationSec: 256.9,
        lufs: null,
        gainDb: 0,
        loop: null,
        license: 'pixabay-content-license',
        origin: 'Pixabay — Nick Panek, "416 - 8-bit chiptune instrumental for games" (faixa 339237)',
        sha256: '7255e2ecfdf046da86449b049346d4b2eac58819bd7099b01963c191f923776a'
      },
      {
        id: 'trilha-chefe-1',
        name: 'Retro Chiptune Adventure',
        purpose: 'batalha de chefe da campanha (rotação; substitui musica-chefe-sudeste na alpha 25)',
        src: 'assets/audio/music/trilha-combate-chefe-1-nickpanek-retro-chiptune-adventure-8-bit-video-game-music-318059.mp3',
        durationSec: 200.3,
        lufs: null,
        gainDb: 0,
        loop: null,
        license: 'pixabay-content-license',
        origin: 'Pixabay — Nick Panek, "Retro Chiptune Adventure 8-bit video game music" (faixa 318059)',
        sha256: '014bb8419459edcaeafb50944926da420f0a2090ad91e30b358a9973c9b5d3df'
      },
      {
        id: 'trilha-chefe-2',
        name: 'Chiptune Anime Rock Fusion',
        purpose: 'batalha de chefe da campanha (rotação; substitui musica-chefe-sudeste na alpha 25)',
        src: 'assets/audio/music/trilha-combate-chefe-2-nickpanek-chiptune-anime-rock-fusion-323319.mp3',
        durationSec: 110.0,
        lufs: null,
        gainDb: 0,
        loop: null,
        license: 'pixabay-content-license',
        origin: 'Pixabay — Nick Panek, "Chiptune Anime Rock Fusion" (faixa 323319)',
        sha256: 'b22cbb2a91dac276472291678f240070c0cbc5192fdef94d94d631bac8ab89b7'
      },
      {
        id: 'trilha-vitoria',
        name: 'Pixelate (Pixelated Dreams)',
        purpose: 'tela de resultados com desfecho "win" (evento audio:scene results-win)',
        src: 'assets/audio/music/trilha-vitoria-thatlofishow-pixelate-pixelated-dreams-313358.mp3',
        durationSec: 174.4,
        lufs: null,
        gainDb: 0,
        loop: null,
        license: 'pixabay-content-license',
        origin: 'Pixabay — thatlofishow, "Pixelate (Pixelated Dreams)" (faixa 313358)',
        sha256: '9a683dc85b2d652b193acdf2be821aa714bfe63408f7548292543632c8ce6590'
      },
      {
        id: 'trilha-gameover',
        name: 'Game Over (8-bit chiptune)',
        purpose: 'tela de resultados com desfecho "loss" (evento audio:scene results-loss); substitui o SFX de derrota na alpha 25',
        src: 'assets/audio/music/moonwalk1-game-over-8-bit-chiptune-164330.mp3',
        durationSec: 204.3,
        lufs: null,
        gainDb: 0,
        loop: null,
        license: 'pixabay-content-license',
        origin: 'Pixabay — moonwalk1, "Game Over (8-bit chiptune)" (faixa 164330)',
        sha256: '413cc021ff349191cdf3a74160f0c8de193cc279d23b5f849efe6fe5ac4fcd17'
      },
      {
        id: 'musica-lobby-1',
        name: 'Lobby de partida',
        purpose: 'produção interna; SEM CENA desde a alpha 25 (lobby do MP mudo por decisão do usuário) — arquivo mantido',
        src: 'assets/audio/music/musica-lobby-1.ogg',
        durationSec: 56.8,
        lufs: -20.35,
        gainDb: 0,
        loop: null,
        license: 'all-rights-reserved',
        origin: 'produção interna (Nightloop); fontes em dev/audio-src/multiplayer/',
        sha256: '78d5bb9c04fa812a797c5b3030648ba6220d48cbfd539dfd71abfb8ae9826780',
        sources: 'dev/audio-src/multiplayer/musica-lobby-1.{wav,mid}'
      }
    ],

    /* Política de rotação por cena (complemento Alpha 25):
       'fixed-once' — primeira entrada da sessão fixa na 1ª faixa do array; as
         seguintes sorteiam sem repetir a fixa nem a faixa anterior (menu).
       'no-repeat'  — primeira entrada fixa; as seguintes sorteam sem repetir a
         anterior, e a fixa pode voltar depois (batalha/chefe: uma trilha por
         partida, diferente da partida anterior). Padrão para arrays não listados. */
    sceneRotation: {
      menu: 'fixed-once',
      profile: 'fixed-once',
      'campaign-map': 'fixed-once',
      play: 'no-repeat',
      'mp-play': 'no-repeat',
      'mp-alt-play': 'no-repeat',
      boss: 'no-repeat'
    },

    /* Tela -> faixa (id único ou array para rotação). null = silêncio.
       Alpha 25: partida e chefe ganham música; lobby do MP fica mudo;
       resultados usam as cenas dinâmicas results-win/results-loss,
       disparadas por js/screens/results.js via evento "audio:scene". */
    scenes: {
      menu: ['trilha-menu-2', 'trilha-menu-1', 'trilha-menu-3', 'trilha-menu-4'],
      profile: ['trilha-menu-2', 'trilha-menu-1', 'trilha-menu-3', 'trilha-menu-4'],
      'campaign-map': ['trilha-menu-2', 'trilha-menu-1', 'trilha-menu-3', 'trilha-menu-4'],
      play: ['trilha-combate-1', 'trilha-combate-2'],
      'mp-play': ['trilha-combate-1', 'trilha-combate-2'],
      'mp-alt-play': ['trilha-combate-1', 'trilha-combate-2'],
      boss: ['trilha-chefe-1', 'trilha-chefe-2'],
      'results-win': 'trilha-vitoria',
      'results-loss': 'trilha-gameover',
      boot: null,
      setup: null,
      results: null,
      handoff: null,
      'profile-history': null,
      'match-detail': null,
      lan: null,
      'mp-mode': null,
      'mp-setup': null,
      'mp-theme': null,
      'mp-wait': null,
      'mp-alt-pick': null,
      'mp-alt-end': null,
      'mp-alt-msg': null
    },

    /* Efeitos sonoros. Os gatilhos "correct", "wrong" e "timeout" já são
       emitidos pelo código (sfx:play); quando houver arquivos, basta cadastrar
       aqui com o mesmo cue. "stopMusic": corta a faixa corrente IMEDIATAMENTE
       antes de tocar; repetições do mesmo cue em menos de 2 s são ignoradas.
       Campos novos (complemento alpha 25): "loop": true = SFX contínuo em loop;
       "scenes": cenas em que o loop toca automaticamente (dirigido por audio.js
       via screen:change — sem fio nas telas); "gainDb" agora é aplicado também aos
       one-shots. Cue sem "scenes" e com loop manual = controlado por
       startLoopSfx/stopLoopSfx (caso do cronômetro).
       Alpha 25: o cue "defeat" saiu do catálogo — a derrota passou a usar a
       cena dinâmica results-loss (faixa Game Over); os emits legacy viram
       no-op silencioso. O cue "click" é disparado por js/ui.js em todo botão
       com data-action; "card-pick" pela escolha de carta (modo alternativo e
       cartas do chefe na campanha). */
    sfx: [
      {
        cue: 'click',
        name: 'Clique de interface',
        purpose: 'todo botão com data-action (gancho único em js/ui.js dispatchAction)',
        src: 'assets/audio/sfx/som-clique-interface.mp3',
        durationSec: 0.71,
        lufs: null,
        gainDb: 0,
        license: 'all-rights-reserved',
        origin: 'produção do usuário (entrega alpha 25); fonte em dev/audio-src/sfx/som-clique-interface.wav',
        sha256: 'd6ab7e84c1a309e9942efbcd7f467f92a0a3b39e756c8e26cdbcfe486a9bf137'
      },
      {
        cue: 'card-pick',
        name: 'Escolher carta',
        purpose: 'escolha de carta no modo alternativo e nas cartas do chefe (campanha)',
        src: 'assets/audio/sfx/som-escolher-carta.mp3',
        durationSec: 0.42,
        lufs: null,
        gainDb: 0,
        license: 'all-rights-reserved',
        origin: 'produção do usuário (entrega alpha 25); fonte em dev/audio-src/sfx/som-escolher-carta.wav',
        sha256: 'c03390ec1b602b90946cdf7104c7a70f29f2457c08fe68b68af213a6681ad52c'
      },
      {
        cue: 'floresta',
        name: 'Ambientação de floresta',
        purpose: 'ambiente em loop nas telas de menu (menu/profile/campaign-map — mesmo grupo das trilhas, inclusive região em foco); NÃO toca em resultados nem partidas; volume baixo via gainDb para não competir com a música',
        src: 'assets/audio/sfx/som-ambientacao-floresta.mp3',
        durationSec: 168.1,
        lufs: null,
        gainDb: -14,
        loop: true,
        scenes: ['menu', 'profile', 'campaign-map'],
        license: 'all-rights-reserved',
        origin: 'produção do usuário (complemento alpha 25); fonte WAV em dev/audio-src/sfx/som-ambientacao-floresta-studio.wav; MP3 160 kbps 44,1 kHz convertido pelo projeto',
        sha256: '8a89d92a374b36da977a22315a724d335117885d69f14246f2dfb2a8cdcc02e4'
      },
      {
        cue: 'cronometro',
        name: 'Cronômetro da partida',
        purpose: 'rodada com relógio efetivo nos modos de partida (solo, diário, paradas/stage, MP clássico, alternativo e chefe): começa quando o tempo corre (após os 3 s de revelação no chefe) e encerra com a resposta registrada ou o tempo esgotado; dirigida por startLoopSfx/stopLoopSfx no código das telas',
        src: 'assets/audio/sfx/som-cronometro.mp3',
        durationSec: 60.0,
        lufs: null,
        gainDb: -12,
        loop: false,
        license: 'all-rights-reserved',
        origin: 'produção do usuário (complemento alpha 25); fonte WAV em dev/audio-src/sfx/som-cronometro-studio.wav; MP3 160 kbps 44,1 kHz convertido pelo projeto',
        sha256: '1cfbb158c8c36b9cf5f5ce4cf08e81a20d8017c5d51988f0c69d03eab13a0bc8'
      }
    ]
  };
})(typeof window !== 'undefined' ? window : this);
