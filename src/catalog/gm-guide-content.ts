import { gmRules } from './gm-rules'
import type { GmRule } from './gm-rules'
import type { Translation } from './gm-rule-tables'

export type GmGuideTopic = GmRule & { related?: { href: string; label: Translation }[] }
const existing = new Map(gmRules.map((item) => [item.id, item]))
const base = (id: string, related?: GmGuideTopic['related']): GmGuideTopic => ({ ...existing.get(id)!, related })
const player = (id: string, label: Translation) => ({ href: `#guia-${id}`, label })
const bestiary = { href: '#gm-referencia-bestiario', label: ['Consultar o Bestiário do Mestre', 'Browse the GM Bestiary'] as const }

export const gmGuideSections: { id: string; title: Translation; topics: GmGuideTopic[] }[] = [
  { id: 'decisoes', title: ['Arbitragem e Modos de Jogo', 'Adjudication and Play Modes'], topics: [
    base('arbitragem', [player('testes', ['Testes e resistência no Guia do Jogador', 'Checks and Saves in the Player Guide'])]),
    { id: 'informacao', title: ['Informação, agência e decisões de mesa', 'Information, Agency and Rulings'], pages: [5, 191, 192, 193], paragraphs: [
      ['Antes da sessão, combine os limites de conteúdo. Em jogo guiado, descreva o que os heróis percebem e permita perguntas. Explique consequências previsíveis antes de pedir um teste, sem revelar o que ainda precisa ser descoberto.',
        'Agree on content limits before the session. In guided play, describe what the heroes perceive and invite questions. State foreseeable consequences before asking for a check, leaving discoveries for play.'],
      ['Use o que os jogadores fazem e como fazem para decidir se o resultado é certo ou precisa de um teste. Faça decisões consistentes para situações semelhantes. Prepare obstáculos que aceitem soluções diferentes, especialmente quando bloqueiam caminhos ou informação.',
        'Use what the players attempt and how they attempt it to decide whether the result is certain or requires a check. Rule consistently in similar situations. Prepare obstacles that allow different solutions, especially when they gate paths or information.'],
      ['Em jogo guiado, o mestre pode guardar Armadura, imunidades e outros dados até que tenham relevância ou sejam descobertos. Em solo ou cooperativo, consulte o perfil quando necessário e trate as informações plausivelmente conhecidas pelo herói como disponíveis.',
        'In guided play, the GM may keep Armor, immunities and other facts hidden until relevant or discovered. In solo or co-op play, consult the statblock as needed and make information the Hero could plausibly know available.'],
    ] },
    base('npc-lacaios', [bestiary]),
    { id: 'criacao-npc', title: ['Criar NPCs recorrentes', 'Creating Recurring NPCs'], pages: [20, 75, 112, 193], tables: ['ancestralidade-aleatoria', 'classe-aleatoria', 'atributos-aleatorios', 'pacotes-iniciais'], related: [bestiary], paragraphs: [
      ['Para um NPC que fará parte do grupo por mais tempo, use uma ficha de herói. Escolha ou sorteie ancestralidade, classe e conjunto de atributos. Distribua os atributos conforme a função que o NPC vai exercer.',
        'For a recurring NPC who joins the group, use a Hero Record. Choose or roll Ancestry, Class and Stat Array, then assign the scores for the NPC’s role.'],
      ['Para uma interação breve ou um adversário, um perfil humanoide do Bestiário costuma bastar. Os perfis humanoides das pp. 112–114 são Médios salvo indicação da fonte.',
        'For a brief interaction or an opponent, a Humanlike statblock is usually enough. The Humanlike profiles on pp. 112–114 are Medium unless the source specifies otherwise.'],
    ] },
  ] },
  { id: 'encontros', title: ['Encontros e Combate', 'Encounters and Combat'], topics: [
    base('encontro-reacao', [player('combate', ['Combate no Guia do Jogador', 'Combat in the Player Guide'])]),
    { id: 'surpresa-e-distancia', title: ['Distância inicial, surpresa e rendição', 'Starting Distance, Surprise and Surrender'], pages: [9, 12, 13], tables: ['distancia-npc', 'reacao'], paragraphs: [
      ['Use a distância que faça sentido no terreno ou role d6 para consultá-la. A categoria Distante só vale onde houver espaço. Role a reação inicial com 2d6 quando quiser variar a postura do NPC.',
        'Use the distance that fits the terrain or consult the table with d6. Far applies only where there is room. Check initial reaction with 2d6 when you want to vary the NPC’s stance.'],
      ['Determine se o grupo foi surpreendido antes do primeiro turno. Cada herói surpreendido testa Detecção. Uma falha impede aquele herói de agir no primeiro turno. A variante em sentido horário organiza os heróis dentro do turno do grupo.',
        'Determine surprise before the first turn. Each surprised Hero checks Detect. On a failure, that Hero cannot act in the first turn. The clockwise variant organizes Heroes within their group’s turn.'],
      ['Ao avaliar uma proposta de rendição, um teste bem-sucedido de Influência permite somar Carisma aos 2d6 da reação. O grupo que recua gasta ação e movimento e, se ficar sem perseguição, encerra o combate no fim da rodada.',
        'For a surrender proposal, a successful Influence Check adds Presence to the 2d6 reaction roll. A retreating group spends its action and move and ends combat at round end if nobody pursues.'],
    ] },
    base('conduzir-inimigos', [bestiary]),
    { id: 'agarrar-e-resistir', title: ['Agarrões e resistências de inimigos', 'Enemy Grapples and Saves'], pages: [14, 109], paragraphs: [
      ['Um inimigo pode Agarrar um alvo de até uma categoria de tamanho acima da sua por meio de um ataque corpo a corpo que cause Contido e force uma resistência. Para agarrar com um herói, use uma arma com Agarrar e faça o ataque sem dano.',
        'An Enemy can grapple a target no more than one size larger through a melee attack that Restrains and forces a Save. A Hero initiates a grapple with a Grapple weapon and a damage-free attack.'],
      ['O herói usa uma ação e testa Fortitude ou Reflexos para escapar. Se o inimigo tentar se soltar, ele gasta sua ação e o herói repete o teste original. O inimigo escapa se esse teste falhar. Quem sai recupera metade da Velocidade.',
        'A Hero uses an Action and makes an Endure or Reflex Save to escape. An Enemy uses its Action to make the Hero repeat the original Check. The Enemy escapes if that Check fails. Escape restores half the creature’s Speed.'],
      ['Consulte o Gambito na ordem impressa. Em geral, ataques corpo a corpo são Imediatos e ataques à distância, Distantes. O mestre pode escolher outra ação viável. Cada recarga impede a repetição até o período indicado acabar.',
        'Read Gambits in their printed order. Melee defaults to Close and ranged to Far. The GM may choose another viable action. Recharge prevents repetition until the indicated duration ends.'],
    ] },
    base('preparar-encontros', [bestiary]),
    base('compatibilidade', [bestiary]),
  ] },
  { id: 'exploracao', title: ['Exploração e Viagem', 'Exploration and Travel'], topics: [
    base('exploracao-e-armadilhas', [player('exploracao', ['Unidades de tempo', 'Units of Time'])]),
    { id: 'portas-e-pistas', title: ['Portas, buscas e pistas', 'Doors, Searches and Clues'], pages: [10, 16, 17], paragraphs: [
      ['Quando a distância importa, um deslocamento por Cena usa até três vezes a Velocidade base. Uma Cena procurando em uma área, normalmente um quadrado de 4 m de lado na escala da ficha, revela o que estiver escondido ali.',
        'When exact distance matters, one Scene of movement covers up to three times base Speed. A Scene spent searching an area, typically a 10-foot square, reveals what is hidden there.'],
      ['Para arrombar, use dano a objetos e considere o barulho em toda tentativa. Para abrir a fechadura com uma gazua, teste Finesse. Ao falhar, a gazua quebra e a tentativa faz barulho.',
        'Use damage to objects to break a door and account for noise on each attempt. Picking a lock requires Finesse and a lockpick. On failure, the pick breaks and the attempt makes noise.'],
      ['Em armadilhas, quem tiver tempo de reagir pode propor uma defesa. Avalie se ela ajuda antes de conceder Vantagem. Se vários heróis forem possíveis alvos e o alvo não estiver claro, considere aqueles com menos Sorte disponível.',
        'When a trap triggers, Heroes with time to react may propose a defense. Decide whether it helps before granting Favor. If the target is unclear, consider those with the lowest remaining Luck.'],
    ] },
    base('viagem-mestre'),
    { id: 'caca-e-atividades', title: ['Coleta, caça e outras atividades', 'Foraging, Hunting and Downtime'], pages: [19], paragraphs: [
      ['Para Coleta, use Sobrevivência em uma Jornada de atividade ou durante viagem lenta em terreno apropriado. Determine se o grupo encontra d6 rações ou materiais de d6 × 5 pratas. Um crítico dobra o achado.',
        'Foraging uses Survival during a Shift of downtime or slow travel in suitable terrain. Determine whether the group finds d6 rations or materials worth d6 × 5 silver. A critical doubles the yield.'],
      ['Caçar usa Sobrevivência em uma Jornada. Com sucesso, determine a presa disponível. Um crítico permite escolhê-la. A edição descreve o procedimento, mas não imprime um quadro de presas nessa página. A colheita leva uma Cena e usa os PV da presa para determinar rações ou o valor de materiais.',
        'Hunting uses Survival over a Shift. On a pass, determine which game is present. A critical allows a choice. The edition describes the procedure but prints no game table on that page. Harvesting takes a Scene and uses the prey’s HP to determine rations or material value.'],
      ['Farra, contatos e investigação também ocupam uma Jornada. Determine o resultado com a perícia apropriada e some +1 ao teste por 10 ouros investidos, quando usar esse procedimento.',
        'Carousing, networking and investigation also take a Shift. Use the relevant skill to determine the outcome and add +1 to the Check per 10 gold invested when using that procedure.'],
    ] },
  ] },
  { id: 'aventuras', title: ['Preparação de Aventuras', 'Quest Preparation'], topics: [
    base('estrutura-aventuras'),
    { id: 'situacoes-e-rumores', title: ['Suprimentos, rumores e chave de locais', 'Supplies, Rumors and Location Keys'], pages: [182, 183, 184, 185], tables: ['locais', 'peculiaridades'], paragraphs: [
      ['Planeje uma ou duas Jornadas de preparação, com compras e pelo menos seis rumores. Misture informações verdadeiras e falsas e faça com que cada rumor aponte para algo que o grupo possa investigar ou usar. O livro orienta escrever rumores e não fornece um quadro genérico de rumores.',
        'Plan a Shift or two of preparation, including supplies and at least six rumors. Mix true and false information and give each rumor something the party can investigate or use. The book guides writing rumors and provides no generic rumor table.'],
      ['Registre cada área com sua descrição e os elementos aplicáveis, como luz, terreno, perigos, magia, habitantes, encontros, objetos, saídas, altura e segredos. Mostre o que os personagens percebem ao entrar e guarde as demais informações para quando procurarem.',
        'Key each area with its description and relevant elements, such as light, terrain, hazards, magic, inhabitants, encounters, items, exits, elevation and secrets. Reveal what the characters perceive on arrival and hold discoveries until they investigate.'],
      ['A exploração em cinco etapas alterna guardião, interação, revés, confronto e revelação. Use as etapas para planejar a aventura. Um ponto pode ocupar várias áreas. Na resolução, registre recompensas, consequências, descanso e planos.',
        'The five-beat crawl uses guardian, interaction, setback, confrontation and revelation as planning beats. One beat can occupy multiple rooms. In the aftermath, record rewards, consequences, rest and plans.'],
    ] },
    { ...base('tesouros'), related: [{ href: '#referencia', label: ['Feitiços e referências do jogador', 'Spells and player references'] }],
      tables: ['tesouro', 'focos-arcanos', 'focos-divinos', 'focos-ocultos', 'focos-primais', 'baralho-muitas-coisas', 'orbe-energias'] },
  ] },
  { id: 'liga', title: ['Liga Ruinosa', 'Ruinous League'], topics: [
    base('liga-ruinosa'),
    { id: 'liga-tempo-e-portas', title: ['Tempo, portas e retorno nas ruínas', 'Time, Doors and Backtracking in the Ruins'], pages: [187, 188, 189], tables: ['encontros-liga', 'eventos-liga'], paragraphs: [
      ['A aventura usa seis relógios de seis segmentos. Cada Cena no interior preenche um segmento. Recapitular um caminho já explorado ainda exige verificar encontros, mas o deslocamento de retorno não marca o relógio.',
        'The quest uses six six-segment clocks. Each Scene within fills one segment. Backtracking still calls for encounter checks, but the return movement does not tick the clock.'],
      ['As portas de madeira têm 8 PV e Armadura 1. Cada tentativa de danificá-las marca um segmento. Um sucesso em Sobrevivência durante uma Cena encontra rastros para a próxima área inédita e permite surpreender as criaturas do encontro.',
        'Wooden doors have 8 HP and Armor 1. Each attempt to damage one marks a segment. A successful Survival Check during a Scene finds tracks into the next unexplored area and lets the party surprise its creatures.'],
      ['Quando todos os relógios enchem, as ruínas desabam e forasteiros no interior morrem. Forasteiros que morrerem ali voltam ao amanhecer em Llerirell, com os benefícios de Descanso e sem adquirir Fadiga pela morte.',
        'When all clocks fill, the ruins collapse and outsiders inside die. Outsiders who die there return at dawn in Llerirell with the benefits of a Rest and no Fatigue from dying this way.'],
    ] },
    { id: 'liga-confrontacao', title: ['Confrontação e resolução da Liga', 'Ruinous League Confrontation and Resolution'], pages: [189], tables: ['dungeonheart-invocacao'], related: [
      { href: '#gm-referencia-bestiario/dungeonheart', label: ['Perfil do Coração da Masmorra', 'Dungeonheart statblock'] },
    ], paragraphs: [
      ['Ao chegar à sala final, consulte o Coração da Masmorra e a linha de energia. A linha dá Vantagem em testes de Conjuração na área. Quem tem Mana recupera 1 Mana no início de seu Turno.',
        'In the final room, consult the Dungeonheart and the leyline. The leyline grants Favor to Cast Checks in the area. Beings with Mana regain 1 Mana at the start of their Turn.'],
      ['Destruir o Coração encerra o ciclo de mudanças e fixa a forma atual das ruínas. Decida como os habitantes de Llerirell reagem à mudança.',
        'Destroying the Dungeonheart stops the shifting cycle and fixes the ruins in their current shape. Decide how the inhabitants of Llerirell respond.'],
    ] },
  ] },
]
