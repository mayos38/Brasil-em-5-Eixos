# Botões de navegação (voltar e avançar): como personalizar a aparência

Criado na Alpha #8, junto com a remoção da faixa global do topo. Este guia diz **onde cada botão de navegação está, como é implementado hoje e como trocar a aparência** (cor, tamanho, pixel art) sem mexer em lógica. Complementa `docs/IDENTIDADE_VISUAL.md` e `docs/ART_GUIDE.md`; o contrato de IDs/ações continua em `docs/UI_CONTRACT.md`.

## 1. Inventário

| Função | Onde | Elemento / classe | `data-action` | Como aparece |
|---|---|---|---|---|
| Voltar (global) | canto superior esquerdo, fora do menu | `#bq5-back` · `.bq5-topbar__back` (dentro de `#bq5-topbar`) | `back` | Glifo de texto `←` |
| Região anterior / próxima | foco de uma região da campanha | `#campaign-region-prev` / `#campaign-region-next` · `.bq5-btn.bq5-btn--ghost.bq5-cmap__arrow` | `campaign-region-prev` / `campaign-region-next` | Glifos `‹` e `›` |
| Voltar ao mapa do Brasil | barra pequena no topo da campanha | `#campaign-back-map` · `.bq5-btn--ghost.bq5-btn--sm` | `campaign-map-back` | Texto com `‹` |
| Sair da campanha | idem | `#campaign-back-menu` | `campaign-back` | Texto |
| Avançar na partida | partida (solo, parada, duelo) | `#play-next` · `.bq5-btn--primary.bq5-btn--lg` | `next` | Texto "Confirmar" / "Próxima" |
| Outros "avançar" | chefe e resultados | `boss-confirm`, `boss-finish`, `boss-retry`, `replay`, `to-menu`… | vários | Botões `.bq5-btn` comuns |

Não existe seta "avançar" global: avançar é sempre uma ação da tela (botão com texto).

## 2. Como funciona o Voltar global

- `ui.js` mantém a pilha de telas (`history`). `updateBackButton()` mostra o `#bq5-back` (atributo `hidden`) quando há histórico ou a tela atual não é o menu; `goBack()` desempilha.
- Algumas telas escondem o botão de propósito: partida e desafio (`play.js`, `campaign.js`) e telas de duelo (`HIDE_BACK` em `multiplayer/local.js`). Para esconder em uma tela nova use `ui().hidden('#bq5-back', true)`; **não** remova o elemento.
- Sem o botão visível, `#bq5-topbar` fica só com a área segura do topo (`env(safe-area-inset-top)`), isto é, não ocupa linha nenhuma.
- Regra de acessibilidade: o botão continua sendo um `<button>` com `aria-label="Voltar"`. A arte é só aparência; o nome acessível não pode ficar na imagem.

## 3. Ganchos de CSS (o que mexer)

Tudo em `css/style.css`.

- **Tamanho:** `--bq5-nav-size` (padrão `2.75rem` = 44 px) controla o Voltar global e as setas `‹ ›` das regiões. Trocar a variável redimensiona os três de uma vez. Não passe de `--bq5-tap` (48 px) nem desça de ~40 px, para manter o toque confortável.
- **Cor:** `color` do glifo (`--bq5-text-primary`) e `background`/`border` do botão. As setas das regiões herdam `.bq5-btn--ghost`.
- **Estados:** `:hover`, `:active`, `:focus-visible` (o foco global é `outline: 2px solid var(--bq5-focus)`; mantenha **algum** indicador de foco visível) e `:disabled`.
- **Tema:** variáveis em `css/art.css` (`[data-bq5-theme=…]`) permitem uma paleta por tema sem tocar nos botões.

Exemplo mínimo (cor e tamanho, sem imagens):

```css
:root { --bq5-nav-size: 3rem; }
.bq5-topbar__back { background: var(--bq5-surface-1); border: 2px solid var(--bq5-border-strong); }
.bq5-topbar__back:active { transform: translateY(2px); }
```

## 4. Trocar o glifo por pixel art

Nos exemplos abaixo, `--bq5-px` é uma variável **proposta** (ainda não existe): defina o tamanho do pixel de arte em `:root`, por exemplo `--bq5-px: 2px;`.

Os glifos `←`, `‹`, `›` são texto. Para usar um sprite sem mexer no HTML:

1. Esconda o texto e desenhe o sprite como `::before` com `image-rendering: pixelated`:

```css
.bq5-topbar__back { font-size: 0; }                /* o texto some, o aria-label permanece */
.bq5-topbar__back::before {
  content: "";
  width: calc(var(--bq5-px, 2px) * 16);            /* sprite 16×16 */
  height: calc(var(--bq5-px, 2px) * 16);
  background: url("../assets/art/ui/seta-voltar.png") center / contain no-repeat;
  image-rendering: pixelated;
}
```

2. Para `›` use o mesmo sprite espelhado (`transform: scaleX(-1)`) em vez de desenhar outro arquivo; para `‹ ›` das regiões aplique a regra em `.bq5-cmap__arrow` (que é `<button>` com texto).
3. Estados (normal, pressionado, desabilitado): uma folha de sprites horizontal e `background-position` por estado, por exemplo 3 quadros de 16×16 (48×16 px).

Medidas recomendadas (a 44 px de alvo de toque):

- Sprite do ícone: **16×16 px** (ampliado 2× = 32 px, com folga dentro dos 44 px) ou 20×20 px (2× = 40 px).
- Pixel de arte em **múltiplos inteiros** (2 ou 3 px de CSS). Em telas com densidade fracionada (por exemplo 2,625) um fator não inteiro deixa pixels irregulares.
- Pastas: seguir `docs/ART_GUIDE.md` (novo subdiretório sugerido `assets/art/ui/`; o carregamento de arte passa por `js/art-catalog.js` apenas para personagens, mascotes, fundos e ícones temáticos — botões de navegação podem ser só CSS).

## 5. Moldura de botão em pixel art (9-slice)

Para dar aparência de "botão de pixel art" ao Voltar, às setas e aos botões `.bq5-btn`:

- Um desenho pequeno (**16×16 px**, cantos de 6 px) reaproveitado em qualquer largura com `border-image`:

```css
.bq5-cmap__arrow {
  border: 0;
  border-image: url("../assets/art/ui/botao-16.png") 6 fill / calc(var(--bq5-px, 2px) * 6) / 0 stretch;
  image-rendering: pixelated;
  background: none;
}
```

- Variantes (primário, secundário, perigo) podem ser folhas separadas ou trocar a cor por `filter`/variável. Estados por troca de imagem em `:active`/`:disabled`.
- Mantenha o **texto real** do botão em HTML; não grave texto na imagem.
- Ajuste alturas para múltiplos do pixel (por exemplo 3 px × 15 = 45 px).

## 6. Checklist ao mudar a aparência

- O alvo de toque continua ≥ 40 px e sem sobreposição em 320 px de largura.
- O botão permanece `<button>` com `aria-label` (Voltar, Região anterior, Próxima região).
- Foco visível por teclado preservado; `hidden` continua escondendo (a regra global `[hidden] { display: none !important; }` vale).
- Não depender de nome de tela no CSS; use classes e variáveis.
- Rodar `tests/run_ui_structure.py` (classes novas precisam existir no HTML ou estar documentadas) e conferir telas estreitas.
