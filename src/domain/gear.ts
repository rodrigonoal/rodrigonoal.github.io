import { perkTitles } from '../catalog/editorial-names'
import { glossary } from '../catalog/glossary'
import { coinValues, commonPackItems, equipment, gearRulings, inventoryRules, metals, startingPacks, startingWealth, unarmed, weaponProperties } from '../catalog/gear'
import { freeStartingItems } from '../catalog/gear'
import type { GearItem, Metal, WeaponProfile, WeaponProperty } from '../catalog/gear'
import { metalsEn } from '../catalog/gear-en'
import { alchemyItems } from '../catalog/magic'
import { check, skills } from './choices'
import type { Decisions, Grip, IssueReporter, Purchase } from './choices'
import type { deriveAbilities } from './abilities'
import { damageDie, damageRollText } from './attack-dice'
import type { AttackDiceModifiers, DamageRoll } from './attack-dice'

export const itemById = new Map<string, GearItem>([...equipment, ...alchemyItems].map((item) => [item.id, item]))
export const itemCatalog = [...itemById.values()]
export const metalById = new Map(metals.map((metal) => [metal.id, metal]))
export const packById = new Map(startingPacks.map((pack) => [pack.id, pack]))
export const rangeNames = glossary.ranges
export const gripNames = { '1h': 'Uma mão', '2h': 'Duas mãos', versatile: 'Versátil' }
const shieldIds = new Set(['shield', 'greatshield', 'spiked-shield'])

export function weaponGrips(item: GearItem, armoredTitan: boolean): Grip[] {
  const grip = item.weapon?.grip
  if (!grip) return []
  return grip === 'versatile' || grip === '2h' && armoredTitan && shieldIds.has(item.id) ? ['1h', '2h'] : [grip]
}

export function lowestDifficulty<T extends { difficulty: number | null }>(options: readonly T[], priority = (_option: T) => 0) {
  return [...options].sort((a, b) => {
    const first = a.difficulty ?? Infinity
    const second = b.difficulty ?? Infinity
    return first === second ? priority(b) - priority(a) : first - second
  })[0]
}

export function preferredAttackSkill<T extends { id: string; trained: boolean; difficulty: number | null }>(skills: readonly T[]) {
  return lowestDifficulty(skills, ({ id, trained }) => id === 'melee' ? 2 : Number(trained))
}
export const attackCrit = {
  pt: 'Em um crítico, some o valor do atributo ao dano ou ganhe 1 Sorte. Escolha um único benefício de crítico.',
  en: 'On a Crit, add the Stat to damage or gain 1 Luck. Choose one Crit benefit.',
}

export function itemKey(item: Purchase) {
  return `${item.id}${item.metal ? `@${item.metal}` : ''}${item.materialValue ? `:${item.materialValue}` : ''}`
}

type Line = {
  key: string
  item: GearItem
  metal?: Metal
  materialValue?: number
  materialsRemaining?: number
  carriedMaterials?: number
  startingQuantity: number
  remembered?: number
  quantity: number
  carried: number
  spent: number
  paid: number
  buyEach?: number
  occupancy: number | null
  equippedSlots: number | null
  sources: { name: string; quantity: number }[]
}

type Abilities = ReturnType<typeof deriveAbilities>

const decks = new Set(['playing-cards', 'marked-cards', 'tarot-cards'])

export function purchasePrice(choice: Purchase, rulings: Decisions['rulings'] = {}) {
  const item = itemById.get(choice.id)
  const metal = choice.metal ? metalById.get(choice.metal) : undefined
  if (!item || item.price === null || (choice.metal && (!metal || !item.metal))) return null
  if (metal && item.metal === 'table' && rulings[`metal-${itemKey(choice)}`] !== 'confirmed') return null
  if (item.ruling === 'bucket') {
    if (rulings['bucket-price'] === 'five-copper') return 5
    if (rulings['bucket-price'] === 'five-silver') return 500
    return null
  }
  return item.price * (metal?.multiplier ?? 1)
}

export const outsideInventory = (item: GearItem) => item.service || item.transport !== undefined || (item.slots === null && item.category === 'Animais, montarias e transporte')

export const resourcefulLimit = 50 * coinValues.silver
export type ResourcefulItem = Omit<Purchase, 'quantity'>

export function resourcefulValue({ id, metal, materialValue }: ResourcefulItem) {
  const item = itemById.get(id)
  if (!item || outsideInventory(item)) return null
  if (materialValue !== undefined) {
    return id === 'materials' && metal === undefined && Number.isSafeInteger(materialValue) &&
      materialValue > 0 && materialValue <= resourcefulLimit ? materialValue : null
  }
  const variant = metal === undefined ? undefined : metalById.get(metal)
  if (item.price === null || metal !== undefined && (!item.metal || !variant)) return null
  const price = item.price * (variant?.multiplier ?? 1)
  return price <= resourcefulLimit ? price : null
}

export function needsSlotRuling(item: GearItem, materialValue?: number) {
  return item.slots === null || item.ruling === 'sack' ||
    (item.id === 'materials' && materialValue !== undefined && materialValue !== coinValues.gold)
}

function stackSlots(slots: number, quantity: number) {
  return slots === 0 ? Math.ceil(quantity / inventoryRules.zeroSlotGroup) : slots * quantity
}

function carryingSlots(item: GearItem, ruling: string | undefined, knifeJuggler: boolean, materialValue?: number) {
  let slots = item.slots
  if (needsSlotRuling(item, materialValue)) {
    if (ruling === undefined || !/^[0-9]+$/.test(ruling) || !Number.isSafeInteger(Number(ruling)) ||
      item.ruling === 'sack' && ruling !== '0' && ruling !== '1') return null
    slots = Number(ruling)
  }
  return knifeJuggler && item.weapon?.grip === '1h' && item.weapon.properties.includes('thrown') ? 0 : slots
}

type Gear = ReturnType<typeof deriveGear>

function addedSlots(gear: Gear, line: Line | undefined, slots: number, quantity: number) {
  const worn = Number(!!line && (line === gear.wornClothing || line === gear.wornBackpack))
  const carried = (line?.carried ?? 0) - worn
  return stackSlots(slots, carried + quantity) - stackSlots(slots, carried)
}

export function exceedsCarryingCapacity(gear: Gear, line: Line, quantity: number, rulings: Decisions['rulings'], knifeJuggler: boolean) {
  const slots = carryingSlots(line.item, rulings[`slots-${line.key}`], knifeJuggler, line.materialValue)
  return gear.capacity !== null && gear.occupied !== null && slots !== null &&
    gear.occupied + addedSlots(gear, line, slots, quantity) > gear.capacity
}

export function rememberedItemPreview(gear: Gear, choice: ResourcefulItem, rulings: Decisions['rulings'], knifeJuggler: boolean) {
  const item = itemById.get(choice.id)
  if (!item || resourcefulValue(choice) === null) return { error: 'item' } as const
  const purchase = { ...choice, quantity: 1 }
  const price = choice.materialValue ?? purchasePrice(purchase, rulings)
  if (price === null) return { error: 'price' } as const
  const key = itemKey(purchase)
  const slots = carryingSlots(item, rulings[`slots-${key}`], knifeJuggler, choice.materialValue)
  if (slots === null) return { error: 'item-slots', price } as const
  if (gear.capacity === null || gear.occupied === null) return { error: 'load-unknown', price } as const
  const line = gear.lines.find((entry) => entry.key === key)
  const after = gear.occupied + addedSlots(gear, line, slots, 1)
  if (after > gear.capacity) return { error: 'capacity', price, after } as const
  return { price, after, quantity: line?.quantity ?? 0 } as const
}

export function deriveGear(state: Decisions, abilities: Abilities, issue: IssueReporter) {
  const vanguard = abilities.heroClass?.id === 'vanguard'
  const armoredTitan = vanguard && abilities.level >= 6
  const pack = packById.get(state.pack)
  if (state.pack && !pack) issue('equipamento', 'pack', 'O pacote escolhido não existe no catálogo.', 'error')
  const lines = new Map<string, Line>()
  let balance = pack?.balance ?? startingWealth
  const add = (choice: Purchase, source: string, buyEach?: number) => {
    const item = itemById.get(choice.id)
    if (!item) {
      issue('equipamento', 'pack', 'Um item do pacote está sem perfil no catálogo.', 'error')
      return
    }
    const key = itemKey(choice)
    const metal = choice.metal ? metalById.get(choice.metal) : undefined
    const line = lines.get(key) ?? {
      key, item, metal, materialValue: choice.materialValue, startingQuantity: 0, quantity: 0, carried: 0, spent: 0, paid: 0, occupancy: null,
      equippedSlots: item.slots === null ? null : Math.max(0, item.slots + (metal?.equipSlots ?? 0)), sources: [],
    }
    line.quantity += choice.quantity
    if (buyEach !== undefined) {
      line.paid += buyEach * choice.quantity
      line.buyEach = buyEach
    }
    line.sources.push({ name: source, quantity: choice.quantity })
    lines.set(key, line)
  }
  for (const entry of freeStartingItems) add(entry, 'Gratuito')
  if (pack) for (const entry of [...commonPackItems, ...pack.items]) {
    if (entry.id !== 'noble-bullets') {
      add(entry, pack.name)
    } else {
      const ammo = state.rulings['noble-ammo']
      const quantity = Number(state.rulings['noble-ammo-quantity'])
      if (ammo === 'container') add({ id: 'bullet-box', quantity: 1 }, pack.name)
      else if (ammo === 'loose' && Number.isSafeInteger(quantity) && quantity > 0) add({ id: 'bullet', quantity }, pack.name)
      else issue('equipamento', 'noble-ammo', 'Informe o recipiente ou a quantidade de balas do pacote de Nobre conforme a decisão da mesa.')
    }
  }
  for (const choice of state.purchases) {
    const key = itemKey(choice)
    const price = purchasePrice(choice, state.rulings)
    if (choice.metal && itemById.get(choice.id)?.metal === 'table' && metalById.has(choice.metal) && state.rulings[`metal-${key}`] !== 'confirmed') {
      issue('equipamento', `metal-${key}`, gearRulings.metal.description)
      continue
    }
    if (price === null || !Number.isSafeInteger(choice.quantity) || choice.quantity < 1 || !Number.isSafeInteger(choice.quantity * price) || choice.materialValue !== undefined) {
      issue('equipamento', `buy-${key}`, 'Revise o item, o material e a quantidade da compra.', 'error')
      continue
    }
    const paid = price * choice.quantity
    if (!Number.isSafeInteger(balance - paid)) {
      issue('equipamento', `buy-${key}`, 'Essa compra excede o intervalo de valores aceito.', 'error')
      continue
    }
    balance -= paid
    add(choice, 'Compra avulsa', price)
  }
  if (balance < 0) issue('equipamento', 'balance', 'As compras ultrapassaram a riqueza disponível.', 'error')
  for (const line of lines.values()) line.startingQuantity = line.quantity
  for (const [key, stock] of Object.entries(state.play?.supplies ?? {})) {
    const crafted = stock.crafted ?? 0
    const remembered = stock.remembered ?? 0
    const sources = [
      { name: 'Recebido em jogo', quantity: stock.received - crafted - remembered },
      { name: 'Fabricado em jogo', quantity: crafted },
      { name: 'Lembrado com Sempre preparado', quantity: remembered },
    ]
    for (const source of sources) {
      if (!source.quantity) continue
      const line = lines.get(key)
      if (line) line.sources.push(source)
      else add({ ...(stock.item ?? { id: key }), quantity: source.quantity }, source.name)
    }
    const line = lines.get(key)
    if (!line) continue
    if (remembered) line.remembered = remembered
    const usedStarting = Math.min(line.startingQuantity, stock.usedStarting)
    line.spent = usedStarting + stock.usedReceived
    line.quantity = line.startingQuantity - usedStarting + (stock.received - stock.usedReceived)
    if (!Number.isSafeInteger(line.spent) || !Number.isSafeInteger(line.quantity)) {
      issue('equipamento', `buy-${line.key}`, `${line.item.name}: a quantidade ultrapassa o intervalo aceito.`, 'error')
    }
  }
  for (const line of lines.values()) {
    const bundle = line.materialValue ?? coinValues.gold
    if (line.item.id === 'materials') {
      const value = Math.min(Number.MAX_SAFE_INTEGER, bundle * line.quantity)
      const spent = Math.min(value, state.play?.alchemy?.materialSpent?.[line.key] ?? 0)
      line.materialsRemaining = value - spent
      const consumedBundles = Math.floor(spent / bundle)
      line.spent += consumedBundles
      line.quantity -= consumedBundles
    }
    const stored = state.stored[line.key] ?? 0
    if (!Number.isSafeInteger(stored) || stored < 0 || stored > line.quantity) {
      issue('equipamento', `store-${line.key}`, `${line.item.name}: revise a quantidade deixada fora da carga.`, 'error')
      line.carried = line.quantity
    } else line.carried = line.quantity - stored
    if (line.materialsRemaining !== undefined) line.carriedMaterials = Math.max(0, line.materialsRemaining - bundle * (line.quantity - line.carried))
  }

  const getWorn = (key: string, kind: 'armor' | 'backpack' | 'clothing') => {
    const line = lines.get(key)
    if (key && (!line?.item[kind] || !line.carried)) issue('equipamento', kind, 'O item a vestir precisa estar na carga e ser do tipo indicado.', 'error')
    return line?.item[kind] && line.carried ? line : undefined
  }
  const wornArmor = getWorn(state.armor, 'armor')
  const wornBackpack = getWorn(state.backpack, 'backpack')
  const wornClothing = getWorn(state.clothing, 'clothing')

  const knifeJuggler = abilities.countPerk('knife-juggler') > 0
  let total = (state.play?.fatigue ?? 0) + (state.play?.alchemy?.mixtures?.length ?? 0)
  let unknownOccupancy = false
  for (const line of lines.values()) {
    const { item } = line
    if (outsideInventory(item) || !line.carried) {
      line.occupancy = 0
      continue
    }
    const slots = carryingSlots(item, state.rulings[`slots-${line.key}`], knifeJuggler, line.materialValue)
    if (slots === null) {
      issue('equipamento', `slots-${line.key}`, `${item.name}: informe quantos espaços cada unidade ocupa segundo a mesa.`)
      unknownOccupancy = true
      continue
    }
    const worn = Number(line === wornClothing || line === wornBackpack)
    line.occupancy = stackSlots(slots, line.carried - worn)
    if (line === wornArmor && line.equippedSlots !== null) line.occupancy += line.equippedSlots - slots
    total += line.occupancy
  }
  const might = abilities.attributes.might
  const classSlots = (abilities.heroClass?.slotsBonus ?? 0) * (abilities.heroClass?.id === 'merchant' ? 1 + Math.floor((abilities.level - 1) / 3) : 1)
  const slotBonus = 2 * abilities.countPerk('pack-mule') + classSlots
  const capacityBase = might === undefined ? null : inventoryRules.baseSlots + might
  const capacity = capacityBase === null ? null : capacityBase + slotBonus + (wornBackpack ? inventoryRules.backpackPrintedCapacity : 0)
  if (capacity !== null && total > capacity) issue('equipamento', 'capacity', 'Alivie o inventário para respeitar o limite de espaços.', 'error')

  const equipped: { line: Line; grip: '1h' | '2h'; copy: number }[] = []
  const used = new Set<string>()
  for (const weapon of state.weapons) {
    const line = lines.get(weapon.item)
    const profile = line?.item.weapon
    const instance = `${weapon.item}-${weapon.copy}`
    if (!line || !profile || !Number.isSafeInteger(weapon.copy) || weapon.copy < 1 || weapon.copy > line.carried || used.has(instance)
      || !weaponGrips(line.item, armoredTitan).includes(weapon.grip)) {
      issue('equipamento', 'wielding', 'Revise a arma equipada, a quantidade e a empunhadura.', 'error')
      continue
    }
    equipped.push({ line, grip: weapon.grip, copy: weapon.copy })
    used.add(instance)
  }
  const canLearnSpells = abilities.spellSlots.length > 0 || abilities.spells.length > 0
  const focusOptions = canLearnSpells ? [...lines.values()].flatMap((line) => {
    const { item } = line
    const isFocus = item.id === 'trinket'
      || (decks.has(item.id) && abilities.countPerk('cardistry') > 0)
      || (item.category === 'Música' && item.id !== 'sheet-music-book' && abilities.countPerk('harmonic-resonance') > 0)
    return line.carried > 0 && isFocus ? [{ line, hands: (item.slots ?? 1) >= 2 ? 2 : 1 }] : []
  }) : []
  const heldFocus = focusOptions.find(({ line }) => line.key === state.heldFocus)
  const dagger = state.ritualDagger && lines.get(state.ritualDagger.item)
  const ritualDagger = state.ritualDagger && dagger?.item.id === 'dagger' && abilities.countPerk('athame')
    && Number.isSafeInteger(state.ritualDagger.copy) && state.ritualDagger.copy >= 1 && state.ritualDagger.copy <= dagger.carried
    ? { line: dagger, copy: state.ritualDagger.copy } : undefined
  if (state.heldFocus && !heldFocus) issue('equipamento', 'held-focus', 'Escolha um Foco válido que esteja na carga.', 'error')
  if (state.ritualDagger && !ritualDagger) issue('equipamento', 'ritual-dagger', 'A adaga ritual precisa estar na carga e exige o talento Adaga ritual.', 'error')
  const hands = equipped.reduce((sum, { grip }) => sum + (grip === '2h' ? 2 : 1), heldFocus?.hands ?? 0)
  const weaponSlots = equipped.reduce((sum, { line }) => sum + (line.equippedSlots ?? 0), 0)
  if (hands > 2 || weaponSlots > inventoryRules.equippedWeaponSlots) {
    issue('equipamento', 'wielding', 'Use no máximo duas mãos e três espaços de armas equipadas.', 'error')
  }
  const gish = abilities.countPerk('gish') > 0
  const weaponFocus = canLearnSpells && equipped.find(({ line, copy }) => gish
    || (ritualDagger && line === ritualDagger.line && copy === ritualDagger.copy))
  const focus = heldFocus?.line ?? (weaponFocus ? weaponFocus.line : undefined)
  const castingEquipment = canLearnSpells ? { focus, ready: hands <= 2 && (hands === 0 || Boolean(focus)), focusOptions } : undefined

  const armor = wornArmor?.item.armor
  const armorRating = (armor?.rating ?? 0) + (wornArmor?.metal?.armor ?? 0) + Number(abilities.ancestry?.id === 'draken')
  const armorPenalty = Math.max(0, (wornArmor?.equippedSlots ?? 0) - abilities.countPerk('skirmisher'))
  const restrained = armor && might === undefined && armor.might > 2 ? null : Boolean(armor && might !== undefined && might < armor.might)
  const akimbo = abilities.countPerk('akimbo-trigger') > 0 && equipped.length === 2
    && weaponSlots <= inventoryRules.equippedWeaponSlots
    && equipped.every(({ grip, line }) => grip === '1h' && line.item.weapon?.skills.includes('ranged'))
  const indestructible = vanguard && wornArmor ? Math.floor(abilities.level / 4) : 0
  const attacks = [
    ...(hands < 2 ? [describeAttack('unarmed', 'Desarmado', unarmed, '1h', abilities, lines, Boolean(restrained))] : []),
    ...equipped.map(({ line, grip, copy }) => describeAttack(`${line.key}-${copy}`, line.item.name, line.item.weapon!, grip, abilities, lines,
      Boolean(restrained), line.metal, akimbo, { indestructible, largeShieldDie: armoredTitan && shieldIds.has(line.item.id) })),
  ]

  const rulingNotes = [...lines.values()].flatMap(({ key, item }) => {
    const value = state.rulings[`slots-${key}`]
    return value !== undefined ? [`${item.name}: ${value} espaço(s) por unidade, conforme a mesa.`] : []
  })
  const bucketPrice = state.rulings['bucket-price']
  if (lines.has('bucket') && (bucketPrice === 'five-copper' || bucketPrice === 'five-silver')) {
    rulingNotes.push(`Preço do balde pela mesa: ${bucketPrice === 'five-copper' ? '5 cobres' : '5 pratas'}.`)
  }
  if (pack?.id === 'noble' && state.rulings['noble-ammo']) {
    rulingNotes.push(`Munição do Nobre pela mesa: ${state.rulings['noble-ammo'] === 'container' ? 'uma caixa de balas' : `${state.rulings['noble-ammo-quantity']} balas avulsas`}.`)
  }
  const metalConfirmations = [...lines.values()].flatMap(({ item, metal, key }) => metal && item.metal === 'table' && state.rulings[`metal-${key}`] === 'confirmed' ? [{
    id: key, pt: `A mesa confirmou a variante de ${item.name} em ${metal.name.toLocaleLowerCase('pt-BR')}.`,
    en: `The GM confirmed the ${metal.original.toLowerCase()} variant of ${item.original}.`,
  }] : [])
  return {
    pack, balance, lines: [...lines.values()].sort((a, b) => a.key.localeCompare(b.key)),
    capacity, capacityBase, slotBonus, occupied: unknownOccupancy ? null : total, wornArmor, wornBackpack, wornClothing,
    rushBlockedByLoad: capacity !== null && !unknownOccupancy && total >= capacity,
    armorRating, armorPenalty, restrained, hands, weaponSlots, equipped, attacks, heldFocus, ritualDagger, castingEquipment, rulingNotes, metalConfirmations,
    armoredTitan,
  }
}

export type WeaponDie = { sides: number; bonus: number; exploding?: boolean; countdown?: boolean }

function weaponDie(base: number, steps: number, bonus: number, options: Pick<WeaponDie, 'exploding' | 'countdown'> = {}): WeaponDie {
  const { sides, overflow } = damageDie({ base, steps })
  return { sides, bonus: overflow + bonus, ...options }
}

export function weaponDieText({ sides, bonus, countdown, exploding }: WeaponDie) {
  const notation = sides === 1 ? '1' : `${countdown ? 'Cd' : 'd'}${sides}${exploding ? '!' : ''}`
  return `${notation}${bonus ? ` + ${bonus}` : ''}`
}

function describeAttack(id: string, name: string, profile: WeaponProfile, grip: '1h' | '2h', abilities: Abilities, lines: Map<string, Line>,
  restrained: boolean, metal?: Metal, akimbo = false, { indestructible = 0, largeShieldDie = false } = {}) {
  const trained = profile.skills.some((id) => abilities.trainings.has(id))
  const brawl = profile.skills.includes('brawl')
  const properties = new Set<WeaponProperty>(profile.properties)
  if (brawl && abilities.heroClass?.id === 'pugilist') properties.add('vicious')
  const active = [...properties].filter((id) => trained || id === 'thrown')
  const defenseWeapon = properties.has('defense')
  const wall = defenseWeapon && abilities.heroClass?.id === 'vanguard' ? Math.floor((abilities.level + 2) / 4) : 0
  const steps = Number(profile.grip === 'versatile' && (grip === '2h' || largeShieldDie))
    + Number(profile.skills.includes('ranged') && abilities.countPerk('marksmanship') > 0) + (metal?.dieSteps ?? 0) + wall
  const bonus = (metal?.damage ?? 0) + (defenseWeapon ? indestructible : 0)
  const holyDiver = abilities.heroClass?.id === 'revelator' && abilities.level >= 10
  const exalt = holyDiver && (profile.die || steps > 0)
  const normal: DamageRoll = { base: profile.damage, die: profile.die, steps, bonus, bonusPerDie: Number(exalt), countdown: metal?.countdown }
  const defenseDie = active.includes('defense') ? weaponDie(profile.damage, steps, bonus, { countdown: metal?.countdown }) : undefined
  const alternative: DamageRoll | undefined = brawl && abilities.countPerk('dusted-knuckle')
    ? { ...normal, base: 4, die: true, bonus: metal?.damage, bonusPerDie: Number(holyDiver), exploding: true } : undefined
  const isBarbarian = abilities.heroClass?.id === 'barbarian'
  const murderBonus = Math.floor(abilities.level / 4)
  const rage: DamageRoll | undefined = isBarbarian && (profile.die || steps > 0)
    ? { ...normal, steps: steps + 1, bonus: metal?.damage, bonusPerDie: murderBonus, exploding: murderBonus > 0 && !metal?.countdown } : undefined
  const rageDefenseDie = isBarbarian && defenseDie ? weaponDie(profile.damage, steps + 1, metal?.damage ?? 0,
    { countdown: metal?.countdown, exploding: murderBonus > 0 && !metal?.countdown }) : undefined
  const rageAlternative: DamageRoll | undefined = isBarbarian && alternative
    ? { ...alternative, steps: steps + 1, bonusPerDie: murderBonus, exploding: !metal?.countdown } : undefined
  const ammo = profile.ammo ? [...lines.values()].filter(({ item, carried }) => carried > 0 && item.ammunition?.kind === profile.ammo) : undefined
  const notes: { id: string; pt: string; en: string }[] = []
  const ranged = profile.skills.includes('ranged')
  const closeHindered = ranged && !akimbo
  if (closeHindered) notes.push({ id: 'close-ranged', pt: 'Testes de Pontaria contra alvos em alcance Imediato têm Desvantagem.', en: 'Ranged Checks against Close Targets are Hindered.' })
  if (ranged && akimbo) notes.push({ id: 'akimbo-trigger', pt: `${perkTitles['akimbo-trigger']}: o alcance Imediato deixa de impor Desvantagem aos seus testes de Pontaria.`, en: 'Akimbo Trigger: Close Targets no longer impose Hinder on your Ranged attacks.' })
  if (restrained) notes.push({ id: 'restrained', pt: 'Contido: seus ataques têm Desvantagem. Consulte as condições iniciais.', en: 'Restrained: your attacks are Hindered. Check your starting conditions.' })
  if (profile.ammo && !ammo?.length) notes.push({ id: 'no-ammunition', pt: 'Obtenha munição apropriada antes de usar esta arma.', en: 'Obtain suitable ammunition before using this weapon.' })
  if (metal?.description) notes.push({ id: metal.id, pt: metal.description, en: metalsEn[metal.id] })
  if (holyDiver && id !== 'unarmed' && metal?.id !== 'silver') notes.push({ id: 'blessed-weapon', pt: 'Bênção · a arma conta como prateada.',
    en: 'Bless · the weapon counts as Silvered.' })
  if (exalt || holyDiver && alternative) notes.push({ id: 'exalted-damage',
    pt: 'Exaltar · o dado já inclui +1. Some mais 1 por dado contra Infernais e Mortos-Vivos.',
    en: 'Exalt · the die includes +1. Add 1 more per die against Hellspawn and Undead.' })
  if (abilities.countPerk('knife-juggler') && profile.grip === '1h' && active.includes('thrown')) notes.push({ id: 'knife-juggler', pt: `${perkTitles['knife-juggler']}: arremessar esta arma a alcance Distante não causa Desvantagem por distância.`, en: 'Knife Juggler: throwing this weapon out to Far is not Hindered by range.' })
  const maximumRange = profile.range === 'far' ? null : (profile.range === 'near' ? 30 : 5) * (active.includes('long') ? 2 : 1)
  return {
    id, name, damage: damageRollText(normal), alternativeDamage: alternative ? damageRollText(alternative) : null,
    damageRolls: { normal, alternative, rage, rageAlternative },
    ...(defenseWeapon && { defenseDie, rageDefenseDie, indestructible }),
    range: rangeNames[profile.range], rangeDoubled: active.includes('long'), grip: gripNames[grip],
    rangeFeet: maximumRange, closeHindered,
    critic: 20 - Number(active.includes('keen')) - (abilities.heroClass?.id === 'fighter' ? Math.floor((abilities.level + 2) / 4) : 0),
    criticEffect: attackCrit.pt,
    properties: [...properties].map((id) => ({ id, ...weaponProperties[id], active: active.includes(id) })),
    skills: profile.skills.map((id) => ({ id, name: skills[id].name, trained: abilities.trainings.has(id),
      difficulty: check(abilities.attributes[skills[id].stat], abilities.trainings.has(id)) })),
    ammunition: ammo?.map(({ item, carried }) => ({ name: item.name, quantity: carried, unlimitedTracking: item.ammunition?.container })),
    notes,
  }
}

export type GearAttack = ReturnType<typeof describeAttack>

export function attackInPlay({ damageRolls, defenseDie, rageDefenseDie: _rageDefenseDie, indestructible, ...attack }: GearAttack,
  berserk: boolean, { incapacitated = false, deadeye = 0, ignoreRestraint = false, dice = {} as AttackDiceModifiers } = {}) {
  const { normal, alternative, rage, rageAlternative } = damageRolls
  const inactiveDefenseBonus = incapacitated && defenseDie ? indestructible ?? 0 : 0
  const roll = (berserk ? rage : undefined) ?? { ...normal, bonus: (normal.bonus ?? 0) - inactiveDefenseBonus }
  const alternate = (berserk ? rageAlternative : undefined) ?? alternative
  const notes = ignoreRestraint ? attack.notes.filter(({ id }) => id !== 'restrained') : [...attack.notes]
  if (dice.extraAttackDice && damageDie(roll, dice.smaller).sides === 1) notes.push({ id: 'fixed-damage',
    pt: 'Se usar o dano fixo, confirme o dado extra com a mesa.', en: 'If using the fixed damage, confirm the extra die with the table.' })
  return { ...attack, damage: damageRollText(roll, dice),
    critic: attack.critic - (attack.skills.some(({ id }) => id === 'ranged') ? deadeye : 0),
    notes,
    alternativeDamage: alternate ? damageRollText(alternate, dice) : null }
}

export function defenseDieInPlay(attack: GearAttack, berserk: boolean, smaller: boolean) {
  const die = (berserk ? attack.rageDefenseDie : undefined) ?? attack.defenseDie
  if (!die || !smaller) return die
  const roll = (berserk ? attack.damageRolls.rage : undefined) ?? attack.damageRolls.normal
  const original = damageDie(roll)
  const reduced = damageDie(roll, true)
  return { ...die, sides: reduced.sides, bonus: die.bonus - original.overflow + reduced.overflow }
}

export function baseMovement(dexterity: number | undefined) {
  if (dexterity === undefined) return null
  return dexterity < 4 ? 25 : dexterity < 6 ? 30 : 35
}
