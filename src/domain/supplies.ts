import { equipment } from '../catalog/gear'
import type { GearItem } from '../catalog/gear'
import { alchemyItems } from '../catalog/magic'
import { between, natural } from './condition-effects'
import { itemKey, outsideInventory, resourcefulValue } from './gear'
import type { ResourcefulItem } from './gear'

const provisions = new Set(['rations', 'produce-single', 'produce-bag', 'oil-flask', 'candle', 'incense'])
export const supplyCatalog = new Map<string, GearItem>([
  ...equipment.filter(({ id, ammunition }) => id === 'materials' || provisions.has(id) || ammunition),
  ...alchemyItems,
].map((item) => [item.id, item]))
const consumed = new Set([...provisions, ...alchemyItems.filter(({ singleUse }) => singleUse).map(({ id }) => id)])
export const consumableSupply = (item: GearItem) => consumed.has(item.id) || !!item.ammunition && !item.ammunition.container

type SupplyHistory = {
  received: number
  usedReceived: number
  usedStarting: number
  crafted?: number
  remembered?: number
  item?: ResourcefulItem
}
export type SupplyStock = Record<string, SupplyHistory>
export type SupplyMove = { id: string; quantity: number; destination: 'carry' | 'store' }
const noHistory: SupplyHistory = { received: 0, usedReceived: 0, usedStarting: 0 }

type SupplyLine = {
  key: string
  item: GearItem
  startingQuantity: number
  quantity: number
  carried: number
}

export const movableSupply = (line: SupplyLine) => !outsideInventory(line.item)

export const carriesAmmoContainer = (line: SupplyLine, lines: readonly SupplyLine[]) => {
  const kind = line.item.ammunition?.kind
  return kind !== undefined && lines.some(({ item, carried }) => carried > 0 && item.ammunition?.kind === kind && item.ammunition.container)
}

export function moveSupplies(stored: Record<string, number>, line: SupplyLine | undefined, quantity: number, destination: 'carry' | 'store') {
  if (!line || !movableSupply(line)) return
  const outside = line.quantity - line.carried
  if (!between(quantity, 1, destination === 'carry' ? outside : line.carried)) return
  const after = outside + (destination === 'store' ? quantity : -quantity)
  const placement = { ...stored }
  if (after > 0) placement[line.key] = after
  else delete placement[line.key]
  return placement
}

function isRememberedItem(value: unknown, key: string): value is ResourcefulItem {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const { id, metal, materialValue } = value as Record<string, unknown>
  if (typeof id !== 'string' || (metal !== undefined && typeof metal !== 'string') ||
    (materialValue !== undefined && typeof materialValue !== 'number')) return false
  const choice = { id, metal, materialValue }
  return resourcefulValue(choice) !== null && itemKey({ ...choice, quantity: 1 }) === key
}

export function isSupplyStock(value: unknown): value is SupplyStock {
  return !!value && typeof value === 'object' && !Array.isArray(value) && Object.entries(value).every(([id, entry]) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false
    const { received, usedReceived, usedStarting, crafted = 0, remembered, item } = entry as Record<string, unknown>
    if (!natural(received) || !between(usedReceived, 0, received) || !natural(usedStarting) || !between(crafted, 0, received)) return false
    if (remembered === undefined) return item === undefined && supplyCatalog.has(id)
    if (!between(remembered, 1, received - crafted) || !isRememberedItem(item, id)) return false
    return (supplyCatalog.has(id) || remembered === received) &&
      (item.materialValue === undefined || Number.isSafeInteger(received * item.materialValue))
  })
}

export function rememberSupply(stock: SupplyStock | undefined, choice: ResourcefulItem, quantity: number): SupplyStock | undefined {
  const id = itemKey({ ...choice, quantity: 1 })
  const history = stock?.[id] ?? noHistory
  const received = history.received + 1
  if (!natural(quantity) || quantity === Number.MAX_SAFE_INTEGER || !Number.isSafeInteger(received) ||
    (choice.materialValue !== undefined && !Number.isSafeInteger(received * choice.materialValue))) return
  const { id: itemId, metal, materialValue } = choice
  const item = { id: itemId, ...(metal !== undefined && { metal }), ...(materialValue !== undefined && { materialValue }) }
  return { ...stock, [id]: { ...history, received, remembered: (history.remembered ?? 0) + 1, item } }
}

export function receiveSupply(stock: SupplyStock | undefined, id: string, quantity: number, amount: number, crafted = false): SupplyStock | undefined {
  if (!supplyCatalog.has(id) || !between(amount, 1, Number.MAX_SAFE_INTEGER - quantity)) return
  const history = stock?.[id] ?? noHistory
  const received = history.received + amount
  if (!Number.isSafeInteger(received) || id === 'materials' && !Number.isSafeInteger(received * (supplyCatalog.get(id)?.price ?? 1))) return
  return { ...stock, [id]: { ...history, received, ...(crafted && { crafted: (history.crafted ?? 0) + amount }) } }
}

export function spendSupply(stock: SupplyStock | undefined, line: SupplyLine | undefined, amount: number): SupplyStock | undefined {
  if (!line || !supplyCatalog.has(line.item.id) || line.item.ammunition?.container || !between(amount, 1, line.carried)) return
  const history = stock?.[line.key] ?? noHistory
  const fromStarting = Math.min(amount, Math.max(0, line.startingQuantity - history.usedStarting))
  const usedReceived = history.usedReceived + (amount - fromStarting)
  if (usedReceived > history.received) return
  return {
    ...stock,
    [line.key]: { ...history, usedReceived, usedStarting: history.usedStarting + fromStarting },
  }
}

export const potionRanks = [1, 2, 3] as const
export type PotionRank = typeof potionRanks[number]
export const potionSupply = (family: 'mana' | 'healing' | 'regeneration' | 'invulnerability' | 'speed' | 'anger', rank: PotionRank) =>
  `potion-${family}-${(['i', 'ii', 'iii'] as const)[rank - 1]}`
