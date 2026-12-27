# Cinco Brasis — Notas de Atualização

Releitura das notas de versão do jogo em formato de "notas de patch", no estilo das atualizações da Steam: linguagem direta, focada no que o jogador vê e sente.

O registro técnico completo continua valendo em `docs/PATCHNOTES.txt` — este arquivo é uma releitura para leitura rápida e não o substitui. Detalhes de bastidor (testes automatizados, nomes de arquivos, checkpoints) ficaram de fora de propósito.

Cada atualização traz número e data, com seções **Novidades**, **Melhorias**, **Balanceamento** e **Correções** quando fizer sentido — nem toda versão tem todas elas.

---

## Alpha #1 · 19/11/2026
*Ajustes de jogabilidade anunciados depois das primeiras rodadas de teste.*

- **Nomes das dificuldades:** "fácil + dicas" passa a se chamar só **Modo fácil**, e "normal/médio" vira **Modo padrão**.
- **Tempo das perguntas:** o feedback mostrou que o tempo estava apertado para o nível das questões. A ideia é ajustar por dificuldade — Fácil 30 s, Padrão 30 s, Difícil 40 s e Geógrafo 50 s —, dando mais fôlego para pensar nas perguntas complexas.

*Status à época: mudanças anunciadas, ainda não implementadas.*

---

## Alpha #2 · 19/11/2026
*A primeira grande arrumada de interface.*

**Melhorias**
- Em celulares, o tamanho da letra se ajusta sozinho: as alternativas aparecem completas na tela, sem precisar rolar a página para baixo.
- O menu do "Jogar sozinho" foi simplificado — campanha, grupo no mesmo aparelho e sala com amigos (LAN) saíram de lá.
- A paleta de cores migrou para um tom de verde e dourado.
- Os botões da tela solo foram reorganizados para a partida fluir melhor.

---

## Alpha #3 · 24/11/2026
*A Campanha v2 está no ar.*

**Novidades**
- A campanha ganhou etapas temáticas e mistas por região e dificuldade, chefes regionais com barra de vida, sequência de acertos (strike), perguntas em que o chefe fica vulnerável e checkpoint de progresso — se errar no meio, dá para tentar de novo.
- O progresso da campanha é salvo à parte: ele não mexe no recorde do modo solo.

**Ajustes**
- A revelação depois de cada resposta pausa por 3 segundos e usa o tempo do nível escolhido (como no solo).
- A resposta é conferida antes de qualquer mudança de fase — errar nunca bagunça o estado da campanha.

---

## Alpha #4 · 25/11/2026
*A campanha ganha tela própria, e a interface ganha fontes novas.*

**Novidades**
- O botão "A campanha" do menu agora abre a tela de verdade da campanha: escolha de dificuldade na hora certa (Educativo, Normal, Difícil e Geógrafo), rota com as etapas de cada região, meta do chefe e opção de recomeçar o progresso (com confirmação).
- A tela do chefe ficou completa: cartas, duelo e volta para a rota; avançar nos pontos da rota faz a campanha andar.
- A interface ganhou fontes novas em pixel art: **Silkscreen** (títulos e botões) e **Pixeloid Sans** (textos), agora com cópia local verificada — o jogo não depende de internet para exibi-las.
- O layout 2x2 do menu saiu por enquanto (a ideia está guardada, não descartada), e a contagem de questões sumiu da tela inicial.
- As paradas temáticas da campanha travaram no tema certo: cada parada usa só perguntas da região e do tema dela; quando faltam perguntas naquele nível, completa com o mesmo tema em dificuldades vizinhas — nunca muda de assunto.

**Correções**
- A campanha voltou a funcionar na prévia integrada (um nome errado impedia o fluxo de rodar). Agora ela roda de ponta a ponta.

---

## Alpha #5 · 28/11/2026
*A campanha respeita a dificuldade certa, o eixo "Vegetação" vira "Natureza", e o banco de perguntas cresce.*

**Correções**
- As paradas temáticas da campanha voltaram a respeitar a dificuldade escolhida do começo ao fim. Antes, quando faltavam perguntas daquele tema e nível na região, o jogo completava com questões de níveis vizinhos — no Fácil, isso misturava perguntas do Padrão. Agora não: se faltar pergunta da região, a parada completa com o mesmo tema e o mesmo nível de regiões próximas (do Norte para o Sul).
- Um efeito colateral honesto: como o banco ainda é pequeno em algumas regiões, algumas perguntas de uma parada podem ser de outra região — principalmente no Fácil e no Difícil. No Padrão, quase todas continuam sendo da própria região. O modo Geógrafo e os chefes já respeitavam o nível e não mudaram.

**Novidades**
- O eixo "Vegetação" agora se chama **Natureza** e reúne vegetação, biomas, clima e relevo. A troca vale no jogo inteiro — menu, cores, ícones, campanha, chefes, multiplayer. Progresso e histórico salvos antes da troca são convertidos automaticamente: ninguém perde o que já jogou.
- Banco de perguntas: de **508 para 648**. São +15 de clima e relevo e +5 nos demais eixos (animais, cidades, cultura e economia), em cada dificuldade. Perguntas de animais foram reformuladas com foco geográfico, e dados econômicos e datas renovados para o conteúdo não envelhecer (datas de processos históricos foram mantidas). No Geógrafo, as alternativas foram ampliadas e equilibradas — a resposta certa não se destaca por ser a mais longa.

**Ajustes**
- "Voltar ao menu" agora diz **"Voltar ao menu principal"** (na tela de resultados, no fim de partida e no duelo local).

---

## Alpha #6 · 29/11/2026
*A campanha ganha hub e mapa clicável; o banco passa para 843 perguntas.*

**Novidades**
- A campanha agora abre por uma tela de hub — mostra o progresso da dificuldade escolhida, com "Continuar" ou "Recomeçar" (com confirmação) — e só depois revela o mapa do Brasil.
- No mapa, cada região é clicável: ao focar uma região aparecem setas ‹ › para navegar entre elas, e a rota mostra apenas os pontos dela. Regiões bloqueadas têm aparência própria.

**Conteúdo**
- Banco de perguntas: de 648 para **843** (+195 no Fácil e no Difícil), com melhor cobertura regional por eixo. Solo, campanha e multiplayer consomem o mesmo banco validado.

---

## Alpha #7 · 30/11/2026
*Interface da campanha ajeitada e a dupla personagem + mascote em todo o jogo.*

**Melhorias**
- O seletor de dificuldade aparece só no mapa do Brasil; ao abrir uma região, ele some.
- O botão principal da campanha agora diz "Iniciar campanha" (sem jornada ativa) ou "Continuar jornada" (quando há progresso salvo em uma dificuldade ainda não concluída). Campanha concluída não conta como "em andamento".
- Regiões concluídas viraram um indicador discreto ("0/5 concluídas", com barrinha fina) ao lado do título "Campanha".
- "Sair da campanha" subiu para o topo da tela, bem pequeno (era um botão grande no fim da tela). Novo botão "Mapa do Brasil" também no topo, para voltar do foco da região ao mapa.

**Personagem e mascote**
- A dupla personagem + mascote aparece lado a lado em todos os modos: solo, paradas da campanha, duelos 1x1 (as telas de duelo ganharam o mesmo par) e troca de aparelho/placar do grupo. O balão de fala fica à direita da dupla.
- Os emojis de fundo atrás dos ícones (🙂 🐾) foram removidos.
- Imagens pequenas são ampliadas com nitidez — pixel art sem borrar nem distorcer —, para qualquer tamanho de arquivo; os originais não são alterados.
- Dentro das partidas, personagem e mascote saem do círculo: sem borda, sem fundo e sem recorte redondo — só o limite de tamanho.
- A animação de flutuar durante a partida acabou. As reações breves de acerto e erro continuam.

**Campanha — chefe**
- A tela do chefe foi reorganizada: barras de vida menores e lado a lado, com espaço reservado para o jogador (personagem e mascote, nome acima) e para o chefe (nome acima). A arte do chefe ainda não chegou — por ora, só o espaço reservado.

**Correções**
- Sair de uma parada pelo botão "Sair" volta para a tela anterior (a região, com as paradas e o desafio do chefe), em vez de cair no menu principal. Sair do solo continua indo ao menu.
- O recorte da região às vezes ficava invisível ao voltar para a tela dela; agora a medida é feita fora da tela e guardada — e se falhar, o recorte continua visível.

---

## Alpha #8 · 30/11/2026
*O cabeçalho fixo do topo saiu de vez.*

**Melhorias**
- A faixa que aparecia em todas as telas (fundo, borda e o título "Cinco Brasis" repetido) foi removida. O botão Voltar (←) continua — agora pequeno e sem fundo no canto superior esquerdo, só nas telas em que já aparecia.
- Menu e partidas ganharam topo livre; o cronômetro da partida passou a grudar no topo da tela (antes ele ficava abaixo da faixa).
- O botão Voltar e as setas ‹ › das regiões da campanha agora compartilham o mesmo tamanho, para a navegação ficar consistente em todo o jogo.

---

## Alpha #9 · 02/12/2026
*Novidade na luta contra os chefes: acertos críticos.*

**Novidades**
- Cada acerto contra o chefe tem **5% de chance de ser crítico**, com dano 1,5x o esperado daquele acerto — na prática, até 2,7x o dano base (já contando sequência e bônus de pergunta vulnerável).
- O risco é dos dois lados: ao errar (ou estourar o tempo) numa pergunta em que o chefe está vulnerável, há 5% de chance de o dano sofrido ser crítico também. Erro em pergunta comum nunca é crítico — e acertar nunca fere você.
- A tela avisa na hora: "Acerto crítico!" ou "Errou. Dano crítico!", com a cor de alerta no título do aviso.
- Os números continuam inteiros e o dano nunca passa da vida restante (ex.: no Fácil, um golpe normal de 113 vira 169 no crítico).

**Notas**
- O sorteio do crítico não bagunça o resto: mãos, cartas e perguntas saem exatamente como antes.

---

## Alpha #10 · 05/12/2026
*O perfil ganhou vida própria.*

**Novidades**
- "Personagem e mascote" virou um botão pequeno no topo do perfil: abre uma janela com as duas listas por cima da tela, com botão Voltar.
- O "Editar" virou um lápis na quina da imagem do personagem — abre a edição de apelido; Salvar fecha e guarda o novo nome.
- Novo cartão de **estatísticas por tema**: o tema em que você mais errou (número bruto de erros) e o em que mais acertou (número, porcentagem e dificuldade predominante), com o detalhe dos cinco temas — acertos/total, % e barra. É só uma leitura nova do desempenho já gravado: nenhuma regra de jogo mudou.
- O botão "+" abre o **histórico completo** (até 60 partidas), e cada partida ali é clicável: abre os detalhes daquela partida — pontuação, acertos, erros, aproveitamento, contexto e desempenho por tema — no formato da tela de resultados.
- Cada modo aparece do seu jeito no histórico: solo mostra só a pontuação; campanha mostra acertos/total de questões; duelos com resultado oficial ganham selo de Vitória/Derrota/Empate (desfecho nunca é inventado onde não há registro).

**Campanha**
- A tela de resultados da campanha não mostra mais as respostas: permanecem o enunciado e a sua escolha. Resposta certa, explicação e cores de acerto/erro ficam ocultas, com aviso discreto.

---

## Alpha #10.1 · 06/12/2026 — Hotfix
*Navegação e perfil ajeitados logo depois da alpha #10.*

**Melhorias**
- Cada tela que usa voltar ganhou o próprio botão "← Voltar" no cabeçalho: jogar sozinho, resultados, sala com amigos (LAN), escolha de modo e criação de partida no multiplayer, e passagem de aparelho.
- Perfil, histórico, detalhe de partida e mapa da campanha mantêm seus botões dedicados; partida, chefe e duelos seguem sem botão voltar no meio do jogo.

**Correções**
- O lápis do perfil consertado: o formulário do apelido abria "escondido" e impedia a edição — agora abre, edita e salva normalmente. A bolinha escura ao redor do lápis ficou bem menor.
- "Personagem e mascote" renomeado para **"Personalização"**.
- O título "Perfil" saiu da tela (considerado desnecessário).

**Ajustes**
- O menu inicial não mostra mais a contagem de regiões concluídas — essa informação vive só no perfil — nem a frase que aparecia logo abaixo do nome do jogador.

---

## Alpha #11 · 06/12/2026
*O jogo passa a iniciar de ponta a ponta.*

**Novidades**
- Ao abrir, o jogo agora valida os módulos obrigatórios, inicializa interface e as camadas de arte e áudio (quando existirem), carrega o banco oficial de perguntas e mostra o menu automaticamente.
- Se algo der errado na abertura, a tela de erro explica o que houve de forma objetiva — inclusive avisando quando a página foi aberta de um jeito não suportado — e o botão "Tentar de novo" funciona em qualquer caminho de erro. Antes, ele podia ficar sem efeito.

**Dispositivos Android**
- O botão físico "voltar" foi mapeado com cuidado: em partida, duelo ou luta de chefe, aciona a mesma saída com confirmação dos botões da tela (nunca encerra a partida sem confirmar nem deixa cronômetro rodando escondido); no menu, encerra o app; nas demais telas, navega para trás. Fora do aplicativo, esse mapeamento fica desligado.

**Ajustes**
- A prévia temporária de desenvolvimento foi desativada na versão distribuída; a prévia integrada passou a usar o mesmo processo oficial de abertura, sem lógica duplicada.

---

## Alpha #11 · 07/12/2026 — Efeitos visuais
*A interface ganhou vida: dano, vitória e derrota com a cara do jogo.*

**Novidades**
- **Dano:** quem leva golpe treme, pisca em vermelho e recebe um risco quadriculado, com o número do dano subindo e esmaecendo (dourado e mais forte no crítico). Na campanha, acertar fere o chefe; errar ou estourar o tempo fere o seu personagem. No duelo alternativo (com HP), quem leva o golpe reage. No solo, o erro balança o personagem e o acerto dá um pulinho.
- **Fim de luta:** aparece uma janela que escurece a tela com botão Continuar — vitória com chuva de confete, derrota com vinheta vermelha, empate neutro. Vale para o fim da luta contra o chefe e para os duelos; no solo não se inventa vitória nem derrota. Os efeitos somem sozinhos ao trocar de tela.
- Quem liga "movimento reduzido" tem respeito total: sem confete, animações encurtadas — e nenhum efeito pausa ou segura o jogo.

**Ajustes**
- No perfil, o mascote saiu de dentro do bloco do retrato e ganhou coluna própria à direita do cartão (em telas estreitas, fica ao lado do personagem, acima do nome) — corrigindo a sobreposição; o lápis voltou para a quina do retrato.

---

## Alpha #11 · 07/12/2026 — Efeitos visuais, parte 2
*Mais polimento visual para as batalhas e telas finais.*

**Novidades**
- **Sequência no chefe:** o texto "Sequência de acertos" ganha brilho a partir de 2 acertos seguidos, vira dourado com estrelas em 4 e vermelho-fogo tremulando em 6 ou mais — com um pulinho a cada acerto novo. Zera junto com a sequência.
- **Barra de vida:** uma faixa clara fica para trás e se esvazia depois da barra principal, mostrando quanto HP foi perdido (chefe da campanha e duelo alternativo).
- **Contagem regressiva crítica:** nos últimos 5 segundos, a borda da tela pulsa em vermelho e o relógio pisca — no solo, no chefe, nos duelos 1x1 e no duelo alternativo. É só visual: não altera o cronômetro nem pausa nada.
- **Pausada no impacto:** no golpe crítico, o alvo "congela" cerca de 130 ms no quadro do impacto (com clarão vermelho) antes de tremer. Também só visual — o relógio do jogo segue normal.
- **Placar animado:** na tela de resultados, a pontuação rola de 0 até o valor final; o número final é sempre exato.
- **Cortina pixelada:** ao trocar de tela, uma grade de blocos escuros se dissolve na diagonal, sem bloquear os toques. Não aparece com movimento reduzido.

---

## Alpha #11 — Hotfix
*Carregamento e duração dos efeitos corrigidos.*

**Correções**
- O módulo de efeitos passou a ser carregado na ordem certa na versão distribuída — antes ele podia nem iniciar.
- Confetes e cortina completam a animação inteira: um problema fazia a primeira partícula que terminava remover a camada toda cedo demais. Agora cada efeito cumpre o seu prazo próprio para sumir.
- A janela de vitória/derrota mantém o comportamento previsto: vitória = tela escurecida + confetes; derrota = vinheta vermelha; empate = neutro. Resultados do solo seguem sem desfecho artificial.

---

## Alpha #12 · 09/12/2026 — Grande atualização de interface + arte e áudio
*Solo, menu, perfil e campanha repaginados — e os primeiros sons da batalha.*

**Modo solo**
- As regras da partida viraram uma lista de pontos direta; sumiu a informação sobre as faixas do banco de perguntas por dificuldade.
- Os eixos geográficos ganharam grade de várias colunas (conforme o tamanho da tela), economizando espaço vertical — sem a contagem de questões por eixo.
- Em todos os modos, a letra da alternativa (A/B/C/D) saiu de dentro do retângulo da questão e foi para o canto superior esquerdo: mais espaço útil para o texto das alternativas.

**Menu principal**
- Saíram a informação do recorde solo (redundante com o perfil) e a inscrição "Perfil local".
- Descrições novas nos botões: *Jogar sozinho* — "Jogue uma partida personalizada e teste seus conhecimentos"; *Campanha* — "Enfrente desafios de Norte a Sul"; *Multiplayer 1x1* — "Duele contra outros jogadores."
- As preferências de animação (movimento reduzido) e de áudio agora valem no aparelho inteiro, não só na sessão atual.

**Perfil**
- O botão "Personalizar" desalinhado no celular: corrigido.
- O elenco mostra o nome real do mascote atual (ex.: Capivara), não "mascote" — o mesmo vale para o nome do jogador em partida.
- Novo registro de carreira: histórico completo de partidas por modo, sem truncamento (o histórico de partidas individuais mantém o formato e o limite atuais). A seção "Estatísticas por tema" também mostra o modo mais jogado e as vitórias no multiplayer (% sobre os duelos).

**Campanha**
- A primeira tela ganhou uma breve descrição do modo, perdeu a contagem de regiões concluídas (redundante com o mapa) e finalmente ganhou botão Voltar — era a única tela do jogo sem ele.
- A segunda tela (mapa do Brasil): cabeçalho redundante de dificuldade removido.

**Arte — novos mascotes**
- Dois mascotes chegam desbloqueados por padrão: **Arara** e **Onça-pintada**. O bloqueio por conquista vem futuramente.

**Áudio**
- Novo som de derrota: toca uma única vez assim que a derrota é definida — no chefe da campanha e nos duelos 1x1 (clássico e alternativo); nunca no modo solo. Ele corta a música de batalha na hora, e a faixa só volta a tocar depois de você sair da tela de resultados.

---

## Alpha #13 · 09/12/2026 — "Menos é mais"
*Telas mais limpas e uma mudança importante na luta contra o chefe.*

**Modo solo**
- Sumiram do topo da tela a quantidade de perguntas carregadas e a contagem de combinações possíveis. A tela guarda só o essencial para começar.

**Campanha — região em foco e chefe**
- Saíram o rótulo "Disponível" das paradas e os números 1–5 que apareciam soltos à esquerda dos pontos (a ordem continua legível pela posição natural da lista). A tela do foco da região foi realinhada à esquerda, melhor no celular na vertical.
- A confirmação ao sair da luta de chefe agora traz só o essencial — sem mencionar checkpoint nem ausência de pausa.
- **Mudança importante no duelo com o chefe:** você tem 5 segundos para escolher qual carta (pergunta) quer responder. Se o tempo esgotar, uma das 3 opções é sorteada automaticamente. A tela destaca em verde a opção escolhida — pela sua mão ou pelo sistema — e espera quase um segundo antes de abrir a pergunta.

**Menu — configurações**
- As descrições das opções viraram pontos explicando o que muda ao desligar cada uma (animações, áudio etc.). Sumiu a nota sobre persistência no aparelho; a interface ficou mais limpa.

**Telas de partida (todos os modos)**
- O nome genérico "Explorador" acabou: agora aparece o nome real do jogador e o nome completo do mascote, sem abreviar. Nomes longos encolhem a letra ou quebram em duas linhas para caber no espaço.

**Correções**
- A Arara nunca carregava em alguns lugares: o jogo pedia o arquivo com letras minúsculas, mas no disco ele estava com maiúscula — funcionava em uns sistemas e falhava em outros (o mesmo já tinha acontecido com a Onça-pintada). Nome corrigido e imagem verificada como íntegra.

---

## Alpha #14 · 10/12/2026 — O mapa da campanha virou pixel art
**Novidades**
- O mapa desenhado em vetor deu lugar à arte "brasil pixel": o hub mostra o mapa inteiro e cada região continua clicável nos mesmos lugares de antes — inclusive hover, bloqueio e foco.
- A região em foco agora é desenhada a partir da própria arte; as regiões vizinhas somem como no mapa antigo.
- Hub e tela de foco centralizados.

---

## Alpha #14.1 · 10/12/2026
**Melhorias**
- A região em foco aparece recortada no formato certo, em escala inteira 2x — pixel art nítida, sem borrão (em telas bem estreitas, volta para a escala 1).
- O hub foi ampliado para o dobro do tamanho natural da arte; em telas estreitas ele encolhe como antes. A arte em si não foi alterada.

---

## Alpha #15 · 10/12/2026 — A interface ganha a cara do jogo
*Botões e efeitos de dano em pixel art feitos à mão.*

**Novidades**
- **Botões novos:** verde nos modos do menu principal, nos submodos do multiplayer e nas dificuldades da campanha; vermelho nas ações de negação/sair (inclusive "Sair da campanha"). As molduras se encaixam em qualquer tamanho preservando os cantos, e cada estado — normal, mouse em cima, pressionado, desabilitado — troca só a imagem.
- Todos os botões de voltar viraram o ícone de seta; o texto continua existindo para leitores de tela (acessibilidade preservada). Cartas e as setas de região do mapa ficaram intocadas, como combinado.
- **Dano em pixel art:** uma animação feita à mão (12 quadros) aparece junto ao número flutuante em todo dano e dano crítico da campanha e do modo alternativo — inclusive o crítico 1,5x. Com "animações reduzidas" ligado, nada aparece.

**Correções e ajustes**
- O solo não exibe mais efeito de dano ao errar: sem vida envolvida, o flash vermelho só gerava confusão (e ainda usava o efeito antigo). O feedback do erro continua com painel de explicação, clima e som.
- O texto dos botões verdes trocou de preto para creme, a pedido — com contraste conferido sobre a arte.

---

## Alpha #15.2 · 10/12/2026 — Hotfix
**Correções**
- O efeito antigo de dano saiu de vez: o alvo deixou de tremer e piscar em vermelho, e o risco quadriculado sumiu. Todo dano (campanha, chefe e duelo) mostra apenas a animação nova feita à mão junto ao número flutuante.
- **Mapa "apagado":** a investigação não achou defeito no código — a causa é a arte em si. Até a reexportação com as cores certas, entrou um paliativo visual (saturação e brilho leves) no hub e na região em foco; quando a nova arte chegar, o filtro sai.

---

## Alpha #16 · 11/12/2026 — O perfil ganhou molduras pixel art
**Novidades**
- Os quatro blocos do perfil (Trilha do explorador, Últimas partidas, Estatísticas por tema e Transferir perfil) viraram painéis verdes: contorno laranja, banda clara no topo, cantos chanfrados — tudo em ampliação inteira, sem borrão.
- As linhas internas (cada estatística da Trilha, cada partida do histórico resumido e cada linha por tema com destaques) ganharam moldura própria, mais fina. Raio, sombra e fundo antigos foram desligados só na tela de Perfil; detalhe de partida, histórico completo, botões e mapa ficaram intactos.
- As cores do texto foram ajustadas para leitura confortável: valores em creme, rótulos em tom claro e títulos em dourado — o dourado pedido dava um contraste um pouco abaixo do mínimo, então foi clareado no mesmo tom até passar.

---

## Alpha #17 · 11/12/2026 — Botões dourados
**Novidades**
- Chegaram três artes novas de botão dourado (normal, mouse em cima e pressionado), aplicadas do mesmo jeito das molduras verde e vermelha da alpha #15.
- O botão **"Perfil"** no cartão do jogador do menu inicial e o botão **"Conquistas"** no herói do perfil agora são dourados — com contraste bem acima do mínimo em todos os estados.
- Observação: não existe botão "Conquistas" no menu inicial (ele só vive no herói do perfil); foi dourado onde está. A arte não tem estado desabilitado — e esses dois botões nunca são desabilitados.

---

## Alpha #17.1 · 11/12/2026 — Mapa com as cores certas + dourado na campanha
**Melhorias**
- O arquivo do mapa voltou com a tonalidade corrigida (mesmo tamanho e mesma silhueta — a contagem de pixels é idêntica à anterior). O paliativo visual da alpha #15.2 saiu: o mapa aparece com as cores originais da arte, sem correção.
- Na campanha, "Iniciar/Continuar jornada" ficou dourado e "Recomeçar jornada", vermelho. Na tela da partida, o "Confirmar" também é dourado — por enquanto na versão esmaecida, pois ele começa desabilitado e a arte ainda não tem estado próprio para isso.

---

## Alpha #17.2 · 12/12/2026 — A cara do jogo chega ao menu e aos resultados
**Menu principal**
- Os botões de modo ficam menores em telas grandes (continuando acima do alvo mínimo de toque confortável; no celular, nada muda).
- A barrinha do perfil ganhou a moldura verde dos painéis e ficou mais estreita. O botão "Opções" agora mora dentro dessa barrinha, lado a lado com o dourado "Perfil".
- Cliques mais nítidos: os botões de pixel art não encolhem mais por uma fração de segundo ao serem pressionados — esse espremimento borrava a moldura. O feedback agora é só a troca para a arte "pressionado".

**Tela de resultados**
- A pontuação agora vive num painel verde; as linhas — estatísticas, desempenho por eixo, classificação e revisão de respostas — ganharam moldura interna no estilo do Perfil. "Jogar de novo" virou dourado. Textos nas mesmas cores dos painéis (contraste já conferido).

**Hotfix da mesma leva**
- Todas as barras do menu têm o mesmo comprimento: cheias no celular, cortadas e centralizadas em telas grandes, com mais respiro interno para o texto não encostar na moldura; os textos ganharam sombra sutil para legibilidade. Na barra do perfil, a ordem inverteu: "Perfil" primeiro, "Opções" depois.
- A tela de detalhe da partida — aberta ao tocar uma linha em "Últimas partidas" no Perfil — usa as mesmas molduras e cores do Perfil e dos resultados; o botão "Começar" do Jogar sozinho virou dourado.
- Em todos os modos, a confirmação ao sair da partida — e qualquer diálogo — ganhou moldura interna verde: confirmar/sair em vermelho, "não sair" no botão verde novo (com mouse em cima/pressionado/desabilitado).

**Notas**
- Nenhuma alteração de jogabilidade ou de arte; as demais telas ficaram intocadas.

---

## Alpha #18 · 14/12/2026 — Segurança no multiplayer e desempenho
*Uma revisão de código mostrou que alguns dados do outro aparelho eram aceitos sem limites — e que havia trabalho desnecessário no carregamento.*

**Segurança**
- Rodadas, tempos, placar, HP, cartas e modalidade recebidos pela rede agora são validados; o código da sala/resposta (texto ou QR) tem limite de tamanho.
- **Trapaça no tempo:** o anfitrião passa a limitar o tempo restante informado pelo convidado ao próprio relógio dele, com 1 segundo de folga para a rede (vale nos modos clássico e alternativo).

**Desempenho**
- Contar e listar perguntas do banco ficou mais leve: contar não copia mais as perguntas, e listar copia só as necessárias.
- As fontes do jogo encolharam de cerca de 260 KB para 58 KB e agora vêm junto com ele — sem depender de serviços externos.

**Correções**
- Progresso salvo corrompido volta ao padrão em vez de quebrar a campanha.

**Nota conhecida**
- O gabarito continua presente no banco do convidado; sem um servidor, não há como impedir a consulta.

---

## Alpha #18.1 · 14/12/2026
**Melhorias**
- Campanha: o botão "Jogar novamente" da tela de resultados agora recomeça a mesma parada.
- Dificuldade Padrão passou a sortear somente questões de nível 2 (antes entravam também as de nível 1). Vale para o solo e para a campanha.

---

## Alpha #19 · 17/12/2026 — Ícones por eixo, setas em pixel art e dourado na "Revanche"
**Novidades**
- Os eixos Cidades, Natureza e Cultura ganharam ícone próprio com o texto abaixo: aparecem nas etiquetas de tema da pergunta (no solo e no multiplayer clássico), nas cartas do modo alternativo (mão + carta ativa), nas cartas da luta contra chefes e nos atalhos de eixo da tela inicial do solo. Economia e Animais seguem com o ponto colorido — a arte própria deles ainda não chegou.
- As setas de região em foco na campanha trocaram os glifos simples pela pixel art (a "próxima região" é a mesma seta espelhada; passar o mouse clareia).
- A "Revanche" do modo alternativo agora usa a arte dourada de verdade, acabando com o botão dourado desenhado só em código.

---

## Alpha #20 · 19/12/2026 — Atualização "Consistência"
*Painéis, pixel art e números padronizados.*

**Resultados**
- Na campanha, a revisão das respostas ganhou painel interno vermelho na pergunta errada.
- Na campanha também não aparecem mais as explicações das respostas (os demais modos mantêm), e a linha "Resposta certa" sumiu por completo — fica só a sua resposta; o verde/vermelho do painel indica acerto ou erro.
- Os números de todas as telas passaram à fonte padrão em pixel art.

**Jogar sozinho**
- Os botões −/+ ganharam arte própria, sem moldura e com caixa ligeiramente menor. Os ícones dos eixos foram centralizados nos atalhos. A tela agora usa os painéis verdes nas seções e nos blocos internos (passo a passo e regras), com a paleta de contraste dos painéis.

**Partidas (todos os modos)**
- O "círculo azul" das etiquetas de eixo, dificuldade e região sumiu; o texto de dificuldade/região ficou na mesma altura do texto do eixo — etiquetas alinhadas pela base.
- Os cinco eixos ganharam arte própria em 32×32; a capivara antiga (miúda) foi ampliada em fator inteiro para acompanhar o tamanho dos demais ícones.

**Perfil**
- O cartão-herói ganhou painel interno verde, e o herói passou ao painel verde cheio; personagem e mascote trocaram as molduras desenhadas em código pelo painel interno verde. Os pop-ups "Personagem e mascote" e "Editar apelido" usam a mesma moldura do diálogo de confirmação de saída da partida.

**Menu**
- Os ícones dos modos viraram pixel art — no tamanho original, sem redimensionamento (isso deixava os pixels irregulares) e de volta à esquerda do texto; espadas e livrinho foram ampliados em fator inteiro ×2 para acompanhar o mapa.
- Botões 30% mais compridos em telas grandes; "Opções" em telas pequenas mostra só a engrenagem (o nome continua lá para leitores de tela).

**Arte e conteúdo**
- A capivara antiga virou o ícone do eixo Animais; a nova capivara mascote e a onça-pintada foram aprimoradas.
- Banco de perguntas ampliado para **1053**.

---

## Alpha #21 · 23/12/2026 — Desafio diário
*Um novo modo: um desafio por dia, com tema fixo.*

**Novidades**
- **Desafio diário:** botão novo ao lado de "Jogar sozinho". A tela do dia mostra o tema fixo (num ciclo de 30 dias) e as tentativas restantes. São 5 perguntas de níveis normal/difícil, sorteadas com semente fixa por dia — dá para rejogar em até 3 tentativas; sair no meio conta como tentativa. Esgotou as três? Os resultados mostram o resumo das três partidas + o detalhe da última.
- **Painel que acompanha o tema:** na tela de partida, a moldura externa e interna muda conforme o eixo da questão atual — cultura, economia, animais e cidades com arte própria; natureza reutiliza o verde. A troca é seca, sem transição.
- **Barra de acertos em pixel art:** os marcadores de progresso usam artes próprias (cinza, verde e vermelho), sem cor improvisada.

**Perfil**
- As estatísticas por eixo agora valem para todo o histórico — a lista visível de "Últimas partidas" continua com 60. Melhor e pior eixo são escolhidos pelo aproveitamento (%), só entre eixos com pelo menos 5 questões — e nunca o mesmo eixo nos dois cartões ao mesmo tempo.
- O diário entra apenas como registro: fica fora da carreira e das estatísticas por eixo.

---

## Alpha #21 · 24/12/2026 — Hotfix (2ª leva)
**Correções**
- "Desafie-me" consertado: o endereço dos dados diários tinha erro (caía numa página inexistente) e o jogo tentava montar o quiz antes dos dados chegarem. Agora ele espera os dados e, se der problema, mostra o erro real no cartão. A tela do Desafio diário ganhou botão vermelho "Voltar".
- No menu, "Jogar sozinho" e "Desafio diário" ficam sempre lado a lado, dividindo o espaço do botão solo (em telas pequenas, só some a frase de apoio).
- Os painéis por eixo agora valem em todas as telas de partida — solo/diário, duelo clássico, modo alternativo e chefe da campanha —, não só no "Jogar sozinho".

---

## Alpha #22 · 24/12/2026 — "Finalmente Personagens!"
*Chegou a hora dos personagens — e de uma correção importante no diário.*

**Correções**
- O Desafio Diário usava um tempo errado (15 s) em qualquer dificuldade. Agora cada uma tem o seu tempo certo: Fácil/Padrão 30 s, Difícil 40 s — igual às demais partidas.

**Campanha**
- A campanha abre direto no mapa do Brasil: a tela intermediária de hub e seus botões "Começar/Continuar" e "Recomeçar" saíram de vez.
- Novo painel de opções dentro do mapa para escolher a dificuldade (começa no Padrão, sem escolha inicial). Trocar a dificuldade não apaga o progresso.

**Personagens e mascotes**
- Explorador/Exploradora com arte própria e animações de repouso e de dano. Na primeira vez que você entra, um pop-up pede nome e personagem antes de jogar.
- O perfil e o menu "Personalizar" mostram uma miniatura recortada do personagem; os mascotes (arara, capivara e onça) ganharam animação de repouso.

**Multiplayer**
- O personagem de cada jogador aparece para o oponente. Se os dois escolherem o mesmo, uma cópia do oponente ganha filtro de cor para se diferenciar. E o dano agora é animado no duelo.

---

## Alpha #22.1 — Pequeno patch de correções
*A pedido de quem está testando.*

**Ajustes**
- Sombras de 1 pixel padronizadas em todas as letras da interface.
- Perfil: letras sem destaque em branco; imagem estática (a animação de repouso fica para batalha e menu).
- Criar partida: o campo de apelido saiu — o apelido que vale é o do perfil; painel verde na tela inteira; "Conectar" (criar sala) dourado e "Entrar" (entrar em sala) verde.
- Os botões de seleção de modo do menu ganharam título dourado.
- Personagens: no cartão do menu aparecem só cabeça e torso (recorte ampliado em telas grandes); as animações ficaram com ritmo levemente mais rápido.
- Campanha — resultados: o campo "Resposta certa" foi removido de vez (já estava previsto desde a alpha #20).
- Campanha — mapa: botão verde de dificuldade ao lado direito de "Sair da campanha"; na região em foco, as paradas ganharam painel verde com interno e os ícones dos eixos.

---

## Alpha #22.2 · 24/12/2026 — Hotfix
**Ajustes**
- Perfil: o personagem aparece na arte estática inteira (Explorador/Exploradora), centralizado — o recorte antigo cortava os pés e desalinhava; o mascote do perfil também ficou estático.
- Menu: o avatar do cartão de jogador agora é estático (o recorte cabeça + torso continua). Batalha e menu "Personalizar" seguem animados, com ritmo um pouco mais rápido.
- Criar partida: "Criar sala" usa a arte dourada e "Entrar em uma sala" a verde — sem fundo ou borda desenhados em código.

---

## Alpha #22.3 · 24/12/2026 — Hotfix
**Correções**
- Campanha: o seletor de dificuldade foi consertado — a tela lia uma configuração que não existia e resetava a escolha para o padrão sempre que abria; agora a preferência salva volta a funcionar.

**Ajustes**
- No pop-up da campanha, os botões de dificuldade ficam sem marcador dourado: a seleção é indicada pelo estado "pressionado" da arte verde, e o "✓" saiu. Os papéis na criação de sala do multiplayer seguem o mesmo padrão com suas cores (dourado/verde pressionados).
- Na tela de partida (todos os modos), o ponto da rodada atual fica cinza, sem anel dourado — o jogador já tem feedback visual suficiente.

**Regra nova da interface**
- Sem marcador de seleção: a opção escolhida é indicada pelo estado pressionado da arte.

---

## Alpha #23.3 · 24/12/2026 — Hotfix
**Correções**
- A revisão da campanha ainda mostrava uma linha "Resposta certa:" vazia. O código antigo removia só a resposta e deixava o rótulo órfão; as correções anteriores "passavam" porque os testes usavam um modelo de tela que não era o real. Agora a linha inteira é removida na campanha — os demais modos seguem mostrando o gabarito — e a verificação passou a usar a tela real do jogo.

---

## Alpha #23.4 · 24/12/2026 — Correções de interface
**Perfil**
- O cartão herói só muda de layout em telas mais largas, com uma rede de segurança nos botões: "Personalização" e "Conquistas" não invadem mais a área central nem ficam por baixo do mascote em telas de celular médias.

**Boas-vindas / menu**
- Ao confirmar o apelido na primeira tela, o nome atualiza na hora no menu principal (antes ele só aparecia na próxima troca de tela).

**Multiplayer (clássico e alternativo)**
- O oponente agora aparece à direita, espelhado, do mesmo tamanho que o jogador 1 — e com o próprio mascote ao lado. Quem estiver com versão anterior segue compatível: o espaço do mascote fica oculto, sem quebrar. O filtro de cor continua só no personagem.
- No modo alternativo, o efeito de dano agora atinge o personagem do oponente — antes ele batia na barra de HP.

**Resultados do multiplayer alternativo**
- Ganhou painel verde com linhas internas e os efeitos de fim: confete na vitória, pop-up de derrota na perda — como nos outros modos.

**Atalhos de eixo (Jogar sozinho e Multiplayer)**
- Os botões dos eixos ganharam a família verde de três estados (normal, mouse em cima, pressionado/desativado), seleção pelo estado pressionado — sem "✓" dourado nem borda colorida — e os ícones dos eixos nos dois grupos. "Aleatório" fica verde, sem ícone.

**Campanha — chefe**
- O botão "Sair do desafio" saiu da barra inferior e foi para o topo da tela, menor. A ação continua a mesma.

**Personagens**
- As animações de Explorador/Exploradora nas partidas ficaram levemente mais lentas; os mascotes não mudaram.

---

## Alpha #24 · 26/12/2026 — Cartas na Manga

*A entrada única do Alpha #24 (as duas fases de trabalho foram fundidas aqui).*

**Partida e alternativas**
- Cada alternativa da partida agora carrega o painel interno do seu eixo: a opção escolhida fica com a arte dourada pressionada, o acerto ganha a verde e o erro a vermelha — saíram o "✓"/"✗" e as bordas coloridas.
- Ao lado do ícone do eixo, na linha de tags da partida, aparecem as iniciais da região (N/NE/CE/SE/S) e da dificuldade (F/P/D/G) — o espaço vazio acabou.
- O seletor de dificuldade do "Jogar sozinho" entrou na família verde de três estados, com a seleção indicada pelo estado pressionado — o mesmo padrão dos eixos e da campanha.

**Campanha**
- O mapa ganhou o texto "Clique em uma região do mapa para jogar…" e o marcador "x/5 regiões" aparecem só no mapa completo — na região em foco, tudo continua como era.
- Os críticos do chefe valem 10% para os dois lados, e o Geógrafo multiplica o crítico por 2x (as demais dificuldades seguem em 1,5x).
- "Sair do desafio" na batalha de chefe agora fica junto ao nome do chefe, à direita, menor e responsivo. As paradas da região ganharam painel verde.

**Menu e ícones**
- O Desafio diário ganhou ícone próprio no menu; a Campanha e as setas de navegação receberam arte nova. A barra de acertos ficou menor em telas pequenas.

**Modo alternativo — cartas sempre à vista**
- As cartas que você mantém entre rodadas agora ficam sempre na parte inferior da tela. Ao escolher a carta para responder, as restantes não somem: ficam menores e bloqueadas, para você lembrar o que ainda tem na mão.
- Nas horas de escolha, suas cartas aparecem embaixo: menores e trancadas ao dar uma carta ao oponente; na cor de sempre (mas sem clique) entre as rodadas.
- Quando uma carta sua é eliminada — usada na rodada ou descartada pelo oponente — ela aparece quadriculada por um instante no início da rodada, antes da nova carta chegar. Assim você sabe exatamente o que trocou.
- A carta do oponente continua aparecendo somente na hora de escolher qual eliminar.

**Botões de sempre verde**
- "Jogar de novo" (resultados) e "Jogar novamente" (fim do modo alternativo e tela de fuga) agora usam a arte verde.

---

## Alpha #24.1 · 27/12/2026 — Painéis unificados, iniciais empilhadas e botões de resultado

**Partida e alternativas**
- A moldura da pergunta e as alternativas agora usam o painel verde em todos os eixos — cultura, economia, animais, cidades e natureza —, acabando com os painéis internos que mudavam por eixo.
- A resposta errada é indicada pelo painel interno vermelho (antes era o botão vermelho) e a correta pelo botão verde; a alternativa escolhida, antes de confirmar, continua com a arte dourada pressionada.

**Etiquetas da partida**
- As iniciais da região (N/NE/CE/SE/S) e da dificuldade (F/P/D/G) agora ficam empilhadas acima da tag correspondente — por exemplo, o "S" sobre "Sul" —, em vez de lado a lado ao ícone do eixo. Vale no Jogar sozinho, no Desafio diário e no multiplayer clássico.

**Tela de resultados**
- Campanha: "Voltar para o menu principal" em vermelho e "Mapa" em verde; o "Mapa" continua aparecendo só quando há etapa de campanha.
- Jogar sozinho: "Voltar ao menu principal" em vermelho.
- Desafio diário e multiplayer seguem com o botão secundário de sempre.

**Menu**
- O botão do Desafio diário mantém o título **"Desafio diário"** e tem a frase de apoio **"Desafios todos os dias"** (no lugar da antiga "Cinco perguntas…"), em fonte menor para caber dentro da arte.
- O espaço entre "Jogar sozinho" e o diário diminuiu um tico.
- A frase de apoio do "Jogar sozinho" ficou menor e nunca mais atravessa a moldura: as palavras longas quebram dentro do espaço do texto. Em telas menores, os ícones do par encolhem para o texto ganhar mais largura.

**Modo alternativo — cartas com o painel do eixo**
- As cartas agora carregam a moldura do painel do seu eixo (cultura, economia, animais e cidades); natureza continua com o painel verde.
- O ícone do eixo aparece no meio da carta, em tamanho reduzido — ainda menor em telas pequenas.

**Correções**
- A seta vermelha de voltar (perfil e outras telas) volta a mostrar o estado de hover: antes um fundo cinza cobria a arte da seta ao passar o mouse; pressionado e desabilitado também não mostram mais o quadrado cinza.

---

*Curiosidade do caminho: o banco de perguntas foi de 508 → 648 → 843 → 1.053, e a interface foi de caixas simples até a pixel art feita à mão. O registro técnico completo continua em `docs/PATCHNOTES.txt`.*
