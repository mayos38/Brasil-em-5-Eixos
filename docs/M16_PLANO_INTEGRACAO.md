# M16 — Plano de Integração Gradual (Arte + Áudio)

> **Estado atualizado em 2026-12-25** (os checkboxes abaixo permanecem como registro histórico do plano):
> - **Trilha A (Visual):** fiação e assets práticos concluídos na prática — a pixel art das alphas #14–#22 já está aplicada no jogo (botões 9-slice, painéis por eixo, personagens/mascotes com folhas de animação, mapas). Faltam: `tests/run_art_v8.py`, moods `happy`/`sad` separados, temas `cerrado`/`oceano` e checklist visual final.
> - **Trilha B (Áudio):** fase 5 concluída na essência (`audio-catalog.js` + `audio.js` + wiring mínimo no `main.js`/`menu.js`; sem `dev/audio-lab.html` nem `audio-wire.js` como arquivo próprio). Produzidas: 3 trilhas (X19) e 1 SFX de derrota (X20); `tests/run_audio.py` verde. Faltam: fases 6–7 (wire completo por eventos, demais cues), suíte V8 de áudio e as decisões de licença em `dev/AUDIO_PENDENCIAS.txt`.
> - Registro consolidado na linha do M16 no `PROGRESS.md`; assets cadastrados como X19–X22 no `docs/ASSET_CATALOG.md`.

> Criado em 2026-11-28; atualizado no mesmo dia para incluir o **áudio** como segunda subcamada do módulo. Objetivo: levar o M16 de "🟡 na árvore" a "✅ concluído" em etapas pequenas e reversíveis, sem tocar em engine/banco/pontuação/cronômetro/fluxo, e preservando a modularidade do projeto.

## Escopo do M16 (atualizado)

M16 = **camada de apresentação**, composta por duas subcamadas independentes:

- **M16-V — Visual** (`BQ5.art`): catálogo de artes, seleção/persistência local, temas visuais, laboratório `dev/art-lab.*`.
- **M16-A — Áudio** (`BQ5.audio`): catálogo de sons/músicas, reprodução (SFX + trilha), configurações locais.

Nenhuma subcamada depende da outra; ambas dependem apenas de `storage.js` e do barramento de eventos do `ui.js`. Nenhuma delas contém regra de jogo.

## Regras de modularidade (inegociáveis)

1. **Módulos de jogo nunca referenciam arquivos ou ids de som**: eles emitem eventos semânticos (`sfx:play`, `game:started`, …). Quem decide "quando toca" é um único arquivo.
2. **`BQ5.art` e `BQ5.audio` não importam nem chamam** engine, bank, campaign, multiplayer ou telas.
3. **Ponto único de acoplamento:** `js/audio-wire.js` (mapa evento → som). Trocar um som = editar catálogo/wiring; zero mudança em lógica de jogo.
4. **Chaves de storage separadas:** `bq5_art_selection_v1` e `bq5_audio_settings_v1`; nenhum estado compartilhado entre arte e áudio, nem com progresso/recorde.
5. **Novos eventos são aditivos e guardados** (`if (BQ5.ui.emit)`) — nunca alteram o retorno de APIs existentes. O total previsto em módulos alheios é ~8–10 linhas (Fase 7).
6. **UI de volume não faz parte do M16**: a API expõe `setEnabled`/`setVolumes` para consumo futuro pelo modal Opções ou pelo M20, quando esse módulo existir.

## Estado atual (verificado em 2026-11-28)

- M16-V existe e funciona isolado: `js/art-catalog.js`, `js/art.js`, `css/art.css`, `assets/art/` (12 SVGs), `dev/art-lab.*`.
- `index.html` **não** carrega o módulo; nenhum atributo `data-bq5-art-slot`.
- Bootstrap real atual = `dev/integrated-preview.js` (M15 intermediário): injeta o `index.html`, carrega todos os `<script src>` declarados e roda `bank.load()` → `menu.show()`. **Aceita apenas scripts com `src` — script inline em `index.html` quebra o preview.**
- Slots legados já reconhecidos pelo `apply()`: `.bq5-player-card__avatar` (avatar do menu) e `.bq5-companion__art` cujo pai tem `data-slot="player"|"companion"|"mascot"`.
- **Barramento de eventos já preparado para áudio** (descoberta da auditoria): `sfx:play {cue}` emitido por `js/screens/play.js`, `js/campaign.js`, `js/multiplayer/local.js` e `alt.js`; `game:started`/`game:finished` (com `outcome`: win/loss/draw) por setup/campaign/local/alt; `screen:change {from,to}` pelo `ui.js`.
- A identidade visual (§7) já assume **áudio offline OGG/MP3 compacto com licença documentada** — o M16-A é consistente com a documentação existente.

### ⚠️ Armadilhas encontradas na auditoria (visual)

1. **Tema navy:** `:root[data-bq5-theme="noite-cartografica"]` em `css/art.css` ainda usa a paleta antiga (#0A1220/#FFD23F). Como `BQ5.art.init()` aplica esse atributo no `<html>`, integrar sem corrigir **trocaria toda a UI oliva/dourado do M6 para navy**.
2. **Slot "pet":** os 3 contêineres de pet usam `data-slot="pet"`, que o `apply()` **não mapeia** — sem ação, o mascote nunca aparece nesses espaços.
3. **basePath dos assets (corrigida em 2026-11-28):** os caminhos do catálogo são relativos a `brasil-quiz/`. Quando a página é servida sob `/dev/` (preview integrado), o navegador resolve `assets/art/…` contra `/dev/assets/…` → **404** (confirmado no log de servidor ao iniciar o jogo: explorador, capivara e até o fallback). Solução aplicada: `BQ5.art.init({ basePath })` propagado a todos os `render()` do `apply()`; o preview passa `'../brasil-quiz/'`. O art-lab já usava `BASE = '../brasil-quiz/'` por render — agora o jogo usa o mesmo padrão. A mesma causa afetava os `<link>` injetados do head: `css/art.css` resolvia para `/dev/css/art.css` (**nunca carregava no preview**) e um duplicado do style.css 404ava. Correção: antes do dedupe, `injectShell()` reescreve hrefs relativos locais (`css/`, `assets/`, `data/`) com o prefixo `'../brasil-quiz/'` — mesmo padrão de `resolveSrc()`. Confirmado em navegador real (28/11): explorador e capivara com 200, art.css carregando.

## O que fica visível após a integração (fase 1 visual)

| Tipo do catálogo | Onde aparece no jogo real |
|---|---|
| `characters` (Explorador) | Avatar do menu + companheiro "player" (play, handoff, placar, LAN) |
| `mascots` (Capivara) | Companheiros "pet" (após corrigir os 3 slots) |
| `logos`, `backgrounds`, `icons`, `illustrations` | **Só no art-lab** — o jogo não tem esses slots ainda; aparecem quando uma tela futura consumir `BQ5.art.render()` |

---

# TRILHA A — Visual (M16-V)

## Fase 0 — Preparação (sem mudança de código)

- [ ] Subir `python -m http.server 8000` na raiz e abrir `http://localhost:8000/dev/art-lab.html`; confirmar que os SVGs atuais renderizam.
- [ ] No console do art-lab: `BQ5.art.check()` → deve retornar `{ ok: true, errors: [] }`.
- [ ] Remover o órfão `assets/art/icons/icone-vegetacao.svg` (eixo renomeado para Natureza em 2026-11-28; nenhum item do catálogo o referencia). Registrar a decisão no checkpoint.

## Fase 1 — Fiação do módulo visual no jogo (código só, zero arte nova)

Edições exatas:

1. **`brasil-quiz/index.html` — head:** `<link rel="stylesheet" href="css/art.css">` logo depois de `style.css`.
2. **`brasil-quiz/index.html` — scripts:** após `js/ui.js`, antes das telas:
   ```html
   <script src="js/art-catalog.js"></script>      <!-- módulo 16-V: catálogo -->
   <script src="js/audio-catalog.js"></script>    <!-- módulo 16-A: catálogo de som -->
   <script src="js/audio.js"></script>            <!-- módulo 16-A: BQ5.audio (deps: storage) -->
   <script src="js/art.js"></script>              <!-- módulo 16-V: BQ5.art (deps: storage, ui) -->
   ```
   (Áudio pode ser fiado na mesma fase; a ordem entre os quatro não importa — todos vêm depois de `storage`/`ui`.)
3. **`brasil-quiz/index.html` — slots de pet:** adicionar `data-bq5-art-slot="mascot"` nos 3 contêineres `#play-pet-slot`, `#handoff-pet-slot` e o pet do template `tpl-roster-item`. (Avatar do menu e companheiros "player" já funcionam via classes legadas.)
4. **`brasil-quiz/css/art.css` — corrigir tema padrão:** redefinir `:root[data-bq5-theme="noite-cartografica"]` com os tokens oliva/dourado atuais do `style.css` (bg #171B12, surface-1 #252C1C, surface-2 #343D27, border #536044, text-primary #F2F0E5, secondary/primary #E3B65C, primary-ink #0A1220). `cerrado` e `oceano` continuam como variações opcionais.
5. **`dev/integrated-preview.js` — init:** após a carga dos scripts (antes de `loadBank()`), uma chamada única com guarda:
   ```js
   // O preview serve a página sob /dev/; os assets vivem em brasil-quiz/ → basePath explícito.
   if (global.BQ5 && BQ5.art && typeof BQ5.art.init === 'function') { global.BQ5.art.init({ basePath: '../brasil-quiz/' }); }
   if (global.BQ5 && BQ5.audio && typeof BQ5.audio.init === 'function') { global.BQ5.audio.init(); }
   ```
   > Quando o M15 (`js/main.js`) existir, essas linhas migram para `main.js` e saem do preview.

Verificação da fase 1:
- [ ] `python tests/run_ui_structure.py` → manter **378 OK / 0 falhas** (scripts novos resolvem para arquivos reais; ordem config→…→ui preservada).
- [ ] `python dev/verify_integrated_preview.py` → **9/9**.
- [ ] Navegador real: avatar do menu mostra o Explorador provisório; pet mostra a Capivara; console sem 404 para art.css/art.js/audio.*.
- [ ] Checkpoint (regra atual: inclui `PROGRESS.md` + `PROGRESS_ANTIGO.md`).

## Fase 2 — Primeiros assets em pixel art (prioridade por visibilidade)

Fluxo padrão de cada asset: desenhar → exportar **PNG transparente** com o **mesmo nome de arquivo** do catálogo → aumentar `revision` → testar no art-lab (retrato, paisagem e ~3 tamanhos) → aprovar. O `fallback.svg` continua como rede de segurança.

| Ordem | Asset | Pasta / arquivo | Tamanho alvo | Por quê |
|---|---|---|---|---|
| 2.1 | Explorador (personagem) | `characters/explorador.svg` → `.png` | 48×48 px | Mais visível: menu + todos os companheiros "player" |
| 2.2 | Capivara cartográfica (mascote) | `mascots/capivara-cartografica.svg` → `.png` | 32–48 px | Pet em play/handoff/placar |
| 2.3 | 5 ícones de eixo | `icons/icone-*.svg` → `.png` | 16×16 px (mono) | Rápidos; só aparecem no jogo quando uma tela consumir slots de ícone — hoje são do lab |
| 2.4 | Logo | `branding/logo-brasil5eixos.svg` → `.png` ou SVG | texto + glifo | Não exige desenho: fonte Silkscreen já é pixel |
| 2.5 | Fundo noite-cartográfica | manter SVG/CSS; **raster opcional** | tileable 32×32 px | CSS do M6 já dá o fundo; não criar cena raster em v1 |

**Status (2026-11-28):** item **2.2 Capivara** concluído pelo usuário no Piskel — PNG de 32×64 RGBA registrado como `mascots/capivara-cartografica.png` (catálogo: `src` + 3 moods → `.png`, `revision` 1→2; SVG provisório removido). O art-lab ganhou zoom inteiro (máx. 8×) para sprites (`zoomPixel()`) + `image-rendering: pixelated` em `art-lab.css`: antes, a PNG aparecia no tamanho natural e "minúscula" na prévia. Pendentes: 2.1 Explorador, 2.3 ícones de eixo, 2.4 logo, 2.5 fundo (opcional).

Notas de cadastro: alterar `src` para `.png` nos itens + subir `revision`; preencher `origin: 'Criação interna'` e `license: 'Criação interna — sem dependência externa'`. Ao terminar a fase 2, adicionar `image-rendering: pixelated;` à regra `.bq5-art__image` do `art.css` (hoje existe só no art-lab).

## Fase 3 — Moods e polimento visual

- [ ] Variantes de estado (`idle`, `happy`, `sad`) como arquivos separados; v1 pode manter os três estados apontando para o mesmo arquivo.
- [ ] Testar as variações de tema `cerrado`/`oceano` como skins opcionais (contraste AA mantido).
- [ ] Verificar `prefers-reduced-motion` e telas <600 px com os sprites em escala real.
- [ ] (Opcional) slots de ícone/logo em tela futura via `data-bq5-art-slot="icon"|"logo"`, reaplicando `BQ5.art.apply(document)` após listas dinâmicas.

## Validação da Trilha A

- [ ] Recriar os testes ausentes do M16-V portados para o harness V8 (`tests/harness.py`): estrutura do catálogo/caminhos (~85 verificações) + runtime da API/persistência (~11 asserções). Nome sugerido: `tests/run_art_v8.py`.
- [ ] Checklist visual em navegador real (desktop, celular retrato e paisagem): menu → play → handoff → placar; troca de tema no lab sem afetar o jogo salvo.

---

# TRILHA B — Áudio (M16-A)

## 1. Lista completa de sons (catálogo-alvo)

Convenção: `assets/audio/sfx/*.ogg` e `assets/audio/music/*.ogg`. Item só entra no catálogo quando o arquivo existir (`BQ5.audio.check()` valida).

### Sons de interface (UI)
| id | Descrição | Gatilho (evento) | Status |
|---|---|---|---|
| `ui-click` | Clique/confirmar botão primário | ações confirmadas (wiring por `screen:change` + ações futuras) | criar na Fase 5 |
| `ui-select` | Seleção de alternativa/chip (tick curto) | seleção em setup/play | reserva (sem evento hoje) |
| `ui-back` | Voltar/cancelar | ação `back` | reserva |
| `nav-transition` | "whoosh" de troca de tela | `screen:change` | pronto p/ Fase 6 |

### Sons de partida (solo, etapas da campanha, multiplayer clássico)
| id | Descrição | Gatilho | Status |
|---|---|---|---|
| `sfx-correct` | Acerto | `sfx:play {cue:'correct'}` | **já emitido** → Fase 6 |
| `sfx-wrong` | Erro | `sfx:play {cue:'wrong'}` | **já emitido** → Fase 6 |
| `sfx-timeout` | Tempo esgotado (sem resposta) | `sfx:play {cue:'timeout'}` | **já emitido** → Fase 6 |
| `sfx-timer-warning` | Tique de alerta nos últimos segundos | *(não existe evento do relógio)* | **futuro opcional** — só se um evento for adicionado ao engine; não resolver por polling (quebraria a modularidade) |

### Sons de combate com HP (modo alternativo + chefe da campanha)
| id | Descrição | Gatilho | Status |
|---|---|---|---|
| `sfx-damage-dealt` | Dano causado ao oponente/chefe | `sfx:damage {target}` *(novo emit)* | Fase 7 |
| `sfx-damage-received` | Dano sofrido pelo jogador | `sfx:damage {target:'player'/'me'}` *(novo emit)* | Fase 7 |
| `sfx-low-hp` | Próximo da morte (HP ≤ 20% do máx., constante no wiring) | derivado de `sfx:damage` | Fase 7 |
| `sfx-vulnerable-hit` | Acerto em carta vulnerável (bônus) *(nice-to-have)* | `sfx:damage {vuln:true}` | Fase 7 (opcional) |
| `sfx-boss-intro` | Chefe aparece | `screen:change → 'boss'` | pronto p/ Fase 6 |

### Desfechos e jingles
| id | Descrição | Gatilho | Status |
|---|---|---|---|
| `jingle-victory` | Vitória (fanfarra ascendente) | `game:finished {outcome:'win'}` / chefe derrotado | **já emitido** → Fase 6 (+ emit do chefe na Fase 7) |
| `jingle-defeat` | Derrota (sting descendente) | `game:finished {outcome:'loss'}` / HP do jogador a zero | idem |
| `jingle-draw` | Empate (neutro, 2 notas) | `game:finished {outcome:'draw'}` | **já emitido** → Fase 6 |
| `jingle-end-solo` | Fim de partida solo/etapa (revelação de pontuação; sem vitória/derrota) | `game:finished` sem `outcome` | **já emitido** → Fase 6 |
| `sfx-checkpoint` | Checkpoint da sequência do chefe atingido *(nice-to-have)* | `sfx:checkpoint` *(novo emit, opcional)* | Fase 7 (opcional) |

### Músicas (loops contínuos)
| id | Descrição | Zona (via `screen:change`) |
|---|---|---|
| `music-menu` | Trilha de menu/hub (calma, loop) | `menu`, `setup`, `campaign`, `mp-mode`, `mp-setup`, `mp-theme`, `lan`, `handoff` |
| `music-play` | Tensão de partida (loop) | `play`, `mp-play`, `mp-alt-pick`, `mp-alt-play` |
| `music-boss` | Combate contra chefe (intensa, loop) | `boss` |

Em `results`/fim: **parar a música** e tocar o jingle correspondente.

### Reserva para modos futuros ("redundantes", como pedido)
Documentados aqui; entram no catálogo somente quando o modo existir e o arquivo for criado:
- **M17 Blitz:** `sfx-blitz-start`, `sfx-blitz-tick` (pontos de desafio).
- **M19 Recompensas/Conquistas/Marcos:** `jingle-unlock`, `jingle-achievement`, `sfx-reward`.
- **M20 Perfil:** `ui-profile-save` (feedback de nome/avatar).

## 2. Arquitetura da camada de áudio

Arquivos novos:
| Arquivo | Responsabilidade |
|---|---|
| `brasil-quiz/js/audio-catalog.js` | Catálogo editável (mesmo padrão do art): ids, arquivos, categoria, loop, origem/licença, `revision`. |
| `brasil-quiz/js/audio.js` | Serviço `BQ5.audio`: reprodução, trilha, volumes, persistência. Depende só de `storage.js`. **Não conhece regras de jogo.** |
| `brasil-quiz/js/audio-wire.js` | **Único ponto de acoplamento**: assina eventos do barramento e dispara sons. Carregado por último (após telas). |
| `brasil-quiz/assets/audio/sfx/`, `assets/audio/music/` | Arquivos OGG/WAV locais, com licença documentada no catálogo. |
| `dev/audio-lab.html` (+ js/css) | Página de teste isolada: lista todos os ids com botão "tocar" — útil para produzir e validar sons manualmente (bypassa a política de autoplay). |

API pública (`BQ5.audio`) — rascunho:
- `init()` — carrega configurações salvas; cria/retoma o `AudioContext` **somente no primeiro gesto do usuário** (política de autoplay dos navegadores; todos os gatilhos reais já partem de cliques/respostas).
- `play(id, {volume})` — SFX one-shot (permite sobreposição de instâncias).
- `startMusic(id)` / `stopMusic()` / `currentMusic()`.
- `setEnabled(bool)`, `setVolumes({master, music, sfx})` — persistem em `bq5_audio_settings_v1` via `BQ5.storage` (nunca grava direto no localStorage).
- `check()` — valida ids/arquivos do catálogo.

Esquema do catálogo:
```js
global.BQ5_AUDIO_CATALOG = {
  version: 1, revision: 1,
  defaults: { enabled: true, masterVolume: 0.8, musicVolume: 0.6, sfxVolume: 0.9 },
  sounds: [
    { id: 'ui-click', name: 'Clique de botão', file: 'assets/audio/sfx/ui-click.ogg', category: 'ui' },
    { id: 'sfx-correct', name: 'Acerto', file: 'assets/audio/sfx/correct.ogg', category: 'gameplay' }
    /* …um item por som da tabela acima */
  ],
  music: [
    { id: 'music-menu', name: 'Trilha — Menu', file: 'assets/audio/music/menu-loop.ogg', loop: true }
  ]
};
```

## 3. Mapa de wiring (`js/audio-wire.js`) — o único acoplamento

| Evento | Detalhe relevante | Som disparado | Origem do evento |
|---|---|---|---|
| `sfx:play` | `{cue}` | correct / wrong / timeout | play, campaign (etapas), local, alt — **já existe** |
| `screen:change` | `{to}` | zona de música + `nav-transition`; `boss` → `sfx-boss-intro` + troca para `music-boss` | ui.js — **já existe** |
| `game:started` | `{mode}` | trocar trilha (solo/etapa→`music-play`) | setup/campaign/local — **já existe** |
| `game:finished` | result.`outcome` | vitória / derrota / empate / fim solo + parar música | local, alt, play → results — **já existe** |
| `sfx:damage` | `{target, dealt, remaining}` *(novo)* | `damage-dealt`/`received` + `low-hp` se `remaining/max ≤ 0.2` | campaign (chefe) e alt — **Fase 7** |
| `sfx:combat-over` | `{outcome:'win'\|'loss'}` *(novo)* | jingle de vitória/derrota do chefe | campaign — **Fase 7** |
| `sfx:checkpoint` | — *(novo, opcional)* | `sfx-checkpoint` | campaign — **Fase 7 (opcional)** |

## 4. Mudanças aditivas em módulos alheios (~8–10 linhas guardadas no total; o único toque fora do M16)

- **`js/campaign.js` — dentro de `answer()` da luta do chefe** (onde o dano já é calculado, ~linhas 497–532):
  - após `F.boss.damage(...)`: `BQ5.ui.emit('sfx:damage', { target: 'boss', dealt: db.dealt, remaining: F.boss.get('boss'), max: F.bossFullMax })`
  - após `F.player.damage(...)`: idem com `target: 'player'`.
  - quando `over === 'win'`: emit `'sfx:combat-over' {outcome:'win'}`; `over === 'loss'` → `{outcome:'loss'}`.
  - (opcional) quando `checkpointHit`: emit `'sfx:checkpoint'`.
- **`js/multiplayer/alt.js` — após a atualização de HP por rodada** (~linha 612, `A.hp.restore(hpTotals)`): emitir `sfx:damage` para o lado que sofreu dano naquela rodada (`{target:'me'|'opp', dealt, remaining}`). Cada cliente dispara localmente ao processar o evento remoto — cada um ouve **o próprio** dano.

Todas as linhas guardadas: `if (BQ5.ui && typeof BQ5.ui.emit === 'function')`. Nenhum retorno de API existente muda; os testes atuais continuam verdes por construção.

## 5. Dicas para produzir os sons manualmente (estilo pixel/8-bit)

**Ferramentas gratuitas:**
- **BFXR** (bfxr.net, no navegador) e **sfxr** — geradores de SFX retrô; exportam WAV. Perfeitos para o estilo do jogo: ondas quadrada/serra, decay rápido, sem reverb.
- **BeepBox** (beepbox.co) — composição chiptune simples no navegador para as trilhas-loop.
- Conversão final para OGG com ffmpeg (`ffmpeg -i in.wav out.ogg`) ou conversor online; WAV curto mono 16-bit também é aceitável para SFX pequenos (preferir OGG para música, por tamanho).

**Guias práticos:**
| Tipo | Duração alvo | Observação de estilo |
|---|---|---|
| UI (click/select/back) | 50–200 ms | "blip" curto; select = tom mais agudo que click |
| Acerto / erro / timeout | 150–350 ms | acerto = arpejo ascendente de 2–4 notas; erro = "buzz" descendente; timeout = tick seco + queda |
| Dano causado / sofrido | 100–300 ms | "thump" grave (causado) vs. "hit" mais agudo (sofrido); diferenciar por pitch, não só volume |
| Próximo da morte | 200–400 ms | alarme ascendente rápido (2–3 notas), discreto — toca a cada dano que cruzar o limiar, não em loop |
| Vitória / derrota / empate | 1.5–3 s | vitória = fanfarra maior ascendente; derrota = descendente menor; empate = 2 notas neutras |
| Músicas (loops) | 15–40 s | **loop perfeito** (começo/fim se encaixam); menu calma, play tensão média, boss intensa; sem picos acima dos SFX (padrão: musicVolume 0.6, sfxVolume 0.9) |

**Orçamento de tamanho (local, sem CDN):** ~30–120 KB por SFX (OGG); ~150–450 KB por trilha de 20–40 s a ~96 kbps. Total da camada < 2 MB — tranquilo para o jogo offline.

**Higiene:** normalizar loudness dos SFX (~-3 dB de pico) para que nenhum som estoure; manter nomes em minúsculas com hífens, iguais ao `id` do catálogo; registrar `origin: 'Criação interna'` e `license` em cada item (regra §7 da identidade).

## 6. Fases da Trilha B

### Fase 5 — Infraestrutura de áudio (sem mudança no jogo)
- [ ] Criar `js/audio-catalog.js`, `js/audio.js`, `dev/audio-lab.html`; fiar os dois scripts em `index.html` (já previsto na Fase 1, item 2).
- [ ] Produzir e testar **só os sons de UI** (`ui-click`, `nav-transition`) no audio-lab; aprovar estilo antes de produzir o resto.
- [ ] `BQ5.audio.check()` verde + config persistida em `bq5_audio_settings_v1`.

### Fase 6 — Wiring com eventos já existentes (zero mudança em módulos alheios)
- [ ] Implementar `js/audio-wire.js` com: `sfx:play` → correct/wrong/timeout; `game:finished` → vitória/derrota/empate/fim solo; `screen:change` → zonas de música + `nav-transition` + `sfx-boss-intro`.
- [ ] Produzir os sons correspondentes (`sfx-correct/wrong/timeout`, jingles, 3 trilhas) e testar no navegador real: solo (acerto/erro/tempo), clássico 1x1, chefe da campanha (aparece com intro).

### Fase 7 — Emits aditivos (chefe + HP do modo alternativo)
- [ ] Aplicar as linhas guardadas em `js/campaign.js` e `js/multiplayer/alt.js` (seção 4 deste plano).
- [ ] Produzir `sfx-damage-dealt/received`, `sfx-low-hp` (+ opcionais `sfx-vulnerable-hit`, `sfx-checkpoint`).
- [ ] Testar: duelo alternativo com dano nos dois lados, alarme de HP baixo em cada cliente; luta do chefe completa (dano aos dois lados + jingle de desfecho).

### Fase 8 — Polimento e fechamento da Trilha B
- [ ] Suíte `tests/run_audio_v8.py` no harness V8 com **stub mínimo de WebAudio**: valida catálogo/`check()`, persistência de config via storage stub e o mapa evento→som (lógica pura do wiring). Reprodução real fica na checklist manual.
- [ ] Checklist manual em navegador: clique → som; acerto/erro/tempo; dano + low-hp nos dois clientes; chefe completo; troca de música menu→play→boss→results sem artefato de loop; `setEnabled(false)` silencia tudo.
- [ ] (Futuro, fora do M16) consumo da API pelo modal Opções ou M20 — quando esses existirem.

---

# Fechamento do M16 (Trilha A + Trilha B)

Critérios para marcar o módulo como ✅ no `PROGRESS.md`:
- [ ] **Visual:** Fases 0–3 concluídas; suíte `tests/run_art_v8.py` verde; checklist visual em navegador real.
- [ ] **Áudio:** Fases 5–7 concluídas; `BQ5.audio.check()` verde; `tests/run_audio_v8.py` verde; checklist sonoro em navegador real (incluindo multiplayer com dois clientes).
- [ ] **Documentação:** linha do M16 no `PROGRESS.md` atualizada para incluir `js/audio-catalog.js + audio.js + js/audio-wire.js + assets/audio/`; cada arquivo de som e arte registrado em `docs/ASSET_CATALOG.md` (origem, autoria, licença, SHA-256); atributos `data-bq5-art-slot` anotados no `UI_CONTRACT.md`.
- [ ] **Checkpoint** final com os dois PROGRESS.md na raiz.

## Dicas de pixel art para quem não é artista

**Ferramentas (todas gratuitas):**
- **Piskel** (piskelforge.com ou app) — roda no navegador, ideal para começar; exporta PNG transparente.
- **LibreSprite** — desktop, similar ao Aseprite sem custo. Paletas prontas: site Lospec.

**Regras que fazem o resultado parecer "feito por profissional":**
1. **Trabalhe no tamanho final**: canvas de 16–48 px e zoom de 500–1000%. Nunca comece em 512 px e depois reduza.
2. **Paleta fechada: 4–7 cores por sprite**, tiradas da própria identidade do jogo:
   - escuras: `#171B12` (contorno/fundo), `#252C1C`, `#343D27`
   - clara: `#F2F0E5` (destaque/olhos)
   - dourado: `#E3B65C` **apenas como acento** (bússola, mapa, detalhe) — nunca em área grande
   - + 1 cor de eixo/bioma por asset (ex.: terra `#C97B5A` para o corpo da capivara).
3. **Contorno de 1 px** na cor mais escura ao redor da silhueta — é o que dá o "ar" de pixel art.
4. **Sombreamento simples**: um tom mais escuro na borda inferior/direita (luz vinda do canto superior esquerdo). Sem gradientes, sem anti-aliasing.
5. **Teste reduzindo**: se a silhueta não é reconhecível no tamanho de exibição (~48–64 px), simplifique mais — menos detalhe = melhor leitura.

**Receitas rápidas (mínimo de desenho):**
- **Explorador (48×48):** chapéu = barra horizontal larga; cabeça = quadrado; corpo = trapézio; mochila = retângulo atrás; bússola dourada = círculo de 4 px no peito. ~5 cores.
- **Capivara (32–48 px):** corpo = retângulo arredondado; cabeça com duas "orelhas" de 1 px; olhos = 2 pixels; patas = 4 retângulos curtos; mapa dourado minúsculo na pata dianteira (é a capivara *cartográfica*). ~5 cores.
- **Ícones de eixo (16×16, monocromáticos):** um glifo só na cor do eixo — Cultura: tambor/máscara; Economia: moeda/balança; Animais: pata; Natureza: folha/árvore; Cidades: torre. Monocromático = muito mais fácil e consistente.
- **Logo:** não precisa de desenho — "CINCO BRASIS" em Silkscreen + glifo de bússola pixelado ao lado; exportar como SVG ou PNG.
- **Fundo:** não desenhar cena. Se quiser textura, um *tile* de 32×32 com linhas topográficas a ~10% de opacidade sobre `#171B12`; a regra da identidade já prefere CSS antes de arquivo (o fundo do M6 já cumpre isso).

**Moods depois:** primeiro aprove o sprite base; só então faça `happy` (brilho + cauda/orelha erguida) e `sad` (orelhas caídas / lágrima de 1 px), cada um em arquivo separado conforme o catálogo.
