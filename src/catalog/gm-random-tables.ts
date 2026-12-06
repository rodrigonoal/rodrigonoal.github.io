import { rolledAncestry, rolledClass } from './creation-rolls'
import { spellTitles } from './editorial-names'
import { equipment, startingPacks } from './gear'
import { gmRuleTables } from './gm-rule-tables'
import type { GmRuleTable, Translation } from './gm-rule-tables'
import { trinketSuggestions } from './magic'
import { englishTrinketSuggestions } from './magic-en'
import { ancestries, classes } from './people'
import { arrays } from '../domain/choices'
import { diceDomain } from '../domain/roll-dice'
import type { DiceExpression } from '../domain/roll-dice'

export const gmTableCategories = {
  encounters: ['Criaturas e Encontros', 'Creatures and Encounters'],
  adventure: ['Aventura e Preparação', 'Adventure and Preparation'],
  crawl: ['Exploração e Armadilhas', 'Exploration and Traps'],
  travel: ['Viagem', 'Travel'],
  loot: ['Tesouros e Focos', 'Loot and Trinkets'],
  characters: ['Criação e Equipamento', 'Creation and Gear'],
  magic: ['Magia e Relíquias', 'Magic and Relics'],
} as const

export type GmTableCategory = keyof typeof gmTableCategories
export type GmRandomRow = GmRuleTable['rows'][number] & { links?: string[]; profileId?: string }
export type GmRandomTable = Omit<GmRuleTable, 'dice' | 'rows'> & {
  dice: DiceExpression
  category: GmTableCategory
  description: Translation
  instructions?: Translation
  pages?: number[]
  mode?: 'presence' | 'pool' | 'highest' | 'cards'
  rows: GmRandomRow[]
}

const row = (first: number, last: number, pt: string, en: string, links?: string[]): GmRandomRow => ({ first, last, result: [pt, en], links })
const numbered = (entries: readonly Translation[], start = 1) => entries.map(([pt, en], index) => row(index + start, index + start, pt, en))
const canonical = new Map(gmRuleTables.map((table) => [table.id, table]))
const useTable = (id: string, category: GmTableCategory, description: Translation, options: Partial<Pick<GmRandomTable, 'instructions' | 'mode'>> = {}) => {
  const table = canonical.get(id)!
  return { ...table, dice: table.dice as DiceExpression, category, description, ...options } satisfies GmRandomTable
}

const treasures = useTable('tesouro', 'loot', ['Sorteie equipamento, moedas ou um item de valor.', 'Draw gear, coins or another valuable item.'])
const subtableSlugs: Record<number, string> = {
  11: 'machados', 12: 'arcos', 13: 'armas-de-briga', 21: 'bestas', 22: 'armas-de-fogo', 23: 'martelos', 24: 'frascos',
  31: 'armas-de-haste', 32: 'escudos', 33: 'espadas', 41: 'instrumentos', 42: 'livros', 43: 'bebidas', 44: 'alimentos',
  51: 'roupas', 52: 'brinquedos-e-jogos', 62: 'diademas', 65: 'aneis',
}
const trinketLoot: Record<number, string> = { 34: 'focos-arcanos', 35: 'focos-divinos', 54: 'focos-ocultos', 55: 'focos-primais' }

// Secondary rolls share the numbered bands already shown by the encounter lookup.
function lootSubtable(item: GmRandomRow): GmRandomTable {
  const [pt, en] = item.result
  const title: Translation = item.first === 62 ? ['Diadema', 'Circlet'] : [pt.split(' · ')[0], en.split(' · ')[0]]
  const dice = pt.match(/\bd\d+\b/)![0] as DiceExpression
  const bands = (text: string) => [...text.matchAll(/(?:^|[,.]\s*)(\d+)(?:–(\d+))? ([^,.;]+)/gu)]
  const english = bands(en)
  const rows = bands(pt).map((match, index) => row(Number(match[1]), Number(match[2] ?? match[1]), match[3].trim(), english[index][3].trim()))
  return { id: subtableSlugs[item.first], title,
    page: treasures.page, category: 'loot', dice, rows,
    description: ['Determine o item específico dentro do resultado de tesouro.', 'Determine the specific item within the loot result.'],
    instructions: item.first === 33 ? ['O livro não define resultados para 9 e 10.', 'The book provides no entries for 9 or 10.']
      : item.first === 62 ? ['O cabeçalho impresso indica d4, mas há linhas até 6. A rolagem usa o dado impresso.',
        'The printed heading says d4, but the rows extend to 6. The roller uses the printed die.'] : undefined }
}

const lootTables = treasures.rows.filter(({ first }) => subtableSlugs[first]).map(lootSubtable)
const mainTreasure = { ...treasures, rows: treasures.rows.map((item) => {
  const linked = lootTables.find(({ id }) => id === subtableSlugs[item.first])
  const trinket = trinketLoot[item.first]
  return linked ? { ...item, result: [`${linked.title[0]} · ${linked.dice}`, `${linked.title[1]} · ${linked.dice}`] as Translation, links: [linked.id] }
    : trinket ? { ...item, links: [trinket] } : item
}) }

const trinketIds = ['focos-arcanos', 'focos-divinos', 'focos-ocultos', 'focos-primais']
const trinketTables: GmRandomTable[] = trinketSuggestions.map((group, index) => ({
  id: trinketIds[index], title: [`Focos · ${group.name}`, `Trinkets · ${englishTrinketSuggestions[index].name}`],
  page: 92, category: 'loot', dice: 'd20', description: ['Sorteie a aparência do Foco da tradição indicada.', 'Draw the appearance of a trinket from this tradition.'],
  rows: numbered(group.options.map((pt, option) => [pt, englishTrinketSuggestions[index].options[option]])),
}))

const potionForms: Translation[] = [
  ['Sapo', 'Toad'], ['Ovelha', 'Sheep'], ['Galinha', 'Chicken'], ['Raposa', 'Fox'], ['Javali', 'Boar'], ['Falcão', 'Hawk'],
  ['Cabra', 'Goat'], ['Rato', 'Rat'], ['Texugo', 'Badger'], ['Polvo', 'Octopus'], ['Coelho', 'Rabbit'], ['Coruja', 'Owl'],
  ['Camelo', 'Camel'], ['Cavalo', 'Horse'], ['Lhama', 'Llama'], ['Gato', 'Cat'], ['Crocodilo', 'Crocodile'], ['Vaca', 'Cow'],
  ['Alce', 'Moose'], ['Uapiti', 'Elk'], ['Aranha Gigante', 'Giant Spider'], ['Víbora', 'Viper'], ['Lobo', 'Wolf'], ['Macaco', 'Ape'],
  ['Golfinho', 'Dolphin'], ['Pombo', 'Pigeon'], ['Tigre', 'Tiger'], ['Leão', 'Lion'], ['Touro', 'Bull'], ['Tubarão', 'Shark'],
  ['Águia', 'Eagle'], ['Urso', 'Bear'], ['Elefante', 'Elephant'], ['Caranguejo', 'Crab'], ['Enguia Elétrica', 'Electric Eel'], ['Tiranossauro', 'Tyrannosaurus'],
]

function characterBands(entries: typeof ancestries | typeof classes, lookup: (value: number) => string | undefined) {
  const rows: GmRandomRow[] = []
  let prior: string | undefined
  for (const result of diceDomain('d66')) {
    const id = lookup(result)
    if (id === prior) { rows[rows.length - 1].last = result; continue }
    const entry = entries.find((candidate) => candidate.id === id)!
    rows.push(row(result, result, entry.name, entry.original))
    prior = id
  }
  return rows
}

const gearById = new Map(equipment.map((item) => [item.id, item]))
const moneyText = (balance: number, silver: string, gold: string) =>
  `${balance >= 100 ? `${Math.floor(balance / 100)} ${gold}` : ''}${balance >= 100 && balance % 100 ? ' ' : ''}${balance % 100 ? `${balance % 100} ${silver}` : ''}`.trim()

const deck: Translation[] = [
  ['Equilíbrio (Justiça) · aumente em 1 o bônus de três Relíquias à escolha.', 'Balance (Justice) · increase the bonus of three chosen Relics by 1.'],
  ['Cometa (O Mundo) · derrote sozinho o próximo Inimigo para subir um nível.', 'Comet (The World) · defeat the next Enemy alone to gain a level.'],
  ['Cárcere (A Imperatriz) · o inventário cai, a conjuração é esquecida e o ser vai para uma prisão. O baralho desaparece.', 'Donjon (The Empress) · drop all inventory, forget spellcasting and teleport to a prison. The deck vanishes.'],
  ['Destino (Os Enamorados) · evite uma situação futura ou seu resultado.', 'Fates (The Lovers) · avoid a future situation or its outcome.'],
  ['Chamas (O Diabo) · um Infernal poderoso vira seu inimigo e procura arruiná-lo.', 'Flames (The Devil) · a powerful Hellspawn becomes an enemy intent on ruining you.'],
  ['Tolo (O Louco) · perca um nível e tire outra carta. O Tolo sai do baralho para sempre.', 'Fool (The Fool) · lose a level and draw again. The Fool is permanently removed.'],
  ['Gema (Roda da Fortuna) · aparecem d66 gemas de 100 ouros e d66 joias de 200 ouros.', 'Gem (Wheel of Fortune) · d66 gems worth 100 gold and d66 jewels worth 200 gold appear.'],
  ['Idiota (Temperança) · perca d6 de Razão. Ao chegar a zero, morra. Pode tirar outra carta.', 'Idiot (Temperance) · lose d6 Reason and die at zero. You may draw again.'],
  ['Bufão (O Hierofante) · ganhe um nível ou tire duas cartas. O Bufão sai para sempre.', 'Jester (The Hierophant) · gain a level or draw twice. The Jester is permanently removed.'],
  ['Chave (A Sacerdotisa) · uma Relíquia Lendária à escolha, exceto o baralho, aparece em sua mão.', 'Key (The High Priestess) · a chosen Fabled Relic other than the deck appears in your hand.'],
  ['Cavaleiro (Força) · um campeão aliado passa a servi-lo como companheiro.', 'Knight (Strength) · an allied champion serves as your companion.'],
  ['Medusa (O Mago) · maldição com −2 em todas as resistências.', 'Medusa (The Magician) · a curse imposes −2 on every Save.'],
  ['Lua (A Lua) · três desejos, a fazer em até 10 minutos.', 'Moon (The Moon) · three wishes to make within 10 minutes.'],
  ['Ladino (O Enforcado) · um amigo passa a odiá-lo, o que se revela na pior ocasião.', 'Rogue (The Hanged Man) · a friend comes to hate you, revealed at the worst time.'],
  ['Ruína (A Torre) · perca terras, bens e riqueza.', 'Ruin (The Tower) · lose your land, possessions and wealth.'],
  ['Crânio (Morte) · surge um Ceifador para atacá-lo. Outro ataca cada ser que tentar ajudar.', 'Skull (Death) · a Grim Reaper attacks you. Another attacks anyone else who tries to help.'],
  ['Estrela (A Estrela) · aumente em 1 um atributo à escolha.', 'Star (The Star) · raise a chosen Stat by 1.'],
  ['Sol (O Sol) · ganhe um nível e escolha uma Relíquia que não seja Lendária.', 'Sun (The Sun) · gain a level and choose a Relic that is not Fabled.'],
  ['Garras (Julgamento) · suas Relíquias desaparecem para sempre.', 'Talons (Judgement) · your Relics permanently vanish.'],
  ['Trono (O Imperador) · Carisma sobe para 7 e você ganha uma fortaleza.', 'Throne (The Emperor) · your Presence rises to 7 and you acquire a keep.'],
  ['Vizir (O Eremita) · faça uma pergunta agora ou no futuro e receba do mestre a resposta mais verdadeira e completa possível.', 'Vizier (The Hermit) · ask once, now or later, for the GM’s truest and most thorough answer.'],
  ['Vazio (O Carro) · a alma fica presa em um local escolhido pelo mestre. Uma aventura pode resgatá-la. O baralho desaparece.', 'Void (The Chariot) · your soul is imprisoned in a place chosen by the GM. A quest can save it. The deck vanishes.'],
]
const dungeonheartSpawn: [string, string, string][] = [
  ['spider-giant', 'Aranha Gigante', 'Giant Spider'], ['basilisk', 'Basilisco', 'Basilisk'],
  ['owl-bear', 'Urso-Coruja', 'Owl Bear'], ['rust-monster', 'Monstro da Ferrugem', 'Rust Monster'],
  ['warp-beast', 'Fera Distorcida', 'Warp Beast'], ['gelatinous-cube', 'Cubo Gelatinoso', 'Gelatinous Cube'],
]

const sharedReflection = (id: string, title: Translation, page: number): GmRandomTable => ({ id, title, page, dice: 'd6', category: 'encounters',
  description: ['Consulte quando a criatura for alvo de um Feitiço.', 'Resolve when a Spell targets this creature.'], rows: [
    row(1, 1, 'Reflita o Feitiço contra sua origem.', 'Reflect the Spell at its source.'),
    row(2, 3, 'Dissipe o Feitiço.', 'Dispel the Spell.'), row(4, 6, 'O Feitiço funciona normalmente.', 'The Spell functions normally.'),
  ] })

export const gmRandomTables: GmRandomTable[] = [
  useTable('distancia-npc', 'encounters', ['Posicione um NPC no início de um encontro.', 'Set an NPC’s starting distance.']),
  useTable('reacao', 'encounters', ['Consulte a disposição do NPC ao encontrar o grupo ou ao negociar.', 'Check an NPC’s disposition at an encounter or in negotiation.'], {
    mode: 'presence', instructions: ['Ao negociar, some o Carisma apenas após um teste bem-sucedido de Influência. Informe o total já modificado.',
      'When negotiating, add Presence after a successful Influence Check. Enter the already modified total.'],
  }),
  useTable('complicacoes', 'travel', ['Consulte o que acontece em cada Jornada de viagem.', 'Check what happens during a travel Shift.']),
  useTable('ganchos', 'adventure', ['Escolha o que atrai os heróis e o que está em jogo.', 'Determine what draws the heroes into a quest and what is at stake.']),
  useTable('tipos-monstro', 'adventure', ['Selecione um tipo para o monstro da aventura.', 'Choose a monster type for the quest.']),
  useTable('locais', 'crawl', ['Defina o lugar que o grupo vai explorar.', 'Choose the location the party will explore.']),
  useTable('peculiaridades', 'crawl', ['Acrescente uma característica incomum ao local.', 'Add an unusual characteristic to a location.']),
  mainTreasure,
  ...lootTables,
  ...trinketTables,
  useTable('formas-liga', 'crawl', ['Determine o formato da próxima sala da Liga Ruinosa.', 'Determine the next room’s shape in the Ruinous League.']),
  useTable('portas-liga', 'crawl', ['Determine quantas portas a sala tem e se alguma está trancada.', 'Determine the room’s doors and locks.']),
  useTable('encontros-liga', 'encounters', ['Consulte as criaturas nas ruínas.', 'Look up which creatures appear in the ruins.'], { mode: 'pool', instructions: [
    'Para a verificação de encontro, role um d6 mais um por relógio cheio. Qualquer 1 indica um encontro. O quadro de encontros usa o total indicado por xd6. Informe a quantidade de dados ou o total físico.',
    'To check for an encounter, roll one d6 plus one per full clock. Any 1 indicates an encounter. The encounter chart uses the xd6 total. Choose the dice count or enter the physical total.',
  ] }),
  { ...useTable('eventos-liga', 'crawl', ['Consulte o evento de uma sala quando a verificação não indicar encontro.', 'Look up a room event when there is no encounter.']), rows: canonical.get('eventos-liga')!.rows.map((entry) => ({
    ...entry, links: ({ 2: ['armadilhas-liga'], 5: ['encontros-liga'], 8: ['mercadorias-liga'], 11: ['recipientes-liga'], 12: ['mercadorias-liga'] } as Record<number, string[]>)[entry.first],
  })) },
  useTable('armadilhas-liga', 'crawl', ['Identifique a armadilha e o teste que ela exige.', 'Identify the trap and its required Check or Save.']),
  { ...useTable('mercadorias-liga', 'loot', ['Consulte o estoque do mercador das ruínas.', 'Look up the ruins merchant’s offerings.']), rows: canonical.get('mercadorias-liga')!.rows.map((entry) => ({
    ...entry, links: entry.first >= 6 ? ['tesouro'] : undefined,
  })) },
  { ...useTable('recipientes-liga', 'loot', ['Descubra o que há dentro de um recipiente.', 'Discover what is inside a container.']), rows: canonical.get('recipientes-liga')!.rows.map((entry) => ({
    ...entry, links: entry.first === 3 ? ['armadilhas-liga'] : entry.first === 5 ? ['tesouro'] : undefined,
  })) },
  { id: 'ancestralidade-aleatoria', title: ['Ancestralidade Aleatória', 'Random Ancestry'], page: 20, dice: 'd66', category: 'characters',
    description: ['Sorteie uma ancestralidade na criação de um herói ou NPC.', 'Draw an ancestry for a hero or NPC.'], rows: characterBands(ancestries, rolledAncestry) },
  { id: 'classe-aleatoria', title: ['Classe Aleatória', 'Random Class'], page: 20, dice: 'd66', category: 'characters',
    description: ['Sorteie uma classe na criação de um herói ou NPC.', 'Draw a class for a hero or NPC.'], rows: characterBands(classes, rolledClass) },
  { id: 'atributos-aleatorios', title: ['Conjuntos de Atributos', 'Stat Arrays'], page: 20, dice: 'd8', category: 'characters',
    description: ['Sorteie um conjunto de seis valores de atributo.', 'Draw a set of six Stat scores.'],
    instructions: ['Distribua os valores em qualquer ordem.', 'Assign the scores in any order.'], rows: numbered(arrays.map((entry) => [entry.join(', '), entry.join(', ')])) },
  { id: 'pacotes-iniciais', title: ['Pacotes Iniciais', 'Starting Packs'], page: 75, dice: 'd66', category: 'characters',
    description: ['Sorteie um conjunto de equipamento inicial e a riqueza restante.', 'Draw a starting equipment pack and remaining wealth.'],
    rows: startingPacks.map((pack) => {
      const items = (english: boolean) => pack.items.map(({ id, quantity }) => {
        const item = gearById.get(id)
        return `${quantity === 1 ? '' : `${quantity}× `}${english ? item?.original ?? id : item?.name ?? id}`
      }).join(', ')
      return row(Number(pack.roll), Number(pack.roll), `${pack.name} · ${items(false)} · ${moneyText(pack.balance, 'pratas', 'ouros')}`,
        `${pack.original} · ${items(true)} · ${moneyText(pack.balance, 'silver', 'gold')}`)
    }) },
  { id: 'pocao-metamorfose', title: ['Poção de Metamorfose', 'Potion of Polymorph'], page: 88, dice: 'd66', category: 'magic',
    description: ['Determine a forma da Poção de Metamorfose quando o consumidor não souber o que bebeu ou não escolher.',
      'Determine the potion form when the consumer is unaware of the potion or does not choose a form.'],
    rows: diceDomain('d66').map((result, index) => row(result, result, ...potionForms[index])) },
  { id: 'orbe-energias', title: ['Orbe das Muitas Energias', 'Orb of Many Energies'], page: 106, dice: 'd8', category: 'magic',
    description: ['Determine a cor inicial do orbe ou a cor posterior à conjuração.', 'Determine the orb’s starting color or its color after casting.'], rows: numbered([
      [`Vermelho · ${spellTitles.burn}`, 'Red · Burn'], [`Laranja · ${spellTitles.amplify}`, 'Orange · Amplify'], [`Amarelo · ${spellTitles.zap}`, 'Yellow · Zap'],
      [`Verde · ${spellTitles.sprout}`, 'Green · Sprout'], [`Azul · ${spellTitles.freeze}`, 'Blue · Freeze'], [`Índigo · ${spellTitles.ward}`, 'Indigo · Ward'],
      [`Violeta · ${spellTitles.color}`, 'Violet · Color'], ['Duas cores. Role duas vezes e repita qualquer 8. Gastar uma Ação para conjurar uma cor permite também conjurar a outra.',
        'Two colors. Roll twice, rerolling 8s. Casting one color allows the other spell in the same Action.'],
    ]) },
  { id: 'baralho-muitas-coisas', title: ['Baralho das Muitas Coisas', 'Deck of Many Things'], page: 104, pages: [104, 105], dice: 'd22', mode: 'cards', category: 'magic',
    description: ['Consulte os efeitos das 22 cartas da Relíquia.', 'Look up each of the Relic’s 22 cards.'],
    instructions: ['O sorteio digital tira uma carta dentre as disponíveis. Desmarque as cartas que estão fora do baralho, inclusive durante a compra de até quatro cartas. Devolva as que voltam conforme o texto da Relíquia.',
      'A digital draw selects one available card. Uncheck cards outside the deck, including during a draw of up to four cards. Return cards according to the Relic text.'],
    rows: numbered(deck).map((entry) => entry.first === 16 ? { ...entry, profileId: 'grim-reaper' } : entry) },
  { id: 'dungeonheart-invocacao', title: ['Prole do Coração da Masmorra', 'Dungeonheart Spawn'], page: 118, dice: 'd6', mode: 'highest', category: 'encounters',
    description: ['Identifique a criatura gerada pelo Coração da Masmorra.', 'Identify the creature spawned by the Dungeonheart.'],
    instructions: ['No começo do turno, a prole surge com 2–4 em d4. Para escolher a criatura, role d6. Com metade dos PV ou menos, use o maior de dois d6.',
      'At turn start, the creature spawns on 2–4 on a d4. Determine the creature on a d6. At half HP or below, take the higher of two d6.'],
    rows: dungeonheartSpawn.map(([profileId, pt, en], index) => ({ ...row(index + 1, index + 1, pt, en), profileId })) },
  sharedReflection('concha-refletora', ['Concha Refletora', 'Reflective Shell'], 141),
  sharedReflection('carapaca-refletora', ['Carapaça Refletora', 'Reflective Carapace'], 151),
  { id: 'anjo-dominador', title: ['Dominador do Anjo', 'Angel Dominator'], page: 158, dice: 'd6', category: 'encounters',
    description: ['Consulte cada uma das duas ações do Gambito do Anjo.', 'Determine each of the Angel’s two Gambit actions.'],
    instructions: ['Role separadamente para cada ação.', 'Roll separately for each action.'], rows: numbered([
      ['Espada Flamejante +3 · ataque corpo a corpo, 17 (4d6+3) e Em Chamas (Cd6).', 'Flaming Sword +3 · melee, 17 (4d6+3) and Burning (Cd6).'],
      ['Corte Flamejante · Cone Próximo, 13 (3d6+3) com metade do dano em sucesso, e Em Chamas (Cd6).', 'Burning Slash · Near Cone, 13 (3d6+3) with half damage on a pass, and Burning (Cd6).'],
      ['Banir · Remoto contra Vontade. O alvo volta a seu plano ou termina uma possessão sobre ele.', 'Banish · Remote, Will. Return the target to its realm or end another Being’s possession of it.'],
      ['Comando · Conjuração em Aura Distante. O alvo sofre 4 (d6+1) ou obedece.', 'Command · Far Aura Cast. Take 4 (d6+1) or obey.'],
      ['Curar · Conjuração por Toque. Um mortal recupera todos os PV e deixa de estar Cego, Paralisado ou Enjoado.', 'Heal · Touch Cast. A mortal regains full HP and ends Blinded, Paralyzed or Sickened.'],
      ['Radiância · Conjuração em Aura Distante. A área fica sob luz do sol e acompanha o Anjo.', 'Radiance · Far Aura Cast. Sunlight in the area moves with the Angel.'],
    ]) },
  { id: 'ogler-raios', title: ['Raios Oculares do Ogler', 'Ogler Eyebeams'], page: 162, dice: 'd8', category: 'encounters',
    description: ['Determine o efeito de cada Raio Ocular Remoto do Ogler.', 'Determine each Remote Eyebeam effect.'],
    instructions: ['O Gambito usa 3 (d6) raios e uma mordida. Role d8 separadamente para cada raio.', 'The Gambit uses 3 (d6) eyebeams and one bite. Roll d8 separately for each beam.'], rows: numbered([
      ['Encantar · Vontade ou Enfeitiçado (Cd4 ou até sofrer dano).', 'Charm · Will or Charmed (Cd4 or until damaged).'],
      ['Sono · Vontade ou Inconsciente (Cd6 ou até ser acordado).', 'Sleep · Will or Unconscious (Cd6 or until awakened).'],
      ['Cinésia · Fortitude ou Contido por 1 Rodada.', 'Kinesis · Endure or Restrained for 1 Round.'],
      ['Petrificar · Vontade ou vira uma estátua de pedra.', 'Petrify · Will or transformed into a stone statue.'],
      ['Morte · apenas Próximo. Fortitude ou 14 (4d6).', 'Death · Near only. Endure or 14 (4d6).'],
      ['Medo · Vontade ou Amedrontado (Cd4).', 'Fear · Will or Frightened (Cd4).'],
      ['Lentidão · Vontade ou Velocidade de 4 m (Cd4).', 'Slow · Will or 10-foot Speed (Cd4).'],
      ['Paralisia · Fortitude ou Paralisado (Cd4).', 'Paralysis · Endure or Paralyzed (Cd4).'],
    ]) },
  { id: 'esfinge-distorcao', title: ['Distorção da Realidade', 'Reality Warp'], page: 164, dice: 'd4', category: 'encounters',
    description: ['Consulte a ação da Esfinge Arconte ao usar Distorção da Realidade.', 'Look up the Archon Sphinx’s Reality Warp effect.'], rows: numbered([
      ['Portal · Fortitude ou o alvo é puxado para perto da Esfinge.', 'Gate · Endure or the target is pulled Close to the Sphinx.'],
      ['Enigma · Vontade ou Atordoado (Cd4).', 'Riddle · Will or Dazed (Cd4).'],
      ['Trava Temporal · Fortitude ou Paralisado (Cd4).', 'Time Lock · Endure or Paralyzed (Cd4).'],
      ['Desfazer · Reflexos ou 13 (3d8) de dano.', 'Unmake · Reflex or 13 (3d8) damage.'],
    ]) },
  { id: 'lich-dominador', title: ['Dominador do Lich', 'Lich Dominator'], page: 178, dice: 'd6', category: 'encounters',
    description: ['Consulte cada uma das duas ações do Gambito do Lich.', 'Determine each of the Lich’s two Gambit actions.'],
    instructions: ['Role separadamente para cada ação. A recarga de Desintegrar é Cd4.', 'Roll separately for each action. Disintegrate has a Cd4 recharge.'], rows: numbered([
      ['Drenar Vida · Remoto contra Fortitude, 10 (3d6). O Lich recupera o dano causado.', 'Anti-Life Drain · Remote, Endure, 10 (3d6). The Lich heals the damage dealt.'],
      ['Desintegrar · Remoto contra Fortitude, 21 (6d6) e desintegra quem morrer.', 'Disintegrate · Remote, Endure, 21 (6d6) and disintegrates any target killed by it.'],
      ['Reanimar · um cadáver Distante vira Zumbi sob controle do Lich.', 'Raise · a Far corpse becomes a Zombie under the Lich’s control.'],
      ['Toque da Morte · Remoto contra Fortitude, 5 (d10) e Paralisado (Cd6).', 'Death Touch · Remote, Endure, 5 (d10) and Paralyzed (Cd6).'],
      ['Medo · Aura Distante contra Vontade, Amedrontado (Cd4).', 'Fear · Far Aura, Will, Frightened (Cd4).'],
      ['Ruptura Vital · Aura Próxima contra Fortitude, 10 (3d6, metade em sucesso) e +1 Fadiga.', 'Life Disruption · Near Aura, Endure, 10 (3d6, half on pass) and +1 Fatigue.'],
    ]) },
]

export const gmRandomTableById = new Map(gmRandomTables.map((table) => [table.id, table]))
