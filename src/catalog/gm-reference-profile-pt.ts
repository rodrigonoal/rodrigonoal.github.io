const immutable = 'Imutável: não pode ser transformado.'
const ward = (rank: number) => `Proteção Contra Magia ${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][rank - 1]}: uma conjuração involuntária só o afeta se superar a dificuldade em pelo menos ${rank}.`
const amphibious = 'Anfíbio: respira ar e água.'
const dreadnought = 'Couraçado: causa o dobro do dano a veículos.'
const seep = 'Infiltrar: entra no espaço de outros seres e passa por aberturas de até 1 polegada sem se espremer.'
const zombie = 'Zumbi: seus PV só descem de 1 com um crítico, dano a que seja vulnerável por fraqueza, ou enquanto estiver sob luz do sol.'
const harvester = 'Ceifador Sombrio: sempre que um ser morre a distância Distante, recupera PV iguais aos DV ou ao nível dele.'
const air = (damage: string) => [`Rajada à distância: ${damage} e mais 4 (d8) se estiver voando.`,
  'Vendaval Vivo: as rajadas alcançam Próximo e dão Desvantagem a ataques à distância de inimigos contra alvos na área.', seep]
const earth = (damage: string) => [`Golpe corpo a corpo: ${damage} e mais 4 (d8) se estiver no chão.`,
  'Escavador: ignora terreno difícil de areia, pedra e terra e pode atravessá-los escavando. Água mais funda que sua altura impede a travessia.']
const fire = (damage: string, duration: string, near: string) => [`Chama à distância: ${damage} e Em Chamas (${duration}).`,
  `Fogo Vivo: seres Imediatos ficam Em Chamas (${near}).`, 'Iluminador: emite luz até Próximo.', seep]
const water = (damage: string) => [`Golpe corpo a corpo: ${damage} e mais 4 (d8) se estiver na água.`,
  'Vínculo Aquático: precisa ficar Próximo de um corpo d’água.']
const dragon = (ancient: boolean) => [
  'Sopro (recarga Cd4): prepare o ataque agora e solte no próximo Turno. O teste bem-sucedido reduz o dano à metade.',
  ancient ? 'Combo: duas Garras de 6 (d10+1) e uma Mordida de 13 (2d12). Cauda a 10 pés: 6 (d12), empurra 30 pés e deixa Caído.'
    : 'Combo: duas Garras de 4 (d8) e uma Mordida de 11 (2d10). Cauda a 10 pés: 5 (d10), empurra 20 pés e deixa Caído.',
  `Terror: ao ver o dragão pela primeira vez e no início de cada Turno posterior, inimigos testam Vontade ou ficam Amedrontados por ${ancient ? 'Cd6 Rodadas' : 'Cd4'}.`,
  immutable, ward(ancient ? 4 : 3),
  ancient ? 'Sopro vermelho: Cone Distante, 28 (8d6) e Em Chamas (Cd6) na falha. Imune a Fogo.'
    : 'Sopro vermelho: Cone Distante, 21 (6d6) e Em Chamas (Cd4) na falha. Imune a Fogo.',
  ancient ? 'Sopro azul: Linha Distante, 26 (4d12) e Atordoado (Cd6) na falha. Imune a Choque.'
    : 'Sopro azul: Linha Distante, 19 (3d12) e Atordoado (Cd4) na falha. Imune a Choque.',
  ancient ? 'Sopro verde: Aura Próxima, 21 (6d6) e Enjoado (dano Cd6) na falha. Imune a Veneno.'
    : 'Sopro verde: Aura Próxima, 14 (4d6) e Enjoado (dano Cd4) na falha. Imune a Veneno.',
  ancient ? 'Sopro branco: Cone Distante, 21 (6d6), Atordoado e Velocidade reduzida em 20 pés (Cd6) na falha. Imune a Frio.'
    : 'Sopro branco: Cone Distante, 14 (4d6), Atordoado e Velocidade reduzida em 15 pés (Cd4) na falha. Imune a Frio.',
  ancient ? 'Sopro negro: Linha Distante de 10 pés de largura, 14 (4d6) e Em Chamas (Cd6) na falha. Imune a Ácido.'
    : 'Sopro negro: Linha Distante de 10 pés de largura, 10 (3d6) e Em Chamas (Cd4) na falha. Imune a Ácido.',
]

export const gmProfilesPt: Record<string, string[]> = {
  'crawling-wall': ['Combo: Aprisionar, ataque corpo a corpo de 4 (d8) e Contido, seguido de Esmagar.',
    'Esmagar: ao Correr, empurra seres Enormes ou menores para sua frente. Sem espaço livre Imediato, o ser sofre 3 (d6) a cada 5 pés de Velocidade que restarem à parede.', immutable],
  'golem-clay': ['Combo: duas Pancadas corpo a corpo de 9 (2d8).', 'Banho de Ácido: rolagens de dano de Ácido o curam.',
    'Argila Crua: receber pelo menos 5 de dano de Fogo de uma só vez deixa Atordoado (Cd4).', immutable, ward(1)],
  'golem-iron': ['Combo: Sopro Venenoso e Espada Grande, ou duas Espadas Grandes. A Espada Grande causa 13 (2d12).',
    'Sopro Venenoso: Cubo Imediato de 10 pés, Fortitude, 2 (d4) de Fadiga. Recarga Cd8.', 'Absorver Fogo: rolagens de dano de Fogo o curam.', immutable, ward(1)],
  'golem-stone': ['Retardar: Conjuração em Aura Próxima contra Vontade. Deixa Atordoado (Cd4). Recarga Cd4.',
    'Combo: duas Pancadas corpo a corpo de 13 (3d8).', immutable, ward(1)],
  'stone-colossus': ['Combo: um Laser e uma Pancada, ou duas Pancadas. Pancada corpo a corpo até Próximo causa 21 (6d6) e Caído. Laser à distância causa 14 (4d6), com recarga Cd4.',
    'Sitiador: causa o dobro do dano a estruturas.', 'Autodestruição: a metade dos PV ou menos ativa seu núcleo. Após 1 minuto, causa 200 de dano a tudo num raio de 1 milha.', immutable, ward(4)],
  'dragon-ancient': dragon(true), 'dragon-elder': dragon(false),
  'dragon-turtle': ['Combo: duas Garras de 7 (2d6) e Sopro de Vapor, ou uma Mordida de 18 (4d8).',
    'Sopro de Vapor: Cone Distante contra Fortitude ou Reflexos. Causa 28 (8d6) e Em Chamas (Cd6) na falha. Recarga Cd6.'],
  froghemoth: ['Mordida: 16 (3d10). Combo de dois Tentáculos de 13 (3d8) até Próximo. Cada tentáculo deixa um alvo menor Contido e só segura um alvo por vez.',
    'Língua até Próximo: um alvo menor fica Contido, é puxado a alcance Imediato e pode sofrer uma Mordida.',
    'Tem quatro tentáculos. Mirar um deles impõe −4 ao teste de ataque e pelo menos 15 de dano o arranca.'],
  kraken: ['Relâmpago: 2 (d4) Linhas de 120 pés contra Reflexos, 21 (6d6), com recarga Cd4.',
    'Combo: um Agarrão de 13 (3d8) por tentáculo restante. Deixa um alvo menor Contido.',
    'Começa com oito tentáculos. Mirar um deles impõe −4 ao teste e pelo menos 16 de dano o corta.'],
  'purple-worm': ['Combo: uma Mordida e um Ferrão. Mordida causa 9 (2d8) ou metade a todos os alvos a alcance Imediato da boca.',
    'Ferrão próximo da cauda: 4 (d8), Fortitude ou Enjoado, com +1 Fadiga por Cd12.', 'Nadador de Areia: desloca-se pela areia e pela terra usando sua Velocidade.'],
  roc: ['Combo: duas Garras de 10 (3d6) até Próximo e um Bico de 28 (8d6). O segundo golpe de Garra no mesmo alvo no Turno deixa Contido.',
    'Mergulho: voar pelo menos 20 pés em direção ao alvo antes de atacar dobra o dano do ataque.'],
  roper: ['Combo: um Filamento por filamento e uma Mordida de 17 (5d6). Filamento Agarra a distância Distante, Contém e puxa a alcance Imediato.',
    'Começa com seis filamentos. Mirar um impõe −4 ao teste e pelo menos 4 de dano o corta.'],
  'sea-serpent': ['Gambito: Mordida de 10 (3d6) que deixa um alvo menor Contido, ou Constrição de 11 (2d10) que deixa Contido contra embarcação Próxima.', amphibious, dreadnought],
  tarrasque: ['Combo: duas Garras de 18 (4d8), Chifres de 16 (3d10), Mordida de 27 (5d10) e Cauda de 13 (3d8) que derruba. Garras e Cauda alcançam Próximo.',
    'Falhar por 10 ou mais contra a Mordida faz o alvo perder um membro à escolha dele. Correr 30 pés em linha reta no mesmo Turno dobra o dano dos Chifres.',
    'Mítico: só morre por efeito de um desejo concedido. A Carapaça Refletora usa a tabela ao receber um Feitiço. Regenera 9 (2d8) PV a cada Turno.', ward(10)],
  wyvern: ['Combo: Ferrão e Mordida, ou duas Garras e Mordida. Mordida causa 9 (2d8) e Garra causa 3 (d6).',
    'Ferrão: 3 (d6) e Enjoado (Cd4, +1 Fadiga a cada Rodada). Recarga Cd4.'],
  'beisht-kione-dhoo': ['Combo: Mordida de 10 (3d6), que Contém alvos Grandes ou menores, e Pancada de 11 (2d10), que derruba alvos Grandes ou menores. Enquanto segura um alvo, só pode mordê-lo.',
    'Terror III: inimigos testam Vontade ao vê-lo pela primeira vez e no início de seus Turnos. Em falha, ficam Amedrontados até passar no teste em outro Turno ou por Cd8 Rodadas depois.', amphibious, dreadnought],
  carcolh: ['Combo: um Agarrão até Próximo por tentáculo, que deixa Contido e puxa a alcance Imediato, e Mordida de 16 (3d10) e Em Chamas (Cd6).',
    'Começa com seis tentáculos. Mirar um impõe −4 ao ataque e pelo menos 16 de dano o corta.', ward(2)],
  angel: ['Dominador: determine duas ações com a tabela de d6.', 'Graça: PV nunca descem de 1. Se seu corpo for destruído, reaparece imediatamente no plano de origem com os PV máximos.',
    'Queda da Graça: contrariar a ordem divina remove Graça, voo, Visão Total e imunidades. Iluminador: emite luz solar até Próximo.',
    'Espada Flamejante: Espada Grande prateada +3, uma Relíquia com o poder Lealdade.', ward(3)],
  byakhee: ['Combo: duas Garras de 13 (3d8) a 10 pés e Mordida de 10 (3d6). Fortitude contra Enjoado, com dano Cd6 por Rodada e Atordoado por Cd4 depois.',
    'Transmissão Instantânea: no espaço, gaste uma ação para levar a si e seus contatos físicos a qualquer lugar no sistema estelar próximo. Recarga Cd10 dias. Move-se no vácuo.'],
  ogler: ['Combo: 3 (d6) Raios Oculares Remotos e uma Mordida de 5 (2d4). Role um d8 para cada raio.',
    'Cone Antimagia II: testes de Conjuração falham no Cone Distante do olho central, que também suspende efeitos mágicos na área. Pode conjurar em Fúria.'],
  phoenix: ['Ressuscitar (1/dia, toque): um aliado morto volta com PV máximos e Fadiga zero. Combo: duas Garras de 7 (2d6) e um Bico de 14 (4d6).',
    'Renascimento Ígneo (1/dia): ao morrer, explode em Aura Próxima. Falha em Reflexos causa 55 (d10×10) e Em Chamas (Cd6). O fogo divino ignora imunidade a Fogo. A Fênix volta em 1 Rodada com PV máximos e procura fugir até recuperar a habilidade.',
    'Emite luz solar até Próximo. Seres Imediatos ficam Em Chamas (2d6). A penugem vale 2.500 ouros e revive um corpo morto com PV máximos, exceto Mortos-Vivos.', ward(2)],
  'pit-fiend': ['Símbolo da Dor (1/dia): Aura Distante contra Vontade. Amaldiçoado (Cd6 Rodadas), com −4 em ataques e −2 em Reflexos.',
    'Bola de Fogo: Esfera de 20 pés contra Reflexos, 21 (6d6) e Em Chamas (Cd4), recarga Cd4. Muralha de Fogo (3/dia, Concentração): Linha contra Reflexos, Em Chamas (2d6). Imobilizar Remoto contra Fortitude causa Paralisado (Cd4), recarga Cd4.',
    'Combo: Maça +2 de 5 (d6+2) e Em Chamas (Cd6), Mordida de 10 (3d6) com Fortitude −1 contra Enjoado (dano Cd6), e Cauda de 5 (2d4) que deixa Contido e repete o dano no início de cada Turno do demônio.',
    'Regenera 13 (3d8) PV nos seus Turnos. Terror II: inimigos que o veem testam Vontade na primeira vez e no início de seus Turnos ou ficam Amedrontados (Cd6 Rodadas).', ward(3)],
  sphinx: ['Combo: duas Garras de 7 (2d6) e um Rugido ou uma Conjuração. Rugido (2/dia) causa Amedrontado (Cd4) contra Vontade e também Atordoado se o alvo estiver Próximo.',
    'Dissipar (2/dia): Remoto contra Vontade. Encerra um efeito mágico escolhido ou suspende uma maldição ou poder de Relíquia por 2d6 horas.',
    'Visão do Futuro: resistências contra seus ataques têm Desvantagem.', ward(2)],
  'sphinx-archon': ['Combo: duas Garras de 14 (4d6) e uma Conjuração. Asa Arcana: dois alvos Remotos, Reflexos, 27 (5d10). Distorção da Realidade: Cone Próximo contra Fortitude, com a tabela de d4.',
    'Banir: Remoto contra Vontade, Incapacitado (Cd4) numa dimensão de bolso, com Concentração. Dissipar (3/dia) encerra magia escolhida ou suspende maldição ou poder de Relíquia por 2d6 horas.',
    'Visão do Futuro dá Desvantagem às resistências contra seus ataques. Metalepsia (1/dia) responde aproximadamente a uma pergunta sua. Teleporte gasta o Movimento para chegar a um espaço livre visível (recarga Cd4).', ward(3)],
  'stolas-demon': ['Olhar do Além: Cone de 30 pés, Vontade, 21 (6d6) e Atordoado (Cd6 Rodadas). Recarga Cd4.',
    'Combo: duas Garras de 13 (3d8), que Contêm em falha por 5 ou mais, e Bico de 14 (4d6). Regenera 13 (3d8) PV por Turno.', ward(4)],
  'zotz-demon': ['Grito: Aura Distante contra Vontade, Amedrontado (Cd6, sem audição). Recarga Cd4.',
    'Combo: duas Garras +2 de 9 (2d6+2) e uma Mordida +2 de 15 (3d8+2), que o cura pelo dano causado.',
    'Avatar da Morte impede ressurreições até Próximo. Ágil impede Vantagem em ataques contra ele se puder se mover.', ward(2)],
  'elemental-air': air('9 (2d8)'), 'elemental-greater-air': air('13 (3d8)'),
  'elemental-earth': earth('9 (2d8)'), 'elemental-greater-earth': earth('13 (3d8)'),
  'elemental-fire': fire('9 (2d8)', 'Cd6', 'd8'), 'elemental-greater-fire': fire('13 (3d8)', 'Cd8', 'd10'),
  'elemental-water': water('9 (2d8)'), 'elemental-greater-water': water('13 (3d8)'),
  'death-knight': ['Grito Atordoante (1/dia): Vontade para quem ouvir, Paralisado (Cd6 Rodadas). Combo de três Espadas Longas +2 de 6 (d8+2).',
    'Fogo Infernal (1/dia): Esfera de 20 pés, Reflexos, 35 (10d6) e Em Chamas (Cd6). Aura de Medo Próxima contra Vontade, Amedrontado até passar num Turno posterior ou por Cd6 depois.',
    'Dissipar: encerra um Feitiço que o afeta no início de seus Turnos.', zombie],
  lich: ['Dominador: determine duas ações com a tabela de d6. Aura de Medo Próxima contra Vontade, Amedrontado até passar no teste num Turno posterior ou por Cd6 depois.',
    'Indomável: não pode ser transformado. Ânfora da Alma: não pode morrer enquanto sua ânfora estiver intacta.', harvester, ward(5)],
  'mummy-lord': ['Olhar: Conjuração contra Vontade em alvo visível, Amedrontado (Cd4, Paralisado), recarga Cd4.',
    'Toque Amaldiçoado: corpo a corpo, 10 (3d6), Fortitude ou maldição que impede recuperar PV e tira 10 (3d6) PV por dia. Inimigos Próximos não recebem Vantagem.', zombie, ward(2)],
  'zombie-dragon': ['Combo: duas Garras +1 de 4 (d6+1), uma Mordida de 9 (2d8) e Jato de Vísceras em Cone Distante de 7 (2d6) e Enjoado (Cd6), com recarga Cd4.',
    'Terror III: inimigos que o vêem pela primeira vez e no início dos seus Turnos testam Vontade. A falha causa Amedrontado até passar no teste num Turno posterior ou por Cd8 depois.', harvester, zombie],
  'grim-reaper': ['Foice: ataque corpo a corpo, 9 (2d8). Inevitável: seus ataques sempre acertam.',
    'O resultado Crânio do Baralho das Muitas Coisas invoca um Ceifador. Se outro ser tentar ajudar, outro Ceifador surge para atacá-lo.'],
}
