import type { Translation } from './gm-rule-tables'

export { gmRuleTables } from './gm-rule-tables'
export type { GmRuleTable } from './gm-rule-tables'

export type GmRule = { id: string; title: Translation; pages: number[]; paragraphs: Translation[]; tables?: string[] }

export const gmRules: GmRule[] = [
  { id: 'arbitragem', title: ['Arbitragem e testes', 'Adjudication and checks'], pages: [5, 7, 8, 191, 192, 193], paragraphs: [
    ['Explique o risco e a consequência possível antes da rolagem. Peça um teste quando houver risco e o resultado for incerto. Quando uma regra específica divergir da geral, aplique a específica.',
      'Explain risk and possible consequences before a roll. Ask for a check when there is risk and the outcome is uncertain. Specific rules supersede general rules.'],
    ['Decida as interações entre inimigos sem rolar. Dê agência aos heróis, concorde com a mesa sobre limites de conteúdo e resolva dúvidas com uma decisão de mesa que mantenha a sessão em movimento.',
      'Decide enemy-versus-enemy interactions without rolling. Give the heroes agency, agree on content limits and keep play moving with rulings when a rule is unclear.'],
    ['Em jogo guiado, prepare apenas o necessário para apresentar riscos, facções e locais. Trate o mestre como árbitro e mantenha os heróis no centro da história.',
      'In guided play, prepare only what you need to present risks, factions and places. Referee impartially and keep the heroes at the center of the story.'],
  ] },
  { id: 'encontro-reacao', title: ['Encontro, reação e surpresa', 'Encounters, reactions and surprise'], pages: [12, 13], tables: ['distancia-npc', 'reacao'], paragraphs: [
    ['Use distância e reação iniciais quando precisar orientar o encontro. Para negociar o fim da luta, um sucesso em Influência permite somar Carisma à reação de 2d6.',
      'Use starting distance and reaction to frame an encounter. To negotiate an end to a fight, a successful Influence check adds Presence to the 2d6 reaction roll.'],
    ['Heróis agem primeiro por grupo. Quando surpreendidos, cada herói testa Detecção. Quem falhar perde seu primeiro turno. A ordem no sentido horário é uma variante para a mesa que quiser mais estrutura.',
      'Heroes act first as a group. If surprised, each hero checks Detect. On a failure, that hero misses the first turn. Clockwise order is an optional variant.'],
    ['Uma rendição aceita ou uma retirada pode encerrar o confronto. O grupo que recua gasta ação e movimento e, se ninguém perseguir, termina o combate ao final da rodada.',
      'An accepted surrender or a retreat can end combat. The retreating group uses its action and move. Without pursuit, combat ends after the round.'],
  ] },
  { id: 'conduzir-inimigos', title: ['Conduzir inimigos e Moral', 'Running enemies and Morale'], pages: [14, 15, 109], tables: ['zonas'], paragraphs: [
    ['O mestre escolhe as ações. A ordem do perfil indica a prioridade sugerida. Um combo reúne ações no mesmo uso. O herói normalmente evita a ação inimiga com Reflexos, salvo resistência indicada no perfil.',
      'The GM chooses actions. The statblock order gives suggested priorities. A combo combines actions in one use. The hero normally avoids an enemy action with Reflex unless the profile names a different save.'],
    ['Confira Moral na primeira morte do grupo, quando um inimigo chega a metade dos PV ou menos, quando metade do grupo fica Incapacitada, quando o grupo não causa dano na rodada ou quando perde o líder.',
      'Check Morale on the first group death, when an enemy reaches half HP or less, half the group is Incapacitated, the group deals no damage in the round, or its leader dies.'],
    ['Compare 2d6 à maior Moral do grupo. Acima desse número, o grupo foge ou se rende. Após três sucessos, luta até a morte.',
      'Compare 2d6 with the highest Morale in the group. A higher result means retreat or surrender. After three successes, the group fights to the death.'],
    ['Inimigos conjuradores acompanham usos e recargas indicados no perfil. Um ataque corpo a corpo pressupõe alcance Imediato, e um à distância pressupõe Distante, a menos que o perfil indique outro alcance.',
      'Enemy casters track the uses and recharges specified in the profile. Melee attacks assume Close and ranged attacks assume Far unless the profile specifies a different range.'],
  ] },
  { id: 'preparar-encontros', title: ['Perfis, Nível de Ameaça e chefes', 'Statblocks, Threat Level and bosses'], pages: [109, 110, 111], paragraphs: [
    ['Leia tamanho, tipo, DV, PV, velocidade, zona, Moral, quantidade típica, sentidos, Armadura, fraquezas, imunidades e ações. PV podem vir do perfil ou de d8 por DV. Para seres Pequenos, use 1 PV por DV.',
      'Read size, type, HD, HP, speed, zone, Morale, number appearing, senses, Armor, weaknesses, immunities and actions. Use the profile HP or roll d8 per HD. Small beings have 1 HP per HD.'],
    ['Para estimar o Nível de Ameaça, some (2 × Armadura + PV ÷ 10) ÷ 4 ao dano médio por rodada ÷ 6 e arredonde a uma casa decimal. O terreno e as possibilidades do encontro também importam.',
      'To estimate Threat Level, add (2 × Armor + HP ÷ 10) ÷ 4 to average damage per round ÷ 6, rounding to one decimal. Terrain and options within the encounter also matter.'],
    ['Ao preparar um chefe, considere uma ação de abertura, uma ação na primeira vez em que cai abaixo de metade dos PV, fases ligadas ao ambiente ou dobrar os PV. Contra um inimigo que claramente não é lacaio, a vantagem de pelo menos três contra um também pode justificar PV dobrados.',
      'For a boss, consider an opening action, an action the first time it falls below half HP, environmental phases, or doubled HP. A clear non-minion outnumbered at least three to one may also warrant doubled HP.'],
    ['Armas de seres Enormes ou maiores normalmente ganham um dado de dano por categoria de tamanho acima de Médio. A tabela de Armadura da fonte compara mitigação, dados de redução e sistemas de classe de armadura.',
      'Weapons of Huge or larger beings usually gain a damage die per size category above Medium. The source Armor table compares mitigation, damage reduction dice and armor class systems.'],
  ] },
  { id: 'exploracao-e-armadilhas', title: ['Exploração, relógios e armadilhas', 'Crawls, clocks and traps'], pages: [9, 10, 16, 17, 183], tables: ['armadilhas'], paragraphs: [
    ['Um deslocamento de exploração leva uma Cena e alcança até três vezes a Velocidade base. Passar uma Cena revistando a área encontra o que estiver escondido ali. Arrombar portas normalmente faz barulho e uma falha com gazua pode quebrá-la.',
      'A crawl move takes one Scene and covers up to three times base Speed. Searching an area for a Scene finds what is hidden there. Breaking doors is usually noisy and a failed lockpick attempt can break the pick.'],
    ['Mudanças de Cena, barulho e falhas em perícia fora de combate são oportunidades para avançar um relógio e verificar encontros. Escolha um relógio de quatro segmentos para Jornadas do dia ou de seis para acontecimentos e Cenas de exploração.',
      'Scene changes, noise and failed checks outside combat are opportunities to advance a clock and check for encounters. A four-segment clock can track daily shifts, and a six-segment clock can track crawls and developments.'],
    ['Heróis que percebem a armadilha a tempo podem dizer como reagem. Uma reação útil pode dar Vantagem. Se o alvo estiver indefinido, use quem tem menos Sorte na reserva. Consulte a lista de armadilhas pelo nome.',
      'Heroes who notice a trap in time can state their reaction. A helpful reaction may give Favor. If the target is unclear, use the hero with the least Luck remaining. Consult the trap list by name.'],
    ['A grade usa dois metros por quadrado. Se alguma parte de uma criatura couber na área-alvo, ela pode ser afetada. Use a geometria como referência e determine os efeitos na mesa.',
      'The grid uses five feet per square. If any part of a creature fits in a targetable area, it can be affected. Use the geometry as a reference and adjudicate effects at the table.'],
  ] },
  { id: 'viagem-mestre', title: ['Viagem, complicações e tempo', 'Travel, complications and time'], pages: [10, 17, 18, 19, 183], tables: ['complicacoes'], paragraphs: [
    ['Em cada Jornada, o grupo escolhe um navegador e um ritmo, se desloca, consulta complicações e revela os hexágonos adjacentes que ainda não conhece.',
      'Each shift the group appoints a navigator, chooses a pace, moves, checks complications and surveys previously unrevealed adjacent hexes.'],
    ['Ritmo lento percorre metade da distância e usa os dois dados maiores de três d6 na complicação. Normal usa dois d6. Rápido percorre o dobro e usa os dois menores. Terreno perigoso pode reduzir a distância à metade.',
      'Slow pace halves distance and uses the two highest of three dice for complications. Normal uses two dice. Fast doubles distance and uses the two lowest. Hazardous terrain can halve the distance.'],
    ['Duas Jornadas de viagem são possíveis após descansar sem adquirir Fadiga adicional. Cada Jornada extra antes de outro Descanso rende 1 Fadiga. A fonte permite usar um encontro aleatório no lugar de uma complicação de 11 a 16.',
      'Two travel shifts after a rest incur no extra Fatigue. Each additional shift before resting incurs 1 Fatigue. The source allows a random encounter instead of a complication on 11 to 16.'],
  ] },
  { id: 'estrutura-aventuras', title: ['Estrutura da aventura, rumores e locais', 'Quest structure, rumors and locations'], pages: [182, 183, 184, 185], tables: ['ganchos', 'tipos-monstro', 'locais', 'peculiaridades'], paragraphs: [
    ['Comece com um gancho e algo que mudará se ninguém agir. Na preparação, dê acesso a suprimentos e a pelo menos seis rumores, misturando verdades e enganos que apontem para pistas aproveitáveis.',
      'Start with a hook and stakes that change if nobody acts. In preparation, offer supplies and at least six rumors, mixing true and false leads that point toward actionable clues.'],
    ['Use viagem, exploração, confronto e resolução conforme a aventura. Um percurso com guardião, interação, revés, confronto e revelação é um modelo de cinco etapas que pode ocupar qualquer número de salas.',
      'Use travel, crawl, confrontation and aftermath as appropriate. A path through guardian, interaction, setback, confrontation and revelation is a five-beat model that can occupy any number of rooms.'],
    ['Na chave de área, registre iluminação, perigos, magia, NPCs, encontros, itens, caminhos, mudanças de altura e segredos quando relevantes. Ao final, registre recompensas, descanso e planos do grupo.',
      'In an area key, record lighting, hazards, magic, NPCs, encounters, items, connections, elevation and secrets when relevant. In the aftermath, note rewards, rest and the party’s plans.'],
  ] },
  { id: 'tesouros', title: ['Tesouros e recursos de aventura', 'Treasure and quest resources'], pages: [78, 91, 94, 186], tables: ['tesouro'], paragraphs: [
    ['Informe o resultado físico de d66 na tabela de tesouro. Quando um resultado pede outro dado, consulte seus intervalos e escolha o item correspondente ao novo resultado.',
      'Enter the physical d66 result in the treasure table. When a result calls for a second die, consult its ranges and select the item that matches the new result.'],
    ['Use a Referência para consultar equipamentos, relíquias, encantamentos e focos. Registre o que os heróis já encontraram e as recompensas ainda pendentes nas notas da sessão.',
      'Use the Reference to consult equipment, relics, enchantments and trinkets. Note discovered treasure and unclaimed rewards in the session notes.'],
  ] },
  { id: 'liga-ruinosa', title: ['Procedimentos da Liga Ruinosa', 'Ruinous League procedures'], pages: [187, 188, 189], tables: ['formas-liga', 'portas-liga', 'encontros-liga', 'eventos-liga', 'armadilhas-liga', 'mercadorias-liga', 'recipientes-liga'], paragraphs: [
    ['Para uma sala inédita, consulte os quadros de forma e portas, escolha a direção de cada porta e registre a sala. Verifique se há um encontro e, se não houver, consulte o quadro de eventos.',
      'For a new room, consult the shape and door tables, choose the direction of each door and record the room. Check for an encounter and use the event table if none occurs.'],
    ['Na aventura de exemplo, role um d6 mais um por relógio preenchido para verificar um encontro. Qualquer 1 indica encontro. As tabelas desta aventura descrevem o que pode aparecer. A confrontação tem instruções próprias na pág. 189.',
      'In the sample quest, check for an encounter with one d6 plus one per filled clock. Any 1 indicates an encounter. This adventure has its own tables for what appears and separate confrontation instructions on p. 189.'],
  ] },
  { id: 'npc-lacaios', title: ['NPCs, lacaios e companheiros', 'NPCs, hirelings and companions'], pages: [192, 193], paragraphs: [
    ['Um NPC recorrente pode ter uma ficha de herói. Para comandar um lacaio, o herói gasta a ação ou abre mão do movimento. O lacaio usa Liderança do herói para seus testes e resistências na rodada. Sem ordens, presume-se que falha neles.',
      'A recurring NPC can use a Hero Record. To command a hireling, the hero spends their action or skips their move. The hireling uses the hero’s Leadership for checks and saves that round. Without orders, it is assumed to fail them.'],
    ['O limite de lacaios é metade do Carisma. Companheiros, familiares e invocações seguem seus talentos e feitiços. Em aventuras solo ou cooperativas, a fonte oferece orientações para lidar com informações que um mestre normalmente guardaria.',
      'The hireling limit is half Presence. Companions, familiars and summons follow their perks and spells. The source provides guidance for information usually kept by the GM in solo and co-op play.'],
  ] },
  { id: 'compatibilidade', title: ['Converter perfis de outros jogos', 'Convert profiles from other games'], pages: [110, 204, 205, 206], paragraphs: [
    ['Compare o formato dos dados de vida, a resolução de ataques e a Armadura do sistema de origem. Use as conversões da fonte como ponto de partida e confirme os PV, o tipo, os ataques, as resistências e os estados antes de cadastrar a versão da mesa.',
      'Compare the source system’s Hit Dice, attack resolution and Armor. Use the book’s conversions as a starting point and confirm HP, type, attacks, saves and conditions before recording the table’s version.'],
  ] },
]
