import { equipment } from '../catalog/gear'
import type { GearItem } from '../catalog/gear'
import { alchemyItems } from '../catalog/magic'
import { between, natural } from './condition-effects'

const provisions = new Set(['rations', 'produce-single', 'produce-bag', 'oil-flask', 'candle', 'incense'])
export const supplyCatalog = new Map<string, GearItem>([
  ...equipment.filter(({ id, ammunition }) => id === 'materials' || provisions.has(id) || ammunition),
  ...alchemyItems,
].map((item) => [item.id, item]))
const consumed = new Set([...provisions, ...alchemyItems.filter(({ singleUse }) => singleUse).map(({ id }) => id)])
export const consumableSupply = (item: GearItem) => consumed.has(item.id) || !!item.ammunition && !item.ammunition.container

type SupplyHistory = { received: number; usedReceived: number; usedStarting: number; crafted?: number }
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

export const carriesAmmoContainer = (line: SupplyLine, lines: readonly SupplyLine[]) => {
  const kind = line.item.ammunition?.kind
  return kind !== undefined && lines.some(({ item, carried }) => carried > 0 && item.ammunition?.kind === kind && item.ammunition.container)
}

export function moveSupplies(stored: Record<string, number>, line: SupplyLine | undefined, quantity: number, destination: 'carry' | 'store') {
  if (!line || !supplyCatalog.has(line.item.id)) return
  const outside = line.quantity - line.carried
  if (!between(quantity, 1, destination === 'carry' ? outside : line.carried)) return
  const after = outside + (destination === 'store' ? quantity : -quantity)
  const placement = { ...stored }
  if (after > 0) placement[line.key] = after
  else delete placement[line.key]
  return placement
}

export function isSupplyStock(value: unknown): value is SupplyStock {
  return !!value && typeof value === 'object' && !Array.isArray(value) && Object.entries(value).every(([id, entry]) => {
    if (!supplyCatalog.has(id) || !entry || typeof entry !== 'object' || Array.isArray(entry)) return false
    const { received, usedReceived, usedStarting, crafted } = entry as Record<string, unknown>
    return natural(received) && between(usedReceived, 0, received) && natural(usedStarting)
      && (crafted === undefined || between(crafted, 0, received))
  })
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
export const potionSupply = (family: 'mana' | 'healing' | 'regeneration', rank: PotionRank) =>
  `potion-${family}-${(['i', 'ii', 'iii'] as const)[rank - 1]}`
