import { between, isCountdownDie, natural, nextCountdown } from './condition-effects'
import type { CountdownDie } from './condition-effects'
import type { PotionRank } from './supplies'

export type PotionPotency = { source: 'self' } | { source: 'table'; bonus: number }
export type Regeneration = CountdownDie | { sides: CountdownDie; potency: number }
export type RegenerationRoll = number | { first: number; total: number }

const maxPotency = Math.floor(Number.MAX_SAFE_INTEGER / 4)
export const alchemicalPotency = (classId: string | undefined, level: number) => classId === 'alchemist' ? Math.floor(level / 4) : 0

export function potionPotency(source: PotionPotency | undefined, classId: string | undefined, level: number) {
  if (!source) return 0
  if (source.source === 'self') return alchemicalPotency(classId, level) || undefined
  if (source.source === 'table' && between(source.bonus, 1, maxPotency)) return source.bonus
}

export function isRegeneration(value: unknown): value is Regeneration {
  if (isCountdownDie(value)) return true
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const { sides, potency } = value as Record<string, unknown>
  return isCountdownDie(sides) && between(potency, 1, maxPotency)
}

export const regenerationSides = (effect: Regeneration) => typeof effect === 'number' ? effect : effect.sides
export const regenerationPotency = (effect: Regeneration) => typeof effect === 'number' ? 0 : effect.potency
export function regenerationNotation(effect: Regeneration) {
  const sides = regenerationSides(effect)
  const potency = regenerationPotency(effect)
  return potency ? `Cd${sides}! (+${potency})` : `Cd${sides}`
}

// A d6 explosion adds another d6. Every extra die has a preceding 6.
export function healingPotionHp(rank: PotionRank, total: number, dice: number, potency: number, sickened: boolean) {
  if (!between(dice, rank, Number.MAX_SAFE_INTEGER) || (!potency && dice !== rank)
    || !between(total, rank + (dice - rank) * 6, dice * 6)) return
  return healingWithPotency(total, dice, rank, potency, sickened)
}

function healingWithPotency(total: number, dice: number, flat: number, potency: number, sickened: boolean) {
  return Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, total + flat + (potency - (sickened ? 2 : 0)) * dice))
}

export function startRegeneration(rank: PotionRank, potency: number): Regeneration {
  const sides = ([4, 6, 8] as const)[rank - 1]
  return potency ? { sides, potency } : sides
}

// Only the first face controls Cd. The additional rolls belong to the healing.
export function resolveRegeneration(effect: Regeneration, roll: RegenerationRoll, sickened: boolean) {
  const sides = regenerationSides(effect)
  const potency = regenerationPotency(effect)
  const first = typeof roll === 'number' ? roll : roll?.first
  const total = typeof roll === 'number' ? roll : roll?.total
  if (!between(first, 1, sides) || !natural(total) || total < first
    || total > first && (!potency || first !== sides)) return
  const dice = Math.ceil(total / sides)
  const next = nextCountdown(sides, first)
  return {
    healing: healingWithPotency(total, dice, 0, potency, sickened),
    effect: next === undefined ? undefined : potency ? { sides: next, potency } : next,
  }
}
