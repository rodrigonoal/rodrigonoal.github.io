import { deriveCharacter } from './character'
import type { Character } from './character'
import { coin } from './choices'
import type { Decisions, Purchase } from './choices'
import { itemById, itemKey, metalById, outsideInventory, purchasePrice, stackSlots } from './gear'
import { currentResources, isCustomInventoryItem } from './sheet-tracking'
import type { CustomInventoryItem } from './sheet-tracking'

export type InventoryChange = Omit<Purchase, 'quantity'> & { quantity: number; carried: number; remainingValue?: number }
export type CustomInventoryChange = Omit<CustomInventoryItem, 'id'> & { id?: number }

export function planInventoryPurchase(state: Decisions, sheet: Character, purchase: Purchase) {
  const { quantity } = purchase
  if (!Number.isSafeInteger(quantity) || quantity < 1 || purchase.materialValue !== undefined) return { error: 'invalid' } as const
  const price = purchasePrice(purchase, state.rulings)
  if (price === null) return { error: 'price' } as const
  const cost = quantity * price
  if (!Number.isSafeInteger(cost)) return { error: 'invalid' } as const
  const { currency } = currentResources(sheet, state.tracking)
  if (cost > currency) return { error: 'funds' } as const
  const line = sheet.gear.lines.find(({ key }) => key === itemKey(purchase))
  const result = planInventoryChange(state, sheet, {
    ...purchase, quantity: (line?.quantity ?? 0) + quantity, carried: (line?.carried ?? 0) + quantity,
  })
  if (result.error) return result
  return { patch: {
    ...result.patch, tracking: { ...result.patch.tracking, currency: currency - cost },
  } } as const
}

export function planInventoryChange(state: Decisions, sheet: Character, change: InventoryChange) {
  const { id, metal, materialValue, quantity, carried, remainingValue } = change
  const item = itemById.get(id)
  const bundle = materialValue ?? coin.gold
  const totalMaterialValue = quantity * bundle
  if (!item || item.service || !Number.isSafeInteger(quantity) || quantity < 0 ||
    !Number.isSafeInteger(carried) || carried < 0 || carried > quantity
    || metal && (!item.metal || !metalById.has(metal))
    || (materialValue !== undefined && (id !== 'materials' || !Number.isSafeInteger(materialValue) || materialValue < 1))
    || (id === 'materials' && !Number.isSafeInteger(totalMaterialValue))
    || (remainingValue !== undefined && (id !== 'materials' || !Number.isSafeInteger(remainingValue) || remainingValue < 0
      || quantity !== Math.ceil(remainingValue / bundle)))) return { error: 'invalid' } as const

  const key = itemKey(change)
  const line = sheet.gear.lines.find((entry) => entry.key === key)
  const adjustments = state.tracking?.inventory ?? []
  const previous = adjustments.find((entry) => itemKey(entry) === key)
  const materialSpent = id === 'materials' && quantity > 0
    ? (remainingValue === undefined ? (previous?.materialSpent ?? 0) % bundle : totalMaterialValue - remainingValue) || undefined
    : undefined
  const startingQuantity = line?.startingQuantity ?? 0
  const adjustment = quantity - startingQuantity
  const stock = { id, metal, materialValue, quantity: adjustment, materialSpent }
  const inventory = [
    ...adjustments.filter((entry) => itemKey(entry) !== key),
    ...(adjustment !== 0 || materialSpent ? [stock] : []),
  ]
  const stored = { ...state.stored }
  const inPersonalInventory = outsideInventory(item) ? quantity : carried
  if (quantity > inPersonalInventory) stored[key] = quantity - inPersonalInventory
  else delete stored[key]
  const whenEmpty = (value: string | undefined) => !inPersonalInventory && value === key
  const weapons = state.weapons.filter((weapon) => weapon.item !== key || weapon.copy <= inPersonalInventory)
  const dagger = state.ritualDagger
  const removeDagger = dagger?.item === key && dagger.copy > inPersonalInventory
  const patch: Partial<Decisions> = {
    tracking: { ...state.tracking, inventory }, stored, weapons,
    ...(whenEmpty(state.armor) && { armor: '' }), ...(whenEmpty(state.clothing) && { clothing: '' }),
    ...(whenEmpty(state.backpack) && { backpack: '' }),
    ...(whenEmpty(state.heldFocus) && { heldFocus: undefined, focusHand: undefined }),
    ...(removeDagger && { ritualDagger: undefined }),
    ...(metal && item.metal === 'table' && { rulings: { ...state.rulings, [`metal-${key}`]: 'confirmed' } }),
  }
  if (inPersonalInventory > (line?.carried ?? 0) && !outsideInventory(item)) {
    const updated = deriveCharacter({ ...state, ...patch }).gear
    if (updated.occupied === null) return { error: 'unknown-load' } as const
    if (updated.capacity !== null && updated.occupied > updated.capacity) return { error: 'capacity' } as const
  }
  return { patch } as const
}

export function planCustomInventoryChange(state: Decisions, sheet: Character, change: CustomInventoryChange) {
  const items = state.tracking?.customInventory ?? []
  const current = sheet.gear.customItems.find(({ id }) => id === change.id)
  if (change.id !== undefined && !current) return { error: 'invalid' } as const
  const nextId = items.reduce((largest, { id }) => Math.max(largest, id + 1), state.tracking?.nextCustomItemId ?? 1)
  const entry = {
    id: change.id ?? nextId, name: change.name.trim(), quantity: change.quantity,
    carried: change.carried, slots: change.slots, note: change.note,
  }
  const remove = Boolean(current && entry.quantity === 0 && entry.carried === 0)
  if (!remove && !isCustomInventoryItem(entry)) return { error: 'invalid' } as const
  if (!current && nextId >= Number.MAX_SAFE_INTEGER) return { error: 'invalid' } as const
  const addedSlots = stackSlots(entry.slots, entry.carried) - (current?.occupancy ?? 0)
  if (addedSlots > 0) {
    const { occupied, capacity } = sheet.gear
    if (occupied === null) return { error: 'unknown-load' } as const
    if (capacity !== null && occupied + addedSlots > capacity) return { error: 'capacity' } as const
  }
  const customInventory = current
    ? items.flatMap((item) => item.id !== current.id ? [item] : remove ? [] : [entry])
    : [...items, entry]
  return { patch: {
    tracking: { ...state.tracking, customInventory, ...(!current && { nextCustomItemId: nextId + 1 }) },
  } } as const
}
