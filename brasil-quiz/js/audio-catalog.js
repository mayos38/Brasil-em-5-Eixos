/* ============================================================
 * Cinco Brasis — Módulo 21: ÁUDIO | CATÁLOGO EDITÁVEL (rev. 8 — Alpha 25 + complemento 3: nivelamento, trilha do Tupã, ambiente separado, fades rápidos, SFX novos)
 *
 * ESTE É O ARQUIVO QUE VOCÊ EDITA NO DIA A DIA.
 * 1. Coloque a faixa em brasil-quiz/assets/audio/music/...
 * 2. Altere/adicione um item abaixo, mantendo "id" único.
 * 3. Atualize "revision" quando substituir um arquivo pelo mesmo caminho
 *    (evita que o navegador sirva versão antiga do cache).
 *
 * Caminhos sempre relativos à pasta brasil-quiz/. Sem URL remota nem "../".
 * Nivelamento (complemento nº 3): todas as faixas COM CENA miram -16,0 LUFS-I via
 * "gainDb" (não destrutivo — os arquivos não foram reprocessados); o campo "lufs"
 * guarda o valor MEDIDO de cada arquivo (BS.1770, gate -70/-10). Exceção: musica-lobby-1
 * (produção interna, padrão próprio -20,3 e SEM CENA) fica com gainDb 0. O teto prático
 * de boost é +2,8 dB no volume padrão do aparelho (clamp 0..1 do HTMLAudio — ver audio.js).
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
 *
 * Complemento Alpha 25 nº 2 (sem número novo — pedido do usuário):
 *   - 3 faixas novas ligadas: trilha-menu-5 (menu), trilha-combate-3 e
 *     trilha-combate-4 ("Chiptune Hard Boss Mode" é o NOME da música — combate
 *     normal, não chefe); 2 reservadas SEM CENA até o modo Blitz (M17):
 *     trilha-combate-blitz e trilha-boss-blitz;
 *   - grupo do menu ampliado: setup (jogar sozinho), daily (desafio diário) e
 *     telas de multiplayer mp-mode/mp-setup/mp-theme/mp-wait + pós-partida
 *     mp-alt-end/mp-alt-msg passam a tocar a MESMA rotação de 5 faixas do menu
 *     (supera o "lobby mudo" da alpha 25); partidas mantêm combate-1..4 e chefe
 *     mantém chefe-1/2; floresta acompanha o grupo ampliado dos menus;
 *   - vitória sobre o chefe dispara a cena results-win (trilha-vitoria) no
 *     momento do abate, mantendo até o voltar ao mapa (js/screens/campaign.js);
 *   - volumes: música com fator interno MUSIC_TRIM 0,85 (-1,4 dB) e SFX com
 *     META_SFX_GAIN 0,72 (+1,6 dB) — constantes em js/audio.js.
 *
 * Complemento Alpha 25 nº 3 (sem número novo):
 *   - NIVELAMENTO: lufs medidos + gainDb por faixa mirando -16,0 LUFS-I; a rotação
 *     para de dar saltos de volume entre faixas (tabela no plano
 *     docs/ALPHA25_COMPLEMENTO3_AUDIO_PLANO.md);
 *   - TRILHA DO TUPÃ: trilha-chefe-tupa (Psychronic — "Interstellar Dance", 520116)
 *     na cena dinâmica boss-norte, emitida por js/screens/campaign.js quando o desafio
 *     do chefe é da região Norte; demais regiões seguem a rotação chefe-1/2;
 *   - AMBIENTE SEPARADO DE SFX: seção própria "ambient" (floresta) — fator interno
 *     AMBIENT_TRIM em js/audio.js dá controle de volume preciso só do leito ambiente,
 *     independente dos efeitos; "sfx" fica com click/card-pick/cronometro;
 *   - FADES POR CENA: mapa "sceneFades" — partidas (play/mp-play/mp-alt-play/boss/
 *     boss-norte) saem em 800 ms e entram em 1200 ms (menu -> partida ~2 s no total,
 *     antes ~6,5-7 s); results/results-win/results-loss saem da faixa anterior em
 *     1000 ms. Demais transições mantêm os padrões de js/audio.js;
 *   - SFX: som-escolher-carta.mp3 reexportado com +35 dB (estava ~35 dB abaixo do
 *     clique — praticamente inaudível) e som-ambientacao-floresta.mp3 reexportado
 *     com +12 dB (bed audível; gainDb vai a 0). MP3 antigos preservados em
 *     dev/audio-src/sfx/pre-nivelamento/.
 * ============================================================ */
(function (global) {
  'use strict';

  global.BQ5_AUDIO_CATALOG = {
    version: 1,
    revision: 8,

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
        lufs: -13.02,
        gainDb: -3,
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
        lufs: -14.18,
        gainDb: -1.8,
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
        lufs: -13.76,
        gainDb: -2.2,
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
        lufs: -11.99,
        gainDb: -4,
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
        lufs: -9.01,
        gainDb: -7,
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
        lufs: -15.99,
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
        lufs: -12.1,
        gainDb: -3.9,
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
        lufs: -18.72,
        gainDb: 2.7,
        loop: null,
        license: 'pixabay-content-license',
        origin: 'Pixabay — Nick Panek, "Chiptune Anime Rock Fusion" (faixa 323319)',
        sha256: 'b22cbb2a91dac276472291678f240070c0cbc5192fdef94d94d631bac8ab89b7'
      },
      {
        id: 'trilha-chefe-tupa',
        name: 'Interstellar Dance',
        purpose: 'batalha do chefe da região Norte (Tupã) — cena dinâmica boss-norte, emitida por js/screens/campaign.js quando o desafio é da região norte; demais regiões seguem a rotação chefe-1/2',
        src: 'assets/audio/music/trilha-combate-chefe-tupa-psychronic-interstellar-dance-520116.mp3',
        durationSec: 245.5,
        lufs: -13.13,
        gainDb: -2.9,
        loop: null,
        license: 'pixabay-content-license',
        origin: 'Pixabay — Psychronic, "Interstellar Dance" (faixa 520116)',
        sha256: 'b4a4f46fbef9f0860e20e5ad6f0e488f441137c883e7399c1696f3474b7f9f9c'
      },
      {
        id: 'trilha-vitoria',
        name: 'Pixelate (Pixelated Dreams)',
        purpose: 'tela de resultados com desfecho "win" (evento audio:scene results-win)',
        src: 'assets/audio/music/trilha-vitoria-thatlofishow-pixelate-pixelated-dreams-313358.mp3',
        durationSec: 174.4,
        lufs: -14,
        gainDb: -2,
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
        lufs: -17.17,
        gainDb: 1.2,
        loop: null,
        license: 'pixabay-content-license',
        origin: 'Pixabay — moonwalk1, "Game Over (8-bit chiptune)" (faixa 164330)',
        sha256: '413cc021ff349191cdf3a74160f0c8de193cc279d23b5f849efe6fe5ac4fcd17'
      },
      {
        id: 'trilha-menu-5',
        name: 'Nostalgia',
        purpose: 'menu e telas de navegação (rotação ampliada — jogar sozinho, diário e lobbies MP também)',
        src: 'assets/audio/music/trilha-menu-5-joogs14-joogs-nostalgia-416302.mp3',
        durationSec: 223.1,
        lufs: -14.11,
        gainDb: -1.9,
        loop: null,
        license: 'pixabay-content-license',
        origin: 'Pixabay — joogs14, "Nostalgia" (faixa 416302)',
        sha256: '1abc8d795f4967a710dc845095b862e3c51795957fee8950200b3460f68d0fe3'
      },
      {
        id: 'trilha-combate-3',
        name: 'Hyperspace',
        purpose: 'telas de partida (solo, MP clássico e alternativo) — rotação',
        src: 'assets/audio/music/trilha-combate-3-joogs14-joogs-hyperspace-416314.mp3',
        durationSec: 246.0,
        lufs: -12.46,
        gainDb: -3.5,
        loop: null,
        license: 'pixabay-content-license',
        origin: 'Pixabay — joogs14, "Hyperspace" (faixa 416314)',
        sha256: 'efa5b74d200151232ad80fb1281fa8c6808bc56a38b99ee2e9da1b13cc416545'
      },
      {
        id: 'trilha-combate-4',
        name: 'Chiptune Hard Boss Mode',
        purpose: 'telas de partida (solo, MP clássico e alternativo) — rotação; "Boss hard" é o nome da música, uso é combate NORMAL (decisão do usuário)',
        src: 'assets/audio/music/trilha-combate-4-nickpanek-chiptune-hard-boss-mode-218071.mp3',
        durationSec: 125.5,
        lufs: -15.19,
        gainDb: -0.8,
        loop: null,
        license: 'pixabay-content-license',
        origin: 'Pixabay — Nick Panek, "Chiptune Hard Boss Mode" (faixa 218071)',
        sha256: '1f2cba481e0ea88979e8cbe521be50ae21f988e0d9ab8441c3ce5191984e56fa'
      },
      {
        id: 'trilha-combate-blitz',
        name: 'Pixel Menace',
        purpose: 'RESERVADA para o modo Blitz (M17, ainda não existe) — SEM CENA no momento; arquivo mantido em disco',
        src: 'assets/audio/music/trilha-combate-blitz-psychronic-pixel-menace-411365.mp3',
        durationSec: 159.6,
        lufs: -12.97,
        gainDb: -3,
        loop: null,
        license: 'pixabay-content-license',
        origin: 'Pixabay — Psychronic, "Pixel Menace" (faixa 411365)',
        sha256: 'f32b68a8c6d100be7eed39d69a44bef204f8090afcb54aa96e4cbf0b60959c99'
      },
      {
        id: 'trilha-boss-blitz',
        name: 'Progressive Malfunction',
        purpose: 'RESERVADA para o chefe exclusivo do modo Blitz (M17) — SEM CENA no momento; arquivo em disco como trilha-combate-chefe-eu-psychronic-progressive-malfunction-418709.mp3',
        src: 'assets/audio/music/trilha-combate-chefe-eu-psychronic-progressive-malfunction-418709.mp3',
        durationSec: 184.9,
        lufs: -11.95,
        gainDb: -4.1,
        loop: null,
        license: 'pixabay-content-license',
        origin: 'Pixabay — Psychronic, "Progressive Malfunction" (faixa 418709)',
        sha256: 'abcd79f187e768dc6e597a3a028bd564ac3e6f715aeda6feeace2ac1476a7f52'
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
         partida, diferente da partida anterior). Padrão para arrays não listados
          (boss-norte tem faixa única — a política padrão se aplica sem efeito). */
    sceneRotation: {
      menu: 'fixed-once',
      profile: 'fixed-once',
      'campaign-map': 'fixed-once',
      setup: 'fixed-once',
      daily: 'fixed-once',
      'mp-mode': 'fixed-once',
      'mp-setup': 'fixed-once',
      'mp-theme': 'fixed-once',
      'mp-wait': 'fixed-once',
      'mp-alt-end': 'fixed-once',
      'mp-alt-msg': 'fixed-once',
      play: 'no-repeat',
      'mp-play': 'no-repeat',
      'mp-alt-play': 'no-repeat',
      boss: 'no-repeat'
    },

    /* Fades de transição POR CENA (complemento nº 3): outMs = fade OUT da faixa
       anterior ao entrar nesta cena; inMs = fade IN da nova faixa. Valores ausentes
       caem nos padrões de js/audio.js (saída 3500 / entrada seguinte 3000 / primeira
       da sessão 5000). Partidas e resultados trocam mais rápido; a regra do autor
       segue valendo — nunca duas faixas soando ao mesmo tempo. */
    sceneFades: {
      play: { outMs: 800, inMs: 1200 },
      'mp-play': { outMs: 800, inMs: 1200 },
      'mp-alt-play': { outMs: 800, inMs: 1200 },
      boss: { outMs: 800, inMs: 1200 },
      'boss-norte': { outMs: 800, inMs: 1200 },
      results: { outMs: 1000 },
      'results-win': { outMs: 1000 },
      'results-loss': { outMs: 1000 }
    },

    /* Tela -> faixa (id único ou array para rotação). null = silêncio.
       Alpha 25: partida e chefe ganham música;
       resultados usam as cenas dinâmicas results-win/results-loss,
       disparadas por js/screens/results.js via evento "audio:scene" — e desde o
       complemento nº 2 também pela vitória sobre o chefe (js/screens/campaign.js).
       Complemento nº 2: o grupo do menu AMPLIA para setup/daily/lobbies MP/pós-
       partida alternativo (supera o "lobby mudo"); todas as cenas do grupo do
       menu compartilham o MESMO array de 5 faixas (transições internas seguem
       sem fade nem re-sorteio); partidas usam combate-1..4; chefe segue chefe-1/2.
       mp-alt-pick continua mudo (tela DENTRO da partida alternativo — as partidas
       mantêm exatamente o som que já existiam).
       Complemento nº 3: cena dinâmica boss-norte (faixa única do chefe Tupã, emitida
       por js/screens/campaign.js no desafio da região Norte) ao lado de
       results-win/results-loss. */
    scenes: {
      menu: ['trilha-menu-2', 'trilha-menu-1', 'trilha-menu-3', 'trilha-menu-4', 'trilha-menu-5'],
      profile: ['trilha-menu-2', 'trilha-menu-1', 'trilha-menu-3', 'trilha-menu-4', 'trilha-menu-5'],
      'campaign-map': ['trilha-menu-2', 'trilha-menu-1', 'trilha-menu-3', 'trilha-menu-4', 'trilha-menu-5'],
      setup: ['trilha-menu-2', 'trilha-menu-1', 'trilha-menu-3', 'trilha-menu-4', 'trilha-menu-5'],
      daily: ['trilha-menu-2', 'trilha-menu-1', 'trilha-menu-3', 'trilha-menu-4', 'trilha-menu-5'],
      'mp-mode': ['trilha-menu-2', 'trilha-menu-1', 'trilha-menu-3', 'trilha-menu-4', 'trilha-menu-5'],
      'mp-setup': ['trilha-menu-2', 'trilha-menu-1', 'trilha-menu-3', 'trilha-menu-4', 'trilha-menu-5'],
      'mp-theme': ['trilha-menu-2', 'trilha-menu-1', 'trilha-menu-3', 'trilha-menu-4', 'trilha-menu-5'],
      'mp-wait': ['trilha-menu-2', 'trilha-menu-1', 'trilha-menu-3', 'trilha-menu-4', 'trilha-menu-5'],
      'mp-alt-end': ['trilha-menu-2', 'trilha-menu-1', 'trilha-menu-3', 'trilha-menu-4', 'trilha-menu-5'],
      'mp-alt-msg': ['trilha-menu-2', 'trilha-menu-1', 'trilha-menu-3', 'trilha-menu-4', 'trilha-menu-5'],
      play: ['trilha-combate-1', 'trilha-combate-2', 'trilha-combate-3', 'trilha-combate-4'],
      'mp-play': ['trilha-combate-1', 'trilha-combate-2', 'trilha-combate-3', 'trilha-combate-4'],
      'mp-alt-play': ['trilha-combate-1', 'trilha-combate-2', 'trilha-combate-3', 'trilha-combate-4'],
      boss: ['trilha-chefe-1', 'trilha-chefe-2'],
      'boss-norte': ['trilha-chefe-tupa'],
      'results-win': 'trilha-vitoria',
      'results-loss': 'trilha-gameover',
      boot: null,
      results: null,
      handoff: null,
      'profile-history': null,
      'match-detail': null,
      lan: null,
      'mp-alt-pick': null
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
       cartas do chefe na campanha).
       Complemento nº 3: a floresta SAIU desta lista — virou item da seção "ambient"
       (leito ambiente com fator próprio, AMBIENT_TRIM em js/audio.js); aqui ficam só
       os efeitos dirigidos por código/cena. card-pick foi reexportado com +35 dB
       (a versão antiga estava ~35 dB abaixo do clique — praticamente inaudível). */
    sfx: [
      {
        cue: 'click',
        name: 'Clique de interface',
        purpose: 'todo botão com data-action (gancho único em js/ui.js dispatchAction)',
        src: 'assets/audio/sfx/som-clique-interface.mp3',
        durationSec: 0.71,
        lufs: -28.44,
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
        lufs: null, /* curto demais para o gate BS.1770; pico -5,3 dBFS (par do clique) */
        gainDb: 0,
        license: 'all-rights-reserved',
        origin: 'produção do usuário (entrega alpha 25); reexportado no complemento nº 3 com +35 dB a partir de dev/audio-src/sfx/som-escolher-carta.wav (MP3 antigo em dev/audio-src/sfx/pre-nivelamento/)',
        sha256: '6d3a5e1ea00654517a97c808e8767bbfef1521a59e8b8e6bacb2011689879448'
      },
      {
        cue: 'cronometro',
        name: 'Cronômetro da partida',
        purpose: 'rodada com relógio efetivo nos modos de partida (solo, diário, paradas/stage, MP clássico, alternativo e chefe): começa quando o tempo corre (após os 3 s de revelação no chefe) e encerra com a resposta registrada ou o tempo esgotado; dirigida por startLoopSfx/stopLoopSfx no código das telas',
        src: 'assets/audio/sfx/som-cronometro.mp3',
        durationSec: 60.0,
        lufs: -28.33,
        gainDb: -12,
        loop: false,
        license: 'all-rights-reserved',
        origin: 'produção do usuário (complemento alpha 25); fonte WAV em dev/audio-src/sfx/som-cronometro-studio.wav; MP3 160 kbps 44,1 kHz convertido pelo projeto',
        sha256: '1cfbb158c8c36b9cf5f5ce4cf08e81a20d8017c5d51988f0c69d03eab13a0bc8'
      },
      {
        cue: 'dano',
        name: 'Dano aplicado',
        purpose: 'impacto curto (~0,5 s) no momento em que o dano é aplicado na batalha do chefe (js/screens/campaign.js submit): acerto fere o chefe e erro/tempo esgotado fere o jogador — um único som para os dois lados, disparado junto do fx.hit; demais modos seguem sem fio por enquanto',
        src: 'assets/audio/sfx/som-dano-aplicado.mp3',
        durationSec: 0.5,
        lufs: -14.31,
        gainDb: 0,
        loop: false,
        license: 'all-rights-reserved',
        origin: 'arquivo do usuário já presente em assets/audio/sfx (cabeçalho 2021-01-24; nunca esteve catalogado); convertido no complemento nº 3 com -4,0 dB de margem — fonte em escala total e o LAME fazia overshoot (+2,58 dBFS no decode bruto), pico final -1,40 dBFS; WAV preservado em dev/audio-src/sfx/som-dano-aplicado.wav',
        sha256: 'c2309afeaedb21c3337dbd5ad34faec8eb50adbac1b145cf78c51c07852e4094'
      },
      {
        cue: 'ataque-tupa',
        name: 'Ataque do chefe Tupã',
        purpose: 'RESERVADO — SEM FIO no código por enquanto (decisão de 2027-01-01: apenas convertido e catalogado); candidato ao som do ataque do chefe da região Norte (Tupã) quando o fio for pedido',
        src: 'assets/audio/sfx/som-ataque-tupa.mp3',
        durationSec: 8.68,
        lufs: -25.66,
        gainDb: 0,
        loop: false,
        license: 'all-rights-reserved',
        origin: 'arquivo do usuário entregue em 2027-01-01; MP3 160 kbps 44,1 kHz, conversão fiel (sem ganho); WAV preservado em dev/audio-src/sfx/som-ataque-tupa.wav',
        sha256: '86247b116c7da04741a9ea8081504e8821039c1bb6e9aede4fb7d847caa2e089'
      }
    ],

    /* Leito de AMBIENTE (complemento nº 3): separado de "sfx" para dar controle de
       volume próprio e interno — js/audio.js aplica o fator AMBIENT_TRIM só a estes
       itens (independente do META_SFX_GAIN dos efeitos). Mesmo mecanismo de antes:
       loop:true + lista "scenes" = toca/para sozinho conforme a tela (syncAmbient);
       gainDb continua sendo o ajuste fino por item. O volume final também obedece ao
       interruptor de efeitos sonoros (sfxMuted), como já era testado. */
    ambient: [
      {
        cue: 'floresta',
        name: 'Ambientação de floresta',
        purpose: 'leito ambiente em loop nas telas do grupo dos menus (menu/profile/campaign-map — inclusive região em foco — e, desde o complemento nº 2, setup/daily/lobbies MP/pós-partida alternativo); NÃO toca em resultados nem partidas; bed sutil sob a música nivelada',
        src: 'assets/audio/sfx/som-ambientacao-floresta.mp3',
        durationSec: 168.3,
        lufs: -36.84,
        gainDb: 0,
        loop: true,
        scenes: ['menu', 'profile', 'campaign-map', 'setup', 'daily', 'mp-mode', 'mp-setup', 'mp-theme', 'mp-wait', 'mp-alt-end', 'mp-alt-msg'],
        license: 'all-rights-reserved',
        origin: 'produção do usuário (complemento alpha 25); reexportado no complemento nº 3 com +12 dB a partir de dev/audio-src/sfx/som-ambientacao-floresta-studio.wav (MP3 antigo em dev/audio-src/sfx/pre-nivelamento/)',
        sha256: '45fce8d8997adb340d84f51b9013b9c41a40c4672d3cc27913ce5b45fdac1f1a'
      },
      {
        cue: 'trovao-chuva',
        name: 'Trovão e chuva — chefe Tupã',
        purpose: 'leito ambiente RESERVADO para a batalha do chefe da região Norte (Tupã) — SEM CENA por enquanto (decisão de 2027-01-01: apenas convertido e catalogado); "loop": true já pronto — quando o fio for pedido, basta listar as cenas em "scenes" que o audio.js assume via screen:change',
        src: 'assets/audio/sfx/som-ambientacao-chefe-tupa-trovao-e-chuva.mp3',
        durationSec: 18.0,
        lufs: -26.81,
        gainDb: 0,
        loop: true,
        scenes: [],
        license: 'all-rights-reserved',
        origin: 'arquivo do usuário entregue em 2027-01-01 — nome original "som-ambientacao-chefe tupa- THUN_InsJ_Thunder_Very-Close_Rain_03.wav" (sugere biblioteca externa; licença a confirmar); MP3 160 kbps 44,1 kHz, conversão fiel (sem ganho); WAV preservado em dev/audio-src/sfx/',
        sha256: 'd4c5b1bd4dcb3853d3d05d6dd16d773e6227cb81e6a00774f0f10d2ec2f79d4e'
      }
    ]
  };
})(typeof window !== 'undefined' ? window : this);
