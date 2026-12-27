# UI_CONTRACT — Cinco Brasis

**Contrato atualizado até o Módulo 11, sobre a estrutura visual consolidada no Módulo 6 e o planejamento do Módulo 5.5.**

Contrato entre `brasil-quiz/index.html`, `brasil-quiz/css/style.css`, `docs/IDENTIDADE_VISUAL.md`, `docs/ASSET_CATALOG.md` e os módulos de interface 7–15.

Este documento descreve a estrutura e os estados visuais que os módulos futuros devem consumir. Ele **não substitui** as APIs públicas reais de `config.js`, `bank.js`, `storage.js` ou `engine.js`. Nenhum módulo de interface deve presumir uma função, propriedade ou modo que não exista no respectivo módulo-base.

## Regras gerais

1. Os módulos 7–15 consomem os IDs, atributos, classes e templates definidos aqui. Não renomeiam elementos sem atualizar HTML, CSS, contrato e testes em conjunto.
2. O HTML fornece a estrutura; o CSS fornece apresentação e estados; o JavaScript controla dados, navegação e comportamento.
3. Não usar `onclick` inline, inserir texto do banco como HTML, nem escrever cores diretamente no JavaScript.
4. O banco atual contém **648 questões**, mas a quantidade é dinâmica. A interface deve ler a contagem por meio da API real de `bank.js`; nunca fixar `648` (nem o antigo `508`) no código.
5. O produto possui cinco eixos selecionáveis: **Cultura, Economia, Animais, Natureza e Cidades**. Clima e relevo são subtópicos associados a Natureza, não eixos independentes.
6. A identidade visual é provisória e segue `docs/IDENTIDADE_VISUAL.md`. O CSS não carrega imagens, fontes ou outros recursos remotos — **exceção registrada (alpha #4)**: as fontes de interface *Pixeloid Sans* (arquivos locais `assets/fonts/PixeloidSans*.ttf`) e *Silkscreen* (local + `<link>` do Google Fonts no `<head>` do `index.html`, com preconnects); o CSS continua sem `@import`/`url()` remoto.
7. O layout começa em 320 px, mantém alvos de toque mínimos de 48 px e respeita `prefers-reduced-motion`.
8. O Módulo 9 coleta configuração; o Módulo 10 apresenta o jogo; `engine.js` continua sendo a autoridade de sorteio, respostas, pontuação, tempo e persistência. `bank.js` continua sendo a autoridade sobre disponibilidade e dados.
9. **Regra obrigatória: não implementar pausa de partida.** Não criar botão, ação, estado, evento, atalho, API ou fluxo de pausa/retomada; não congelar o cronômetro por modal, troca de aba, `visibilitychange` ou perda de foco. Sair abandona a partida por `engine.abort()`. Esta restrição é permanente para os próximos LLMs, salvo mudança explícita de requisito pelo usuário.

---

## 1. Telas e navegação

Cada tela é uma `<section class="bq5-screen" data-screen="...">`. Apenas uma tela fica visível por vez; as demais recebem `hidden`.

| `data-screen` | ID | Módulo principal | Observação |
|---|---|---:|---|
| `boot` | `screen-boot` | 15 | Inicialização; `data-state="loading"` ou `data-state="error"`. |
| `menu` | `screen-menu` | 8 | Menu, recorde solo e quantidade carregada no banco. |
| `profile` | `screen-profile` | 20 | Perfil local: apelido, avatar/mascote (M16) e exportar/importar. Alpha #10: pop-ups de identidade, estatísticas por tema e acesso ao histórico completo. |
| `profile-history` | `screen-profile-history` | 20 | Alpha #10: histórico completo de partidas (até 60), com entrada clicável para os detalhes. |
| `match-detail` | `screen-match-detail` | 20 | Alpha #10: estatísticas de uma partida específica do histórico, com botão de voltar ao perfil. |
| `setup` | `screen-setup` | 9 | Configuração da partida; somente solo individual está habilitado nesta versão. |
| `play` | `screen-play` | 10 | Partida solo nesta versão; demais modos dependem de seus módulos futuros. Alpha #21: o atributo `data-eixo` (setado pelo módulo diário a partir do tema da questão) ativa o escopo de arte da partida, com corte seco, sem transição. Alpha 24.3: a moldura da pergunta e as alternativas usam o painel verde unificado para todos os eixos (sem painel interno por eixo); selected = dourado pressionado, correct = botão verde, wrong = painel interno vermelho. |
| `daily` | `screen-daily` | 22 | Desafio diário (Alpha #21): tema do dia + até 3 tentativas no mesmo quiz; esgotadas as 3, os resultados mostram resumo das três e detalhe da última. |
| `handoff` | `screen-handoff` | 13 | Troca de aparelho entre jogadores no grupo local. |
| `results` | `screen-results` | 11 | Pontuação, ranking quando aplicável e revisão educativa. |
| `campaign-map` | `screen-campaign-map` | 12 | Mapa do Brasil com regiões clicáveis; região em destaque com a rota (paradas + chefe). Alpha #22: a campanha abre direto no mapa (hub “Começar/Continuar jornada” e “Recomeçar” removidos); a dificuldade fica no pop-up de opções dentro do mapa. |
| `lan` | `screen-lan` | 21 | Esqueleto legado da "sala com amigos". Não é mais aberto pelo menu (substituído pelo Multiplayer 1x1). Pela decisão de 2026-11-22, o M14 foi fechado como transporte WebRTC; a tela permanece no HTML inerte até a implementação do Módulo 21 (sala multi-jogador). |
| `mp-mode` | `screen-mp-mode` | 13 | Multiplayer 1x1: escolha do modo (clássico habilitado; alternativo "em breve"). |
| `mp-setup` | `screen-mp-setup` | 13 | Criação da partida: apelido, criar/entrar em sala e troca dos códigos de conexão. |
| `mp-theme` | `screen-mp-theme` | 13 | Anfitrião escolhe o tema (Aleatório ou um dos cinco eixos) e inicia. |
| `mp-wait` | `screen-mp-wait` | 13 | Convidado: "Aguardando criação de partida". |
| `mp-play` | `screen-mp-play` | 13 | Duelo: rodadas simultâneas, placar de acertos no canto superior direito. |
| `mp-alt-pick` | `screen-mp-alt-pick` | 13 | Modo alternativo: escolher a carta para o oponente (início) ou descartar uma do oponente (entre rodadas); 15 s. |
| `mp-alt-play` | `screen-mp-alt-play` | 13 | Modo alternativo: HP, três cartas lado a lado, pergunta da carta escolhida e eventos da rodada. |
| `mp-alt-end` | `screen-mp-alt-end` | 13 | Modo alternativo: resumo, Revanche (amarelo), Jogar novamente, Menu principal (vermelho). |
| `mp-alt-msg` | `screen-mp-alt-msg` | 13 | "Simbora de novo!" (transição de 5 s) ou "Ihhh, ele(a) fugiu!". |

### Regras de navegação

- `#bq5-app[data-screen]` reflete a tela ativa.
- Ao trocar de tela, ocultar a anterior e revelar a nova sem deixar duas telas visíveis simultaneamente.
- Alpha #10.1: não há mais botão global de voltar; cada tela que oferece retorno traz o próprio botão no cabeçalho (`data-action="back"`, ação registrada em ui.js).
- Mover o foco para o `h1` da tela aberta. Se não for adequado, focar `#bq5-main` (`tabindex="-1"`). Títulos focados programaticamente devem receber `tabindex="-1"`; nunca usar `tabindex` positivo.
- `bq5-is-entering` é opcional e só deve ser aplicado se a preferência de movimento permitir.
- `screen-boot` começa visível e com `data-state="loading"`.

### Estado de inicialização

- `#screen-boot[data-state="loading"]` mostra `#boot-status` e oculta visualmente `.bq5-boot__error` pelo CSS.
- `#screen-boot[data-state="error"]` oculta `#boot-status` e mostra o bloco `#boot-error`.
- `#boot-error` não começa com `hidden`: a visibilidade depende do estado de `.bq5-boot`. Não adicionar `hidden` sem alterar também a estratégia CSS, pois `[hidden]` prevalece.
- `#boot-error-details` recebe um `<li>` por detalhe, com conteúdo inserido por `textContent`.
- `retry-boot` solicita nova tentativa; não deve indicar sucesso antes do retorno real do carregador.

---

## 2. Ações (`data-action`)

Os eventos são delegados por `ui.js` a partir de um ancestral estável. Não criar `onclick` inline.

| Ação | Uso esperado |
|---|---|
| `back` | Voltar (botão no cabeçalho das telas que oferecem retorno); desempilha a pilha via `ui.back()`. |
| `retry-boot` | Tentar novamente o carregamento inicial. |
| `go-solo` | Abrir configuração solo. |
| `go-daily` | Abrir a tela do Desafio diário (tema do dia + tentativas). O título do botão segue "Desafio diário"; a frase de apoio é "Desafios todos os dias" (decisão do usuário, 27-12-2026). Em telas ≤26rem, o item perde a frase de apoio (`.bq5-compactable`). |
| `daily-start` | Iniciar uma tentativa diária (`Desafie-me`; desabilitado quando as 3 tentativas esgotam). Aguarda o carregamento dos dados antes de montar o quiz (hotfix alpha #21, 2ª leva). |
| `daily-back` | Voltar ao menu principal a partir da tela do Desafio diário (botão vermelho `.bq5-btn--red` no header de `#screen-daily`). |
| `daily-reload` | Recarregar os dados diários após falha de carregamento. |
| `go-campaign` | Abrir a campanha. |
| `go-blitz` | Placeholder do Blitz (Módulo 17): publica `intent:blitz`; sem assinante, o aviso padrão de "em breve". O botão `#menu-item-blitz` começa oculto e é revelado de forma permanente após os 5 chefes das regiões de `config.campaignStages` derrotados no tier `normal` da campanha v2 (flag `bq5_blitz_unlocked`, persistida via `BQ5.storage`). Exibe a marca discreta "Em breve" (`.bq5-menu__note`). |
| `campaign-tier` | Escolher a dificuldade da campanha pelo `data-value` (`edu`, `normal`, `dificil`, `geografo`). |
| `go-local` | Abrir configuração para grupo no mesmo aparelho. Botão mantido oculto (`hidden`) no menu; a ordem dos modos visíveis é Campanha, Solo, Blitz (placeholder), Multiplayer 1x1 — nenhum item é destacado por posição. |
| `go-multiplayer` | Abrir o Multiplayer 1x1 (publica `intent:multiplayer`; substitui `go-lan`). |
| `mp-pick-mode` | Escolher o modo do duelo pelo `data-value` (`classic` | `alternative`; este último desabilitado). |
| `mp-role` | Escolher `host` (criar sala) ou `join` (entrar em sala) na criação da partida. |
| `mp-copy` | Copiar o código do anfitrião (`host`) ou o código de resposta (`join`). |
| `mp-host-connect` | Anfitrião aplica o código de resposta do convidado e conecta. |
| `mp-join-go` | Convidado cola o código da sala e gera seu código de resposta. |
| `mp-select-theme` | Anfitrião escolhe `all` ou um eixo (rádio dinâmico em `#mp-themes`). |
| `mp-start` | Anfitrião inicia a partida. |
| `mp-confirm` | Confirma a alternativa selecionada no duelo (não pode ser trocada depois). |
| `mp-quit` | Sair do duelo (abandono: o oponente vence). |
| `mp-leave` | Sair da sala antes da partida (temas/espera). |
| `mp-alt-confirm` | Confirma a alternativa da carta escolhida (modo alternativo). |
| `mp-alt-quit` | Sair do duelo alternativo (abandono). |
| `mp-alt-rematch` | Pedir revanche (botão amarelo). |
| `mp-alt-accept` | Aceitar o pedido de revanche do oponente. |
| `mp-alt-decline` | Recusar o pedido de revanche do oponente. |
| `mp-alt-again` | Jogar novamente: volta à criação de nova partida (nova sala). |
| `mp-alt-menu` | Menu principal (botão vermelho). |
| `setup-select-theme` | Selecionar um dos cinco eixos ou `all` (todos). |
| `setup-select-diff` | Selecionar uma chave existente em `config.tiers`. |
| `count-dec` | Diminuir a quantidade de perguntas, respeitando o mínimo válido. |
| `count-inc` | Aumentar a quantidade de perguntas, respeitando o máximo válido. |
| `players-add` | Adicionar jogador local, respeitando o limite configurado (planejado: 2–4). |
| `players-remove` | Remover o último jogador sem ultrapassar o mínimo permitido. |
| `start-game` | Validar configuração e solicitar início de partida. |
| `quit-game` | Solicitar confirmação e abandonar a partida conforme as regras do motor; não oferece pausa. |
| `next` | No estado de escolha, confirmar a alternativa selecionada; após a revelação, avançar; na última, abrir resultados. |
| `handoff-ready` | Confirmar que o próximo participante está pronto. |
| `to-menu` | Retornar ao menu principal (rótulo do botão: “Voltar ao menu principal”). |
| `to-campaign` | Abrir mapa/progresso da campanha. |
| `replay` | Repetir o modo/etapa compatível com o resultado atual. |
| `campaign-stage` | Focar a região indicada em `data-value`. |
| `campaign-options-open` | Alpha #22: abrir o pop-up de opções dentro do mapa (troca de dificuldade; não reseta o progresso das outras). |
| `campaign-options-close` | Alpha #22: fechar o pop-up de opções do mapa. |
| `welcome-confirm` | Alpha #22: confirmar nome + personagem no pop-up de primeira entrada (bloqueante; só sai validando os dois). |
| `campaign-region-prev` | Focar a região anterior (ciclo Norte→Sul). |
| `campaign-region-next` | Focar a próxima região (ciclo Norte→Sul). |
| `campaign-back` | Sair da campanha (botão pequeno no topo): volta ao menu principal a partir do mapa. |
| `campaign-map-back` | Voltar ao mapa do Brasil (a partir do foco de uma região) |
| `lan-copy` | Copiar o código do campo/contexto correspondente ao botão acionado. |
| `lan-accept` | Processar o código de resposta recebido pelo anfitrião. |
| `lan-join` | Tentar entrar na sala com o código informado. |
| `lan-start` | Iniciar partida LAN quando as condições forem satisfeitas. |
| `modal-cancel` | Fechar/cancelar o diálogo ativo. |
| `modal-confirm` | Confirmar a ação apresentada no diálogo ativo. |
| `open-profile` | Abrir a tela de perfil local (`screen-profile`, Módulo 20). |
| `open-options` | Abrir opções de interface; a redução de animações vale somente na sessão. |
| `open-customization` | Exibir o estado da personalização futura, sem fingir que ela já está disponível. |
| `toggle-motion` | Alternar a redução de animações na sessão atual. |
| `toggle-audio` | Módulo 21: alternar música/efeitos sonoros via `BQ5.audio.toggleMuted()`; a preferência é persistida no dispositivo (`bq5_audio_prefs_v1`). |
| `profile-back` | Voltar do perfil ao menu principal. |
| `profile-edit-name` | Alpha #10: lápis (`#profile-edit-pin`) no canto superior da borda do retrato; alterna o pop-up de edição de apelido (`#profile-popup-name`). |
| `profile-save-name` | Salvar o apelido digitado em `#profile-name-input` via `BQ5.profile.setName()` e fechar o pop-up. |
| `profile-achievements` | Placeholder oficial: avisa "Em breve — conquistas e marcos chegam no Módulo 19" (sem dados, sem tela). |
| `profile-pick-character` | Selecionar avatar; o id vem de `data-value` e é validado pelo catálogo do M16. |
| `profile-pick-mascot` | Selecionar mascote; o id vem de `data-value` e é validado pelo catálogo do M16. |
| `profile-export` | Gerar o texto JSON do perfil (`BQ5.profile.exportProfile()`) e copiar; sem Clipboard API, exibe modal com o texto. |
| `profile-import-toggle` | Mostrar/ocultar a área de importação (`#profile-import-area`). |
| `profile-import-confirm` | Importar o texto colado via `BQ5.profile.importProfile()`; falhas mostram o código no status. |
| `profile-import-cancel` | Fechar a área de importação sem aplicar nada. |
| `profile-loadout-open` | Alpha #10: botão pequeno "Personagem e mascote" no topo do perfil; abre o pop-up com as duas listas (avatar e mascote), esmaecendo o resto da tela. |
| `profile-popup-close` | Alpha #10: fecha o pop-up ativo (`#profile-popup`) e devolve a tela de perfil à intensidade normal. |
| `profile-history-open` | Alpha #10: botão "+" no canto inferior do cartão "Últimas partidas"; abre a tela completa do histórico. |
| `profile-history-back` | Alpha #10: voltar da tela de histórico completo (`screen-profile-history`) ao perfil. |
| `profile-match-open` | Alpha #10: entrada clicável do histórico; o índice da partida vem de `data-value` e abre `screen-match-detail`. |
| `profile-match-back` | Alpha #10: voltar do detalhe da partida (`screen-match-detail`) ao perfil. |
| `boss-card` | joga uma carta da mão no duelo do chefe |
| `boss-confirm` | confirma a jogada contra o chefe |
| `boss-retry` | recomeça o duelo após derrota |
| `boss-finish` | encerra o desafio e volta à rota |
| `boss-quit` | abandona o duelo e volta à campanha |
| `campaign-boss` | inicia o desafio do chefe na rota de campanha |
| `campaign-point` | avança a um ponto da rota de campanha |
| `mp-qr-photo` | envia imagem do QR para decodificação (multiplayer) |
| `mp-qr-scan` | inicia a varredura de QR pela câmera (multiplayer) |
| `mp-qr-scan-close` | encerra a varredura de QR (multiplayer) |
| `mp-qr-toggle` | alterna o painel de QR (multiplayer) |

As alternativas **não** usam `data-action`. São os quatro botões `.bq5-option[data-index="0".."3"]` dentro de `#play-options`; delegar o clique nesse contêiner ou em ancestral estável e validar o índice.

`campaign-stage`, `modal-cancel` e `modal-confirm` começam nos templates. A ausência dessas ações fora de templates não é falha.

### Fluxo de confirmar e avançar

`#play-next` é um único botão reutilizado nos dois momentos:

1. Antes de responder, seu rótulo é **“Confirmar”** e começa desabilitado. Ao selecionar uma alternativa, a UI marca somente uma opção como `selected` e habilita o botão.
2. Ao confirmar, a UI chama a operação de resposta do motor. Só após resposta válida, revela correta/incorreta, feedback, pontos e explicação; o botão passa a **“Próxima pergunta”**.
3. Na última questão, o rótulo passa a **“Ver resultado”**.
4. O cronômetro deve tratar a expiração como resposta sem escolha segundo a assinatura real do motor; não permitir que a UI registre duas respostas para a mesma questão.

---

## 3. IDs estáticos por área

Os IDs abaixo integram o contrato e devem permanecer únicos no documento. `modal-title` é a exceção controlada dentro do template modal: só pode existir uma instância modal aberta por vez.

### Casca da aplicação

`bq5-app`, `bq5-main`, `bq5-modal-root`, `bq5-toast-root`. (Alpha #10.1: a barra global do topo e seu botão de voltar foram removidos; o voltar vive no cabeçalho de cada tela.)

### Boot

`screen-boot`, `boot-title`, `boot-status`, `boot-message`, `boot-error`, `boot-error-title`, `boot-error-text`, `boot-error-details`, `boot-retry`.

### Menu

`screen-menu`, `menu-title`. (Alpha 12: o cartão do jogador perdeu as linhas de recorde solo e "Perfil local"; o recorde vive só no perfil.)

### Perfil (Módulo 20)

`screen-profile`, `profile-hero-name`, `profile-hero-rank`, `profile-editor`, `profile-name-input`, `profile-stats-title`, `profile-stat-best`, `profile-stat-regions`, `profile-stat-matches`, `profile-stat-pct`, `profile-stat-top-mode`, `profile-stat-top-mode-note`, `profile-stat-mp-wins`, `profile-stat-mp-note`, `profile-history-title`, `profile-history-list`, `profile-history-empty`, `profile-loadout-title`, `profile-avatar-title`, `profile-avatar-list`, `profile-mascot-title`, `profile-mascot-list`, `profile-transfer-title`, `profile-import-area`, `profile-import-text`, `profile-status`. A tela é um cartão de jogador: o herói mostra o retrato do personagem (slot `data-bq5-art-slot="character"`) e o emblema do mascote (slot existente `data-bq5-art-slot="mascot"`), preenchidos por `BQ5.art.apply()`; as listas de avatar/mascote são mosaicos com miniatura gerados por `js/screens/profile.js` a partir de `BQ5.art.list()`/`BQ5.art.render()`. A "Trilha do explorador" lê apenas APIs oficiais: recorde solo (`storage.getJSON(config.storageKeys.bestSolo)`), regiões concluídas (`config.campaignStages` + `storage.getProgress()`) e histórico (`BQ5.screens.results.getHistory()`); a posição em `#profile-hero-rank` é cosmética (Explorador → Viajante → Cartógrafo → Mestre Cartógrafo, derivada das regiões concluídas) e nenhuma regra de jogo vive na tela. As barras de aproveitamento usam a convenção `--p` do restante da interface. O fundo da tela é trocável pelos mesmos mecanismos do M16 (temas via `data-bq5-theme` no `<html>`); nenhum JS adicional é necessário para trocar o fundo.

Alpha #10 (2026-12): identidade em pop-up + estatísticas por tema + histórico completo. Novos IDs do perfil: `profile-edit-pin` (lápis sobre a borda do retrato), `profile-popup`, `profile-popup-loadout`, `profile-popup-name`, `profile-editor-title`, `profile-theme-title`, `profile-stat-worst-theme`, `profile-stat-worst-note`, `profile-stat-best-theme`, `profile-stat-best-note`, `profile-theme-list`, `profile-theme-empty` e `profile-history-more` (botão "+" sob as últimas partidas). Com um pop-up aberto, a raiz da tela recebe a classe dinâmica bq5-profile--popup-open (definida no CSS) e o restante esmaece. O cartão "Estatísticas por tema" agrega apenas dados já gravados no histórico (`performance` por eixo): destaque de maior erro (nº bruto), maior acerto (bruto + % + dificuldade predominante via `config.tierLabels`) e uma linha por eixo. Cada entrada do histórico vira botão: solo mostra só pontuação, campanha mostra acertos/total e duelos com desfecho oficial ganham selo `data-outcome` (win/loss/draw). Telas novas: `screen-profile-history` (`profile-full-title`, `profile-full-history-list`, `profile-full-empty`) e `screen-match-detail` (`profile-md-title`, `profile-md-context`, `profile-md-score-title`, `profile-md-score`, `profile-md-right`, `profile-md-wrong`, `profile-md-pct`, `profile-md-perf-title`, `profile-md-performance`, `profile-md-empty`). Nenhuma regra de jogo nova: vitória/derrota só aparece quando o desfecho oficial existe no registro.

Alpha #4 (2026-11): a contagem do banco de questões saiu do menu principal; ela continua disponível pela API real do banco e no resumo do perfil. Nunca escrever a quantidade literal como regra permanente.

Identidade inicial local: `menu-player-name`. Alpha #10.1: a frase sob o nome e o bloco de regiões concluídas (texto, contador e barra de progresso) saíram do menu — essa informação vive só no perfil; as escritas do menu.js nesses IDs antigos são no-ops inofensivos. Placeholder do Blitz (M17): `menu-item-blitz`, oculto por padrão (`hidden`) até o desbloqueio permanente descrito na ação `go-blitz`. O nome exibido vem do perfil local (`BQ5.profile.get().name`, Módulo 20) e cai no padrão **Explorador** enquanto o apelido não for editado. Alpha #10.1: `js/screens/menu.js` ainda lê `storage.getProgress()`, mas as escritas nos IDs removidos do menu são no-ops inofensivos.

Ferramentas do menu: `open-profile` navega para `screen-profile` (Módulo 20); `open-options` abre `tpl-menu-options`; `open-customization` informa que a personalização está planejada. Não inventar persistência de preferências nem gravar diretamente no `localStorage`. O controle de movimento reduzido altera somente `#bq5-app[data-motion="reduced"]` durante a sessão.

Áudio (Módulo 21): o botão `data-action="toggle-audio"` dentro de `tpl-menu-options` é a única superfície de mute do alpha. Ele lê `BQ5.audio.isMuted()` para rotular-se (`aria-pressed`) e desativa-se quando `BQ5.audio.isAvailable()` for falso. A música por tela é conduzida pelo próprio módulo a partir dos eventos `screen:change`; nenhum módulo de tela chama o áudio diretamente. Efeitos usam o evento existente `sfx:play` (cues `correct`, `wrong`, `timeout`) e, sem arquivos cadastrados em `BQ5_AUDIO_CATALOG.sfx`, permanecem silenciosos.

### Configuração


O Módulo 9 gera as opções a partir de `config.themes`, `config.themeLabels`, `config.tiers` e `config.tierLabels`, usando `#tpl-choice`; não duplica opções estáticas. Os cinco eixos selecionáveis são Cultura, Economia, Animais, Natureza e Cidades, além de `all` (todos). A modalidade `solo` é a única habilitada; Campanha, grupo local e LAN aparecem como futuras/desabilitadas até seus módulos estarem implementados. A quantidade padrão vem de `config.soloQuestionCount` e é limitada à disponibilidade calculada a partir de `bank.list()` com a mesma regra de pool mínimo do motor; `engine.start()` é a validação definitiva. `#setup-rules` informa quatro alternativas, confirmação explícita, tempo, pontuação, bônus e ausência de pausa.

### Partida

`screen-play`, `play-title`, `play-index`, `play-total`, `play-score`, `play-quit`, `play-progress`, `play-cast`, `play-player-slot`, `play-player-name`, `play-bubble`, `play-pet-slot`, `play-pet-name`, `play-roster`, `play-timer`, `play-time-left`, `play-tags`, `play-tag-theme`, `play-initial-region`, `play-initial-diff`, `play-tag-region`, `play-tag-diff`, `play-question`, `play-options`, `play-feedback`, `play-feedback-title`, `play-feedback-points`, `play-feedback-text`, `play-live`, `play-next`.

- `play-progress` é uma barra semântica visualizada como sequência de marcadores dinâmicos (um por questão), não como preenchimento contínuo.
- `play-timer` é a barra fina dentro do topo de `article.bq5-question`; `play-time-left` é o numeral ao lado dela.
- `play-tag-theme` usa um dos cinco valores de `data-theme`. Quando o conteúdo for subtópico clima ou relevo, manter `data-theme="natureza"` e usar `data-subtopic="clima"` ou `data-subtopic="relevo"`.
- `play-initial-region`/`play-initial-diff` (Alpha 24.1; reposicionadas na Alpha 24.3): iniciais de região (N/NE/CE/SE/S) e dificuldade (F/P/D/G) empilhadas ACIMA da tag correspondente (na 24.1 ficavam ao lado do ícone do eixo) — vem de `config.regionInitials`/`config.tierInitials`; a inicial de região carrega `data-region` e sem valor o span fica `hidden`. As tags `play-tag-region`/`play-tag-diff` com o nome completo continuam existindo.

### Desafio diário (Alpha #21)

`screen-daily`, `daily-title`, `daily-theme-eyebrow`, `daily-theme-label`, `daily-cycle-hint`, `daily-attempts-bar`, `daily-attempts-note`, `daily-error-text`, `daily-start` (o header também tem o botão vermelho de voltar, `data-action="daily-back"`). A barra de tentativas reutiliza os pips da barra de acertos (`data-state` pending/current/correct/wrong) e a tela é um cartão `.painel` com moldura interna no bloco de erro. Sair no meio conta como tentativa; o dia segue UTC-3 fixo.

### Primeira entrada (Alpha #22)

Pop-up bloqueante que abre automaticamente na primeira vez que o jogo carrega sem perfil salvo (`js/screens/welcome.js`): pede nome e personagem antes de qualquer outra tela; não tem botão de fechar.

`welcome-overlay`, `welcome-title`, `welcome-form`, `welcome-name-input`, `welcome-tiles`, `welcome-status`, `welcome-confirm` (botão `data-action="welcome-confirm"`).

### Troca de aparelho

`screen-handoff`, `handoff-player-slot`, `handoff-pet-slot`, `handoff-title`, `handoff-player`, `handoff-info`, `handoff-ready`.

### Resultados

`screen-results`, `results-title`, `results-context`, `results-score`, `results-record`, `results-right`, `results-errors`, `results-total`, `results-pct`, `results-performance-wrap`, `results-performance-title`, `results-performance`, `results-stage`, `results-stage-title`, `results-stage-text`, `results-ranking-wrap`, `results-ranking-title`, `results-ranking`, `results-daily-summary`, `results-daily-summary-title`, `results-daily-summary-list` (Alpha #21: resumo das 3 tentativas do Desafio diário, visível só ao esgotar as tentativas), `results-review-wrap`, `results-review-title`, `results-review`, `results-menu`, `results-campaign`, `results-replay`.

O Módulo 11 lê primeiro o resultado final de `engine.result()` e usa `result.review`/`engine.review()` para montar a revisão. Pontuação, acertos e erros não são recalculados quando o motor já os informa; a UI só deriva valores ausentes para compatibilidade. Cada cartão da revisão informa enunciado, resposta marcada, resposta correta e explicação (`q.e`/`q.explanation`). O desempenho por eixo é agregado a partir das questões efetivamente respondidas.

O histórico usa `storage.getJSON()`/`storage.setJSON()` com a chave `config.storageKeys.matchHistory` ou `config.storageKeys.history`, quando disponível; caso contrário, usa `bq5_match_history_v1`. São guardados até 60 resumos de partida (data, modo, pontuação, acertos/erros, aproveitamento, parâmetros e desempenho por eixo), sem duplicar o banco nem persistir o texto integral das questões. Recorde solo e progresso de campanha continuam responsabilidade do `engine`/`storage`.

**Contrato futuro 1x1/multiplayer (módulos 13/14):** `mode` deve ser `1v1`, `1x1`, `duel`, `multiplayer`, `local` ou `lan`; `outcome` deve indicar explicitamente `win`, `loss` ou `draw` (alternativamente, `won`/`isWinner` booleanos ou o par `playerId` + `winnerId`). `players` ou `ranking` pode ser uma lista de `{id,name,score,rank}` para a classificação. A tela só escreve **“Vitória”**, **“Você perdeu”** ou **“Empate”** para esses modos e quando houver desfecho explícito; não deduz vencedor pela pontuação de um jogador isolada. `results:replay` e `results:campaign` são eventos de integração para os módulos de modo/campanha que virão. Solo usa `setup.start()` para repetir a mesma configuração; menu retorna ao `screen-menu`.

### Campanha

`screen-campaign-map`, `campaign-options-btn`, `campaign-options-popup`, `campaign-options-title`, `campaign-title`, `campaign-map-wrap`, `campaign-map-hint`, `campaign-region-head`, `campaign-region-prev`, `campaign-region-name`, `campaign-region-next`, `campaign-region-state`, `campaign-tiers-section`, `campaign-tiers-title`, `campaign-tiers`, `campaign-tier-hint`, `campaign-progress-text`, `campaign-done`, `campaign-total`, `campaign-progress`, `campaign-route`, `campaign-back-menu`, `campaign-back-map`.

`campaign-map-hint` (Alpha 24.1): texto explicativo do mapa completo, visível somente no estado do mapa — o `renderMap` alterna `#campaign-map-hint` e `#campaign-progress-text` (x/5) junto com `#campaign-title`; na região em foco os três ficam ocultos (decisão 3 do plano Alpha 24.1).

Mapa (Alpha #14, asset X2 — pixel art `brasil-pixel.png`, §8 de `docs/ASSET_CATALOG.md`): dentro de `#campaign-map-wrap`, a arte base é um `<img class="bq5-cmap__png">` e cinco botões nativos com `class="bq5-cmap__region"` + atributo `data-regiao` fazem o clique por região (recortados por `clip-path`; as classes `bq5-cmap__region--<regiao>` são geradas offline a partir das máscaras de cor do PNG). Ids: `mapa-norte`; `mapa-nordeste`; `mapa-centro-oeste`; `mapa-sudeste`; `mapa-sul`. O JS da tela aplica `data-state` (locked/available/done) e o `aria-label` de cada botão; o anel de foco de teclado fica no contêiner (`.bq5-cmap__wrap:focus-within`) porque o clip-path recortaria um outline do botão. A arte da região em destaque vive no elemento `campaign-region-art` (seletor `#campaign-region-art`): recorte do mesmo PNG via classes CSS `.bq5-cmap__region-art--<regiao>` (caixa exata + sprite com `background-size/position` derivados das máscaras de cor), centralizado pelo layout.

Alpha #6 (2026-11): hub da jornada + mapa com região em destaque. Alpha #22 (2026-12): o hub foi removido — `intent:campaign` abre direto no mapa; a troca de dificuldade mora no pop-up `campaign-options-popup` (persistência `bq5_campaign_pref_v1`, padrão tier 2 sem pop-up) e usa os rótulos de `config.tierLabels`; a rota é construída em runtime pelo módulo 12 (tela) a partir de `BQ5.campaign.hub()`.

### Sala com amigos (LAN)

`screen-lan`, `lan-title`, `lan-lead`, `lan-role`, `lan-panel-host`, `lan-host-code`, `lan-host-copy`, `lan-host-answer`, `lan-host-accept`, `lan-panel-join`, `lan-join-offer`, `lan-join-connect`, `lan-join-code`, `lan-join-copy`, `lan-players-title`, `lan-players`, `lan-status`, `lan-start`.

### Multiplayer 1x1 (Módulo 13)

`screen-mp-mode`, `mp-mode-title`, `mp-mode-classic`, `mp-classic-text`, `mp-mode-alt`, `mp-alt-text`.
`screen-mp-setup`, `mp-setup-title`, `mp-setup-lead`, `mp-role-title`, `mp-role`, `mp-role-hint`, `mp-panel-host`, `mp-host-code`, `mp-host-copy`, `mp-host-answer`, `mp-host-connect`, `mp-panel-join`, `mp-join-offer`, `mp-join-go`, `mp-join-code`, `mp-join-copy`, `mp-status`.
`screen-mp-theme`, `mp-theme-title`, `mp-theme-lead`, `mp-themes-title`, `mp-themes`, `mp-theme-hint`, `mp-leave-theme`, `mp-start`.
`screen-mp-wait`, `mp-wait-title`, `mp-wait-text`, `mp-leave-wait`.
`screen-mp-play`, `mp-play-title`, `mp-quit`, `mp-cast`, `mp-player-slot`, `mp-opp-slot` (Alpha #22: personagem do oponente; recebe a classe bq5-companion--tinted quando igual ao do jogador 1), `mp-opp-pet-slot` (Alpha #23.4: mascote do oponente, sem filtro de cor), `mp-pet-slot`, `mp-round`, `mp-total`, `mp-target`, `mp-score`, `mp-score-me`, `mp-score-opp`, `mp-name-me`, `mp-name-opp`, `mp-progress`, `mp-opp-status`, `mp-timer`, `mp-time-left`, `mp-tag-theme`, `mp-initial-region` (Alpha 24.1: inicial solta de região, mesmo esquema de `play-initial-region`), `mp-initial-diff` (Alpha 24.1: inicial solta de dificuldade, mesmo esquema de `play-initial-diff`), `mp-tag-region`, `mp-tag-diff`, `mp-question`, `mp-options`, `mp-feedback`, `mp-feedback-title`, `mp-feedback-points`, `mp-feedback-text`, `mp-live`, `mp-confirm`.

Resultado 1x1 enviado ao Módulo 11: `{mode:'1x1', variant:'classic', variantLabel, outcome:'win'|'loss'|'draw', playerId:'me', players:[{id,name,score,right,rank,scoreText}], review, ...}`. `scoreText` (opcional) substitui "N pontos" na classificação; o histórico guarda `variant` e `right` por jogador.

Modo alternativo (HP + cartas):
`screen-mp-alt-pick`, `alt-pick-title`, `alt-pick-lead`, `alt-pick-round`, `alt-pick-timer`, `alt-pick-time`, `alt-pick-cards`, `alt-pick-status`, `alt-pick-hand-wrap` (Alpha 24.2: faixa inferior com as próprias cartas durante give/discard — oculta sem cartas), `alt-pick-hand-title` (Alpha 24.2), `alt-pick-hand` (Alpha 24.2), `alt-pick-name-me`, `alt-pick-name-opp`, `alt-pick-hp-me`, `alt-pick-hp-opp`, `alt-pick-bar-me`, `alt-pick-bar-opp`.
`screen-mp-alt-play`, `alt-play-title`, `alt-quit`, `alt-play-cast`, `alt-play-player-slot`, `alt-play-opp-slot` (Alpha #22: personagem do oponente; recebe a classe bq5-companion--tinted — filtro de cor — quando igual ao meu), `alt-play-opp-pet-slot` (Alpha #23.4: mascote do oponente, sem filtro de cor), `alt-play-pet-slot`, `alt-round`, `alt-rounds`, `alt-play-name-me`, `alt-play-name-opp`, `alt-play-hp-me`, `alt-play-hp-opp`, `alt-play-bar-me`, `alt-play-bar-opp`, `alt-opp-status`, `alt-timer`, `alt-time`, `alt-hand-wrap`, `alt-hand-title`, `alt-hand`, `alt-qwrap`, `alt-card-theme`, `alt-card-diff`, `alt-question`, `alt-options`, `alt-events-wrap`, `alt-events`, `alt-live`, `alt-confirm`.
`screen-mp-alt-end`, `alt-end-title`, `alt-end-sub`, `alt-end-hp`, `alt-end-summary`, `alt-end-ask`, `alt-end-ask-text`, `alt-end-accept`, `alt-end-decline`, `alt-end-note`, `alt-end-rematch`, `alt-end-again`, `alt-end-menu`.
`screen-mp-alt-msg`, `alt-msg-title`, `alt-msg-sub`, `alt-msg-spinner`, `alt-msg-actions`, `alt-msg-again`, `alt-msg-menu`.

Módulo 18 (`js/hp.js`): `BQ5.hp.create({ids,max})`, `damageFor(dificuldade)` (50/100/150/200; velocidade não conta), `resolve(roundsOver)`, `level(ratio)`. Parâmetros em `BQ5.config.hp`; regras do modo em `BQ5.config.multiplayer.alternative`.

### IDs em templates

`tpl-choice`, `tpl-player-field`, `tpl-roster-item`, `tpl-ranking-item`, `tpl-review-item`, `tpl-route-node`, `tpl-lan-player`, `tpl-modal`, `modal-title`, `tpl-menu-options`, `tpl-toast`.

---


#### Telas e painéis novos (alpha #4 — campanha/MP)
- Tela do chefe: `screen-boss`, `boss-title`, `boss-player-slot`, `boss-pet-slot`, `boss-boss-slot`, `boss-problem`, `boss-player-hp`, `boss-player-max`, `boss-player-bar`, `boss-name`, `boss-boss-hp`, `boss-boss-max`, `boss-boss-bar`, `boss-strike`, `boss-strike-count`, `boss-message`, `boss-hand`, `boss-question-box`, `boss-timer`, `boss-time-left`, `boss-question`, `boss-options`, `boss-feedback`, `boss-feedback-title`, `boss-feedback-text`, `boss-end`, `boss-end-title`, `boss-end-text`, `boss-quit`, `boss-confirm`, `boss-retry`, `boss-finish`
- Rota de campanha: `campaign-tier-hint`, `campaign-tiers-title`, `tpl-route-point`
- Painel QR multiplayer: `mp-host-photo`, `mp-host-qr`, `mp-host-qr-panel`, `mp-host-qr-toggle`, `mp-host-scan`, `mp-host-scan-note`, `mp-join-photo`, `mp-join-qr`, `mp-join-qr-panel`, `mp-join-qr-toggle`, `mp-join-scan`, `mp-join-scan-note`, `mp-qr-file`, `mp-qr-scan-status`, `mp-qr-scanner`, `mp-qr-video`

- Setup (fluxo de configuração): `screen-setup`, `setup-title`, `setup-lead`, `setup-section-count`, `setup-count-title`, `setup-count-inc`, `setup-count-dec`, `setup-count-value`, `setup-count-hint`, `setup-section-players`, `setup-players-title`, `setup-players`, `setup-players-add`, `setup-players-remove`, `setup-section-rules`, `setup-rules-title`, `setup-rules`, `setup-section-themes`, `setup-themes-title`, `setup-themes`, `setup-section-tiers`, `setup-tiers-title`, `setup-tiers`, `setup-start`
- Painel QR (complemento): `mp-qr-scanner-title`

## 4. Grupos de rádio e seleções exclusivas

Tema, dificuldade e papel na sala são seleções exclusivas e usam `radiogroup`/`radio`:

- O contêiner tem `role="radiogroup"` e nome acessível por `aria-labelledby` ou `aria-label`.
- Cada opção tem `role="radio"`, `aria-checked="true|false"` e nome acessível a partir do texto visível.
- Cada grupo mantém exatamente um rádio habilitado com `tabindex="0"`; os demais usam `tabindex="-1"` (roving tabindex).
- Ao entrar com Tab, o foco vai para a opção selecionada; se nenhuma estiver selecionada, vai à primeira opção habilitada.
- Setas direcionais movem foco e seleção ciclicamente. Espaço seleciona a opção focada; Enter também pode selecionar.
- A UI deve atualizar `aria-checked` e `tabindex` de modo coerente ao mover foco/seleção.
- Se uma escolha controlar um painel, deve informar `aria-controls` e atualizar a visibilidade do painel correspondente.
- Opções desabilitadas não recebem foco por setas.

No HTML estático, `#lan-role` já contém dois rádios: `host` selecionado e `join` não selecionado, cada um apontando para seu painel via `aria-controls`. `#tpl-choice` é um rádio inerte, inicialmente `aria-checked="false"` e `tabindex="-1"`; ao cloná-lo, o módulo 9 preenche texto, valor, tema e estado de foco.

---

## 5. Estados e atributos controlados pelo JavaScript

| Elemento | Atributo/variável | Valores e finalidade |
|---|---|---|
| `.bq5-screen` | `hidden` | Todas exceto a tela ativa ficam ocultas. |
| `#bq5-app` | `data-screen` | Chave da tela ativa. |
| `.bq5-option` | `data-state` | ausente, `selected`, `correct`, `wrong`, `dimmed`. |
| `.bq5-option` | `disabled` | Aplicado após resposta/revelação conforme fluxo. |
| `.bq5-choice` | `aria-checked`, `tabindex`, `data-value` | Estado e valor de rádio. `data-theme` pode colorir uma escolha de eixo. |
| `.bq5-tag` | `data-theme`, `data-subtopic`, `data-region`, `data-kind` | Contexto da questão; clima usa `data-subtopic`, não um eixo independente. |
| `.bq5-route__node` | `data-state`, `data-region` | `locked`, `available`, `done`; região define cor. |
| `.bq5-review` | `data-ok` | `true` ou `false`. |
| `.bq5-ranking__item` | `data-pos` | Posição numérica no ranking. |
| `.bq5-roster__item` | `data-active` | `true`/`false`; jogador da vez. |
| `.bq5-boot` | `data-state` | `loading` ou `error`. |
| `#play-timer` | `data-level` | `ok`, `warn`, `danger`. Normalmente >50%, atenção entre 20–50%, perigo abaixo de 20%; limites podem ser ajustados no módulo 10. |
| `.bq5-meter__fill` | `--p` | Fração de tempo/progresso entre 0 e 1, quando o componente usar preenchimento contínuo. |
| `.bq5-progress-pip` | `data-state` | `pending`, `current`, `correct`, `wrong`. Um marcador por questão. |
| `.bq5-meter--time` | `bq5-anim-pulse` opcional | Reforço no estado final; respeitar redução de movimento. |
| `.bq5-companion` | `data-filled` | `false` enquanto marcador provisório; `true` quando houver arte. |
| elenco | `data-mood` | `idle`, `happy`, `sad`. |

### Progresso por questão

`#play-progress` mantém `role="progressbar"`, `aria-valuemin`, `aria-valuemax` e `aria-valuenow`. O módulo 10 cria um `.bq5-progress-pip` por questão, cada qual com `aria-hidden="true"` e `data-state`. O contêiner também atualiza `aria-valuetext` (por exemplo, “3 de 10 perguntas concluídas”). Não usar texto visual como único indicador do progresso.

### Cronômetro

`#play-timer` fica dentro de `.bq5-question__timer`, um grupo nomeado (`role="group"`, `aria-label="Tempo da questão"`). O CSS mostra a barra com `--p` e o estado `data-level`; `#play-time-left` mostra segundos em fonte monoespaçada. O denominador de `--p` é a duração efetiva da questão. O Módulo 10 prioriza `engine.state().timeLimitMs` (M5.6). Compatibilidade com o núcleo anterior: se `config.questionTimeMs` for um único inteiro positivo, pode ser usado como duração. Se `questionTimeMs` for um objeto por dificuldade, exigir `state().timeLimitMs` positivo; sem ele, impedir o início e informar incompatibilidade de versão. Em todos os casos, o tempo restante vem de `engine.remainingMs()` e a expiração chama `engine.answer(-1)` exatamente uma vez. Não manter uma segunda fonte de tempo na UI.

### Exceções de estilo inline

- HTML estático: `style="--p:..."` somente nos componentes de barra que o CSS transforma com `scaleX()`: `#play-timer`, `#play-progress`, `#campaign-progress` e `#menu-progress-bar`.
- JS: pode atualizar `--p` e `--c` conforme este contrato. Não escrever cores, `width`, `height`, `display`, `background` ou outros estilos de apresentação diretamente no elemento.
- Para qualquer nova exceção, atualizar este contrato, o CSS e o teste antes de usar no JavaScript.

---

## 6. Elenco: personagem e companheiro animal

- Estrutura: `.bq5-companion[data-slot="player|pet"][data-filled="false|true"]` com `.bq5-companion__frame > .bq5-companion__art[data-art]`.
- Sem arte (`data-filled="false"`): marcador provisório com anel tracejado e emoji decorativo; o elemento `[data-art]` tem `aria-hidden="true"`.
- Com arte: inserir elemento local adequado em `[data-art]`, marcar `data-filled="true"` e fornecer nome acessível ao componente preenchido (`role="img"` e `aria-label`, quando aplicável).
- Humor: `data-mood="idle|happy|sad"` em `#play-cast` afeta os dois personagens; pode ser aplicado individualmente a `.bq5-companion`.
- `#play-bubble` é o balão de fala e começa com `hidden`.
- O Módulo 10 pode mudar `#play-cast[data-mood]` entre `idle`, `happy` e `sad`. Se as artes/personagens ainda não existirem, manter os marcadores provisórios; não inventar arquivos de imagem.
- Efeitos sonoros ficam preparados pelo evento `BQ5.ui.emit("sfx:play", { cue: "correct" | "wrong" | "timeout" })`. Até existir um módulo de áudio e arquivos licenciados no catálogo, o evento é apenas um ponto de integração sem reprodução de som.
- Variantes de tamanho: `--sm` para placar/lista, padrão para partida e `--lg` para handoff. Dimensões são controladas pelos tokens de avatar.
- A altura reservada por `.bq5-cast` evita deslocamento quando a arte futura for inserida.

Nenhum personagem ou companheiro ilustrado é considerado asset existente no Módulo 6; consultar `ASSET_CATALOG.md`.

---

## 7. Templates dinâmicos

Clonar com `template.content.firstElementChild.cloneNode(true)`. Não colocar IDs internos repetíveis, com exceção de `modal-title` dentro de `tpl-modal`; só uma instância de modal pode ficar aberta de cada vez.

| Template | Uso |
|---|---|
| `tpl-choice` | Rádio de tema/dificuldade/papel. |
| `tpl-player-field` | Campo de nome de jogador local. |
| `tpl-roster-item` | Participante no placar. |
| `tpl-ranking-item` | Linha de classificação. |
| `tpl-review-item` | Revisão educativa de questão. |
| `tpl-route-node` | Etapa regional na campanha. |
| `tpl-lan-player` | Jogador na sala LAN. |
| `tpl-modal` | Confirmação/diálogo. |
| `tpl-toast` | Aviso rápido. |

### Modal

- Inserir em `#bq5-modal-root`.
- Manter `role="dialog"`, `aria-modal="true"` e `aria-labelledby="modal-title"`.
- `#tpl-modal` disponibiliza `bq5-modal__extra` para conteúdo adicional clonado de templates locais; não inserir HTML recebido do banco/usuário.
- Gerenciar foco: ao abrir, focar controle adequado; prender Tab/Shift+Tab ao modal; ao fechar, devolver foco ao acionador.
- Escape/backdrop só fecha quando isso não invalidar uma operação em andamento; botões `modal-cancel`/`modal-confirm` continuam sendo o caminho explícito.

### Toasts e anúncios

- Inserir avisos visuais em `#bq5-toast-root` usando texto seguro (`textContent`).
- Mensagens de resultado da pergunta devem ser anunciadas em `#play-live` (`role="status"`); não duplicar anúncio assertivo em várias regiões live.
- `#bq5-toast-root` usa `aria-live="polite"`; erros que exigem ação podem ter tratamento mais assertivo quando necessário.

---

## 8. Classes dinâmicas previstas no CSS

As classes abaixo podem ser adicionadas pelo JavaScript mesmo quando não aparecem como classe fixa em elementos do HTML:

- `bq5-is-entering`
- `bq5-anim-pop`
- `bq5-anim-shake`
- `bq5-anim-pulse`
- `bq5-progress-pip`
- `bq5-altcard--mini` (Alpha 24.2: carta menor e bloqueada — mão durante a pergunta e faixa de escolha no "give")
- `bq5-altgone` (Alpha 24.2: tile quadriculado da carta eliminada, antes da nova aparecer)
- `bq5-altcard__icon` (Alpha 24.3 hotfix: ícone do eixo em linha própria no meio da carta; arte por `data-theme`)

Outras classes dinâmicas só podem ser introduzidas depois de documentadas aqui e declaradas no CSS. Nomes de classe devem manter o prefixo `bq5-`.

---


Classes dinâmicas do Módulo 11: `bq5-performance__item`, `bq5-performance__name`, `bq5-performance__value`.
## 9. Tokens de design e identidade visual

A identidade é provisória; os valores implementados devem seguir `docs/IDENTIDADE_VISUAL.md`. O CSS centraliza tokens de cor e dimensões reutilizáveis em `:root`.

### Tokens canônicos presentes no CSS

- **Estrutura:** `--bq5-bg`, `--bq5-surface-1`, `--bq5-surface-2`, `--bq5-border`, `--bq5-border-strong`, `--bq5-text-primary`, `--bq5-text-secondary`.
- **Marca/feedback:** `--bq5-primary`, `--bq5-primary-ink`, `--bq5-success`, `--bq5-success-bg`, `--bq5-error`, `--bq5-error-bg`, `--bq5-warning`, `--bq5-warning-bg`, `--bq5-info`, `--bq5-disabled-text`, `--bq5-disabled-surface`, `--bq5-focus`, `--bq5-overlay`, `--bq5-bg-gradient-end`, `--bq5-topographic-line`.
- **Eixos:** `--bq5-theme-cultura`, `--bq5-theme-economia`, `--bq5-theme-animais`, `--bq5-theme-natureza`, `--bq5-theme-cidades`.
- **Subtópico:** `--bq5-subtopic-clima` (não selecionável como eixo).
- **Regiões:** `--bq5-region-norte`, `--bq5-region-nordeste`, `--bq5-region-centro-oeste`, `--bq5-region-sudeste`, `--bq5-region-sul`.
- **Tipografia:** `--bq5-font`, `--bq5-font-mono`, `--bq5-fs-xs`, `--bq5-fs-sm`, `--bq5-fs-md`, `--bq5-fs-lg`, `--bq5-fs-xl`, `--bq5-fs-2xl`, `--bq5-fs-hero`.
- **Espaçamento/forma:** `--bq5-sp-1` a `--bq5-sp-7`, `--bq5-r-sm`, `--bq5-r-md`, `--bq5-r-lg`, `--bq5-r-pill`, `--bq5-shadow-1`, `--bq5-shadow-2`.
- **Layout/áreas seguras:** `--bq5-w-app`, `--bq5-w-question`, `--bq5-tap`, `--bq5-option-min`, tokens de avatar e `--bq5-safe-*`.
- **Movimento:** `--bq5-dur-fast`, `--bq5-dur`, `--bq5-dur-slow`, `--bq5-ease`.

### Semântica dos temas e subtópicos

Os cinco eixos selecionáveis são **Cultura, Economia, Animais, Natureza e Cidades**, além da opção “Todos os temas”. Não existe token `--bq5-theme-clima` nem seletor `[data-theme="clima"]`. Para um item de conteúdo climático ou de relevo, usar o eixo `natureza` e opcionalmente `data-subtopic="clima"`/`"relevo"`. O subtópico nunca entra na lista de opções de eixo.

### Semântica das regiões

As cinco regiões são `norte`, `nordeste`, `centro-oeste`, `sudeste` e `sul`. Manter o hífen de `centro-oeste`.

### Contraste e acessibilidade

A paleta de texto segue AA para texto normal nos fundos de aplicação/superfície. Os tons de tema são usados principalmente em marcadores e contornos; o texto dos chips permanece `text-primary`. `border-strong` é usado em controles para fornecer contorno perceptível. `disabled-text` é reservado a controles não interativos e informação não essencial.

Qualquer alteração de cor exige recalcular contraste e atualizar `IDENTIDADE_VISUAL.md`, este contrato e `run_ui_structure.py`.

### Dimensões visuais que devem ser preservadas

- Corpo mínimo: 16 px; enunciado: 17–18 px no mobile.
- Alvo de toque: `--bq5-tap: 3rem` (48 px).
- Alternativa: `--bq5-option-min: 3.5rem` (56 px).
- Aplicação/menu/campanha: até 960 px; fluxo de questão: até 720 px.
- Raio: botão 10 px, cartão 14 px, modal 16 px.
- Espaçamento: escala de 4 a 48 px, tokens `sp-1` a `sp-7`.

---

## 10. Acessibilidade, segurança e responsividade

1. Documento `lang="pt-BR"`; viewport inclui `viewport-fit=cover`.
2. Link `.bq5-skip` aponta para `#bq5-main`.
3. Botões estáticos e clonados declaram `type="button"`, salvo formulário futuro que especifique explicitamente `submit`.
4. Inputs/textarea têm nome acessível por `<label>` associado, rótulo envolvente ou atributo ARIA adequado.
5. Referências `aria-labelledby`, `aria-describedby`, `aria-controls`, `for` e âncoras apontam para elementos existentes no contexto correto. `modal-title` é único dentro da instância modal.
6. Texto do banco, nomes de jogadores e códigos entram por `textContent`/`value`. Não usar `innerHTML` com dados do banco ou do usuário.
7. CSS não carrega fontes/imagens de terceiros. Assets futuros devem ser locais e registrados no catálogo antes do uso.
8. Não reduzir `--bq5-tap` abaixo de 3rem (48 px); alternativas têm no mínimo 3.5rem (56 px).
9. Respeitar safe areas e breakpoints: estreito até 22.5rem; landscape de baixa altura sem forçar duas colunas; opções em duas colunas apenas a partir de 40rem (640 px); tablet/desktop a partir de 48rem.
10. Respeitar `prefers-reduced-motion: reduce`.
11. Feedback de acerto/erro deve usar cor + ícone/sinal + texto. Ao confirmar resposta, atualizar as quatro alternativas, `#play-feedback`, `#play-live` e o botão `#play-next`.
12. Em grupo local, mostrar `#play-roster` e usar `screen-handoff`; em solo/campanha, mantê-lo oculto.

---

## 11. Carregamento de scripts e ambiente

Scripts-base são clássicos (não ES modules) e preservam esta ordem:

1. `js/config.js`
2. `js/util.js`
3. `js/storage.js`
4. `js/bank.js`
5. `js/engine.js`

Módulos de interface ativos:

1. `js/ui.js` (módulo 7) — camada central, eventos delegados, navegação, foco, templates, modal, toast e preferência de movimento reduzido da sessão.
2. `js/screens/menu.js` (módulo 8) — identidade inicial, recorde, progresso e entradas do menu.
3. `js/screens/setup.js` (módulo 9) — configuração solo por tema/eixo, dificuldade, modalidade e quantidade disponível; regras apresentadas antes de iniciar.
4. `js/screens/play.js` (módulo 10) — fluxo de pergunta, seleção + confirmação, timer, progresso, pontos, revelação, timeout e abandono.
5. `js/screens/results.js` (módulo 11) — resultado, revisão educativa, desempenho por eixo e histórico resumido.

Ativo desde o M15 final (alpha #11), sempre como último script do `<body>`:
6. `js/main.js` (módulo 15) — bootstrap oficial (`BQ5.main.boot()`): valida módulos, inicializa UI/arte/áudio (guardado), carrega `data/questions.json`, exibe o menu, publica a ação `retry-boot` e mapeia o botão físico "voltar" quando empacotado via Capacitor. Auto-inicia no `DOMContentLoaded`; sem timers; listeners registrados uma única vez.

Ativos (nesta ordem, após `results.js`): `js/hp.js` (módulo 18), `js/multiplayer/lan.js` (transporte WebRTC por troca de códigos), `js/multiplayer/qr.js` e `js/multiplayer/qr-reader.js` (QR suplementar: geração local e leitura por câmera/foto), `js/multiplayer/local.js` (telas e regras do duelo 1x1 clássico; assina `intent:multiplayer`), `js/multiplayer/alt.js` (modo alternativo, registrado como variante), `js/campaign.js` (domínio M12) e `js/screens/campaign.js` (tela de campanha; assina `intent:campaign`).

O Módulo 8 registra intenções (`intent:solo`, `intent:campaign`, `intent:local`, `intent:lan`) no barramento da UI. O Módulo 9 assina `intent:solo` e abre a configuração; a tela de campanha (M12) assina `intent:campaign`; as demais modalidades permanecem futuras/desabilitadas. `BQ5.screens.menu.show()` continua sendo chamado pelo bootstrap do Módulo 15 após o carregamento válido do banco; M7–M11 não contornam a tela de boot nem iniciam o menu automaticamente.

Não usar `async` nos scripts dependentes. Se `defer` for introduzido, validar novamente a ordem e o momento de inicialização. `../dev/ui-preview.js` foi DESATIVADO no M15 final (regra 9): a tag saiu do `index.html`; o arquivo permanece apenas em `dev/` para ferramentas locais. O carregamento de `data/questions.json` depende de HTTP local; não assumir que `fetch()` funcionará via `file://`. A prévia integrada (`dev/integrated-preview.*`) agora delega o bootstrap para `BQ5.main.boot()` com contexto de caminhos próprio, mantendo fallback legacy.

---

## 11.1 API pública da camada central (`BQ5.ui`)

O Módulo 7 publica uma única API em `BQ5.ui`:

- DOM: `init()`, `el()`, `all()`, `text()`, `hidden()`, `cloneTemplate()`.
- Eventos: `on()`, `emit()`, `onAction()`, `hasListeners()`; ações `data-action` são delegadas a partir de `#bq5-app`.
- Navegação: `showScreen(name, options)`, `back()`, `currentScreen()`; a navegação mantém uma pilha simples e foca o título da tela.
- Componentes globais: `openModal()`, `closeModal()`, `toast()`.
- Preferência da sessão: `setReducedMotion()` e `isReducedMotion()`.

O módulo coordena DOM e eventos, mas não consulta ou altera diretamente `engine` para produzir regras de jogo, não carrega banco, não grava recordes e não acessa `localStorage` por conta própria. Os módulos de tela podem ouvir intenções da UI e delegar as ações aos módulos de domínio apropriados.

## 12. Pendências que precisam ser confirmadas nos módulos-base

1. **Cronômetro:** confirmar como `engine.js` e `config.js` expõem a duração efetiva da questão. A UI não pode presumir `engine.state().timeLimitMs` sem encontrar essa propriedade na API real.
2. **Configuração:** conferir os nomes reais de temas, rótulos, tiers, quantidade e tempo em `config.js` antes de gerar opções.
3. **Banco:** confirmar a assinatura real de `BQ5.bank` para obter lista e contagem. O menu usa o valor retornado, não 508 fixo.
4. **Modos:** confirmar quais modos `engine.js` efetivamente aceita. A existência de telas solo/campanha/grupo/LAN não significa que todos já estejam funcionais.
5. **Persistência:** usar somente operações existentes de `storage.js` para recordes e campanha; não duplicar persistência diretamente na UI.
6. **Assets:** B1–B3 e F6–F9 continuam pendentes no catálogo; não referenciar arquivos que ainda não existem. B4–B6 estão provisoriamente resolvidos em CSS.
7. **Game feel:** feedback de acerto/erro usa estados CSS existentes, animações curtas respeitam movimento reduzido, personagem usa apenas `data-mood` no placeholder, e o evento de som é no-op até integrar assets licenciados.
8. **Sem pausa:** requisito imutável. Nenhum LLM deve adicionar pausa, retomada, estado `paused`, timer congelado, ação/evento de pausa ou suspensão por visibilidade/foco. Modal de saída não pausa o relógio; abandonar chama `engine.abort()`.

Divergências são registradas como incompatibilidades entre contrato e implementação e devem ser resolvidas no módulo responsável antes de avançar.

---

## 13. Critérios mínimos do teste estrutural

`tests/run_ui_structure.py` deve validar:

- existência do HTML, CSS, contrato, identidade visual e catálogo de assets;
- IDs únicos, presença dos IDs do contrato e referências ARIA/`for`/âncoras válidas;
- oito telas, uma tela inicial visível (`boot`) e nove templates;
- ações presentes no HTML e documentadas no contrato;
- classes do HTML e classes dinâmicas documentadas declaradas no CSS;
- tokens CSS usados definidos em `:root`, aderência da paleta e contraste dos pares essenciais;
- estilos inline limitados a `--p` no HTML e às exceções documentadas no JS;
- chaves CSS balanceadas, regras `[hidden]`, foco, toque, safe area, responsividade e redução de movimento;
- relógio dentro do cartão de questão e progresso da partida baseado em marcadores por questão;
- cinco eixos e ausência de clima como sexto tema;
- ordem e existência dos scripts-base, sem `async`/`defer` incompatível;
- referências de IDs, templates e classes pelos módulos JS de UI quando existirem;
- continuidade do catálogo M5.5: não exigir recursos marcados como planejados, mas não aceitar arquivos independentes não registrados.

As verificações devem distinguir falhas de avisos. `RESULT: OK` demonstra apenas aprovação estrutural; não prova funcionamento visual nem fluxo completo no navegador.
