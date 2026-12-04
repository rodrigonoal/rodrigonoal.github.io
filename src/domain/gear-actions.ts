import { inventoryRules } from '../catalog/gear'
import type { Decisions, EquippedWeapon, Grip, Hand } from './choices'
import { itemKey, weaponGrips } from './gear'
import type { deriveGear } from './gear'

type Gear = ReturnType<typeof deriveGear>
type Line = Gear['lines'][number]
type WeaponChoice = { kind: 'weapon'; line: Line; copy: number; grip: Grip; hands: number; id: string }
type FocusChoice = { kind: 'focus'; line: Line; hands: number; id: string }
type HandChoice = WeaponChoice | FocusChoice
type Loadout = Record<Hand, HandChoice | undefined>

export const handIds = ['left', 'right'] as const
const otherHand = (hand: Hand): Hand => hand === 'left' ? 'right' : 'left'

function weaponChoice(line: Line, copy: number, grip: Grip): WeaponChoice {
  return { kind: 'weapon', line, copy, grip, hands: grip === '2h' ? 2 : 1, id: `weapon:${line.key}|${copy}|${grip}` }
}

function focusChoice({ line, hands }: NonNullable<Gear['heldFocus']>): FocusChoice {
  return { kind: 'focus', line, hands, id: `focus:${line.key}` }
}

export function handLoadout(state: Decisions, gear: Gear): Loadout {
  const held: { choice: HandChoice; hand?: Hand }[] = gear.equipped.map(({ line, copy, grip }) => ({
    choice: weaponChoice(line, copy, grip),
    hand: state.weapons.find(({ item, copy: heldCopy }) => item === line.key && heldCopy === copy)?.hand,
  }))
  if (gear.heldFocus) held.push({ choice: focusChoice(gear.heldFocus), hand: state.focusHand })
  const twoHanded = held.find(({ choice }) => choice.hands === 2)?.choice
  const loadout: Loadout = { left: twoHanded, right: twoHanded }
  if (twoHanded) return loadout

  // Place explicit assignments first, then fill the open hands for older records.
  const placed = new Set<HandChoice>()
  for (const { choice, hand } of held) {
    if (!hand || loadout[hand]) continue
    loadout[hand] = choice
    placed.add(choice)
  }
  for (const { choice } of held) {
    const empty = handIds.find((hand) => !loadout[hand])
    if (!empty) break
    if (!placed.has(choice)) loadout[empty] = choice
  }
  return loadout
}

function independentItem(loadout: Loadout, hand: Hand) {
  const item = loadout[otherHand(hand)]
  return item?.hands === 1 ? item : undefined
}

export function handChoices(gear: Gear, loadout: Loadout, hand: Hand) {
  const other = independentItem(loadout, hand)
  const allowedHands = other ? 1 : 2
  const otherSlots = other?.kind === 'weapon' ? other.line.equippedSlots ?? 0 : 0
  const weapons = gear.lines.flatMap((line) => {
    const grips = weaponGrips(line.item, gear.armoredTitan)
    if (!grips.length || (line.equippedSlots ?? 0) + otherSlots > inventoryRules.equippedWeaponSlots) return []
    const copies = new Set([
      ...Array.from({ length: Math.min(line.carried, 2) }, (_, index) => index + 1),
      ...gear.equipped.filter((weapon) => weapon.line === line).map(({ copy }) => copy),
    ])
    return [...copies]
      .filter((copy) => other?.kind !== 'weapon' || other.line.key !== line.key || copy !== other.copy)
      .flatMap((copy) => grips.map((choice) => weaponChoice(line, copy, choice)).filter(({ hands }) => hands <= allowedHands))
  })
  const foci = other?.kind === 'focus' ? [] : (gear.castingEquipment?.focusOptions ?? [])
    .filter(({ hands }) => hands <= allowedHands).map(focusChoice)
  return [...weapons, ...foci]
}

export function equipInHand(loadout: Loadout, hand: Hand, choice?: HandChoice): Pick<Decisions, 'weapons' | 'heldFocus' | 'focusHand'> {
  const remaining = independentItem(loadout, hand)
  const assignments = handIds.map((id) => ({ hand: id, choice: id === hand ? choice : remaining }))
  const focus = assignments.find(({ choice }) => choice?.kind === 'focus')
  return {
    weapons: assignments.flatMap(({ hand, choice }) => choice?.kind === 'weapon'
      ? [{ item: choice.line.key, copy: choice.copy, grip: choice.grip, hand }] : []),
    heldFocus: focus?.choice?.line.key,
    focusHand: focus?.hand,
  }
}

export const unequippedGear: Pick<Decisions, 'weapons' | 'heldFocus' | 'focusHand' | 'clothing' | 'armor' | 'backpack'> = {
  weapons: [], heldFocus: undefined, focusHand: undefined, armor: '', clothing: '', backpack: '',
}

export function equippedItems(gear: Gear) {
  const counts = new Map<string, { line: Line; quantity: number }>()
  for (const line of [...gear.equipped.map(({ line }) => line), gear.heldFocus?.line, gear.wornArmor, gear.wornClothing, gear.wornBackpack]) {
    if (!line) continue
    counts.set(line.key, { line, quantity: Math.min(line.carried, (counts.get(line.key)?.quantity ?? 0) + 1) })
  }
  return [...counts.values()]
}

export function dropEquippedItems(state: Decisions, gear: Gear): Decisions {
  const dropped = equippedItems(gear)
  const stored = { ...state.stored }
  for (const { line, quantity } of dropped) stored[line.key] = line.quantity - line.carried + quantity
  const copies = new Map<string, number[]>()
  for (const { line, copy } of gear.equipped) {
    const removed = copies.get(line.key) ?? []
    removed.push(copy)
    copies.set(line.key, removed)
  }
  for (const removed of copies.values()) removed.sort((a, b) => a - b)
  const relocateWeapon = (weapon: Pick<EquippedWeapon, 'item' | 'copy'>) => {
    const removed = copies.get(weapon.item)
    const inventory = dropped.find(({ line }) => line.key === weapon.item)
    if (!removed || !inventory || weapon.copy > inventory.line.carried) return weapon
    // Carried copies occupy the low indices. Move the dropped copies behind them.
    const index = removed.indexOf(weapon.copy)
    const newCopy = index >= 0 ? inventory.line.carried - removed.length + index + 1
      : weapon.copy - removed.filter((copy) => copy < weapon.copy).length
    return newCopy === weapon.copy ? weapon : { ...weapon, copy: newCopy }
  }
  const ritualDagger = state.ritualDagger && !copies.get(state.ritualDagger.item)?.includes(state.ritualDagger.copy)
    ? relocateWeapon(state.ritualDagger) : undefined
  const preparations = state.play?.preparedSpells
  const entries = preparations?.entries.map((entry) => {
    if (!entry.weapon) return entry
    const weapon = relocateWeapon(entry.weapon)
    if (weapon === entry.weapon) return entry
    const line = gear.lines.find(({ key }) => key === weapon.item)
    return { ...entry, weapon, label: line ? `${line.item.name}${line.quantity > 1 ? ` (${weapon.copy})` : ''}` : entry.label }
  })
  const play = state.play && preparations && entries ? { ...state.play, preparedSpells: { ...preparations, entries } } : state.play
  return { ...state, ...unequippedGear, stored, ritualDagger, play }
}

export function defaultWearables(previous: Decisions, state: Decisions, gear: Gear): Pick<Decisions, 'armor' | 'backpack' | 'clothing'> {
  const kit = state.pack !== previous.pack ? gear.pack : undefined
  const oldQuantities = new Map(previous.purchases.map((purchase) => [itemKey(purchase), purchase.quantity]))
  const bought = new Set(state.purchases.filter((purchase) => purchase.quantity > (oldQuantities.get(itemKey(purchase)) ?? 0)).map(itemKey))
  const kitArmor = gear.lines.find((line) => line.carried > 0 && line.item.armor
    && kit?.items.some((item) => itemKey(item) === line.key))
  const backpack = gear.lines.find((line) => line.carried > 0 && line.item.backpack && (kit || bought.has(line.key)))
  const clothing = gear.lines.find((line) => line.carried > 0 && line.item.clothing
    && (bought.has(line.key) || kit && (line.item.id === 'casual-clothes' || kit.items.some((item) => itemKey(item) === line.key))))
  return {
    armor: state.armor || kitArmor?.key || '',
    backpack: state.backpack || backpack?.key || '',
    clothing: state.clothing || clothing?.key || '',
  }
}
