# Alpha 22 — Plano de implementação (escrito antes do código — regra AGENTS.md)

Data: 2026-12-24 · Status: PARTE 1 executada (hotfix alpha #21). PARTE 2 EM EXECUÇÃO.

## Decisões do usuário (confirmadas 2026-12-24)
- **P1:** a primeira dificuldade NÃO é escolhida: padrão = tier 2 (`normal`, "Padrão"), sem pop-up. A troca fica só no novo menu de opções dentro do mapa; a escolha persiste entre sessões (chave nova `bq5_campaign_pref_v1`); nunca reseta progresso das outras dificuldades.
- **P2:** "Recomeçar jornada" some DE FAZ (HTML + código + testes). Sem migração para o pop-up.
- **P3:** recorte da miniatura = cabeça + tronco (topo ~60%), via CSS, sem editar a arte. Confirmado: sim.
- **P4:** pop-up de primeira entrada bloqueante (só sai confirmando nome + personagem); nome pré-preenchido com o atual (`Jogador`). Sim para ambos.

## Parte 1 — CORREÇÃO: tempo das perguntas do Desafio Diário (IMEDIATA)

### Diagnóstico (causa raiz confirmada no código)
- Patch notes **Alpha #1** define os tempos por dificuldade: Fácil 30 s, Padrão 30 s, Difícil 40 s, Geógrafo 50 s (`config.questionTimeMs = {edu:30000, normal:30000, dificil:40000, geografo:50000}`).
- A curadoria do diário (docs/ALPHA21_CURADORIA.md) exige "tempo igual aos demais modos": d2 → 30 s, d3 → 40 s.
- **Bug:** no modo `daily`, cada questão carrega a dificuldade NUMÉRICA (`d: 2` ou `d: 3`, via `instantiate()`), mas `engine.timeFor(diff)` só reconhece as CHAVES de tier (`'normal'`, `'dificil'`…). `timeFor(2)` não acha entrada em `questionTimeMs` e cai no fallback `questionTimeDefaultMs = 15000`.
- Resultado atual: **todas** as perguntas do diário cronometram **15 s**, em vez de 30/40 s. Afeta o início (`firstLimitMs = timeFor(quiz[0].d)` em `E.start`) e cada avanço (`E.next`: `G.limitMs = timeFor(G.quiz[G.i].d)`).

### Correção proposta (mínima, sem mudar regras)
- Em `js/engine.js`, `timeFor()` passa a resolver dificuldade numérica (1–4) para a chave de tier correspondente usando `config.tiers` (fonte única já existente: `{edu:[1], normal:[2], dificil:[3], geografo:[4]}`).
- Chamadas restantes (`E.start` solo/campanha, `stage`, chefe) passam chaves de texto — comportamento inalterado.
- Sem entrada correspondente → mantém fallback atual (`questionTimeDefaultMs`). Nenhuma mudança em `pointsBase` (já usa número).

### Testes
- Novos testes V8 em `tests/js/test_engine.js`: partida `daily` com quiz pré-montado d2/d3 → `state().timeLimitMs === 30000` na 1ª questão e `40000` após `answer()+next()` numa questão d3 (e vice-versa).
- Rodar: `tests/run_engine.py`, `tests/run_daily.py` e regressão completa (`tests/_run_regressao.py`).

## Parte 2 — ALPHA 22 "Finalmente Personagens!" (escopo do usuário)

### Inventário de assets já no disco (fornecidos pelo usuário)
- `assets/art/characters/Explorador{,a}.png` (64×64), `-idle.png` (192×192 = grade 3×3 de quadros 64×64, animação sutil), `-dano-sofrido.png` (128×128; linha única com 2 quadros 64×64: flash vermelho + pose normal).
- `assets/art/mascots/{arara,capivara,onca}-idle.png` — folhas de quadros (arara 3×3 de 100×100; capivara/onça 2 colunas × 3 linhas de 64×64, com quadros repetidos).
- Cadastro atual em `js/art-catalog.js`: apenas `explorador` (SVG provisório) + mascotes sem idle. será necessário: entradas `exploradora`, estados `idle/dano` por personagem e mascotes, bump de `revision`.

### Itens e abordagem proposeda
1. **Campanha abre direto no mapa** — remover botões "Começar/Continuar jornada" e "Recomeçar" da tela de campanha (`js/screens/campaign.js` + HTML/CSS).
2. **Dificuldade fora da tela principal** — novo menu pop-up dentro do mapa substituindo os seletores; troca não reseta progresso das outras dificuldades (a persistência v2 já é por dificuldade — validar).
3. **Personagens com arte própria** — Explorador/Exploradora selecionáveis no primeiro início; troca posterior em Perfil → Personalizar.
4. **Pop-up de primeira entrada** — abre automaticamente pedindo nome + personagem.
5. **Animações** — idle e dano sofrido dos personagens em batalha (play/boss/multiplayer conforme telas de combate); miniatura do perfil = recorte do modelo (não o corpo inteiro).
6. **Multiplayer** — oponente com mesmo personagem ganha filtro de cor distinto (ex.: `filter: hue-rotate(...)`), P1 sem filtro.
7. **Mascotes idle** — arara, capivara e onça pintada animam idle; capivara usa a nova arte (retoque).

### Perguntas em aberto (AGENTS.md: não adivinhar)
- **P1.** Sem seletor na tela da campanha, COMO o jogador escolhe a dificuldade na PRIMEIRA vez? Proposta: o pop-up de opções abre automaticamente na primeira entrada do mapa (com "Confirmar"), e fica acessível por um botão de engrenagem/opções dentro do mapa.
- **P2.** O "Recomeçar" (reset de progresso) some de vez ou vira item dentro do novo pop-up de opções (mantendo confirmação)? Proposta: mover para o pop-up com confirmação.
- **P3.** Recorte da miniatura de perfil: qual área? Proposta: cabeça + tronco (topo ~60% do modelo, centralizado), via CSS (`object-fit`/`background-position`) sem editar a arte.
- **P4.** Pop-up de primeira entrada: bloqueia até confirmar nome + personagem? Nome padrão pré-preenchido com o atual ("Explorador")? Proposta: sim para bloqueio; pré-preencher.

### Ordem de execução (após confirmação)
1. Art catalog + CSS de animação (sprite sheets via `steps()`/background-position ou quadros em canvas — decidir no código conforme API do `art.js`).
2. Fluxo de primeira entrada (pop-up nome+personagem) no bootstrap (`js/main.js`) e persistência no perfil/storage.
3. Campanha: mapa direto + pop-up de opções/dificuldade.
4. Perfil → Personalizar com os 2 personagens + miniatura recortada.
5. Animações em batalha (play, chefe, multiplayer) + filtro de cor do oponente.
6. Mascotes idle.
7. Testes: estrutural (`run_ui_structure.py`), regressão completa; atualizar `docs/ASSET_CATALOG.md`, `docs/UI_CONTRACT.md`, PROGRESS.md (PATCHNOTES.txt só a pedido).
