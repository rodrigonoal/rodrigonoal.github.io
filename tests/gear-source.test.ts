import { describe, expect, it } from 'vitest'
import { coinValues, commonPackItems, equipment, equipmentRules, freeStartingItems, gearRulings, inventoryRules, metals, startingPacks, startingWealth, unarmed, weaponProperties } from '../src/catalog/gear'
import { equipmentRulesEn, gearCategoriesEn, gearDescriptionsEn, gearRulingsEn, gearUnitsEn, metalsEn, weaponPropertiesEn } from '../src/catalog/gear-en'
import { deriveCharacter } from '../src/domain/character'
import { purchasePrice } from '../src/domain/gear'
import { serializeSheet } from '../src/export/sheet'
import { buyer } from './fixtures/purchases'

// Leitura independente da tabela da p. 75. Valores esperados em pratas.
// Cada sufixo xN é quantidade e @N é o valor do lote, também em pratas.
const PACKS = `
11|alchemist|87|alchemy-tools materials@100 light-armor
12|assassin|60|alchemy-tools materials@100 dagger:x2 poison-basic light-armor
13|astronomer|7|trinket telescope astrolabe map-case
14|blacksmith|47|warhammer heavy-armor blacksmithing-tools materials@50
15|bounty-hunter|15|rifle handgun bullet-box rope manacles lockpick:x3 light-armor
16|brawler|146|caestus:x2 medium-armor tankard
21|charlatan|234|club dagger light-armor loaded-dice playing-cards
22|conman|150|dagger:x2 light-armor loaded-dice marked-cards
23|cook|76|cooking-tools ingredients@100 flour mess-kit iron-pan
24|courtesan|163|perfume dagger:x2 makeup-kit common-wine-bottle
25|devout|91|trinket incense:x20 light-armor holy-water oil-anointing
26|entertainer|61|shortsword light-armor costume lute
31|envoy|145|shortsword light-armor map-case quill writing-ink parchment:x10
32|fortune-teller|115|trinket tarot-cards dagger:x2 light-armor
33|gladiator|95|poleblade shield light-armor
34|hermit|105|staff herbalism-tools materials@50 hooded-lantern tarot-cards
35|highwayman|45|sawn-off-shotgun shell-box light-armor dagger:x2
36|investigator|115|handgun bullet-box dagger:x2 magnifying-glass light-armor
41|knight|20|longsword shield heavy-armor
42|mage|31|trinket:x2 robe blank-book scribing-tools
43|miner|155|light-hammer:x2 pickaxe jeweler-tools light-armor
44|monk|185|katar:x2 staff light-armor
45|musician|75|lute sheet-music-book shortsword light-armor
46|noble|5|shortsword handgun noble-bullets formal-clothes mirror signet-ring
51|nomad|175|staff dagger:x2 shortbow quiver
52|occultist|65|trinket dagger:x2 herbalism-tools materials@100
53|physician|35|med-kit herbalism-tools materials@50 antitoxin:x2
54|scout|125|longbow quiver light-armor compass
55|seaman|155|handgun bullet-box shortsword light-armor net
56|sellsword|95|longsword shield medium-armor
61|sentinel|35|greatshield heavy-armor
62|spy|155|dagger garrote makeup-kit light-armor formal-clothes
63|trapper|24|longbow quiver hunting-trap leatherworking-tools light-armor
64|tinker|60|tinker-tools materials@100 crossbow bolt-case
65|warrior|74|greataxe javelin:x2 light-armor
66|watchman|33|club light-crossbow bolt-case medium-armor hooded-lantern oil-basic
`.trim().split('\n').map(line => line.split('|'))

// Matriz independente da p. 77 na ordem tipos, propriedades, alcance, mãos, pratas,
// espaços e dado. Valores impressos em ouro foram convertidos ao transcrever.
const WEAPONS = `
arbalest R V F 2 160 2 d8
battleaxe M C C V 70 2 d8
glass-bottle FM T C 1 2 1 1
caestus B G C 1 20 1 d4
club M - C 1 2 1 d4
crossbow R - F 2 80 2 d6
light-crossbow R - F 1 40 1 d4
dagger FM KT C 1 10 1 d4
flail M V C V 40 1 d6
greataxe M CV C 2 140 2 d10
greatclub M - C 2 30 2 d8
greatsword M CK C 2 80 2 d10
handaxe M T C 1 40 1 d4
handgun R K F 1 40 1 d4
javelin M T C 1 10 1 d4
katar BF K C 1 20 1 d4
lance M LV C 2 180 2 d10
light-hammer M TV C 1 10 1 d4
longbow R K F 2 80 2 d8
longsword M K C V 40 2 d8
lucerne M LV C 2 90 2 d8
mace M - C 1 20 1 d6
maul M V C 2 150 2 d10
morningstar M V C V 80 2 d8
pike M KL C 2 180 2 d10
poleblade M CL C 2 90 2 d8
rapier FM KV C 1 50 1 d4
rifle R K F 2 220 2 d8
shield FM D C 1 75 1 d4
greatshield M CD C V 150 2 d6
spiked-shield M DV C V 100 2 d4
shortbow FR K F 2 40 2 d6
shortsword FM K C 1 20 1 d6
shotgun R V N V 160 2 d6
sawn-off-shotgun R V N 1 160 1 d6
sling R - F 1 5 1 d4
spear M T C V 20 1 d6
staff FM C C V 10 1 d4
warhammer M V C V 80 2 d8
chain-whip M GLV C 1 40 2 d6
leather-whip FM GL C 1 10 1 1
`.trim().split('\n').map(line => line.split(' '))

// Estoque reconciliado a partir das linhas das pp. 10, 17, 75 e 78–82.
// Cada registro contém a identidade, o preço convertido em cobres e os espaços.
// Traço registra uma lacuna ou uma entrada cujo espaço pessoal não se aplica.
const SUPPLIES = `
10 horrible-lodging:100:- poor-lodging:200:- modest-lodging:1000:- comfortable-lodging:2000:- luxurious-lodging:4000:- opulent-lodging:10000:-
17 canoe:50000:- caravel:10000000:- galley:30000000:- keelboat:3000000:- longship:10000000:- rowboat:50000:- sailboat:10000000:- warship:25000000:-
75 ingredients:-:- garrote:-:- noble-bullets:-:-
78 alchemy-tools:5000:2 alembic:12000:1 bucket:500:1 cauldron:20000:2 crucible:1000:1 flask:2:1 graduate:500:1 herbalism-tools:5000:2 med-kit:5000:1
78 clay-jar:100:1 glass-jar:300:1 metal-jar:1000:1 clay-jug:2:1 percolator:1000:1 materials:10000:1 mortar-and-pestle:1000:1 oil-flask:100:1
78 clay-pot:100:1 iron-pot:500:1 tongs:300:1 clay-vial:100:1 glass-vial:300:1 metal-vial:1000:1 gold-inlaid-vial:10000:1
78 astrolabe:2000:1 map-case:1000:1 compass:2000:1 orrery:30000:2 periscope:20000:1 spyglass:10000:1 sundial:25000:1 telescope:20000:2
78 animal-feed:5:1 light-barding:10000:2 heavy-barding:25000:3 camel:100000:- cart:50000:- cat:10000:- bison:250000:- bull:600000:- cow:90000:- ox:50000:-
78 dog:20000:- warhound:100000:- elephant:200000:- hen:200:1 rooster:100:1 duck:500:1 draft-horse:40000:- pony:35000:- riding-horse:75000:- warhorse:250000:-
78 mule:30000:- rabbit:3000:- rat:1000:1 rat-bag:20000:2 saddle-and-tack:25000:- stabling:500:- wagon:150000:-
79 book:2000:1 candle:50:0 chalk-bag:2000:1 hourglass:2000:1 candle-mold:1200:1 censer:5000:1 incense:5:0 enchanted-ink:10000:1 writing-ink:1000:1
79 magnifying-glass:5000:1 paper:200:0 parchment:100:0 quill:500:0 scribing-tools:5000:2 blank-scroll:10000:0 sealing-wax:500:1 spellbook:300000:1 trinket:5000:1 wood-stake:2:1
79 blanket:400:1 casual-clothes:5000:1 formal-clothes:15000:1 winter-clothes:10000:1 belt:500:1 boots:1000:1 cape:800:1 cloak:500:1 cowl:200:1 doublet:1000:1 frock:500:1
79 girdle:700:1 gloves:200:1 leggings:500:1 mantle:1000:1 robe:1000:1 scarf:100:1 skirt:1000:1 smock:300:1 tunic:1000:1 vest:1000:1 vestments:10000:1 costume:5000:1
79 plain-fabric:50:1 fine-fabric:100:1 makeup-kit:5000:1 mirror:1000:1 sewing-needle:1:0 razor:1000:1 twine:200:1 backpack:500:1 pottery-tools:5000:2
80 basket:400:1 brazier:10000:2 bread:100:1 can-opener:500:- cooking-tools:5000:2 coffee:100:1 eggs:200:1 flour:100:1 heat-mat:25000:1 iron-pan:800:1 kettle:800:1
80 horrible-meal:100:1 poor-meal:500:1 good-meal:1000:1 delicious-meal:2000:1 excellent-meal:5000:1 opulent-meal:10000:1 mess-kit:5000:1 cooking-oil:1000:1
80 produce-single:10:0 produce-bag:100:1 rations:100:0 sack:1:0 common-spices:5:1 exotic-spices:500:1 rare-spices:10000:1 salt:100:1 tankard:100:1
80 cooking-tripod:2000:1 waterskin:200:1 beeswax:300:1 sealing-wax-pound:1000:1 playing-cards:500:1 marked-cards:2000:1 tarot-cards:2000:1 dice:500:1 loaded-dice:2000:1
80 doll:200:1 firecracker:100:1 game-set:5000:1 juggling-balls:200:1 kicksack:200:1 marbles:800:1 noisemaker:500:1 sportball:1000:1 basic-toy:200:1 complex-toy:2000:1 premium-toy:10000:1
80 common-gem:10000:0 uncommon-gem:50000:0 rare-gem:500000:0 very-rare-gem:1000000:0 jeweler-tools:5000:2 necklace:5000:0 decorative-buckle:10000:0 barrette:5000:0
80 gold-bracelet:25000:0 silver-bracelet:10000:0 brass-circlet:2000:0 gold-circlet:15000:0 silver-circlet:5000:0 earring:2000:0 locket:25000:0 monocle:4000:0 pendant:45000:0
80 basic-ring:1000:0 signet-ring:5000:0 spectacles:8000:0
81 ball-bearings:1000:1 handbell:1000:1 bellows:1000:1 block-and-tackle:1000:1 chain:5000:2 chalk:100:0 chest:5000:2 chisel:2000:1 crowbar:2000:1 hand-drill:500:1 earplugs:300:0
81 glass-tubing:100:1 glass-cutter:20000:1 hammer:500:1 sledgehammer:2000:2 ladder:5000:2 lockpick:500:0 small-magnet:1000:0 manacles:2000:1 iron-nails:500:1 gallon-of-paint:2000:1
81 pot-of-paint:200:1 pickaxe:2000:1 piton:5:1 pole:500:1 collapsing-pole:10000:1 pouch:100:0 rope:1000:1 merchant-scale:20000:1 scissors:500:1 shovel:2000:1 iron-spikes:1000:1
81 tinker-tools:5000:2 tripwire:200:1 whetstone:1000:1 woodworking-tools:5000:2
81 ale-keg:15000:2 ale-gallon:2000:1 ale-mug:500:1 large-barrel:4000:2 small-barrel:2000:1 beer-keg:15000:2 beer-gallon:2000:1 beer-mug:500:1 brewing-tools:5000:2
81 liquor-barrel:15000:2 liquor-bottle:2000:1 liquor-shot:200:0 common-wine-bottle:200:1 common-wine-cup:40:0 common-wine-cask:10000:2 fine-wine-bottle:10000:1 fine-wine-cup:2000:0 fine-wine-cask:2800000:2
81 accordion:50000:2 bagpipes:10000:2 concertina:10000:2 drum:2500:2 flute:10000:1 harp:50000:2 hunting-horn:5000:1 hurdy-gurdy:100000:2 lute:12000:2
81 lyre:10000:2 sacbut:5000:2 shawm:5000:2 trumpet:5000:1 sheet-music-book:2000:1
82 air-bladder:100:1 bedroll:100:1 caltrops:400:1 fishing-rod:3000:1 fishing-tackle:500:1 flint-and-steel:400:1 grappling-hook:1000:1 hammock:5000:1
82 heatsuit-outfit:20000:2 hunting-trap:7000:1 lamp:500:1 bullseye-lantern:10000:1 hooded-lantern:5000:1 leatherworking-tools:5000:2 net:1000:2 signal-whistle:5:1
82 one-person-tent:3000:1 two-person-tent:5000:2 four-person-tent:12500:3 ten-person-tent:25000:3 tinderbox:500:1 blank-book:2000:1 pipe:1000:1
82 blacksmithing-tools:5000:2 copper-ingot:50:1 silver-ingot:5000:1 gold-ingot:500000:1
`.trim().split('\n').flatMap(line => {
  const [page, ...rows] = line.split(' ')
  return rows.map(row => {
    const [id, price, slots] = row.split(':')
    return { id, price: price === '-' ? null : Number(price), slots: slots === '-' ? null : Number(slots), page: Number(page) }
  })
})

const purchaseRows = [
  ...SUPPLIES.map(({ id, price }) => ({ id, price })),
  ...WEAPONS.map(([id, , , , , price]) => ({ id, price: Number(price) * 100 })),
  ...[['light-armor', 5000], ['medium-armor', 10000], ['heavy-armor', 20000]].map(([id, price]) => ({ id: String(id), price: Number(price) })),
  ...['arrow', 'bolt', 'bullet', 'shell', 'sling-stone'].map((id) => ({ id, price: 5 })),
  ...['quiver', 'bolt-case', 'bullet-box', 'shell-box', 'sling-pouch'].map((id) => ({ id, price: 1000 })),
]

// pp. 76–77 and 82. The printed item name fixes glass/leather for these two profiles.
// The remaining construction cases reflect the explicitly documented table ruling.
const fixedNonmetal = new Set(['glass-bottle', 'leather-whip'])
const tableConstruction = new Set(['club', 'greatclub', 'longbow', 'shortbow', 'sling', 'staff'])
const benchMetals = [
  { metal: 'adamant', multiplier: 50, equipped: 1, armor: 1, damage: 'add' },
  { metal: 'bronze', multiplier: 1, equipped: 0, armor: 0, damage: 'same' },
  { metal: 'cold-iron', multiplier: 20, equipped: 0, armor: 0, damage: 'same' },
  { metal: 'gold', multiplier: 100, equipped: 0, armor: 0, damage: 'countdown' },
  { metal: 'iron', multiplier: 1, equipped: 0, armor: 0, damage: 'same' },
  { metal: 'silver', multiplier: 10, equipped: 0, armor: 0, damage: 'same' },
  { metal: 'mythral', multiplier: 50, equipped: -1, armor: 0, damage: 'down' },
  { metal: 'orichalcum', multiplier: 50, equipped: 1, armor: 0, damage: 'up' },
  { metal: 'steel', multiplier: 1, equipped: 0, armor: 0, damage: 'same' },
]
const benchProfiles = [
  ...WEAPONS.map(([id, , , , hands, silver, slots, die]) => ({ id, silver: Number(silver), slots: Number(slots), hands, die, armor: 0, might: 0 })),
  { id: 'light-armor', silver: 50, slots: 1, hands: '', die: '', armor: 1, might: 2 },
  { id: 'medium-armor', silver: 100, slots: 2, hands: '', die: '', armor: 2, might: 4 },
  { id: 'heavy-armor', silver: 200, slots: 3, hands: '', die: '', armor: 3, might: 6 },
]

describe('Matriz de fabricação e efeitos dos metais', () => {
  it('confronta os 44 perfis de arma e armadura com as categorias de construção', () => {
    expect(benchProfiles).toHaveLength(44)
    expect(equipment.filter(({ metal }) => metal === true).map(({ id }) => id).sort()).toEqual(
      benchProfiles.map(({ id }) => id).filter((id) => !fixedNonmetal.has(id) && !tableConstruction.has(id)).sort(),
    )
    expect(equipment.filter(({ metal }) => metal === 'table').map(({ id }) => id).sort()).toEqual([...tableConstruction].sort())
  })

  it.each(benchProfiles.flatMap((profile) => benchMetals.map((metal) => ({ ...profile, variant: metal }))))('$id / $variant.metal', (row) => {
    const { id, silver, slots, hands, die, armor, might, variant } = row
    const purchase = { id, quantity: 1, metal: variant.metal }
    const key = `${id}@${variant.metal}`
    const price = silver * 100 * variant.multiplier
    const rulings: Record<string, string> = { [`metal-${key}`]: 'confirmed' }
    const state = { ...buyer, purchases: [purchase], rulings }
    if (fixedNonmetal.has(id)) {
      expect(purchasePrice(purchase, rulings)).toBeNull()
      expect(deriveCharacter(state).ready).toBe(false)
      return
    }
    if (tableConstruction.has(id)) {
      const noRuling = { ...state, rulings: {} }
      expect(deriveCharacter(noRuling).issues).toContainEqual(expect.objectContaining({ field: `metal-${key}` }))
      expect(() => serializeSheet(noRuling)).toThrow('pendências')
    }
    expect(purchasePrice(purchase, rulings)).toBe(price)
    const form = deriveCharacter(state)
    const equipped = deriveCharacter({
      ...state, armor: armor ? key : '', weapons: armor ? [] : [{ item: key, copy: 1, grip: hands === '2' ? '2h' : '1h' }],
    })
    expect(form.gear).toMatchObject({ balance: 30_000 - price, occupied: 1 + slots })
    const equippedSlots = Math.max(0, slots + variant.equipped)
    expect(equipped.gear.lines.find(({ key: line }) => line === key)).toMatchObject({ equippedSlots, buyEach: price })
    if (armor) {
      expect(equipped.gear).toMatchObject({ armorRating: 1 + armor + variant.armor, armorPenalty: equippedSlots, occupied: 1 + equippedSlots, restrained: might > 4 })
    } else {
      const downs = { d4: '1', d6: 'd4', d8: 'd6', d10: 'd8', d12: 'd10' } as Record<string, string>
      const ups = { d4: 'd6', d6: 'd8', d8: 'd10', d10: 'd12', d12: 'd12 + 1' } as Record<string, string>
      const expectedDamage = { same: die, add: `${die} + 1`, countdown: `C${die}`, down: downs[die], up: ups[die] }[variant.damage]
      expect(equipped.gear.weaponSlots).toBe(equippedSlots)
      expect(equipped.gear.attacks.find(({ id }) => id === `${key}-1`)).toMatchObject({ damage: expectedDamage })
    }
    if (price > 30_000) {
      expect(form.issues).toContainEqual(expect.objectContaining({ field: 'balance' }))
      expect(() => serializeSheet(state)).toThrow('pendências')
    } else {
      expect(form.issues).toEqual([])
      const payload = JSON.parse(serializeSheet(state))
      expect(payload.inventario.itens).toContainEqual(expect.objectContaining({
        chave: key, pagoCobre: price, valorUnitarioCobre: price, material: expect.objectContaining({ id: variant.metal }),
      }))
      if (tableConstruction.has(id)) expect(payload.escolhas.regrasDaMesa).toEqual(rulings)
    }
  })
})

describe('Aquisição por linha independente de equipamento', () => {
  it('cobre exatamente o conjunto de compra e consulta', () => {
    expect(purchaseRows.map(({ id }) => id).sort()).toEqual(equipment.map(({ id }) => id).sort())
  })

  it.each(purchaseRows)('$id respeita preço e disponibilidade no nível 1', ({ id, price }) => {
    const state = {
      ...buyer, purchases: [{ id, quantity: 1 }],
      rulings: { 'bucket-price': 'five-silver', 'slots-sack': '1', 'slots-can-opener': '1' },
    }
    const result = deriveCharacter(state)
    if (price === null || price > 30000) {
      expect(result.ready, id).toBe(false)
      expect(() => serializeSheet(state)).toThrow('pendências')
    } else {
      expect(result.issues, id).toEqual([])
      expect(result.gear.balance).toBe(30000 - price)
      expect(JSON.parse(serializeSheet(state)).inventario.itens).toContainEqual(expect.objectContaining({ id, pagoCobre: price }))
    }
  })

  it.each([
    ['adamant', 50], ['bronze', 1], ['cold-iron', 20], ['gold', 100], ['iron', 1],
    ['silver', 10], ['mythral', 50], ['orichalcum', 50], ['steel', 1],
  ] as const)('uma adaga de %s aplica o multiplicador de metal da p. 82', (metal, multiplier) => {
    const state = { ...buyer, purchases: [{ id: 'dagger', quantity: 1, metal }] }
    const balance = 30000 - 1000 * multiplier
    expect(deriveCharacter(state).gear.balance).toBe(balance)
    if (balance >= 0) {
      expect(JSON.parse(serializeSheet(state)).inventario.itens).toContainEqual(expect.objectContaining({
        id: 'dagger', material: expect.objectContaining({ id: metal }), pagoCobre: 1000 * multiplier,
      }))
    } else expect(() => serializeSheet(state)).toThrow('pendências')
  })
})

describe('Inventário independente de equipamento', () => {
  it('confere a conversão, o orçamento e os limites comuns', () => {
    expect(coinValues).toEqual({ copper: 1, silver: 100, gold: 10000 })
    expect(startingWealth).toBe(30000)
    expect(inventoryRules).toEqual({
      baseSlots: 8, zeroSlotGroup: 10, equippedWeaponSlots: 3,
      carriedBackpackSlots: 1, wornBackpackPrintedSlots: 3, backpackPrintedCapacity: 2,
    })
    expect(freeStartingItems).toEqual([{ id: 'casual-clothes', quantity: 1 }, { id: 'pouch', quantity: 1 }])
    expect(commonPackItems).toEqual([
      { id: 'backpack', quantity: 1 }, { id: 'bedroll', quantity: 1 }, { id: 'rations', quantity: 5 },
      { id: 'torch-basic', quantity: 2 }, { id: 'waterskin', quantity: 1 },
    ])
  })

  it('compara os conjuntos de pacotes, armas e metais nos dois sentidos', () => {
    expect(startingPacks.map(pack => pack.id).sort()).toEqual(PACKS.map(row => row[1]).sort())
    expect(equipment.filter(item => item.weapon).map(item => item.id).sort()).toEqual(WEAPONS.map(row => row[0]).sort())
    expect(equipment.map(item => item.id).length).toBe(new Set(equipment.map(item => item.id)).size)
    expect(metals.map(metal => [metal.id, metal.multiplier])).toEqual([
      ['adamant', 50], ['bronze', 1], ['cold-iron', 20], ['gold', 100], ['iron', 1],
      ['silver', 10], ['mythral', 50], ['orichalcum', 50], ['steel', 1],
    ])
  })

  it('confere todos os preços e espaços de suprimentos com o inventário de referência', () => {
    const actual = equipment.filter(item => !item.weapon && !item.armor && !item.ammunition)
    expect(actual.map(item => item.id).sort()).toEqual(SUPPLIES.map(item => item.id).sort())
    const byId = new Map(actual.map(item => [item.id, item]))
    for (const expected of SUPPLIES) expect(byId.get(expected.id), expected.id).toMatchObject(expected)
  })

  it('confere a capacidade e o deslocamento das montarias e embarcações', () => {
    // Montarias (p. 13), embarcações (p. 17) e veículos (p. 78).
    const transport = [
      ['camel', 12, 10], ['elephant', 96, 8], ['draft-horse', 14, 6], ['pony', 10, 6],
      ['riding-horse', 12, 16], ['warhorse', 16, 8], ['mule', 11, 6],
      ['canoe', 5, 12], ['caravel', 1000, 30], ['galley', 3000, 24], ['keelboat', 300, 6],
      ['longship', 1000, 30], ['rowboat', 30, 6], ['sailboat', 1000, 30], ['warship', 2500, 24],
      ['cart', 50, null], ['wagon', 150, null],
    ].sort(([left], [right]) => String(left).localeCompare(String(right)))
    const items = equipment
      .filter(({ transport }) => transport !== undefined)
      .map(({ id, transport, travelSpeed }) => [id, transport, travelSpeed ?? null])
      .sort(([left], [right]) => String(left).localeCompare(String(right)))
    expect(items).toEqual(transport)
    expect(equipment.find(({ id }) => id === 'saddle-and-tack')).toMatchObject({ transportBonus: 5, slots: null })
  })

  it.each(PACKS)('confere o pacote %s (%s)', (roll, id, silver, contents) => {
    const pack = startingPacks.find(row => row.id === id)
    expect(pack).toMatchObject({ roll, balance: Number(silver) * 100, page: 75 })
    const items = contents.split(' ').map(entry => {
      const [item, value] = entry.split('@')
      const [itemId, quantity = '1'] = item.split(':x')
      return value
        ? { id: itemId, quantity: Number(quantity), materialValue: Number(value) * 100 }
        : { id: itemId, quantity: Number(quantity) }
    })
    expect(pack?.items).toEqual(items)
  })

  it.each(WEAPONS)('confere o perfil de %s', (id, skills, props, reach, hands, price, slots, damage) => {
    const item = equipment.find(gear => gear.id === id)
    expect(item).toMatchObject({ price: Number(price) * 100, slots: Number(slots), page: 77 })
    const profiles = item?.weapon
    const skillCodes = { brawl: 'B', finesse: 'F', melee: 'M', ranged: 'R' }
    const propertyCodes = { cleave: 'C', defense: 'D', grapple: 'G', keen: 'K', long: 'L', thrown: 'T', vicious: 'V' }
    expect(profiles?.skills.map(skill => skillCodes[skill]).join('')).toBe(skills)
    expect(profiles?.properties.map(prop => propertyCodes[prop]).join('') || '-').toBe(props)
    expect({ close: 'C', near: 'N', far: 'F' }[profiles!.range]).toBe(reach)
    expect({ '1h': '1', '2h': '2', versatile: 'V' }[profiles!.grip]).toBe(hands)
    expect(`${profiles?.die ? 'd' : ''}${profiles?.damage}`).toBe(damage)
  })

  it('confere as três armaduras e preserva o perfil desarmado', () => {
    const rows = equipment.filter(item => item.armor).map(item => [item.id, item.price, item.slots, item.armor])
    expect(rows).toEqual([
      ['light-armor', 5000, 1, { rating: 1, might: 2 }],
      ['medium-armor', 10000, 2, { rating: 2, might: 4 }],
      ['heavy-armor', 20000, 3, { rating: 3, might: 6 }],
    ])
    expect(unarmed).toEqual({ skills: ['brawl', 'finesse'], properties: ['grapple'], range: 'close', grip: '1h', damage: 1, die: false })
  })

  it('mantém munição avulsa distinta de recipientes', () => {
    const expected = [
      ['arrow', 'quiver', 'arrows'], ['bolt', 'bolt-case', 'bolts'], ['bullet', 'bullet-box', 'bullets'],
      ['shell', 'shell-box', 'shells'], ['sling-stone', 'sling-pouch', 'sling-stones'],
    ]
    for (const [unit, container, kind] of expected) {
      expect(equipment.find(item => item.id === unit)).toMatchObject({ price: 5, slots: 0, ammunition: { kind, container: false } })
      expect(equipment.find(item => item.id === container)).toMatchObject({ price: 1000, slots: 1, ammunition: { kind, container: true } })
    }
    expect(equipment.filter(item => item.ammunition)).toHaveLength(10)
  })

  it('inclui em inglês cada texto de equipamento usado pela ficha', () => {
    expect(Object.keys(gearRulingsEn).sort()).toEqual(Object.keys(gearRulings).sort())
    expect(Object.keys(weaponPropertiesEn).sort()).toEqual(Object.keys(weaponProperties).sort())
    expect(equipmentRulesEn).toHaveLength(equipmentRules.length)
    for (const item of equipment) {
      expect(gearCategoriesEn[item.category], item.id).toBeTruthy()
      if (item.unit) expect(gearUnitsEn[item.unit], item.id).toBeTruthy()
      if (item.description) expect(gearDescriptionsEn[item.id], item.id).toBeTruthy()
    }
    for (const metal of metals) if (metal.description) expect(metalsEn[metal.id], metal.id).toBeTruthy()
  })
})
