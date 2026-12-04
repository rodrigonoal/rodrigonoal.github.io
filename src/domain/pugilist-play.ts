import type { Character } from './character'
import { between, nextCountdown } from './condition-effects'

export type Moxie = { sides: 4 | 6; cause: 'damage' | 'fatigue' }
export type MoxieRound = { round?: number; hits?: Record<number, number>; plotArmorAfter?: number[] }

export function isMoxie(value: unknown): value is Moxie {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const { sides, cause } = value as Record<string, unknown>
  return (sides === 4 || sides === 6) && (cause === 'damage' || cause === 'fatigue')
}

export function startMoxie(sheet: Character, cause: Moxie['cause']): Moxie | undefined {
  if (sheet.heroClass?.id !== 'pugilist' || sheet.level < 4) return
  return { sides: sheet.level >= 8 ? 6 : 4, cause }
}

export function tickMoxie(moxie: Moxie, result: number): Moxie | undefined {
  const sides = nextCountdown(moxie.sides, result)
  return sides === 4 || sides === 6 ? { ...moxie, sides } : undefined
}

export function validMoxieRoll(sides: Moxie['sides'] | undefined, result: unknown) {
  return sides ? between(result, 1, sides) : result === undefined
}

export function moxieDamageDie(current: { moxie?: Moxie }, amount: number) {
  return amount > 0 ? current.moxie?.sides : undefined
}
