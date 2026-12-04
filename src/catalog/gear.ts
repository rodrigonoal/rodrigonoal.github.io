import { glossary } from './glossary'

export type WeaponSkill = 'brawl' | 'finesse' | 'melee' | 'ranged'
export type WeaponProperty = 'cleave' | 'defense' | 'grapple' | 'keen' | 'long' | 'thrown' | 'vicious'
export type AmmoKind = 'arrows' | 'bolts' | 'bullets' | 'shells' | 'sling-stones'

export interface WeaponProfile {
  skills: WeaponSkill[]
  properties: WeaponProperty[]
  range: 'close' | 'near' | 'far'
  grip: '1h' | '2h' | 'versatile'
  damage: number
  die: boolean
  ammo?: AmmoKind
}

export interface GearItem {
  id: string
  name: string
  original: string
  page: number
  category: string
  price: number | null
  slots: number | null
  description?: string
  weapon?: WeaponProfile
  armor?: { rating: number; might: number }
  clothing?: boolean
  backpack?: boolean
  transport?: number
  transportBonus?: number
  travelSpeed?: number
  service?: boolean
  unit?: string
  ammunition?: { kind: AmmoKind; container: boolean }
  metal?: boolean | 'table'
  ruling?: keyof typeof gearRulings
}

export interface Metal {
  id: string
  name: string
  original: string
  page: number
  multiplier: number
  equipSlots?: number
  armor?: number
  damage?: number
  dieSteps?: number
  countdown?: boolean
  description?: string
}

export interface PackItem {
  id: string
  quantity: number
  materialValue?: number
}

export interface StartingPack {
  id: string
  name: string
  original: string
  page: number
  roll: string
  balance: number
  items: PackItem[]
}

export const coinValues = { gold: 10_000, silver: 100, copper: 1 } as const
export const startingWealth = 3 * coinValues.gold
export const inventoryRules = {
  baseSlots: 8,
  zeroSlotGroup: 10,
  equippedWeaponSlots: 3,
  carriedBackpackSlots: 1,
  // Mantido para auditoria da tabela. A mochila vestida ocupa zero na ficha.
  wornBackpackPrintedSlots: 3,
  backpackPrintedCapacity: 2,
} as const

// Os valores das tabelas são inteiros nas respectivas unidades monetárias.
function money(printed: string): number {
  const coins = { g: coinValues.gold, s: coinValues.silver, c: coinValues.copper } as const
  return printed.split(' ').reduce((sum, part) => {
    const unit = part.slice(-1) as keyof typeof coins
    return sum + Number(part.slice(0, -1)) * coins[unit]
  }, 0)
}

export const gearRulings = {
  bucket: {
    name: 'Preço do balde',
    pages: [78, 79, 81],
    description: 'O mesmo balde de 1 espaço custa 5 pratas nas listas de alquimia e ferragens e 5 cobres na lista de recipientes. Confirme qual preço vale na loja da campanha.',
  },
  sack: {
    name: 'Espaços do saco',
    pages: [80, 81],
    description: 'O saco de 1 cobre tem 0 espaços na lista de culinária e 1 na de ferragens. O mestre determina qual linha representa o saco adquirido.',
  },
  candle: {
    name: 'Vela comum',
    pages: [79, 83, 84],
    description: 'A lista de livros e magia dá 50 cobres e 0 espaços para a vela. A tabela alquímica dá 1 cobre para a vela básica e a regra geral alquímica indica 1 espaço. Confirme se são versões distintas ou linhas conflitantes.',
  },
  oil: {
    name: 'Óleo no frasco',
    pages: [78, 84, 85],
    description: 'A lista de alquimia e medicina cobra 1 prata pelo frasco de óleo. A tabela alquímica cobra 10 pratas pelo óleo básico e só ele tem o efeito detalhado de combustível. Confirme se o frasco avulso é do mesmo óleo quando seu efeito importar.',
  },
  garrote: {
    name: 'Perfil do garrote',
    pages: [75, 77, 114],
    description: 'O pacote de Espião contém um garrote. A tabela de armas não informa o perfil do item. O ataque de um inimigo com garrote tem regras de inimigo. Confirme os espaços do item com o mestre e combine seu perfil antes de usá-lo como arma.',
  },
  canOpener: {
    name: 'Espaços do abridor de latas',
    pages: [74, 80],
    description: 'A tabela indica um traço em vez de um número de espaços para o abridor de latas. O mestre determina se ele ocupa espaço e se usa a regra de agrupamento.',
  },
  nobleBullets: {
    name: 'Munição do pacote de Nobre',
    pages: [75, 76],
    description: 'O pacote contém uma pistola e balas, sem indicar quantidade ou recipiente. Confirme com o mestre se a munição vem numa caixa ou em uma quantidade definida de balas avulsas.',
  },
  materials: {
    name: 'Lotes de materiais fracionários',
    pages: [19, 75, 78, 188],
    description: 'A lista de compras registra materiais no valor de 1 ouro por 1 espaço. Há lotes iniciais de 50 pratas e regras para recolher materiais por outros valores. O livro não fornece uma regra geral de conversão de qualquer valor em espaços.',
  },
  metal: {
    name: 'Fabricação em metal',
    pages: [76, 77, 82],
    description: 'O preço por metal vale para armas fabricadas com esse metal. A tabela desta arma não especifica uma construção metálica. Confirme a variante com a mesa antes de comprar.',
  },
  spellbook: {
    name: 'Disponibilidade do livro de feitiços',
    pages: [79, 107],
    description: 'O preço de 30 ouros vem com um asterisco. Os feitiços inscritos têm seu próprio valor. A aquisição e o conteúdo da relíquia dependem do mestre.',
  },
} as const

export const weaponProperties: Record<WeaponProperty, { name: string; description: string }> = {
  cleave: { name: glossary.properties.cleave, description: 'Ao atacar, ignore os efeitos de estar flanqueado. Para cada redução de um tamanho no dado, você pode atingir outro alvo ao alcance.' },
  defense: { name: 'Defesa', description: 'Faça um teste de ataque em lugar de um teste de resistência de Reflexos. Se passar, reduza o dano recebido pelos dados de dano de cada arma equipada com Defesa. Com um crítico, pode somar o atributo à redução de dano.' },
  grapple: { name: 'Agarrar', description: 'Você pode agarrar com o teste de ataque, sem causar dano. O alvo deve estar ao alcance e ter no máximo um tamanho acima do seu. Ele fica Contido até sair do alcance. Você pode mover um alvo menor consigo. Para mover a si e um alvo do seu tamanho ou maior, gaste movimento em dobro. Um herói agarrado pode usar uma Ação para fazer um teste de resistência de Fortitute ou Reflexos. Se passar, escapa e recupera metade da velocidade. Um inimigo agarrado pode usar uma Ação para obrigar o herói a repetir o teste. Se o herói falhar, o inimigo escapa e recupera metade da velocidade.' },
  keen: { name: 'Afiada', description: 'O teste de ataque obtém crítico com um resultado um ponto menor no dado.' },
  long: { name: 'Longa', description: 'Dobre o alcance da arma.' },
  thrown: { name: glossary.properties.thrown, description: 'Você pode arremessar a arma a alcance Próximo, ou a alcance Distante com Desvantagem. Pode sacá-la do inventário como parte do ataque e usar esta propriedade mesmo sem treinamento.' },
  vicious: { name: glossary.properties.vicious, description: 'Um crítico com esta arma causa um dado de dano extra.' },
}

export const equipmentRules = [
  { name: 'Inventário', description: 'Você pode carregar até 8 + Força espaços. De 1 a 10 unidades do mesmo item de 0 espaços ocupam 1 espaço. Um objeto de 1 espaço cabe em uma mão. Um objeto de 2 ou 3 espaços exige as duas mãos para carregar, e o de 3 é pesado. Moedas não ocupam espaços. Um conjunto de roupas vestido ocupa 0 espaços. Armaduras ocupam seus espaços normalmente. Cada ponto de Fadiga ocupa 1 espaço. Se o inventário estiver cheio, você não pode usar a ação Correr. Com Fadiga 3 ou mais, você também não pode Correr. Com Fadiga 5, seus PV atuais e máximos ficam em 0.' },
  { name: 'Itens fora do catálogo', description: 'Com aprovação do mestre, use o preço de um item real em dólares americanos e conte 1 prata por dólar.' },
  { name: 'Armaduras', description: 'Só uma armadura vestida concede seu valor de Armadura. Seu valor de Armadura reduz o dano recebido, exceto dano de condições. Se sua Força estiver abaixo do requisito, você fica Contido. Sua velocidade fica em 0, seus ataques e testes de resistência contra ataques têm Desvantagem, e ataques contra você e testes de resistência contra seus ataques têm Vantagem. Vestir ou retirar uma armadura leva 1 Cena de 10 minutos. Some os espaços da armadura vestida à dificuldade de Reflexos.' },
  { name: 'Armas e empunhadura', description: 'Empunhe até 3 espaços de armas equipadas. Troque as armas equipadas com uma Ação ou abrindo mão do seu Movimento. Armas de uma mão exigem uma mão e armas de duas mãos exigem duas. Armas versáteis usam uma mão, mas o dado de dano sobe um tamanho se você as empunhar com duas. Ao Atacar com duas armas equipadas, você pode fazer um ataque com a segunda até o fim do turno.' },
  { name: 'Ataques e críticos', description: 'Ataque com uma perícia permitida pela arma. Se passar no teste, cause seu dano. Um teste de Pontaria sofre Desvantagem em alcance Imediato. Sem treinamento em uma das perícias permitidas, você não usa as propriedades da arma, salvo Arremessável. Em um 20 natural há crítico, exceto quando uma propriedade alterar esse limiar. Escolha um único benefício de crítico por rolagem. No ataque, você pode somar o atributo ao dano ou escolher ganhar 1 Sorte. Um aumento de dado acima de d12 dá +1. Um dado reduzido abaixo de d4 vale 1 e não explode.' },
  { name: 'Munição', description: 'Se tiver um recipiente de munição mundana apropriado, você tem a munição e não precisa contar cada unidade. Unidades podem ser adquiridas separadamente.' },
  { name: 'Armas improvisadas', description: 'Use o perfil de uma arma convencional comparável. Você pode usar Ofício para o teste de ataque. A arma improvisada quebra em uma rolagem de dano de 1.' },
  { name: 'Montarias', description: 'Monte um ser disposto que seja pelo menos um tamanho maior, usando uma Ação ou abrindo mão do Movimento. Uma montaria inteligente age por si. Uma montaria controlada obedece a quem a cavalga, cuja velocidade é substituída pela dela. A montaria usa a perícia aplicável de quem a cavalga para os testes.' },
]

export const metals: Metal[] = [
  { id: 'adamant', name: 'Adamante', original: 'Adamant', page: 82, multiplier: 50, equipSlots: 1, armor: 1, damage: 1, description: 'Ocupa 1 espaço a mais para equipar. Uma armadura recebe +1 em Armadura. Uma arma recebe +1 no dano.' },
  { id: 'bronze', name: 'Bronze', original: 'Bronze', page: 82, multiplier: 1 },
  { id: 'cold-iron', name: 'Ferro frio', original: 'Cold Iron', page: 82, multiplier: 20, description: 'Féricos têm Fraqueza ao dano deste metal. Uma Fraqueza ignora Armadura e Imunidade e causa um dado de dano a mais.' },
  { id: 'gold', name: 'Ouro', original: 'Gold', page: 82, multiplier: 100, countdown: true, description: 'O dado de dano de uma arma é um dado de contagem regressiva. Uma armadura perde 1 ponto de Armadura depois de sofrer dano e quebra ao chegar a 0.' },
  { id: 'iron', name: 'Ferro', original: 'Iron', page: 82, multiplier: 1 },
  { id: 'silver', name: 'Prata', original: 'Silver', page: 82, multiplier: 10, description: 'Infernais, Licantropos e Mortos-vivos têm Fraqueza ao dano deste metal. Uma Fraqueza ignora Armadura e Imunidade e causa um dado de dano a mais.' },
  { id: 'mythral', name: 'Mitral', original: 'Mythral', page: 82, multiplier: 50, equipSlots: -1, dieSteps: -1, description: 'Ocupa 1 espaço a menos para equipar. Reduza em um tamanho o dado de dano da arma.' },
  { id: 'orichalcum', name: 'Oricalco', original: 'Orichalcum', page: 82, multiplier: 50, equipSlots: 1, dieSteps: 1, description: 'Ocupa 1 espaço a mais para equipar. Aumente em um tamanho o dado de dano da arma.' },
  { id: 'steel', name: 'Aço', original: 'Steel', page: 82, multiplier: 1 },
]

const skillCodes = { B: 'brawl', F: 'finesse', M: 'melee', R: 'ranged' } as const
const propertyCodes = { C: 'cleave', D: 'defense', G: 'grapple', K: 'keen', L: 'long', T: 'thrown', V: 'vicious' } as const

type WeaponRow = [
  id: string, name: string, original: string, skills: string, properties: string,
  range: WeaponProfile['range'], grip: WeaponProfile['grip'], value: string, slots: number,
  damage: string, ammo?: AmmoKind, metal?: GearItem['metal'], description?: string,
]

const weaponRows: WeaponRow[] = [
  ['arbalest', 'Arbalesta', 'Arbalest', 'R', 'V', 'far', '2h', '1g 60s', 2, 'd8', 'bolts'],
  ['battleaxe', 'Machado de batalha', 'Battleaxe', 'M', 'C', 'close', 'versatile', '70s', 2, 'd8'],
  ['glass-bottle', 'Garrafa de vidro', 'Bottle, glass', 'FM', 'T', 'close', '1h', '2s', 1, '1', undefined, false, 'Comporta 1½ pintas.'],
  ['caestus', 'Cesto de combate ou manopla', 'Caestus/Gauntlet', 'B', 'G', 'close', '1h', '20s', 1, 'd4'],
  ['club', 'Clava', 'Club', 'M', '', 'close', '1h', '2s', 1, 'd4', undefined, 'table'],
  ['crossbow', 'Besta', 'Crossbow', 'R', '', 'far', '2h', '80s', 2, 'd6', 'bolts'],
  ['light-crossbow', 'Besta leve', 'Crossbow, light', 'R', '', 'far', '1h', '40s', 1, 'd4', 'bolts'],
  ['dagger', 'Adaga', 'Dagger', 'FM', 'KT', 'close', '1h', '10s', 1, 'd4'],
  ['flail', 'Mangual', 'Flail', 'M', 'V', 'close', 'versatile', '40s', 1, 'd6'],
  ['greataxe', 'Machado grande', 'Greataxe', 'M', 'CV', 'close', '2h', '1g 40s', 2, 'd10'],
  ['greatclub', 'Clava grande', 'Greatclub', 'M', '', 'close', '2h', '30s', 2, 'd8', undefined, 'table'],
  ['greatsword', 'Espada grande', 'Greatsword', 'M', 'CK', 'close', '2h', '80s', 2, 'd10'],
  ['handaxe', 'Machadinha', 'Handaxe', 'M', 'T', 'close', '1h', '40s', 1, 'd4'],
  ['handgun', 'Pistola', 'Handgun', 'R', 'K', 'far', '1h', '40s', 1, 'd4', 'bullets'],
  ['javelin', 'Azagaia', 'Javelin', 'M', 'T', 'close', '1h', '10s', 1, 'd4'],
  ['katar', 'Adaga de punho', 'Katar', 'BF', 'K', 'close', '1h', '20s', 1, 'd4'],
  ['lance', 'Lança de montaria', 'Lance', 'M', 'LV', 'close', '2h', '1g 80s', 2, 'd10'],
  ['light-hammer', 'Martelo leve', 'Light hammer', 'M', 'TV', 'close', '1h', '10s', 1, 'd4'],
  ['longbow', 'Arco longo', 'Longbow', 'R', 'K', 'far', '2h', '80s', 2, 'd8', 'arrows', 'table'],
  ['longsword', 'Espada longa', 'Longsword', 'M', 'K', 'close', 'versatile', '40s', 2, 'd8'],
  ['lucerne', 'Martelo de Lucerna', 'Lucerne', 'M', 'LV', 'close', '2h', '90s', 2, 'd8'],
  ['mace', 'Maça', 'Mace', 'M', '', 'close', '1h', '20s', 1, 'd6'],
  ['maul', 'Malho', 'Maul', 'M', 'V', 'close', '2h', '1g 50s', 2, 'd10'],
  ['morningstar', 'Maça espinhosa', 'Morningstar', 'M', 'V', 'close', 'versatile', '80s', 2, 'd8'],
  ['pike', 'Pique', 'Pike', 'M', 'KL', 'close', '2h', '1g 80s', 2, 'd10'],
  ['poleblade', 'Lâmina de haste', 'Poleblade', 'M', 'CL', 'close', '2h', '90s', 2, 'd8'],
  ['rapier', 'Rapieira', 'Rapier', 'FM', 'KV', 'close', '1h', '50s', 1, 'd4'],
  ['rifle', 'Rifle', 'Rifle', 'R', 'K', 'far', '2h', '2g 20s', 2, 'd8', 'bullets'],
  ['shield', 'Escudo', 'Shield', 'FM', 'D', 'close', '1h', '75s', 1, 'd4'],
  ['greatshield', 'Escudo grande', 'Shield, great', 'M', 'CD', 'close', 'versatile', '1g 50s', 2, 'd6'],
  ['spiked-shield', 'Escudo com espinhos', 'Shield, spiked', 'M', 'DV', 'close', 'versatile', '1g', 2, 'd4'],
  ['shortbow', 'Arco curto', 'Shortbow', 'FR', 'K', 'far', '2h', '40s', 2, 'd6', 'arrows', 'table'],
  ['shortsword', 'Espada curta', 'Shortsword', 'FM', 'K', 'close', '1h', '20s', 1, 'd6'],
  ['shotgun', 'Espingarda', 'Shotgun', 'R', 'V', 'near', 'versatile', '1g 60s', 2, 'd6', 'shells'],
  ['sawn-off-shotgun', 'Espingarda de cano serrado', 'Shotgun, sawn-off', 'R', 'V', 'near', '1h', '1g 60s', 1, 'd6', 'shells'],
  ['sling', 'Funda', 'Sling', 'R', '', 'far', '1h', '5s', 1, 'd4', 'sling-stones', 'table'],
  ['spear', 'Lança', 'Spear', 'M', 'T', 'close', 'versatile', '20s', 1, 'd6'],
  ['staff', 'Bordão', 'Staff', 'FM', 'C', 'close', 'versatile', '10s', 1, 'd4', undefined, 'table'],
  ['warhammer', 'Martelo de guerra', 'Warhammer', 'M', 'V', 'close', 'versatile', '80s', 2, 'd8'],
  ['chain-whip', 'Chicote de corrente', 'Whip, chain', 'M', 'GLV', 'close', '1h', '40s', 2, 'd6'],
  ['leather-whip', 'Chicote de couro', 'Whip, leather', 'FM', 'GL', 'close', '1h', '10s', 1, '1', undefined, false],
]

const weapons: GearItem[] = weaponRows.map(([id, name, original, skills, props, range, grip, value, slots, damage, ammo, metal = true, description]) => ({
  id, name, original, category: 'Armas', page: 77, price: money(value), slots, metal, description,
  weapon: {
    skills: Array.from(skills, code => skillCodes[code as keyof typeof skillCodes]),
    properties: Array.from(props, code => propertyCodes[code as keyof typeof propertyCodes]),
    range, grip, damage: Number(damage.replace('d', '')), die: damage.startsWith('d'), ammo,
  },
}))

export const unarmed: WeaponProfile = { skills: ['brawl', 'finesse'], properties: ['grapple'], range: 'close', grip: '1h', damage: 1, die: false }

const armor: GearItem[] = [
  { id: 'light-armor', name: 'Armadura leve', original: 'Light armor', page: 76, category: 'Armaduras', price: money('50s'), slots: 1, metal: true, armor: { rating: 1, might: 2 } },
  { id: 'medium-armor', name: 'Armadura média', original: 'Medium armor', page: 76, category: 'Armaduras', price: money('1g'), slots: 2, metal: true, armor: { rating: 2, might: 4 } },
  { id: 'heavy-armor', name: 'Armadura pesada', original: 'Heavy armor', page: 76, category: 'Armaduras', price: money('2g'), slots: 3, metal: true, armor: { rating: 3, might: 6 } },
]

const ammoRows: [AmmoKind, string, string, string, string, string, string][] = [
  ['arrows', 'arrow', 'Flecha', 'Arrow', 'quiver', 'Aljava de flechas', 'Quiver'],
  ['bolts', 'bolt', 'Virote', 'Bolt', 'bolt-case', 'Estojo de virotes', 'Bolt case'],
  ['bullets', 'bullet', 'Bala', 'Bullet', 'bullet-box', 'Caixa de balas', 'Box of bullets'],
  ['shells', 'shell', 'Cartucho de espingarda', 'Shell', 'shell-box', 'Caixa de cartuchos', 'Box of shells'],
  ['sling-stones', 'sling-stone', 'Projétil de funda', 'Sling stone', 'sling-pouch', 'Bolsa de projéteis de funda', 'Sling ammunition container'],
]

const ammo: GearItem[] = ammoRows.flatMap(([kind, id, name, original, containerId, containerName, containerOriginal]) => [
  { id, name, original, page: 76, category: 'Munição', price: money('5c'), slots: 0, ammunition: { kind, container: false }, unit: 'unidade' },
  { id: containerId, name: containerName, original: containerOriginal, page: 76, category: 'Munição', price: money('10s'), slots: 1, ammunition: { kind, container: true }, description: 'Recipiente com munição mundana. Enquanto o tiver, você não precisa contar suas unidades.' },
])

interface GearOptions {
  description?: string
  clothing?: boolean
  backpack?: boolean
  transport?: number
  transportBonus?: number
  travelSpeed?: number
  service?: boolean
  unit?: string
  ruling?: keyof typeof gearRulings
}

type GearRow = [id: string, name: string, original: string, value: string | null, slots: number | null, options?: GearOptions]

function shop(page: number, category: string, rows: GearRow[]): GearItem[] {
  return rows.map(([id, name, original, value, slots, options]) => ({
    id, name, original, category, page, price: value === null ? null : money(value), slots, ...options,
  }))
}

const supplies: GearItem[] = [
  ...shop(78, 'Alquimia e medicina', [
    ['alchemy-tools', 'Ferramentas de alquimia', 'Alchemy Tools', '50s', 2, { description: 'Ferramentas adequadas para fabricar itens alquímicos. Fabricar também exige materiais no valor de pelo menos metade do valor do item.' }],
    ['alembic', 'Alambique', 'Alembic', '1g 20s', 1],
    ['bucket', 'Balde', 'Bucket', '5s', 1, { description: 'Comporta 1 galão.', ruling: 'bucket' }],
    ['cauldron', 'Caldeirão', 'Cauldron', '2g', 2, { description: 'Comporta 30 galões.' }],
    ['crucible', 'Cadinho', 'Cruicible', '10s', 1],
    ['flask', 'Frasco', 'Flask', '2c', 1, { description: 'Comporta 1 pinta.' }],
    ['graduate', 'Proveta', 'Graduate', '5s', 1, { description: 'Comporta ¼ de pinta.' }],
    ['herbalism-tools', 'Ferramentas de herbalismo', 'Herbalism Tools', '50s', 2],
    ['med-kit', 'Kit médico', 'Med Kit', '50s', 1],
    ['clay-jar', 'Pote de argila', 'Jar, clay', '1s', 1, { description: 'Comporta 1 pinta.' }],
    ['glass-jar', 'Pote de vidro', 'Jar, glass', '3s', 1, { description: 'Comporta 1 pinta.' }],
    ['metal-jar', 'Pote de metal', 'Jar, metal', '10s', 1, { description: 'Comporta 1 pinta.' }],
    ['clay-jug', 'Jarro de argila', 'Jug, clay', '2c', 1, { description: 'Comporta 1 galão.' }],
    ['percolator', 'Percolador', 'Percolator', '10s', 1, { description: 'Comporta 1 pinta.' }],
    ['materials', 'Materiais de fabricação', 'Materials', '1g', 1, { unit: 'lote de 1 ouro', description: 'Use materiais no valor de pelo menos metade do valor total dos itens fabricados, com ferramentas ou ambiente adequados.' }],
    ['mortar-and-pestle', 'Almofariz e pilão', 'Mortar and pestle', '10s', 1],
    ['oil-flask', 'Frasco de óleo', 'Oil, flask', '1s', 1, { ruling: 'oil' }],
    ['clay-pot', 'Panela de barro', 'Pot, clay', '1s', 1, { description: 'Comporta 1 galão.' }],
    ['iron-pot', 'Panela de ferro', 'Pot, iron', '5s', 1, { description: 'Comporta 1 galão.' }],
    ['tongs', 'Tenaz', 'Tongs', '3s', 1],
    ['clay-vial', 'Ampola de argila', 'Vial, clay', '1s', 1, { description: 'Comporta 4 onças.' }],
    ['glass-vial', 'Ampola de vidro', 'Vial, glass', '3s', 1, { description: 'Comporta 4 onças.' }],
    ['metal-vial', 'Ampola de metal', 'Vial, metal', '10s', 1, { description: 'Comporta 4 onças.' }],
    ['gold-inlaid-vial', 'Ampola com incrustações de ouro', 'Vial, gold-inlaid', '1g', 1, { description: 'Comporta 4 onças.' }],
  ]),
  ...shop(78, 'Astronomia e navegação', [
    ['astrolabe', 'Astrolábio', 'Astrolabe', '20s', 1],
    ['map-case', 'Estojo de mapas ou pergaminhos', 'Case, map/scroll', '10s', 1],
    ['compass', 'Bússola', 'Compass', '20s', 1],
    ['orrery', 'Planetário mecânico', 'Orrery', '3g', 2],
    ['periscope', 'Periscópio', 'Periscope', '2g', 1],
    ['spyglass', 'Luneta', 'Spyglass', '1g', 1],
    ['sundial', 'Relógio de sol', 'Sundial', '2g 50s', 1],
    ['telescope', 'Telescópio', 'Telescope', '2g', 2],
  ]),
  ...shop(78, 'Animais, montarias e transporte', [
    ['animal-feed', 'Ração animal', 'Animal feed', '5c', 1, { unit: 'dia' }],
    ['light-barding', 'Armadura leve de montaria', 'Barding, light', '1g', 2],
    ['heavy-barding', 'Armadura pesada de montaria', 'Barding, heavy', '2g 50s', 3],
    ['camel', 'Camelo', 'Camel', '10g', null, { transport: 12, travelSpeed: 10 }],
    ['cart', 'Carroça', 'Cart', '5g', null, { transport: 50 }],
    ['cat', 'Gato', 'Cat', '1g', null],
    ['bison', 'Bisão', 'Bison', '25g', null],
    ['bull', 'Touro', 'Bull', '60g', null],
    ['cow', 'Vaca', 'Cow', '9g', null],
    ['ox', 'Boi', 'Ox', '5g', null],
    ['dog', 'Cão comum', 'Dog, common', '2g', null],
    ['warhound', 'Cão de guerra', 'Dog, warhound', '10g', null],
    ['elephant', 'Elefante', 'Elephant', '20g', null, { transport: 96, travelSpeed: 8 }],
    ['hen', 'Galinha', 'Chicken, hen', '2s', 1],
    ['rooster', 'Galo', 'Chicken, rooster', '1s', 1],
    ['duck', 'Pato', 'Duck', '5s', 1],
    ['draft-horse', 'Cavalo de tração', 'Horse, draft', '4g', null, { transport: 14, travelSpeed: 6 }],
    ['pony', 'Pônei', 'Horse, pony', '3g 50s', null, { transport: 10, travelSpeed: 6 }],
    ['riding-horse', 'Cavalo de sela', 'Horse, riding', '7g 50s', null, { transport: 12, travelSpeed: 16 }],
    ['warhorse', 'Cavalo de guerra', 'Horse, warhorse', '25g', null, { transport: 16, travelSpeed: 8 }],
    ['mule', 'Mula', 'Mule', '3g', null, { transport: 11, travelSpeed: 6 }],
    ['rabbit', 'Coelho', 'Rabbit', '30s', null],
    ['rat', 'Rato', 'Rat', '10s', 1],
    ['rat-bag', 'Saco com 20 ratos', 'Rats, bag of 20', '2g', 2, { unit: 'saco com 20' }],
    ['saddle-and-tack', 'Sela e arreios', 'Saddle & tack', '2g 50s', null, { transportBonus: 5, description: 'Acrescenta 5 espaços à capacidade de transporte da montaria.' }],
    ['stabling', 'Estábulo', 'Stabling', '5s', null, { service: true, unit: 'dia' }],
    ['wagon', 'Carroção', 'Wagon', '15g', null, { transport: 150 }],
  ]),
  ...shop(17, 'Embarcações', [
    ['canoe', 'Canoa', 'Canoe', '5g', null, { transport: 5, travelSpeed: 12 }],
    ['caravel', 'Caravela', 'Caravel', '1000g', null, { transport: 1000, travelSpeed: 30 }],
    ['galley', 'Galé', 'Galley', '3000g', null, { transport: 3000, travelSpeed: 24 }],
    ['keelboat', 'Barco de quilha', 'Keelboat', '300g', null, { transport: 300, travelSpeed: 6 }],
    ['longship', 'Navio longo', 'Longship', '1000g', null, { transport: 1000, travelSpeed: 30 }],
    ['rowboat', 'Barco a remo', 'Rowboat', '5g', null, { transport: 30, travelSpeed: 6 }],
    ['sailboat', 'Veleiro', 'Sailboat', '1000g', null, { transport: 1000, travelSpeed: 30 }],
    ['warship', 'Navio de guerra', 'Warship', '2500g', null, { transport: 2500, travelSpeed: 24 }],
  ]),
  ...shop(79, 'Livros e magia', [
    ['book', 'Livro', 'Book', '20s', 1],
    ['candle', 'Vela de loja', 'Candle', '50c', 0, { ruling: 'candle' }],
    ['chalk-bag', 'Saco de giz', 'Chalk, bag of', '20s', 1],
    ['hourglass', 'Ampulheta de 1 hora', 'Hourglass, Hour', '20s', 1],
    ['candle-mold', 'Molde para velas', 'Candle mold', '12s', 1],
    ['censer', 'Turíbulo', 'Censer', '50s', 1],
    ['incense', 'Incenso', 'Incense (stick)', '5c', 0, { unit: 'vareta' }],
    ['enchanted-ink', 'Tinta encantada', 'Ink, enchanted (1 oz)', '1g', 1, { unit: 'onça' }],
    ['writing-ink', 'Tinta de escrita', 'Ink, writing (1 oz)', '10s', 1, { unit: 'onça' }],
    ['magnifying-glass', 'Lupa', 'Magnifying glass', '50s', 1],
    ['paper', 'Papel', 'Paper (1 sheet)', '2s', 0, { unit: 'folha' }],
    ['parchment', 'Pergaminho para escrita', 'Parchment (1 sheet)', '1s', 0, { unit: 'folha' }],
    ['quill', 'Pena de escrita', 'Quill', '5s', 0],
    ['scribing-tools', 'Ferramentas de escriba', 'Scribing Tools', '50s', 2],
    ['blank-scroll', 'Rolo de pergaminho em branco', 'Scroll, blank', '1g', 0],
    ['sealing-wax', 'Lacre de cera', 'Sealing wax', '5s', 1],
    ['spellbook', 'Livro de feitiços', 'Spellbook', '30g', 1, { ruling: 'spellbook', description: 'Relíquia e Foco. Quem lê um feitiço inscrito pode conjurá-lo como se o conhecesse. Quem fabrica o livro deve conhecer os feitiços que inscreve e pode fabricá-lo com a atividade Estudar. Seu valor é 30 ouros, multiplicado por dez para cada feitiço adicional.' }],
    ['trinket', glossary.casting.trinket, 'Trinket', '50s', 1, { description: 'Você pode segurar o Foco em uma mão para conjurar. A aparência fica à sua escolha.' }],
    ['wood-stake', 'Estaca de madeira', 'Wood stake', '2c', 1],
  ]),
  ...shop(79, 'Roupas, higiene e tecidos', [
    ['blanket', 'Cobertor', 'Blanket', '4s', 1],
    ['casual-clothes', 'Roupas comuns', 'Clothes, casual', '50s', 1, { clothing: true }],
    ['formal-clothes', 'Roupas formais', 'Clothes, formal', '1g 50s', 1, { clothing: true }],
    ['winter-clothes', 'Roupas de inverno', 'Clothes, winter set', '1g', 1, { clothing: true }],
    ['belt', 'Cinto', 'Belt', '5s', 1],
    ['boots', 'Botas', 'Boots', '10s', 1],
    ['cape', 'Capa', 'Cape', '8s', 1],
    ['cloak', 'Manto', 'Cloak', '5s', 1],
    ['cowl', 'Capuz', 'Cowl', '2s', 1],
    ['doublet', 'Gibão', 'Doublet', '10s', 1],
    ['frock', 'Vestido', 'Frock', '5s', 1],
    ['girdle', 'Faixa de cintura', 'Girdle', '7s', 1],
    ['gloves', 'Luvas', 'Gloves', '2s', 1],
    ['leggings', 'Perneiras', 'Leggings', '5s', 1],
    ['mantle', 'Mantilha', 'Mantle', '10s', 1],
    ['robe', 'Túnica longa', 'Robe', '10s', 1],
    ['scarf', 'Cachecol', 'Scarf', '1s', 1],
    ['skirt', 'Saia', 'Skirt', '10s', 1],
    ['smock', 'Avental', 'Smock', '3s', 1],
    ['tunic', 'Túnica', 'Tunic', '10s', 1],
    ['vest', 'Colete', 'Vest', '10s', 1],
    ['vestments', 'Vestes litúrgicas', 'Vestments', '1g', 1],
    ['costume', 'Figurino', 'Costume', '50s', 1, { clothing: true }],
    ['plain-fabric', 'Tecido comum', 'Fabric, plain', '50c', 1, { unit: 'jarda quadrada' }],
    ['fine-fabric', 'Tecido fino', 'Fabric, fine', '1s', 1, { unit: 'jarda quadrada' }],
    ['makeup-kit', 'Kit de maquiagem', 'Makeup kit', '50s', 1],
    ['mirror', 'Espelho', 'Mirror', '10s', 1],
    ['sewing-needle', 'Agulha de costura', 'Needle, sewing', '1c', 0],
    ['razor', 'Navalha de barbear', 'Razor, shaving', '10s', 1],
    ['twine', 'Barbante', 'String/twine', '2s', 1, { unit: 'rolo de 100 pés' }],
  ]),
  ...shop(79, 'Recipientes', [
    ['backpack', 'Mochila', 'Backpack', '5s', 1, { backpack: true, description: 'Vestida, concede 2 espaços de capacidade e ocupa 0 espaços. Carregada sem vestir, ocupa 1 espaço. Você só se beneficia de uma mochila por vez.' }],
    ['pottery-tools', 'Ferramentas de cerâmica', 'Pottery Tools', '50s', 2],
  ]),
  ...shop(80, 'Culinária e comida', [
    ['basket', 'Cesto', 'Basket', '4s', 1],
    ['brazier', 'Braseiro', 'Brazier', '1g', 2],
    ['bread', 'Pão', 'Bread, loaf of', '1s', 1, { unit: 'pão inteiro' }],
    ['can-opener', 'Abridor de latas', 'Can opener', '5s', null, { ruling: 'canOpener' }],
    ['cooking-tools', 'Utensílios de cozinha', 'Cooking Tools', '50s', 2],
    ['coffee', 'Café moído', 'Coffee grounds', '1s', 1, { unit: 'saco de 1 libra' }],
    ['eggs', 'Ovos', 'Egg, dozen', '2s', 1, { unit: 'dúzia' }],
    ['flour', 'Farinha', 'Flour', '1s', 1, { unit: 'saco de 1 libra' }],
    ['heat-mat', 'Tapete térmico', 'Heat mat', '2g 50s', 1],
    ['iron-pan', 'Frigideira de ferro', 'Iron pan', '8s', 1],
    ['kettle', 'Chaleira', 'Kettle', '8s', 1],
    ['horrible-meal', 'Refeição horrível', 'Meal, horrible', '1s', 1, { unit: 'pessoa' }],
    ['poor-meal', 'Refeição ruim', 'Meal, poor', '5s', 1, { unit: 'pessoa' }],
    ['good-meal', 'Refeição boa', 'Meal, good', '10s', 1, { unit: 'pessoa' }],
    ['delicious-meal', 'Refeição deliciosa', 'Meal, delicious', '20s', 1, { unit: 'pessoa' }],
    ['excellent-meal', 'Refeição excelente', 'Meal, excellent', '50s', 1, { unit: 'pessoa' }],
    ['opulent-meal', 'Refeição opulenta', 'Meal, opulent', '1g', 1, { unit: 'pessoa' }],
    ['mess-kit', 'Kit para refeições', 'Mess kit', '50s', 1],
    ['cooking-oil', 'Óleo de cozinha', 'Oil, cooking (flask)', '10s', 1, { unit: 'frasco' }],
    ['produce-single', 'Fruta ou legume', 'Produce, single', '10c', 0, { unit: 'unidade' }],
    ['produce-bag', 'Frutas ou legumes em saco', 'Produce, 1 lb. bag', '1s', 1, { unit: 'saco de 1 libra' }],
    ['rations', 'Rações de viagem', 'Rations', '1s', 0, { unit: 'dia', description: 'Uma ração equivale à comida de um dia. Uma vez por Jornada, você pode fazer uma Pausa, consumir uma ração e beber água para recuperar PV iguais à sua Força.' }],
    ['sack', 'Saco', 'Sack', '1c', 0, { ruling: 'sack' }],
    ['common-spices', 'Tempero comum', 'Spices, common', '5c', 1, { unit: 'libra' }],
    ['exotic-spices', 'Tempero exótico', 'Spices, exotic', '5s', 1, { unit: 'libra' }],
    ['rare-spices', 'Tempero raro', 'Spices, rare', '1g', 1, { unit: 'libra' }],
    ['salt', 'Sal', 'Salt', '1s', 1, { unit: 'saco de 1 libra' }],
    ['tankard', 'Caneca de bebida', 'Tankard', '1s', 1],
    ['cooking-tripod', 'Tripé de cozinha', 'Tripod, cooking', '20s', 1],
    ['waterskin', 'Cantil', 'Waterskin', '2s', 1],
    ['beeswax', 'Cera de abelha', 'Wax, beeswax', '3s', 1, { unit: 'libra' }],
    ['sealing-wax-pound', 'Cera de lacre', 'Wax, sealing', '10s', 1, { unit: 'libra' }],
  ]),
  ...shop(80, 'Jogos e brinquedos', [
    ['playing-cards', 'Baralho comum', 'Cards, deck, playing', '5s', 1],
    ['marked-cards', 'Baralho marcado', 'Cards, deck, marked', '20s', 1],
    ['tarot-cards', 'Baralho de tarô', 'Cards, deck, tarot', '20s', 1],
    ['dice', 'Conjunto de dados', 'Dice set', '5s', 1],
    ['loaded-dice', 'Dados viciados', 'Dice set, loaded', '20s', 1],
    ['doll', 'Boneco', 'Doll', '2s', 1],
    ['firecracker', 'Estalinho', 'Firecracker', '1s', 1],
    ['game-set', 'Jogo de mesa', 'Game set', '50s', 1],
    ['juggling-balls', 'Bolas de malabarismo', 'Juggling balls, set of 3', '2s', 1, { unit: 'conjunto de 3' }],
    ['kicksack', 'Saquinho de embaixadinha', 'Kicksack', '2s', 1],
    ['marbles', 'Saco de bolinhas de gude', 'Marbles, bag of', '8s', 1],
    ['noisemaker', 'Matraca', 'Noisemaker', '5s', 1],
    ['sportball', 'Bola esportiva', 'Sportball', '10s', 1],
    ['basic-toy', 'Brinquedo simples', 'Toy, basic', '2s', 1],
    ['complex-toy', 'Brinquedo complexo', 'Toy, complex', '20s', 1],
    ['premium-toy', 'Brinquedo luxuoso', 'Toy, premium', '1g', 1],
  ]),
  ...shop(80, 'Gemas, joias e metalurgia', [
    ['common-gem', 'Gema ou mineral comum', 'Gem, common', '1g', 0],
    ['uncommon-gem', 'Gema ou mineral incomum', 'Gem, uncommon', '5g', 0],
    ['rare-gem', 'Gema ou mineral raro', 'Gem, rare', '50g', 0],
    ['very-rare-gem', 'Gema ou mineral muito raro', 'Gem, very rare', '100g', 0],
    ['jeweler-tools', 'Ferramentas de joalheria', 'Jeweler Tools', '50s', 2],
    ['necklace', 'Amuleto ou colar', 'Amulet/necklace', '50s', 0],
    ['decorative-buckle', 'Fivela decorativa', 'Belt buckle, decorative', '1g', 0],
    ['barrette', 'Presilha de cabelo', 'Barrette', '50s', 0],
    ['gold-bracelet', 'Bracelete de ouro', 'Bracelet, gold', '2g 50s', 0],
    ['silver-bracelet', 'Bracelete de prata', 'Bracelet, silver', '1g', 0],
    ['brass-circlet', 'Diadema de latão', 'Circlet, brass', '20s', 0],
    ['gold-circlet', 'Diadema de ouro', 'Circlet, gold', '1g 50s', 0],
    ['silver-circlet', 'Diadema de prata', 'Circlet, silver', '50s', 0],
    ['earring', 'Brinco', 'Earring', '20s', 0],
    ['locket', 'Medalhão de abrir', 'Locket', '2g 50s', 0],
    ['monocle', 'Monóculo', 'Monocle', '40s', 0],
    ['pendant', 'Pingente', 'Pendant', '4g 50s', 0],
    ['basic-ring', 'Anel simples', 'Ring, basic', '10s', 0],
    ['signet-ring', 'Anel de sinete', 'Ring, crest/signet', '50s', 0],
    ['spectacles', 'Óculos', 'Spectacles', '80s', 0],
  ]),
  ...shop(81, 'Ferragens', [
    ['ball-bearings', 'Saco de esferas de metal', 'Ball bearings, bag', '10s', 1],
    ['handbell', 'Sino de mão', 'Bell, handheld', '10s', 1],
    ['bellows', 'Fole', 'Bellows', '10s', 1],
    ['block-and-tackle', 'Talha de roldanas', 'Block and tackle', '10s', 1],
    ['chain', 'Corrente', 'Chain', '50s', 2, { unit: 'trecho de 10 pés' }],
    ['chalk', 'Pedaço de giz', 'Chalk, piece of', '1s', 0],
    ['chest', 'Baú', 'Chest', '50s', 2],
    ['chisel', 'Cinzel', 'Chisel', '20s', 1],
    ['crowbar', 'Pé de cabra', 'Crowbar', '20s', 1],
    ['hand-drill', 'Furadeira manual', 'Drill, hand', '5s', 1],
    ['earplugs', 'Tampões de ouvido', 'Earplugs', '3s', 0],
    ['glass-tubing', 'Tubo de vidro', 'Glass, tubing', '1s', 1, { unit: 'pé' }],
    ['glass-cutter', 'Cortador de vidro', 'Glass cutter', '2g', 1],
    ['hammer', 'Martelo', 'Hammer', '5s', 1],
    ['sledgehammer', 'Marreta', 'Hammer, sledge', '20s', 2],
    ['ladder', 'Escada', 'Ladder', '50s', 2, { unit: '10 pés' }],
    ['lockpick', 'Gazua', 'Lockpick', '5s', 0, { description: 'Tenha uma gazua ou ferramenta semelhante em mãos para abrir uma fechadura com um teste de Finesse. Se falhar, a gazua quebra e você faz barulho.' }],
    ['small-magnet', 'Ímã pequeno', 'Magnet, small', '10s', 0],
    ['manacles', 'Algemas', 'Manacles', '20s', 1],
    ['iron-nails', 'Pregos de ferro', 'Nails, iron', '5s', 1, { unit: 'conjunto de 50' }],
    ['gallon-of-paint', 'Galão de tinta', 'Paint, gallon', '20s', 1],
    ['pot-of-paint', 'Pote de tinta', 'Paint, pot', '2s', 1],
    ['pickaxe', 'Picareta', 'Pickaxe', '20s', 1],
    ['piton', 'Píton de escalada', 'Piton', '5c', 1],
    ['pole', 'Vara', 'Pole', '5s', 1, { unit: '10 pés' }],
    ['collapsing-pole', 'Vara retrátil', 'Pole, collapsing', '1g', 1, { unit: '10 pés' }],
    ['pouch', 'Bolsa', 'Pouch', '1s', 0],
    ['rope', 'Corda', 'Rope', '10s', 1, { unit: 'trecho de 50 pés' }],
    ['merchant-scale', 'Balança de mercador', "Scale, merchant's", '2g', 1],
    ['scissors', 'Tesoura', 'Scissors', '5s', 1],
    ['shovel', 'Pá', 'Shovel', '20s', 1],
    ['iron-spikes', 'Espigões de ferro', 'Spikes, iron', '10s', 1, { unit: 'conjunto de 10' }],
    ['tinker-tools', 'Ferramentas de engenhoqueiro', 'Tinker Tools', '50s', 2],
    ['tripwire', 'Fio de disparo', 'Tripwire', '2s', 1],
    ['whetstone', 'Pedra de amolar', 'Whetstone', '10s', 1],
    ['woodworking-tools', 'Ferramentas de marcenaria', 'Woodworking Tools', '50s', 2],
  ]),
  ...shop(81, 'Bebidas', [
    ['ale-keg', 'Barrilete de cerveja de alta fermentação ou sidra', 'Ale/Cider, keg', '1g 50s', 2],
    ['ale-gallon', 'Galão de cerveja de alta fermentação ou sidra', 'Ale/Cider, gallon', '20s', 1],
    ['ale-mug', 'Caneca de cerveja de alta fermentação ou sidra', 'Ale/Cider, mug', '5s', 1],
    ['large-barrel', 'Barril grande', 'Barrel, large', '40s', 2],
    ['small-barrel', 'Barril pequeno', 'Barrel, small', '20s', 1],
    ['beer-keg', 'Barrilete de cerveja', 'Beer, keg', '1g 50s', 2],
    ['beer-gallon', 'Galão de cerveja', 'Beer, gallon', '20s', 1],
    ['beer-mug', 'Caneca de cerveja', 'Beer, mug', '5s', 1],
    ['brewing-tools', 'Ferramentas de produção de bebidas', 'Brewing Tools', '50s', 2],
    ['liquor-barrel', 'Barril de destilado', 'Liquor, barrel', '1g 50s', 2],
    ['liquor-bottle', 'Garrafa de destilado', 'Liquor, bottle', '20s', 1],
    ['liquor-shot', 'Dose de destilado', 'Liquor, shot of', '2s', 0],
    ['common-wine-bottle', 'Garrafa de vinho comum', 'Wine, common, bottle', '2s', 1],
    ['common-wine-cup', 'Taça de vinho comum', 'Wine, common, cup', '40c', 0],
    ['common-wine-cask', 'Barril de vinho comum', 'Wine, common, cask', '1g', 2],
    ['fine-wine-bottle', 'Garrafa de vinho fino', 'Wine, fine, bottle', '1g', 1],
    ['fine-wine-cup', 'Taça de vinho fino', 'Wine, fine, cup', '20s', 0],
    ['fine-wine-cask', 'Barril de vinho fino', 'Wine, fine, cask', '280g', 2],
  ]),
  ...shop(81, 'Música', [
    ['accordion', 'Acordeão', 'Accordion', '5g', 2],
    ['bagpipes', 'Gaita de foles', 'Bagpipes', '1g', 2],
    ['concertina', 'Concertina', 'Concertina', '1g', 2],
    ['drum', 'Tambor', 'Drum', '25s', 2],
    ['flute', 'Flauta', 'Flute', '1g', 1],
    ['harp', 'Harpa', 'Harp', '5g', 2],
    ['hunting-horn', 'Corneta de caça', 'Hunting horn', '50s', 1],
    ['hurdy-gurdy', 'Viola de roda', 'Hurdy gurdy', '10g', 2],
    ['lute', 'Alaúde', 'Lute', '1g 20s', 2],
    ['lyre', 'Lira', 'Lyre', '1g', 2],
    ['sacbut', 'Sacabuxa', 'Sacbut', '50s', 2],
    ['shawm', 'Charamela', 'Shawm', '50s', 2],
    ['trumpet', 'Trompete', 'Trumpet', '50s', 1],
    ['sheet-music-book', 'Livro de partituras', 'Book, sheet music', '20s', 1],
  ]),
  ...shop(82, 'Expedição', [
    ['air-bladder', 'Bexiga de ar', 'Air bladder', '1s', 1],
    ['bedroll', 'Saco de dormir', 'Bedroll', '1s', 1],
    ['caltrops', 'Estrepes', 'Caltrops, bag of 10', '4s', 1, { unit: 'saco com 10' }],
    ['fishing-rod', 'Vara de pesca', 'Fishing rod', '30s', 1],
    ['fishing-tackle', 'Apetrechos de pesca', 'Fishing tackle', '5s', 1],
    ['flint-and-steel', 'Pederneira e aço', 'Flint & steel', '4s', 1],
    ['grappling-hook', 'Gancho de escalada', 'Grappling hook', '10s', 1],
    ['hammock', 'Rede de dormir', 'Hammock', '50s', 1],
    ['heatsuit-outfit', 'Traje térmico', 'Heatsuit outfit', '2g', 2, { clothing: true }],
    ['hunting-trap', 'Armadilha de caça', 'Hunting trap', '70s', 1],
    ['lamp', 'Lamparina', 'Lamp', '5s', 1],
    ['bullseye-lantern', 'Lanterna de feixe', 'Lantern, bullseye', '1g', 1],
    ['hooded-lantern', 'Lanterna com tampa', 'Lantern, hooded', '50s', 1, { description: 'Um frasco cheio de óleo básico alimenta a lanterna acesa por uma Jornada de 6 horas.' }],
    ['leatherworking-tools', 'Ferramentas de couro', 'Leatherworking Tools', '50s', 2],
    ['net', 'Rede de captura', 'Net', '10s', 2],
    ['signal-whistle', 'Apito de sinalização', 'Signal whistle', '5c', 1],
    ['one-person-tent', 'Barraca para uma pessoa', 'Tent, one-person', '30s', 1],
    ['two-person-tent', 'Barraca para duas pessoas', 'Tent, two-person', '50s', 2],
    ['four-person-tent', 'Barraca para quatro pessoas', 'Tent, four-person', '1g 25s', 3],
    ['ten-person-tent', 'Barraca para dez pessoas', 'Tent, ten-person', '2g 50s', 3],
    ['tinderbox', 'Caixa de mechas', 'Tinderbox', '5s', 1],
  ]),
  ...shop(82, 'Itens pessoais', [
    ['blank-book', 'Livro em branco', 'Book, blank', '20s', 1],
    ['pipe', 'Cachimbo', 'Pipe, smoking', '10s', 1],
  ]),
  ...shop(82, 'Ferraria', [
    ['blacksmithing-tools', 'Ferramentas de ferreiro', 'Blacksmithing Tools', '50s', 2],
    ['copper-ingot', 'Lingote de cobre', 'Ingot, copper', '50c', 1],
    ['silver-ingot', 'Lingote de prata', 'Ingot, silver', '50s', 1],
    ['gold-ingot', 'Lingote de ouro', 'Ingot, gold', '50g', 1],
  ]),
  ...shop(10, 'Estadia', [
    ['horrible-lodging', 'Estadia horrível', 'Lodging, horrible', '1s', null, { service: true, unit: 'dia' }],
    ['poor-lodging', 'Estadia ruim', 'Lodging, poor', '2s', null, { service: true, unit: 'dia' }],
    ['modest-lodging', 'Estadia modesta', 'Lodging, modest', '10s', null, { service: true, unit: 'dia' }],
    ['comfortable-lodging', 'Estadia confortável', 'Lodging, comfortable', '20s', null, { service: true, unit: 'dia' }],
    ['luxurious-lodging', 'Estadia luxuosa', 'Lodging, luxurious', '40s', null, { service: true, unit: 'dia' }],
    ['opulent-lodging', 'Estadia opulenta', 'Lodging, opulent', '1g', null, { service: true, unit: 'dia' }],
  ]),
  ...shop(75, 'Itens fornecidos por pacote', [
    ['ingredients', 'Ingredientes de cozinha', 'Ingredients', null, null, { description: 'O pacote de Cozinheiro contém um lote de ingredientes no valor de 1 ouro.', ruling: 'materials' }],
    ['garrote', 'Garrote', 'Garrote', null, null, { description: 'O pacote de Espião contém um garrote. Combine com o mestre os espaços e o perfil de arma antes de usá-lo.', ruling: 'garrote' }],
    ['noble-bullets', 'Balas do pacote de Nobre', 'Bullets (Noble)', null, null, { ruling: 'nobleBullets' }],
  ]),
]

export const equipment: GearItem[] = [...armor, ...weapons, ...ammo, ...supplies]

export const freeStartingItems: PackItem[] = [
  { id: 'casual-clothes', quantity: 1 },
  { id: 'pouch', quantity: 1 },
]

export const commonPackItems: PackItem[] = [
  { id: 'backpack', quantity: 1 },
  { id: 'bedroll', quantity: 1 },
  { id: 'rations', quantity: 5 },
  { id: 'torch-basic', quantity: 2 },
  { id: 'waterskin', quantity: 1 },
]

type PackRow = [roll: string, id: string, name: string, original: string, balance: string, items: (string | PackItem)[]]

const packRows: PackRow[] = [
  ['11', 'alchemist', 'Alquimista', 'Alchemist', '87s', ['alchemy-tools', { id: 'materials', quantity: 1, materialValue: 10000 }, 'light-armor']],
  ['12', 'assassin', 'Assassino', 'Assassin', '60s', ['alchemy-tools', { id: 'materials', quantity: 1, materialValue: 10000 }, { id: 'dagger', quantity: 2 }, 'poison-basic', 'light-armor']],
  ['13', 'astronomer', 'Astrônomo', 'Astronomer', '7s', ['trinket', 'telescope', 'astrolabe', 'map-case']],
  ['14', 'blacksmith', 'Ferreiro', 'Blacksmith', '47s', ['warhammer', 'heavy-armor', 'blacksmithing-tools', { id: 'materials', quantity: 1, materialValue: 5000 }]],
  ['15', 'bounty-hunter', 'Caçador de recompensas', 'Bounty Hunter', '15s', ['rifle', 'handgun', 'bullet-box', 'rope', 'manacles', { id: 'lockpick', quantity: 3 }, 'light-armor']],
  ['16', 'brawler', 'Brigão', 'Brawler', '1g 46s', [{ id: 'caestus', quantity: 2 }, 'medium-armor', 'tankard']],
  ['21', 'charlatan', 'Charlatão', 'Charlatan', '2g 34s', ['club', 'dagger', 'light-armor', 'loaded-dice', 'playing-cards']],
  ['22', 'conman', 'Vigarista', 'Conman', '1g 50s', [{ id: 'dagger', quantity: 2 }, 'light-armor', 'loaded-dice', 'marked-cards']],
  ['23', 'cook', 'Cozinheiro', 'Cook', '76s', ['cooking-tools', { id: 'ingredients', quantity: 1, materialValue: 10000 }, 'flour', 'mess-kit', 'iron-pan']],
  ['24', 'courtesan', 'Cortesã', 'Courtesan', '1g 63s', ['perfume', { id: 'dagger', quantity: 2 }, 'makeup-kit', 'common-wine-bottle']],
  ['25', 'devout', 'Devoto', 'Devout', '91s', ['trinket', { id: 'incense', quantity: 20 }, 'light-armor', 'holy-water', 'oil-anointing']],
  ['26', 'entertainer', 'Artista', 'Entertainer', '61s', ['shortsword', 'light-armor', 'costume', 'lute']],
  ['31', 'envoy', 'Emissário', 'Envoy', '1g 45s', ['shortsword', 'light-armor', 'map-case', 'quill', 'writing-ink', { id: 'parchment', quantity: 10 }]],
  ['32', 'fortune-teller', 'Vidente', 'Fortune Teller', '1g 15s', ['trinket', 'tarot-cards', { id: 'dagger', quantity: 2 }, 'light-armor']],
  ['33', 'gladiator', 'Gladiador', 'Gladiator', '95s', ['poleblade', 'shield', 'light-armor']],
  ['34', 'hermit', 'Eremita', 'Hermit', '1g 5s', ['staff', 'herbalism-tools', { id: 'materials', quantity: 1, materialValue: 5000 }, 'hooded-lantern', 'tarot-cards']],
  ['35', 'highwayman', 'Salteador', 'Highwayman', '45s', ['sawn-off-shotgun', 'shell-box', 'light-armor', { id: 'dagger', quantity: 2 }]],
  ['36', 'investigator', 'Investigador', 'Investigator', '1g 15s', ['handgun', 'bullet-box', { id: 'dagger', quantity: 2 }, 'magnifying-glass', 'light-armor']],
  ['41', 'knight', 'Cavaleiro', 'Knight', '20s', ['longsword', 'shield', 'heavy-armor']],
  ['42', 'mage', 'Mago', 'Mage', '31s', [{ id: 'trinket', quantity: 2 }, 'robe', 'blank-book', 'scribing-tools']],
  ['43', 'miner', 'Mineiro', 'Miner', '1g 55s', [{ id: 'light-hammer', quantity: 2 }, 'pickaxe', 'jeweler-tools', 'light-armor']],
  ['44', 'monk', 'Monge', 'Monk', '1g 85s', [{ id: 'katar', quantity: 2 }, 'staff', 'light-armor']],
  ['45', 'musician', 'Músico', 'Musician', '75s', ['lute', 'sheet-music-book', 'shortsword', 'light-armor']],
  ['46', 'noble', 'Nobre', 'Noble', '5s', ['shortsword', 'handgun', 'noble-bullets', 'formal-clothes', 'mirror', 'signet-ring']],
  ['51', 'nomad', 'Nômade', 'Nomad', '1g 75s', ['staff', { id: 'dagger', quantity: 2 }, 'shortbow', 'quiver']],
  ['52', 'occultist', 'Ocultista', 'Occultist', '65s', ['trinket', { id: 'dagger', quantity: 2 }, 'herbalism-tools', { id: 'materials', quantity: 1, materialValue: 10000 }]],
  ['53', 'physician', 'Médico', 'Physician', '35s', ['med-kit', 'herbalism-tools', { id: 'materials', quantity: 1, materialValue: 5000 }, { id: 'antitoxin', quantity: 2 }]],
  ['54', 'scout', 'Batedor', 'Scout', '1g 25s', ['longbow', 'quiver', 'light-armor', 'compass']],
  ['55', 'seaman', 'Marinheiro', 'Seaman', '1g 55s', ['handgun', 'bullet-box', 'shortsword', 'light-armor', 'net']],
  ['56', 'sellsword', 'Mercenário', 'Sellsword', '95s', ['longsword', 'shield', 'medium-armor']],
  ['61', 'sentinel', 'Sentinela', 'Sentinel', '35s', ['greatshield', 'heavy-armor']],
  ['62', 'spy', 'Espião', 'Spy', '1g 55s', ['dagger', 'garrote', 'makeup-kit', 'light-armor', 'formal-clothes']],
  ['63', 'trapper', 'Armadilheiro', 'Trapper', '24s', ['longbow', 'quiver', 'hunting-trap', 'leatherworking-tools', 'light-armor']],
  ['64', 'tinker', 'Engenhoqueiro', 'Tinker', '60s', ['tinker-tools', { id: 'materials', quantity: 1, materialValue: 10000 }, 'crossbow', 'bolt-case']],
  ['65', 'warrior', 'Guerreiro', 'Warrior', '74s', ['greataxe', { id: 'javelin', quantity: 2 }, 'light-armor']],
  ['66', 'watchman', 'Vigia', 'Watchman', '33s', ['club', 'light-crossbow', 'bolt-case', 'medium-armor', 'hooded-lantern', 'oil-basic']],
]

export const startingPacks: StartingPack[] = packRows.map(([roll, id, name, original, balance, items]) => ({
  roll, id, name, original, page: 75, balance: money(balance),
  items: items.map(item => typeof item === 'string' ? { id: item, quantity: 1 } : item),
}))
