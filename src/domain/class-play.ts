import { between, countdownSizes, natural, roundsPer } from './condition-effects'
import type { TrackedCondition } from './condition-effects'

export const holyDiverSaves = {
  bless: { pt: 'Bênção · +d4 na rolagem de resistência.', en: 'Bless · +d4 to the Save roll.' },
  exalt: { pt: 'Exaltação · +1 em Vontade contra Amedrontado, ou +2 se a fonte for Infernal ou Morto-Vivo.',
    en: 'Exalt · +1 to Will Saves against Frightened, or +2 if the source is a Hellspawn or Undead.' },
}

export const holyDiverSaveInEnglish = (text: string) => Object.values(holyDiverSaves).find(({ pt }) => pt === text)?.en

export type Sorcery = {
  spentHp: number
  powers: 4[]
  burst: number
  doomed?: boolean
  exhaustedMax?: number
  vaporized?: boolean
}

export const initialSorcery: Sorcery = { spentHp: 0, powers: [], burst: 0 }

export function isSorcery(value: unknown): value is Sorcery {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const { spentHp, powers, burst, doomed, exhaustedMax, vaporized } = value as Record<string, unknown>
  return natural(spentHp) && Array.isArray(powers) && powers.every((die) => die === 4) && natural(burst)
    && (exhaustedMax === undefined || natural(exhaustedMax) && doomed === true)
    && (doomed === undefined || typeof doomed === 'boolean' && (!doomed || powers.length > 0))
    && (vaporized === undefined || typeof vaporized === 'boolean' && (!vaporized || powers.length === 0 && !doomed))
}

export const divineResolve: readonly TrackedCondition[] = ['blinded', 'paralyzed', 'sickened']
export const revelations = (classId: string | undefined, level: number) => classId === 'revelator' && level >= 6 ? divineResolve : []
export const murderMode: readonly TrackedCondition[] = ['charmed', 'confused', 'frightened']
export type Rage = { remaining: number; exerted: boolean }

export function isRage(value: unknown): value is Rage {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const { remaining, exerted } = value as Record<string, unknown>
  return between(remaining, 1, roundsPer.minute) && typeof exerted === 'boolean'
}
export const fourLevelSteps = (level: number, first: number) => Math.floor((level - first) / 4)
export const quickeningLimit = (level: number) => level >= 2 ? fourLevelSteps(level, 2) : null
export const overtunedThreshold = (level: number) => level >= 2 ? 21 - fourLevelSteps(level, 2) : null

export function overtunedLuck(level: number, before: number, bonus: number) {
  const target = overtunedThreshold(level)
  return target !== null && between(before, 1, 20) && natural(bonus) && bonus > 0
    && (bonus <= 6 || level >= 10 && bonus % 6 !== 0) && before < target && bonus >= target - before
}

export function layingOnHands(level: number) {
  const index = Math.max(0, fourLevelSteps(level, 2))
  const sides = countdownSizes[Math.min(index, countdownSizes.length - 1)]
  return { sides, modifier: level + Math.max(0, index - (countdownSizes.length - 1)) }
}

export type OverpowerRoll = { first: number; total: number }
export function isOverpowerRoll(value: unknown): value is OverpowerRoll {
  if (!value || typeof value !== 'object') return false
  const { first, total } = value as Record<string, unknown>
  return between(first, 1, 4) && natural(total) && (first < 4 ? total === first : total >= 5 && total % 4 !== 0)
}

export function resolveOverpower(sorcery: Sorcery, rolls: readonly OverpowerRoll[], baseHp: number, fatigue: number, sickened: boolean) {
  if (rolls.length !== sorcery.powers.length || !rolls.every(isOverpowerRoll)) return
  const ends = rolls.filter(({ first }) => first === 1).length
  if (sorcery.doomed && ends > 0) return { sorcery: { ...initialSorcery, vaporized: true }, healing: 0 }
  const bonus = rolls.reduce((sum, { total }) => sum + total, 0)
  if (!Number.isSafeInteger(bonus)) return
  const spentHp = Math.max(0, sorcery.spentHp - bonus)
  const exhaustedMax = fatigue === 5 ? Math.min(Math.max(0, baseHp - spentHp), (sorcery.exhaustedMax ?? 0) + bonus) : undefined
  const healing = sickened ? rolls.reduce((sum, { total }) => sum + Math.max(0, total - 2 * (Math.floor(total / 4) + 1)), 0) : bonus
  const powers = sorcery.powers.filter((_, index) => rolls[index].first !== 1)
  return { sorcery: { ...sorcery, spentHp, burst: bonus, exhaustedMax, powers }, healing }
}
