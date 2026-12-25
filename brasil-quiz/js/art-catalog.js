/* ============================================================
 * MÓDULO 16 — ARTE | CATÁLOGO EDITÁVEL
 *
 * ESTE É O ARQUIVO QUE VOCÊ EDITA NO DIA A DIA.
 * 1. Coloque a imagem em brasil-quiz/assets/art/...
 * 2. Altere/adicone um item abaixo, mantendo id único.
 * 3. Atualize revision quando substituir uma imagem pelo mesmo caminho
 *    para evitar que o navegador mostre uma versão antiga em cache.
 *
 * Caminhos sempre relativos à pasta brasil-quiz/.
 * Não use URL remota, caminho absoluto ou ../.
 * ============================================================ */
(function (global) {
  'use strict';

  global.BQ5_ART_CATALOG = {
    version: 1,
    /* Alpha #20: revisão 4 — capivara nova (mascots/capivara.png) e onça
       aprimorada no mesmo caminho; cache-bust para não mostrar versão antiga.
       Alpha #22: revisão 5 — Exploradora + folhas de animação (idle/dano) dos
       personagens e idle dos mascotes; cache-bust obrigatório. */
    revision: 5,
    defaults: {
      characterId: 'explorador',
      mascotId: 'capivara-cartografica',
      backgroundId: 'noite-cartografica',
      logoId: 'marca-base',
      themeId: 'noite-cartografica'
    },

    /* Personagens do jogador. Para trocar a arte, substitua o arquivo
       mantendo o mesmo caminho OU altere src e revision. */
    /* Alpha #22: personagens com arte própria. `animations` descreve folhas de
       sprites (frame fw×fh, índice das células em ordem row-major) que o BQ5.art
       reproduz como animação; `once: true` = toca uma vez e volta ao 1º quadro.
       Medido no disco: idle 3×3 de 64 px com a última célula vazia (8 quadros);
       dano-sofrido 2×2 de 64 px ([pose, flash] repetido — piscar duplo). */
    characters: [
      {
        id: 'explorador',
        name: 'Explorador',
        description: 'Personagem padrão do explorador (Alpha #22), com idle e dano animados.',
        src: 'assets/art/characters/Explorador.png',
        alt: 'Personagem ilustrado Explorador',
        fit: 'contain',
        moods: {
          idle: 'assets/art/characters/Explorador.png',
          happy: 'assets/art/characters/Explorador.png',
          sad: 'assets/art/characters/Explorador.png'
        },
        animations: {
          // Alpha #23.4: FPS dos personagens em -1 (pedido do usuário): idle 9, dano 11.
          idle: { src: 'assets/art/characters/Explorador-idle.png', fw: 64, fh: 64, frames: [0, 1, 2, 3, 4, 5, 6, 7], fps: 9 },
          dano: { src: 'assets/art/characters/Explorador-dano-sofrido.png', fw: 64, fh: 64, frames: [0, 1, 2, 3], fps: 11, once: true }
        },
        origin: 'Arte fornecida pelo jogo (Alpha #22)',
        license: 'Criação interna — sem dependência externa'
      },
      {
        id: 'exploradora',
        name: 'Exploradora',
        description: 'Personagem alternativo do explorador (Alpha #22), com idle e dano animados.',
        src: 'assets/art/characters/Exploradora.png',
        alt: 'Personagem ilustrada Exploradora',
        fit: 'contain',
        moods: {
          idle: 'assets/art/characters/Exploradora.png',
          happy: 'assets/art/characters/Exploradora.png',
          sad: 'assets/art/characters/Exploradora.png'
        },
        animations: {
          // Alpha #23.4: FPS dos personagens em -1 (pedido do usuário): idle 9, dano 11.
          idle: { src: 'assets/art/characters/Exploradora-idle.png', fw: 64, fh: 64, frames: [0, 1, 2, 3, 4, 5, 6, 7], fps: 9 },
          dano: { src: 'assets/art/characters/Exploradora-dano-sofrido.png', fw: 64, fh: 64, frames: [0, 1, 2, 3], fps: 11, once: true }
        },
        origin: 'Arte fornecida pelo jogo (Alpha #22)',
        license: 'Criação interna — sem dependência externa'
      }
    ],

    /* Mascotes. Estados diferentes podem apontar para imagens diferentes.
       GIF/WebP animado também funciona: basta usar o arquivo animado em src. */
    mascots: [
      {
        /* Alpha #20: nova arte de capivara para mascotes (mascots/capivara.png,
           64×64). O id estável é preservado porque a seleção do jogador fica no
           storage; a arte antiga ("capivara cartográfica") passou a representar o
           eixo Animais como assets/art/icons/capivara-icone.png. */
        id: 'capivara-cartografica',
        name: 'Capivara',
        description: 'Mascote em pixel art (64×64). Estados happy/sad ainda apontam para o mesmo arquivo.',
        src: 'assets/art/mascots/capivara.png',
        alt: 'Capivara em pixel art',
        fit: 'contain',
        /* Imagem 64×64; bounds = área não transparente (px). Só afeta a exibição. */
        sprite: { size: 64, bounds: { x: 10, y: 12, w: 32, h: 33 } },
        /* Alpha #22: idle em folha 2×3 de 64 px — o quadro base repete no meio
           do ciclo (pausa natural do balanço); reproduzido na ordem row-major. */
        animations: {
          idle: { src: 'assets/art/mascots/capivara-idle.png', fw: 64, fh: 64, frames: [0, 1, 2, 3, 4, 5], fps: 10 }
        },
        moods: {
          idle: 'assets/art/mascots/capivara.png',
          happy: 'assets/art/mascots/capivara.png',
          sad: 'assets/art/mascots/capivara.png'
        },
        origin: 'Arte fornecida pelo jogo (Alpha 20)',
        license: 'Criação interna — sem dependência externa'
      },
      {
        /* Alpha 12: novos mascotes, desbloqueados por padrão (sem sistema de
           bloqueio ainda). PNGs em assets/art/mascots/ (arara.png e
           onca-pintada.png; os originais com acentos foram renomeados para
           caminhos ASCII seguros). */
        id: 'arara',
        name: 'Arara',
        description: 'Mascote colorida das matas brasileiras, disponível por padrão desde a Alpha 12.',
        src: 'assets/art/mascots/arara.png',
        alt: 'Ilustração de uma arara em cores vivas',
        fit: 'contain',
        /* Alpha #22: idle em folha 3×3 de 100 px (7 células úteis; a repetição
           do 1º quadro no meio cria a pausa do ciclo). */
        animations: {
          idle: { src: 'assets/art/mascots/arara-idle.png', fw: 100, fh: 100, frames: [0, 1, 2, 3, 4, 5, 6], fps: 10 }
        },
        moods: {
          idle: 'assets/art/mascots/arara.png',
          happy: 'assets/art/mascots/arara.png',
          sad: 'assets/art/mascots/arara.png'
        },
        origin: 'Arte fornecida pelo jogo (Alpha 12)',
        license: 'Criação interna — sem dependência externa'
      },
      {
        id: 'onca-pintada',
        name: 'Onça-pintada',
        description: 'Mascote do Pantanal e da Caatinga, disponível por padrão desde a Alpha 12; arte aprimorada na Alpha 20 (mesmo caminho).',
        src: 'assets/art/mascots/onca-pintada.png',
        alt: 'Ilustração de uma onça-pintada',
        fit: 'contain',
        /* Alpha #22: idle em folha 2×3 de 64 px (6 quadros distintos). */
        animations: {
          idle: { src: 'assets/art/mascots/onca-idle.png', fw: 64, fh: 64, frames: [0, 1, 2, 3, 4, 5], fps: 10 }
        },
        moods: {
          idle: 'assets/art/mascots/onca-pintada.png',
          happy: 'assets/art/mascots/onca-pintada.png',
          sad: 'assets/art/mascots/onca-pintada.png'
        },
        origin: 'Arte fornecida pelo jogo (Alpha 12)',
        license: 'Criação interna — sem dependência externa'
      }
    ],

    backgrounds: [
      {
        id: 'noite-cartografica',
        name: 'Noite cartográfica',
        description: 'Fundo vetorial provisório para testar composição e contraste.',
        src: 'assets/art/backgrounds/noite-cartografica.svg',
        alt: 'Fundo azul-escuro com linhas topográficas',
        fit: 'cover',
        origin: 'Arte provisória original do projeto',
        license: 'Criação interna — sem dependência externa'
      }
    ],

    logos: [
      {
        id: 'marca-base',
        name: 'Marca provisória',
        description: 'Logotipo vetorial de demonstração.',
        src: 'assets/art/branding/logo-brasil5eixos.svg',
        alt: 'Logotipo Cinco Brasis',
        fit: 'contain',
        origin: 'Arte provisória original do projeto',
        license: 'Criação interna — sem dependência externa'
      }
    ],

    icons: [
      { id: 'cultura', name: 'Ícone — Cultura', description: 'Ícone de exemplo para o eixo Cultura.', src: 'assets/art/icons/icone-cultura.svg', alt: 'Ícone de Cultura', fit: 'contain' },
      { id: 'economia', name: 'Ícone — Economia', description: 'Ícone de exemplo para o eixo Economia.', src: 'assets/art/icons/icone-economia.svg', alt: 'Ícone de Economia', fit: 'contain' },
      { id: 'animais', name: 'Ícone — Animais', description: 'Ícone de exemplo para o eixo Animais.', src: 'assets/art/icons/icone-animais.svg', alt: 'Ícone de Animais', fit: 'contain' },
      { id: 'natureza', name: 'Ícone — Natureza', description: 'Ícone de exemplo para o eixo Natureza.', src: 'assets/art/icons/icone-natureza.svg', alt: 'Ícone de Natureza', fit: 'contain' },
      { id: 'cidades', name: 'Ícone — Cidades', description: 'Ícone de exemplo para o eixo Cidades.', src: 'assets/art/icons/icone-cidades.svg', alt: 'Ícone de Cidades', fit: 'contain' }
    ],

    illustrations: [
      {
        id: 'mapa-brasil-esquematico',
        name: 'Mapa esquemático do Brasil',
        description: 'Ilustração demonstrativa; não representa limites oficiais.',
        src: 'assets/art/illustrations/mapa-brasil-esquematico.svg',
        alt: 'Silhueta esquemática do Brasil',
        fit: 'contain',
        origin: 'Arte provisória original do projeto',
        license: 'Criação interna — sem dependência externa'
      }
    ],

    /* O nome (id) do tema precisa ter uma regra correspondente em css/art.css.
       As cores ficam no CSS, nunca espalhadas pelo JavaScript. */
    themes: [
      { id: 'noite-cartografica', name: 'Noite cartográfica', description: 'Paleta escura original do projeto.' },
      { id: 'cerrado', name: 'Cerrado', description: 'Variação quente, inspirada em terra e vegetação.' },
      { id: 'oceano', name: 'Oceano', description: 'Variação azul e fria.' }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);
