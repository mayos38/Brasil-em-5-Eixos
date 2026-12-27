# ASSET CATALOG — Cinco Brasis

> Catálogo oficial dos recursos visuais, sonoros e tipográficos do projeto.
> Criado no **Módulo 5.5** (planejamento de assets e identidade visual).
> Regra: nenhum asset é marcado como "existente" sem o arquivo correspondente em disco.
> Este catálogo documenta; ele não contém imagens, fontes nem áudio. A implementação CSS dos itens B4–B6 é referenciada, não armazenada como asset.

## 1. Convenções gerais

### Formatos aceitos
| Tipo | Formato preferido | Alternativa | Observação |
|------|-------------------|-------------|------------|
| Logotipo / ícones / elementos vetoriais | **SVG** | — | editável, escala infinita, cores via `currentColor` quando possível |
| Imagens raster (ilustrações, fundos) | **WebP** ou **AVIF** | PNG | PNG só quando transparência simples ou compatibilidade justificar; sem JPEG para UI |
| Fontes locais | **WOFF2** | WOFF | licença documentada obrigatoriamente nesta tabela |
| Música de fundo / SFX offline | **MP3 (128 kbps)** ou **OGG Vorbis** | WAV curto (< 2 s) para SFX | tudo local, sem streaming; tamanhos alvo: música ≤ 1,5 MB/faixa, SFX ≤ 60 KB |
| Mapas interativos | **SVG** (regiões como `<path>` com `data-regiao`) | PNG estático para fallback | o SVG regional é a base da tela de campanha (módulo 12) |

### Nomenclatura
- Somente letras minúsculas, números e hífens.
- Nome descritivo: `<tipo>-<tema>-<variante>.<ext>`.
- Proibidos nomes genéricos (`imagem1`, `final2`, `novo-logo`).
- Exemplos válidos: `logo-brasil5eixos.svg`, `icone-tema-cultura.svg`, `mapa-regiao-norte.svg`, `sfx-acerto.ogg`, `musica-menu-ambiental.mp3`.

### Origem e licença (obrigatório por asset)
Cada linha do catálogo deve registrar: **origem** (criado internamente / fonte externa), **autoria**, **licença** e **atribuição** quando exigida. Recursos externos sem licença identificada ficam na categoria "Licença ou origem ainda não definida" e **não podem ser usados**.

### Offline-first
- Todos os assets em caminhos relativos a partir da raiz do jogo (`assets/...`).
- Sem CDNs, sem imagens remotas, sem fontes hospedadas externamente.
- Elementos decorativos simples (gradientes, formas, linhas topográficas sutis) devem ser feitos **em CSS** quando mais eficiente do que um arquivo separado — ver `docs/IDENTIDADE_VISUAL.md`, seção de padrões técnicos.

## 2. Inventário do que JÁ EXISTE (verificado em disco, Módulo 5.5)

| # | Recurso | Localização | Formato | Status | Observação |
|---|---------|-------------|---------|--------|------------|
| E1 | Rota da campanha (silhueta estilizada do Brasil + linha tracejada Norte→Sul) | embutida em `brasil-quiz-prototipo.html` (bloco `<svg viewBox="0 0 400 300">`) | SVG inline | **Existe, porém embutida** | Não é um arquivo de asset. Recomenda-se extrair para `assets/maps/` no módulo 7+; **não mover agora**. Serve de referência cartográfica da campanha |
| E2 | Paleta e tipografia do protótipo (tema escuro navy + amarelo, fonte system-ui) | embutidas em `brasil-quiz-prototipo.html` | CSS inline | **Existe, porém embutida** | Base de continuidade da identidade provisória; documentada em `docs/IDENTIDADE_VISUAL.md`. Não substituir — evoluir |
| E3 | Arquivos de imagem / ícone / fonte / mapa / áudio como arquivos | — | — | **Nenhum existe** | Verificado por varredura da árvore do projeto (sem `<img>`, `data:`, `@font-face`, `url()`, `<audio>`/`<video>` fora dos itens E1/E2) |

Conclusão do inventário: o projeto hoje **não possui nenhum arquivo de asset independente**. A identidade visual atual vive inteira dentro do protótipo HTML.

## 3. Necessários para o BETA (Módulos 6–11)

| # | Asset | Pasta-alvo | Formato | Prioridade | Status | Origem / licença |
|---|-------|-----------|---------|------------|--------|------------------|
| B1 | Logotipo provisório ("Cinco Brasis") | `assets/images/branding/` (`logo-brasil5eixos.svg`) | SVG | Alta (Beta) | **Aguardando criação** — desenhar no módulo 7 ou antes, a partir da identidade de `docs/IDENTIDADE_VISUAL.md`; sem download externo | Interna / por definir na criação |
| B2 | Ícones dos cinco temas: cultura, economia, animais, natureza, cidades (5 arquivos) | `assets/icons/` (`icone-tema-cultura.svg`, …) | SVG | Alta (Beta) | **Aguardando criação** — silhuetas simples de 1 linha, preenchimento `currentColor` para herdar a cor do tema | Interna / por definir na criação |
| B3 | Ícones básicos de navegação: início, partida/jogar, configuração, resultados, campanha (mapa), voltar | `assets/icons/` (`icone-nav-inicio.svg`, …) | SVG | Alta (Beta) | **Aguardando criação** — mesma família visual dos ícones de tema (traço 2px, cantos arredondados) | Interna / por definir na criação |
| B4 | Elementos visuais de botões e cartões (bordas, raios, sombras, estados) | — (CSS em `brasil-quiz/css/style.css`) | CSS puro | Alta (Beta) | **Implementado no Módulo 6** — sem arquivo de asset independente | n/a (código próprio) |
| B5 | Fundo principal e elementos decorativos essenciais (gradiente navy, linhas topográficas sutis) | — (CSS em `brasil-quiz/css/style.css`); textura opcional futura em `assets/images/backgrounds/` | CSS (+ WebP se necessário) | Alta (Beta) | **Implementado em CSS no Módulo 6** — arquivo raster continua opcional e não existe | Interna / código próprio |
| B6 | Indicadores de feedback de acerto/erro (check/cross) | — (pseudoelementos em `brasil-quiz/css/style.css`); SVG local é alternativa futura | CSS/SVG | Média (Beta) | **Implementado provisoriamente em CSS no Módulo 6** — não há arquivos SVG independentes | Interna / código próprio |

## 4. Planejado para versões FUTURAS (pós-Beta)

| # | Asset | Pasta-alvo | Formato | Status | Origem / licença |
|---|-------|-----------|---------|--------|------------------|
| F1 | Mapas regionais ilustrados das 5 regiões (norte, nordeste, centro-oeste, sudeste, sul) para a tela de campanha | `assets/maps/` (`mapa-regiao-norte.svg`, …) | SVG com `data-regiao` | **Planejado** — módulo 12; base: extrair e evoluir o E1. Desde 2026-11-29 existiu mapa provisório único em disco (ver §8, X1); desde a Alpha #14 (2026-12-10) a tela de campanha usa a pixel art própria (ver §8, X2) | Interna / por definir na criação |
| F2 | Mapa da campanha mundial (expansão futura) | `assets/maps/` (`mapa-campanha-mundial.svg`) | SVG | **Planejado** — depende do escopo da expansão "campanha mundial" | Interna / por definir na criação |
| F3 | Ilustrações específicas de conteúdo (ex.: fauna/região em revisões educativas) | `assets/images/illustrations/` | WebP/AVIF ou SVG | **Planejado** — pós-Beta, conforme necessidade editorial do banco | Interna / por definir na criação |
| F4 | Elementos visuais para cartas (multiplayer/batalhas com cartas) | `assets/images/illustrations/` + moldura em CSS | WebP/SVG + CSS | **Planejado** — módulos 13–14 e expansão "batalhas com cartas" | Interna / por definir na criação |
| F5 | Animações (micro-interações de recompensa, transições) | — (CSS/JS no momento da implementação) | CSS keyframes | **Planejado** — respeitar `prefers-reduced-motion` | n/a (código) |
| F6 | Efeitos sonoros: acerto, erro, tempo esgotado, clique de navegação, fim de partida | `assets/audio/sfx/` (`som-derrota-1.ogg` entregue na alpha #12 — ver X20; demais cues ainda pendentes) | OGG/MP3 ≤ 60 KB | **Em andamento (M16-A)** — produção própria via Nightloop; licença geral a definir pelo usuário (`dev/AUDIO_PENDENCIAS.txt`) |d aleatório | Por definir (licença obrigatória antes do uso) |
| F7 | Música de fundo para menu e partida | `assets/audio/music/` (`musica-menu-1.ogg`, `musica-lobby-1.ogg`, `musica-chefe-sudeste.ogg` — ver X19) | MP3/OGG ≤ 1,5 MB/faixa | **Em andamento (M16-A)** — 3 faixas produzidas pelo usuário e normalizadas a -20,3 LUFS-I; fontes editáveis em `dev/audio-src/` | Licença geral a definir (`dev/AUDIO_PENDENCIAS.txt`, perguntas 1–4) |
| F8 | Recursos gráficos exclusivos do modo Geógrafo (dificuldade máxima) | `assets/images/themes/` / `assets/icons/` | SVG/WebP | **Planejado** — expansão "Dificuldade Geógrafo" | Interna / por definir na criação |
| F9 | Fontes locais WOFF2 (upgrade opcional da stack de sistema) | `assets/fonts/` | WOFF2 | **Aguardando aquisição ou criação** — somente OFL/SIL ou equivalente, com licença documentada aqui | Por definir (licença obrigatória antes do uso) |

## 5. Licença ou origem ainda não definida

Os itens B1–B3 e F6–F9 permanecem aguardando criação/aquisição e documentação de origem/licença. B4–B6 são implementações de código CSS do Módulo 6, não arquivos de mídia independentes e, portanto, não exigem licença de asset externo. **Nenhum asset externo foi baixado ou gerado nesta etapa.**

## 6. Organização recomendada para assets existentes fora da estrutura

- E1 e E2 permanecem no `brasil-quiz-prototipo.html` (arquivo protegido — não realocar).
- A extração de E1 para `assets/maps/` continua futura; só deve ocorrer no módulo responsável pelo mapa e precisa ser registrada aqui, mantendo o protótipo original intacto.
- A pasta `assets/` pode conter `.gitkeep` para preservar a estrutura. `.gitkeep` não é asset e não entra no inventário de mídia.
- O Módulo 6 implementa parte dos recursos B4–B6 em CSS. Isso não altera a conclusão E3 de que ainda não existem arquivos independentes de imagem, ícone, fonte, mapa ou áudio.

## 7. Manutenção deste catálogo

1. Registrar **novamente** cada asset ao ser criado/adquirido: mover a linha da categoria correspondente para "Existe", com hash SHA-256 do arquivo, autor/origem e licença.
2. Não marcar como concluído nenhum asset que ainda não exista em disco.
3. Este catálogo é lido antes de qualquer módulo que consuma assets (módulos 6–12).

## 8. Assets registrados após o inventário M5.5 (M16+)

| # | Recurso | Localização | Formato | Origem / licença | Atribuição exigida | SHA-256 |
|---|---------|-------------|---------|------------------|--------------------|---------|
| X1 | Mapa do Brasil com as 5 regiões como blocos clicáveis (tela de campanha) | `brasil-quiz/assets/art/illustrations/mapa-brasil-regioes.svg` | SVG (`<path data-regiao>` por região) | Externa — geometria amCharts geodata **5.2.0** (GeoJSON `brazilLow`, 27 estados), **CC BY 4.0** | "Dados geográficos © amCharts — https://www.amcharts.com/svg-maps/brazil/" (também em comentário no próprio arquivo) | `ed72cbcef73fd8bdfff0cbc86080c764d2067554fb8312dbc9183eaadee949a9` |
| X2 | Mapa do Brasil em pixel art com as 5 regiões clicáveis (tela de campanha — hub e região em foco) | `brasil-quiz/assets/art/illustrations/brasil-pixel.png` | PNG RGBA 256×246, paleta plana de 10 tons + contorno `#2A1D12` | Criação própria (pixel art baseada no traçado do X1) — sem geometria amCharts | Não exigida | Ver notas do X2 |
| X3 | Molduras de botão verdes (normal/hover/pressionado/disabled) | `brasil-quiz/assets/art/ui/botao-verde-{normal,hover,pressionado,disabled}.png` | PNG RGBA 48×48 | Autoria própria (pixel art feita à mão pelo usuário) | Não exigida | Ver notas do X3 |
| X4 | Molduras de botão vermelhas — negação/sair (4 estados) | `brasil-quiz/assets/art/ui/botao-vermelho-{normal,hover,pressionado,disabled}.png` | PNG RGBA 48×48 | Autoria própria | Não exigida | Ver notas do X4 |
| X5 | Ícone de voltar (seta) — normal/hover/pressionada | `brasil-quiz/assets/art/ui/seta-voltar{,-hover,-pressionada}.png` | PNG RGBA 32×32 | Autoria própria | Não exigida | Ver notas do X5 |
| X6 | Folha de sprites de dano e dano crítico (grade 4×4 de quadros de 32 px) | `brasil-quiz/assets/art/ui/fx-dano.png`, `fx-dano-critico.png` | PNG RGBA 128×128 | Autoria própria | Não exigida | Ver notas do X6 |
| X7 | Molduras de painel verdes para a tela de Perfil (painel externo + linha interna) | `brasil-quiz/assets/art/ui/painel-verde.png`, `brasil-quiz/assets/art/ui/painel-interno-verde.png` | PNG RGBA 48×48 / 16×16 | Autoria própria | Não exigida | Ver notas do X7 |
| X8 | Molduras de botão douradas — atalhos "Perfil" e "Conquistas" (3 estados) | `brasil-quiz/assets/art/ui/botao-dourado-{normal,hover,pressionado}.png` | PNG RGBA 48×48 | Autoria própria | Não exigida | Ver notas do X8 |
| X9 | Ícones de eixo — Cidades, Natureza e Cultura (cartas/tags/chips de setup) | `brasil-quiz/assets/art/icons/cidades.png`, `natureza.png`, `cultura.png` | PNG RGBA 32×32 | Fornecida pelo usuário (Alpha #19) | Não exigida | Ver notas do X9 |
| X10 | Seta amarela — navegação entre regiões em foco (campanha) | `brasil-quiz/assets/art/ui/seta-amarela.png` | PNG RGBA 32×32 | Fornecida pelo usuário (Alpha #19) | Não exigida | Ver notas do X10 |
| X11 | Ícones de eixo — Economia e Animais (capivara antiga; tags/cartas/chips, Alpha #20) | `brasil-quiz/assets/art/icons/economia.png`, `capivara-icone.png` | PNG RGBA 32×32 | Fornecidos pelo usuário (Alpha #20) | Não exigida | Ver notas do X11 |
| X12 | Ícones dos modos no menu — Campanha (mapa), Jogar sozinho e Multiplayer 1x1 (espadas) | `brasil-quiz/assets/art/icons/brasil-pixel-menu.png`, `solo.png`, `multiplayer.png` | PNG RGBA 64×62 / 38×32 / 32×32 | Fornecidos pelo usuário (Alpha #20) | Não exigida | Ver notas do X12 |
| X13 | Botões do stepper "−"/"+" (número de perguntas no solo) — normal/pressionado | `brasil-quiz/assets/art/ui/botao-menos{,-pressionado}.png`, `botao-mais{,-pressionado}.png` | PNG RGBA 32×32 | Fornecidos pelo usuário (Alpha #20) | Não exigida | Ver notas do X13 |
| X14 | Painel interno vermelho — marca a pergunta errada na revisão da campanha | `brasil-quiz/assets/art/ui/painel-interno-vermelho.png` | PNG RGBA 16×16 | Fornecido pelo usuário (Alpha #20) | Não exigida | Ver notas do X14 |
| X15 | Mascotes
| X16 | Molduras de painel por eixo — Cultura, Economia, Animais e Cidades (externa 48×48 + interna 16×16), usadas na tela de partida (Alpha #21) | `brasil-quiz/assets/art/ui/painel-{cultura,economia,animais,cidades}.png` e `painel-interno-{...}.png` | PNG RGBA 48×48 / 16×16 | Fornecidos pelo usuário (Alpha #21) | Não exigida | Ver notas do X16 |
| X17 | Barra de acertos — folha de sprites dos pips da barra de progresso (cinza/verde/vermelho, caixa-fonte 38×5 px com contorno) | `brasil-quiz/assets/art/ui/barra de acertos.png` | PNG RGBA 128×128 | Fornecida pelo usuário (Alpha #21) | Não exigida | Ver notas do X17 | — arara, capivara (nova arte da Alpha #20) e onça-pintada (aprimorada) | `brasil-quiz/assets/art/mascots/arara.png`, `capivara.png`, `onca-pintada.png` | PNG RGBA 100×100 / 64×64 / 64×64 | Fornecidos pelo usuário (Alpha #20) | Não exigida | Ver notas do X15 |
| X18 | Personagens — Explorador/Exploradora + folhas de animação (idle/dano sofrido) e idles dos mascotes (Alpha #22) | `brasil-quiz/assets/art/characters/*.png`, `assets/art/mascots/*-idle.png` | PNG RGBA 64×64–300×300 (folhas de sprites) | Fornecidos pelo usuário (Alpha #22) | Não exigida | Ver notas do X18 |
| X19 | Ícone do menu — Desafio diário (botão ao lado de "Jogar sozinho") | `brasil-quiz/assets/art/icons/desafio diario.png` | PNG RGBA 32×32 | Fornecida pelo usuário (entrega do Alpha #21) | Não exigida | Exibido em 2× inteira (64px) em `.bq5-icon--daily`; wired na Alpha 24.1 — antes era espaço reservado vazio (PATCHNOTES Alpha #21) |

Notas do X1:
- Gerado em 2026-11-29 mesclando a geometria dos 27 estados nas 5 regiões IBGE (Norte, Nordeste, Centro-Oeste, Sudeste, Sul); cores base = tokens `--bq5-region-*` de `css/style.css`; viewBox `0 0 760 796`.
- É asset **provisório** da tela de campanha (Update Alpha #6), a ser substituído pela pixel art própria quando criada; ao substituir, manter este registro e cadastrar o novo arquivo com hash próprio.
- Desde 2026-11-29 também embutido **inline** em `brasil-quiz/index.html` (`#screen-campaign-map`, dentro de `#campaign-map-wrap`) — o próprio SVG do arquivo, com os `<path>` ganhando `class="bq5-cmap__region"`; ao substituir o asset, manter as duas cópias sincronizadas.

Notas do X2:
- Entra em uso na Alpha #14 (2026-12-10), substituindo o X1 como mapa da tela de campanha; o registro do X1 permanece como histórico e o arquivo SVG continua no disco.
- Desde a Alpha #14 não há mais cópia inline do SVG em `brasil-quiz/index.html`: o PNG é referenciado uma única vez (`<img class="bq5-cmap__png">`) e as 5 regiões clicáveis são `<button>` nativos (`id="mapa-norte|nordeste|centro-oeste|sudeste|sul"`, `data-regiao`) recortados por `clip-path` no CSS, com a região em foco exibida como sprite CSS (classes `.bq5-cmap__region-art--*`). A geometria dos recortes foi gerada offline a partir das máscaras de cor do próprio PNG (cobertura total dos 29.127 pixels opacos; contornos simplificados com razão de área ≈ 1,000).
- `image-rendering: pixelated` no CSS preserva o visual pixel art em qualquer escala.
- Alpha #17.1 (2026-12-11): arquivo reexportado pelo usuário como `brasil-pixel.png` com tonalidade corrigida — mesmas dimensões (256×246) e contagem idêntica de pixels opacos (29.127), logo a silhueta não mudou e os clip-paths/hotspots/sprites gerados na Alpha #14 seguem válidos sem regeneração. Referências em `index.html`, `css/style.css` e comentário em `js/screens/campaign.js` atualizadas; o paliativo CSS da Alpha #15.2 (`filter: saturate(1.3) brightness(1.06)` em `.bq5-cmap__png` e `.bq5-cmap__region-art`) foi removido.
- `brasil-pixel.png` (reexportação alpha #17.1): SHA-256 `add0979a72e807844b92b8d5569a1222288e34f40458add0d8a26c3e6773baf9` (hash da exportação anterior: `474d583d…`, arquivo então chamado `brasil pixel.png`).

Notas do X3 (Alpha #15, molduras verdes):
- `botao-verde-normal.png`: SHA-256 `0dd7708c3c3c1e1c8cf798d9b1be2a431437fc0fd3f244b17cfcd9da04431344`
- `botao-verde-hover.png`: SHA-256 `59da1700cd773ba65361aec69e88c05866c53381a405e6541573cb98c88a76c1`
- `botao-verde-pressionado.png`: SHA-256 `d4b4bffadbfaaa24c49171d3ee3f8869d43dfe0a4b011961f94e066852cd3a41`
- `botao-verde-disabled.png`: SHA-256 `af3ea6470fca61862f7be5648e5b9b8d9c54122b3d5428d1432fc58dfe00aada`

Notas do X4 (molduras vermelhas):
- `botao-vermelho-normal.png`: SHA-256 `bd5958b12c430823ad8de310670ded96a0ec3ace3a0d8022aa59be6f3df3184e`
- `botao-vermelho-hover.png`: SHA-256 `3c30482ed63563920b1b3d0f4602bd481e440e5cc4915a6f444b57361aeaa25c`
- `botao-vermelho-pressionado.png`: SHA-256 `64738639ae992b37204482f6a060d94f2cfc55e87d3d33d2d6e35e4a5cdeb5f8`
- `botao-vermelho-disabled.png`: SHA-256 `ffdcd35081010ebf1d7a2592cafbac6d1c5be882ca8a986f39f6f091c50b8b2e`

Notas do X5 (ícone de voltar):
- `seta-voltar.png`: SHA-256 `a3cef474484d7c5132a0f2b8e5af244e3c2d095530c2cc504cb3db81313434ea`
- `seta-voltar-hover.png`: SHA-256 `e6102c8025a0c92af903a13a8828224845189c32f1256ef9b4147d79d3a29b32`
- `seta-voltar-pressionada.png`: SHA-256 `0a3693dbfe04ba87e657e0f9e26f945107f7e4c6644b22551ba64dca9d069787`

Notas do X6 (sprites de dano):
- `fx-dano.png`: SHA-256 `fed1da70487ea0f74992b4cf0ca36069d83fdf31050b8cf7b3b6ee8f52bf2fdf`
- `fx-dano-critico.png`: SHA-256 `67c2abf6fa0c48df7d9aa128d6db14baccab635f5b2856f1ad9147a73f78ed2a`

Notas do X7 (Alpha #16, painéis do perfil):
- `painel-verde.png`: SHA-256 `1c0cb69a40675d2aad84a5f7e09528c2c62cc3139090552d1641c2f0afec132f` — contorno laranja `#AC6B2E`, banda clara no topo, cantos chanfrados transparentes; miolo estocado `#4C6422`; lábio escuro nas últimas 6 linhas (dentro da fatia).
- `painel-interno-verde.png`: SHA-256 `68df13bc6bdf725e81e3e8364c8f897f3766184684e49bb84f4bcaee2a4990fc` — moldura afundada para as linhas de dados; miolo `#40552D`.
- Em uso na Alpha #16 (2026-12-11): `.painel` (slice 6 fill, borda 12px = ampliação inteira 2×) nos 4 blocos de `#screen-profile`; `.painel-interno` (slice 3 fill, borda 6px) nas linhas internas. Cores de texto em tokens `--bq5-painel-*` (`css/style.css`).

- Em uso na Alpha #15 (2026-12-10): X3/X4 via `border-image` 9-slice (slice 6 fill) em `.bq5-menu__item`, `.bq5-mpmode`, `#campaign-tiers .bq5-choice`, `.bq5-btn--danger`, `.bq5-btn--red`, `#campaign-back-menu`; X5 como ícone 48 px nos 12 botões de voltar (texto visível vira `.bq5-sr-only`); X6 animados em `fx.float` (kinds dmg/crit, 12 quadros × 70 ms, escala 2×).

Notas do X8 (Alpha #17, molduras douradas):
- `botao-dourado-normal.png`: SHA-256 `7e33cbe012c235f851102d5ac61f39d6c39dc7b5f8b4fbae21f444aa48f6c702` — miolo `#EBB946`, banda clara no topo `#F4D288`, borda mais escura `#C79B34`.
- `botao-dourado-hover.png`: SHA-256 `ccc53cc21d850a7cd8ad5d170d50cd820a1f01932f835866c4016c208d08ee90` — miolo `#EDBF55`.
- `botao-dourado-pressionado.png`: SHA-256 `67d9b3e8d1227da11943713b281bf317e1cba1113d1fefca89650236aed71959` — miolo `#CA9F3C`.
- Em uso na Alpha #17 (2026-12-11): `.bq5-btn--gold` via `border-image` 9-slice (slice 6 fill, borda 6px), mesma mecânica dos X3/X4; aplicado ao botão "Perfil" do menu inicial (`data-action="open-profile"`) e ao botão "Conquistas" do herói do perfil (`data-action="profile-achievements"`). Tinta escura `--bq5-btn-yellow-ink` (#1B1500): contraste medido 10,02:1 (normal), 10,56:1 (hover) e 7,40:1 (pressionado) sobre os miolos. Não há estado disabled na arte — esses dois botões nunca são desabilitados.

Notas do X9 (Alpha #19, ícones de eixo — 2026-12-17):
- `cidades.png`: SHA-256 `f4e6e19a51a4949c8031ed0d4fa4c75c0d4f13a3132e71e9775377c844d43f58`
- `natureza.png`: SHA-256 `d8db967a8b87f29cf30b17469832477cdddc1eadf1ed06c997919bc7a8fec81e`
- `cultura.png`: SHA-256 `7b68976216fc3345287a47dc32fa31542c77fc3c498af53a8fd8b75685fe15bd`
- Em uso na Alpha #19: ícones 32×32 com o texto abaixo, via `::before` nas tags de tema (`#play-tag-theme`, `#mp-tag-theme`, `#alt-card-theme`), cartas do chefe (`.bq5-boss__card-theme`) e cartas do modo alternativo (`.bq5-altcard__theme`); chips de eixo da tela inicial do solo (`#setup-themes .bq5-choice[data-theme=…]`). Economia/Animais seguem sem arte (ponto colorido).

Notas do X10 (Alpha #19, seta amarela — 2026-12-17):
- `seta-amarela.png`: SHA-256 `4fa69ad7f6119943d9150e143dc154b8841a989e6ace29fa03cc23a1466beed6` — pixel art 32×32 de seta apontando para a esquerda; recebida como "seta amarela.png" e renomeada para kebab-case em 2026-12-17 (regra de nomenclatura do catálogo).
- Em uso na Alpha #19: `#campaign-region-prev`/`#campaign-region-next` (região em foco da campanha) substituem os glifos ‹ ›; "próxima região" espelha com `scaleX(-1)`; hover clareia via `filter` (a arte não tem estados próprios).
- Alpha #20: os ícones de eixo X9 foram movidos de `assets/art/ui/` para `assets/art/icons/` (referências do `css/style.css` atualizadas; hashes inalterados).

Notas do X11 (Alpha #20, ícones Economia/Animais — 2026-12-19):
- `economia.png`: SHA-256 `745583051cc3c136f77859d0205e603b0d45fb04dcbb6fe706c5f6c325f0b05d`
- `capivara-icone.png`: SHA-256 `4cfefb60033dbcabf23ef9f562983b91985e431a0179bc357090a1d335f172b1` — a capivara antiga passa a representar o eixo Animais; miúdos de 16×16 dentro do canvas 32×32, exibida com `transform: scale(2)` no CSS para igualar visualmente os demais ícones (layout da caixa permanece 32×32).
- Em uso na Alpha #20: tags de tema (`#play-tag-theme`, `#mp-tag-theme`), cartas do chefe e do modo alternativo, chips de eixo do setup — substituindo o ponto colorido.

Notas do X12 (Alpha #20, ícones dos modos no menu — 2026-12-19):
- `brasil-pixel-menu.png`: SHA-256 `18a6190886524ceaa515c306863503fb20942d6eca7a45a4e74729fec7c44922` (mapa do botão Campanha)
- `solo.png`: SHA-256 `301d24d242e02b3a01ad9cb32dccd53546cecc0fe116bf947dc4a19305d72c20` (botão Jogar sozinho)
- `multiplayer.png`: SHA-256 `52163e55ad829e843be4ed1cf1e75ac27af9c421cc6b5c172883c948b121a4ac` (espadas do botão Multiplayer 1x1)
- Em uso na Alpha #20: exibidos à DIREITA do texto (`order: 2`) e no tamanho ORIGINAL 1:1 — o `background-size: contain` antigo remostava a pixel art em escala não inteira, gerando pixels irregulares.

Notas do X13 (Alpha #20, botões −/+ do stepper — 2026-12-19):
- `botao-menos.png`: SHA-256 `eb2e3558aec98d588be728e20b426de83ed731afefbf8fbf8872166b8a0266a9` · `botao-menos-pressionado.png`: SHA-256 `31967cbd0358bfffb5db5df0c86a2d09f9ec205464b8cd95956dc1ba3b419d1f`
- `botao-mais.png`: SHA-256 `63e9b705a516323e8ca7a10f08b47c902ffcde92a4c8485903c32bc48ec2af15` · `botao-mais-pressionado.png`: SHA-256 `6c784d2f67535809e16b47b6ae5c4141d7a3c059d5dd2228c7fbf62ccfb4d17a`
- Em uso na Alpha #20 (ajuste): SEM moldura (decisão do usuário — a tentativa com border-image do painel interno verde foi removida); caixa de 36px, arte 32×32; disabled = arte pressionada + opacidade 0,6 (precedente #17.1).

Notas do X14 (Alpha #20, painel interno vermelho — 2026-12-19):
- `painel-interno-vermelho.png`: SHA-256 `6849322503e95d92d22a47f36913956df0271190a35ad24c8507b8e32bfa2f66` — mesma moldura do X7 interno (slice 3 fill / borda 6px), miolo vermelho.
- Em uso na Alpha #20: `results.js` troca `.painel-interno` por `.painel-interno-vermelho` na pergunta errada da revisão da campanha; ajuste posterior remove a explicação das respostas nesse modo (a cor do painel já indica acerto/erro).

Notas do X15 (Alpha #20, mascotes — 2026-12-19):
- `capivara.png`: SHA-256 `8b341538ef39057ad5307ca3e49fedc2ce41f9fa42140f5e684a96c35aed53d4` — nova arte de capivara para mascotes (64×64); em `art-catalog.js` mantém o id interno `capivara-cartografica` (persistência) apontando para este arquivo.
- `onca-pintada.png`: SHA-256 `9d30cd39fa81c5f782817bd4a104ac84e6092ae03ea6080fc8d160e284440eb5` — arte aprimorada (reexportada pelo usuário, 64×64).
- `arara.png`: SHA-256 `21c4d83c1c54d9803d03d2345b52f10fbf058d801413dad888466800ecb2cc8a` (100×100).

Notas do X16 (Alpha #21, painéis por eixo — 2026-12-23):
- `painel-cultura.png`: SHA-256 `251d2de4bafcc924e7ae9822a8efd99377e3643c252cfbe2674f7bc98518ed22` (48×48).
- `painel-economia.png`: SHA-256 `ebf1ea4563785d6edcf1b9f50d470bcc81b235671bf5f65391ab16ec6e828cfa` (48×48).
- `painel-animais.png`: SHA-256 `cb66a848227cd85674ab1df42d9f8df6f8290d607fe8ff0fd17cee0e6b37ab0c` (48×48).
- `painel-cidades.png`: SHA-256 `1ab532ce9b047e3b5d7c41b23a17080c2f6b5b718008912b26c7581d33a40d29` (48×48).
- Internos 16×16: cultura `c541e1342d5148cef8cd4f8c76b604394624cb08d418a47af957a2d33ec5f4a2`; economia `1f3e430d74892290cda4d41424a4c38225f1c112dc7638808c8decc40b9cf172`; animais `4e2b18f47d03932c4c11a5743a56f1db00c4ededf82306d380de56d53d6b9eb9`; cidades `ba84a9d041bfbfa5191714b89c0ecd7516db0fd43052c54046c4672a6c1c05ef`.
- Em uso na Alpha #21: `#screen-play[data-eixo]` troca `.bq5-question` (slice 6 fill / borda 12px) e `.bq5-options` (slice 3 fill / borda 6px) pela arte do eixo da questão atual, com corte seco. NATUREZA reutiliza o verde do X7 (decisão do usuário).

Notas do X17 (Alpha #21, barra de acertos — 2026-12-23):
- `barra de acertos.png`: SHA-256 `f842c5a476a52422badb897e3fedff90b9962000b11fd0f21593c68080dec5e7` (128×128).
- Três pílulas com contorno: cinza em `(13, 29)`, verde em `(77, 29)` e vermelho em `(13, 93)`; caixa-fonte de cada uma é 38×5 px. Os `.bq5-progress-pip` usam `background-position` sobre o sprite (escala ×2 por padrão, ×1 em telas ≤26rem), sem cor CS

| X19 | Trilhas de fundo (M16-A): menu principal, lobby do multiplayer e chefe Sudeste | `brasil-quiz/assets/audio/music/musica-menu-1.ogg`, `musica-lobby-1.ogg`, `musica-chefe-sudeste.ogg` | OGG Vorbis (~2:55 / 0:57 / 1:32; normalizadas a -20,3 LUFS-I) | Produzidas pelo usuário (Nightloop); fontes editáveis WAV+MIDI em `dev/audio-src/` | **A definir** — ver perguntas 1–4 de `dev/AUDIO_PENDENCIAS.txt` | Ver notas do X19 |
| X20 | SFX de derrota (alpha #12) — dispara no desfecho de campanha/multiplayer e corta a trilha da batalha | `brasil-quiz/assets/audio/sfx/som-derrota-1.ogg` | OGG (~4 s; -20,4 LUFS-I) | Produzido pelo usuário (Nightloop); fonte em `dev/audio-src/` | **A definir** — idem X19 | Ver notas do X20 |
| X21 | Registro histórico — SVGs do início do projeto (período do módulo da campanha, nov/2026): fundo noturno, fallback do catálogo e esquema do Brasil | `brasil-quiz/assets/art/backgrounds/noite-cartografica.svg`, `assets/art/fallback.svg`, `assets/art/illustrations/mapa-brasil-esquematico.svg` | SVG (≤ 1 KB cada) | Início do projeto (autoria confirmada pelo usuário em 2026-12-25); mantidos por estarem **em uso** como padrões provisórios de `art-catalog.js`/`art.js` | Não exigida | Ver notas do X21 |
| X22 | Texturas de painel: textura de grão e moldura (ainda sem referência no catálogo/código) | `brasil-quiz/assets/art/ui/painel-textura-grao.png`, `assets/art/ui/painel-moldura.png` | PNG (≤ 1 KB) | Fornecidos pelo usuário (autoria confirmada em 2026-12-25) | Não exigida | Ver notas do X22 |

Notas do X19 (M16-A, trilhas — registrado 2026-12-25):
- `musica-menu-1.ogg`: SHA-256 `92be99ec881d9a7436245623a382c36fda344da8942acee9ccd72b4663a6c060` (1,61 MB · -20,31 LUFS-I · pico -4,52 dBFS).
- `musica-lobby-1.ogg`: SHA-256 `78d5bb9c04fa812a797c5b3030648ba6220d48cbfd539dfd71abfb8ae9826780` (0,51 MB · -20,35 LUFS-I).
- `musica-chefe-sudeste.ogg`: SHA-256 `1b75f79c978eca286bd227b4f3603f0c434138d4e67d7aebffc109825d4e0630` (1,94 MB · -20,29 LUFS-I · pico -0,3 dBFS).
- Renomeadas em 2026-12-06 para seguir a convenção de nomes deste catálogo; faixa do chefe acima do alvo de 1,5 MB/faixa — decisão do usuário de usar o volume do chefe como referência.
- Cadastradas em `js/audio-catalog.js`; reprodução via `js/audio.js` (M16-A). Licença/autoria pendentes — não liberar distribuição pública antes das respostas de `dev/AUDIO_PENDENCIAS.txt`.

Notas do X20 (M16-A, SFX — registrado 2026-12-25):
- `som-derrota-1.ogg`: SHA-256 `aebd640d4a40c21dadeb956df72ad18bc28c2246bbc3f44f733dbdf6b1b65412` (96 KB · -20,4 LUFS-I).
- Cue `defeat` no catálogo de áudio; coberto por `tests/run_audio.py` (catálogo + corte imediato da trilha). Demais cues do plano M16-A (UI, acerto/erro/tempo, dano, HP baixo, jingles) ainda sem arquivo.

Notas do X21 e X22 (registro retroativo, resolvido em 2026-12-25):
- Origens confirmadas pelo usuário: os 3 SVGs (X21) são do **início do projeto** (módulo da campanha); os 2 PNGs (X22) são **autoria do usuário**. Decisão: X21 permanece em disco como registro histórico porque está em uso — `noite-cartografica.svg` é o fundo/tema padrão e `mapa-brasil-esquematico.svg` a ilustração padrão de `art-catalog.js`/`art.js`, e `fallback.svg` é o reserva do próprio `art.js`; X22 fica cadastrado para uso futuro em painéis (nenhum código o referencia hoje). SHA-256 atuais:
  - `noite-cartografica.svg`: `4ff436ee13aa7f57a8deb423b06024eca374284bbdb4f8b796a43e854eb6bd96`
  - `fallback.svg`: `9b6538a528fccdfc890c0318c34441f3d54dc821ee2d1175ee5e371af4c30504`
  - `mapa-brasil-esquematico.svg`: `6ab0892526a9762a364aba50b218c54849aad3c191728fc9deb8c2772e670b79`
  - `painel-textura-grao.png`: `daf57cfc99151f1e1f92dd869d6e559b4dc3937e9f8a125ed50271588b5d1a2b`
  - `painel-moldura.png`: `1c6743949bfe8f7fd98ff64725b44f7dac7b34c692042ea465a4752010fcf08b`
- Nenhuma ação pendente: pendência de origem/resolução encerrada nesta data.

Notas do X18 (Alpha #22, personagens e animações — 2026-12-24):
- Personagens: `Explorador.png`: SHA-256 `93a1335249f93f4e62da30154817ebfa0283ed982deee0061adffcb785683cdf` (64×64) · `Exploradora.png`: SHA-256 `9f4385618893c092b2b9fdd6485041a8702575596a431d1f107ed74e7b8cc9d9` (64×64).
- Folhas de idle: `Explorador-idle.png`: SHA-256 `2edff6523e31e0ae2045fc59d78982cc0f01ae83b4b3ac5c68044ddb1c9ba83c` e `Exploradora-idle.png`: SHA-256 `efe323804841387457479c5670f77d60b4a466ccae14f96c2adc5dca9ff0e8f9` (192×192 — grade 3×3 de células 64 px, última célula vazia; 8 quadros @ 4 fps).
- Folhas de dano sofrido: `Explorador-dano-sofrido.png`: SHA-256 `04324299653aec3bec1d66c715f2e8b2af7db2e3dbb0f11c781f5da02bf1a9e1` e `Exploradora-dano-sofrido.png`: SHA-256 `9df6c88cd99464743bb6cafb073ab3b4dc7f4e6b4a0f4565b9b484245403a707` (128×128 — grade 2×2 de células 64 px, `[pose, flash]` repetido = piscar duplo; 4 quadros @ 8 fps).
- Idles dos mascotes: `capivara-idle.png`: SHA-256 `a4a82e1d05ca39c44bb2d0249e9c283a6e8af6589f74df50e39fe1fbf280e680` e `onca-idle.png`: SHA-256 `2572b30e661394450a588680c425f60307c8c87551ca666428c0a3f5fd505227` (128×192 — grade 2 colunas × 3 linhas de células 64 px, @ 4 fps); `arara-idle.png`: SHA-256 `253ef5c3aac84a73f14fd0c477eabe842ea41d25340f0a87450fdf694ba34a8d` (300×300 — grade 3×3 de células 100 px, 7 úteis, @ 4 fps).
- Cadastro em `js/art-catalog.js` (revisão 5): campo `animations` (`idle`/`dano`) por personagem e mascote; reprodução via folha de sprites no `art.js`. O SVG antigo `characters/explorador.svg` fica só como histórico. Cache-bust obrigatório ao trocar estas artes.S improvisada.
