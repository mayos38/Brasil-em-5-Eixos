# Botões de navegação (voltar e avançar): como personalizar a aparência

Criado na Alpha #8, junto com a remoção da faixa global do topo. Este guia diz **onde cada botão de navegação está, como é implementado hoje e como trocar a aparência** (cor, tamanho, pixel art) sem mexer em lógica. Complementa `docs/IDENTIDADE_VISUAL.md` e `docs/ART_GUIDE.md`; o contrato de IDs/ações continua em `docs/UI_CONTRACT.md`.

## 1. Inventário

| Função | Onde | Elemento / classe | `data-action` | Como aparece |
|---|---|---|---|---|
| Voltar (por tela) | cabeçalho das telas que oferecem retorno | botão `.bq5-btn.bq5-btn--ghost.bq5-btn--sm` no `<header>` da tela | `back` | Texto `← Voltar` |
| Região anterior / próxima | foco de uma região da campanha | `#campaign-region-prev` / `#campaign-region-next` · `.bq5-btn.bq5-btn--ghost.bq5-cmap__arrow` | `campaign-region-prev` / `campaign-region-next` | Pixel art `seta-amarela.png` (X10); "próxima região" espelhada (`scaleX(-1)`) — alpha #19 |
| Voltar ao mapa do Brasil | barra pequena no topo da campanha | `#campaign-back-map` · `.bq5-btn--ghost.bq5-btn--sm` | `campaign-map-back` | Texto com `‹` |
| Sair da campanha | idem | `#campaign-back-menu` | `campaign-back` | Texto |
| Sair do desafio — batalha de chefe (Alpha 24.1) | junto ao nome do chefe (`#screen-boss`, coluna direita) | `#boss-quit` · `.bq5-btn.bq5-btn--danger.bq5-btn--sm` dentro de `.bq5-boss__name-row` | `boss-quit` | Texto "Sair do desafio"; na Alpha 24.1 saiu do topo (Alpha #23.4) e veio para a linha do nome do chefe — compacto (fs-xs), com o nome truncando e o botão caindo para baixo do nome quando não há espaço |
| Opções da campanha (Alpha #22) | topo do mapa da campanha (`#screen-campaign-map`) | `#campaign-options-btn` · ghost/sm, glifo ⚙; pop-up `#campaign-options-popup` | `campaign-options-open` / `campaign-options-close` | Abre o pop-up com a dificuldade (`#campaign-tiers`); substitui os seletores e botões do antigo hub (removidos na Alpha #22) |
| Avançar na partida | partida (solo, parada, duelo) | `#play-next` · `.bq5-btn--primary.bq5-btn--lg` | `next` | Texto "Confirmar" / "Próxima" |
| Outros "avançar" |
| Desafio diário (menu) | menu principal | `.bq5-menu__item` ao lado de Jogar sozinho | `go-daily` | Título "Desafio diário" (tamanho padrão); frase de apoio "Desafios todos os dias" (pedido do usuário, 27-12-2026); ícone `.bq5-icon--daily` com a arte 32×32 (X19), exibida em 2× (64px) como os demais ícones do menu (Alpha 24.1) |
| Desafie-me | tela do desafio diário (`#screen-daily`) | `#daily-start` · `.bq5-btn--gold.bq5-btn--lg` | `daily-start` | Inicia uma tentativa (desabilitado ao esgotar as 3) |
| Voltar (Desafio diário) | tela do desafio diário (`#screen-daily`) | header · `.bq5-btn--red.bq5-btn--sm` | `daily-back` | Volta ao menu principal |
| Jogar de novo / Jogar novamente (Alpha 24.2) | resultados (`#results-replay`) e modo alternativo (`#alt-end-again`, `#alt-msg-again`) | `.bq5-btn.bq5-btn--green` (resultados também `--lg` no alternativo) | `replay` / `mp-alt-again` | Arte verde de 3 estados; na Alpha 24.2 saiu do dourado (resultados) e do secundário (alternativo) a pedido do usuário |

Não existe seta "avançar" global: avançar é sempre uma ação da tela (botão com texto).

## 2. Como funciona o Voltar por tela (alpha #10.1)

- Cada tela que oferece retorno traz botão próprio no `<header>` (`data-action="back"`). `ui.js` mantém a pilha de telas (`history`) e `goBack()` desempilha.
- A alpha #10.1 removeu a barra global (`#bq5-topbar`/`#bq5-back`) e as chamadas `hidden('#bq5-back')` que ficaram mortas em `play.js`, `campaign.js` e `local.js`. Partida, chefe e duelos seguem sem botão Voltar.
- Os botões de cabeçalho usam `.bq5-btn--ghost.bq5-btn--sm`; o CSS os alinha à esquerda via `.bq5-screen__head > .bq5-btn { justify-self: start; }`.
- Exceção (Alpha 24.1): `#boss-quit` é o único botão não-ghost da batalha do chefe — usa `.bq5-btn--danger.bq5-btn--sm` porque abandona o duelo (mesma semântica vermelha de "Sair da campanha"); na Alpha 24.1 saiu do `<header>` e passou a viver em `.bq5-boss__name-row`, junto ao nome do chefe.
- Regra de acessibilidade: Voltar continua sendo um `<button>`; se a arte trocar o glifo por sprite, o nome acessível não pode ficar só na imagem.

## 3. Ganchos de CSS (o que mexer)

Tudo em `css/style.css`.

- **Tamanho:** `--bq5-nav-size` (padrão `2.75rem` = 44 px) controla o Voltar global e as setas `‹ ›` das regiões. Trocar a variável redimensiona os três de uma vez. Não passe de `--bq5-tap` (48 px) nem desça de ~40 px, para manter o toque confortável.
- **Cor:** `color` do glifo (`--bq5-text-primary`) e `background`/`border` do botão. As setas das regiões herdam `.bq5-btn--ghost`.
- **Estados:** `:hover`, `:active`, `:focus-visible` (o foco global é `outline: 2px solid var(--bq5-focus)`; mantenha **algum** indicador de foco visível) e `:disabled`.
- **Tema:** variáveis em `css/art.css` (`[data-bq5-theme=…]`) permitem uma paleta por tema sem tocar nos botões.

Exemplo mínimo (cor e tamanho, sem imagens):

```css
:root { --bq5-nav-size: 3rem; }
.bq5-screen__head > .bq5-btn { background: var(--bq5-surface-1); border: 2px solid var(--bq5-border-strong); }
.bq5-screen__head > .bq5-btn:active { transform: translateY(2px); }
```

## 4. Voltar como ícone (IMPLEMENTADO — Alpha #15, 2026-12-10)

Os 12 botões de voltar (`[data-action="back"]`, `profile-back`, `profile-history-back`, `profile-match-back`, `profile-popup-close`, `#campaign-back-map`) são agora ícones de 48×48 px com `seta-voltar{,-hover,-pressionada}.png` (arte 32×32 exibida em 48 px — escala aprovada pelo usuário; `image-rendering: pixelated`). O texto visível foi substituído por `<span class="bq5-sr-only">Voltar</span>`, preservando o nome acessível. As setas ‹ › de região da campanha **continuam como glifos de texto** (decisão do usuário). A variável `--bq5-px` proposta nunca foi criada; a arte é usada em proporção 1:1 nas molduras e na escala aprovada nos ícones.

## 5. Moldura de botão em pixel art — 9-slice (IMPLEMENTADO — Alpha #15)

Molduras aplicadas com `border: 6px solid transparent` + `border-image: url(...) 6 fill / 6px stretch` (slice 6 = detalhe dos cantos da arte, 48×48):

- **Verde** (`botao-verde-{normal,hover,pressionado,disabled}.png`): `.bq5-menu__item` (menu principal), `.bq5-mpmode` (submodos MP), `#campaign-tiers .bq5-choice` (dificuldade da campanha — desde a Alpha #22 dentro do pop-up de opções `#campaign-options-popup`). Tinta: `--bq5-btn-green-ink: #FFF1D8` (creme).
- **Vermelho** (`botao-vermelho-*.png`): `.bq5-btn--danger`, `.bq5-btn--red` e `#campaign-back-menu` (Sair da campanha). O "Recomeçar jornada" do antigo hub (alpha #17.1) foi removido de vez na Alpha #22. Tinta: `--bq5-btn-red-ink` (branco).
- **Dourado** (`botao-dourado-{normal,hover,pressionado}.png`, alpha #17): `.bq5-btn--gold` — botão "Perfil" do menu inicial e botão "Conquistas" do herói do perfil; na alpha #17.1 também `#play-next` (Confirmar da partida); o `#campaign-continue-btn` saiu de vez na Alpha #22, que acrescenta `#welcome-confirm` ("Confirmar e jogar" do pop-up de primeira entrada). Tinta escura `--bq5-btn-yellow-ink`; a arte não tem estado disabled — nos botões que podem começar desabilitados (`#play-next`) o disabled usa a arte pressionada com opacity 0,6 (provisório).
- Alpha #19 (2026-12-17): `#alt-end-rematch` (Revanche do modo alternativo) trocou o `.bq5-btn--yellow` (CSS puro) pela arte dourada — nenhum botão dourado em CSS puro resta; a asserção correspondente em `tests/e2e_alt.js` foi atualizada.
- Estados trocam apenas o `border-image-source`; hover dentro de `@media (hover: hover)`; `:active`/`:disabled` com arte própria. Cartas/tags de tema ganharam ícones (Alpha #19, X9 no catálogo) e as setas ‹ › de região viraram pixel art `seta-amarela.png` (Alpha #19, X10); o 9-slice segue exclusivo dos botões de moldura.
- Contraste medido: vermelho ≥ 4,97:1 em todos os estados; dourado ≥ 7,40:1 (tinta `#1B1500` sobre os miolos #EBB946/#EDBF55/#CA9F3C); verde com tinta creme `#FFF1D8` ≈ 3,47:1 sobre o miolo da arte normal (`#6E8B3D`) — abaixo de 4,5:1 para texto pequeno; se quiser AA, escurecer o miolo do PNG ou voltar a tinta escura.

## 6. Checklist ao mudar a aparência

- O alvo de toque continua ≥ 40 px e sem sobreposição em 320 px de largura.
- O botão permanece `<button>` com `aria-label` (Voltar, Região anterior, Próxima região).
- Foco visível por teclado preservado; `hidden` continua escondendo (a regra global `[hidden] { display: none !important; }` vale).
- Não depender de nome de tela no CSS; use classes e variáveis.
- Rodar `tests/run_ui_structure.py` (classes novas precisam existir no HTML ou estar documentadas) e conferir telas estreitas.

## Alpha #21 — Desafio diário

O botão do menu (`go-daily`) abre a tela `#screen-daily`, que mostra o tema do dia e as tentativas restantes; `daily-start` ("Desafie-me") inicia a partida. O header da tela tem um botão vermelho "Voltar" (`daily-back`). Jogar sozinho e Desafio diário ficam **sempre lado a lado**, dividindo o espaço do botão solo — em telas ≤26rem, os itens compactáveis perdem só a frase de apoio (e o ícone encolhe), nunca empilham.
