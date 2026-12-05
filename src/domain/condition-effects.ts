import { statusRules } from '../catalog/status'
import { isDamageKind } from './choices'
import type { DamageKind } from './choices'

export type TrackedCondition = Exclude<keyof typeof statusRules, 'fatigued'>
export const trackedConditions = (Object.keys(statusRules) as (keyof typeof statusRules)[])
  .filter((id): id is TrackedCondition => id !== 'fatigued')
export const trackedCondition = (value: unknown): value is TrackedCondition => typeof value === 'string'
  && value !== 'fatigued' && Object.hasOwn(statusRules, value)

export const countdownSizes = [4, 6, 8, 10, 12] as const
export type CountdownDie = typeof countdownSizes[number]
export const roundsWithoutAir = 6
export const roundsPer = { round: 1, minute: 6, scene: 60, hour: 360, shift: 2160, day: 8640 } as const

export type EffectDuration = { kind: 'rounds'; remaining: number } | { kind: 'countdown'; sides: CountdownDie }
export const unconsciousCauses = ['natural-sleep', 'sleep-spell', 'until-damaged'] as const
export type UnconsciousCause = typeof unconsciousCauses[number]
export const isUnconsciousCause = (value: unknown): value is UnconsciousCause => unconsciousCauses.some((id) => id === value)
export type ConditionEffect = {
  id: TrackedCondition
  source: string
  duration?: EffectDuration
  damage?: 'table' | 'countdown'
  damageType?: DamageKind
  detail?: string
  unconsciousCause?: UnconsciousCause
  alchemicalSource?: string
  damagePotency?: number
}
export type EffectResult = { key: string; roll?: number; damage?: number; weakDie?: number; rolledDamage?: number }

export const timedPassiveEffect = (effect: ConditionEffect) => effect.duration?.kind === 'rounds' && effect.damage === undefined

function elapseFixedEffect(effect: ConditionEffect, elapsed: number) {
  const duration = effect.duration
  if (duration?.kind !== 'rounds') return effect
  return duration.remaining > elapsed ? { ...effect, duration: { ...duration, remaining: duration.remaining - elapsed } } : undefined
}

export function elapsePassiveEffects(effects: ConditionEffect[] | undefined, elapsed: number) {
  if (!elapsed || !effects?.some(timedPassiveEffect)) return effects
  const remaining = effects.flatMap((effect) => (timedPassiveEffect(effect) ? elapseFixedEffect(effect, elapsed) : effect) ?? [])
  return remaining.length ? remaining : undefined
}

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
export const natural = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
export const between = (value: unknown, min: number, max: number): value is number => natural(value) && value >= min && value <= max
export const isCountdownDie = (value: unknown): value is CountdownDie => countdownSizes.some((size) => size === value)
export const nextCountdown = (sides: CountdownDie, result: number): CountdownDie | undefined =>
  result === 1 ? countdownSizes[countdownSizes.indexOf(sides) - 1] : sides
export const effectKey = ({ id, source, unconsciousCause, alchemicalSource }: Pick<ConditionEffect, 'id' | 'source' | 'unconsciousCause' | 'alchemicalSource'>) =>
  [id, unconsciousCause ?? alchemicalSource, source.normalize('NFKD').replace(/\p{M}/gu, '').trim().replace(/\s+/g, ' ').toLowerCase()]
    .filter((entry) => entry !== undefined).join('/')

export function isConditionEffect(value: unknown): value is ConditionEffect {
  if (!isRecord(value) || !trackedCondition(value.id) || typeof value.source !== 'string' || !value.source.trim()
    || value.detail !== undefined && typeof value.detail !== 'string') return false
  const { id, duration, damage, damageType, unconsciousCause, alchemicalSource, damagePotency } = value
  if (unconsciousCause !== undefined && (id !== 'unconscious' || !isUnconsciousCause(unconsciousCause))) return false
  if (alchemicalSource !== undefined && (typeof alchemicalSource !== 'string' || !/^[a-z-]+$/.test(alchemicalSource)
    || id !== 'burning' && id !== 'sickened' && id !== 'blinded' && id !== 'restrained' || unconsciousCause !== undefined)) return false
  if (damagePotency !== undefined && (damage !== 'countdown' || !between(damagePotency, 1, Math.floor(Number.MAX_SAFE_INTEGER / 4)))) return false
  if (damageType !== undefined && (damage !== 'countdown' || !isDamageKind(damageType))) return false
  if (duration !== undefined && (!isRecord(duration) || (
    duration.kind === 'rounds' ? !natural(duration.remaining) || duration.remaining === 0
      : duration.kind !== 'countdown' || !isCountdownDie(duration.sides)
  ))) return false
  if (damage === undefined) return id !== 'burning'
  return (id === 'burning' || id === 'sickened') && (damage === 'table' || damage === 'countdown' && duration?.kind === 'countdown')
}

export function isConditionEffectList(value: unknown): value is ConditionEffect[] {
  return Array.isArray(value) && value.every(isConditionEffect) && new Set(value.map(effectKey)).size === value.length
}

export function replaceConditionEffect(effects: ConditionEffect[] | undefined, effect: ConditionEffect) {
  const key = effectKey(effect)
  return [...(effects ?? []).filter((entry) => effectKey(entry) !== key), effect]
}

export function roundInputs(
  effects: readonly ConditionEffect[], conditions: readonly TrackedCondition[], suppressed: readonly TrackedCondition[] = [],
) {
  const active: readonly ConditionEffect[] = conditions.includes('burning')
    ? [...effects, { id: 'burning', source: '', damage: 'table' } as const] : effects
  return active.flatMap((effect) => {
    const sides = effect.duration?.kind === 'countdown' ? effect.duration.sides : undefined
    const damage = suppressed.includes(effect.id) ? undefined : effect.damage
    return sides || damage ? [{ ...effect, key: effectKey(effect), sides, damage }] : []
  })
}

export function resolveEffects(
  effects: readonly ConditionEffect[], conditions: readonly TrackedCondition[], elapsed: number, results: readonly EffectResult[],
  suppressed: readonly TrackedCondition[] = [],
) {
  const inputs = roundInputs(effects, conditions, suppressed)
  if (elapsed !== 1 && inputs.length > 0) return null
  const reported = new Map(results.map((result) => [result.key, result]))
  if (reported.size !== inputs.length || reported.size !== results.length) return null
  const damage: ({ amount: number; final: true } | { amount: number; final: false; kind: DamageKind; dice: number; weakDie?: number })[] = []
  for (const input of inputs) {
    const result = reported.get(input.key)
    if (!result || (input.sides ? !between(result.roll, 1, input.sides) : result.roll !== undefined)) return null
    if (input.damage === 'table' && !natural(result.damage)
      || input.damage === undefined && result.damage !== undefined
      || result.damage !== undefined && !natural(result.damage)) return null
    const raw = input.damage === 'countdown' && result.damage === undefined
    if (result.weakDie !== undefined && (!raw || !between(result.weakDie, 1, Number.MAX_SAFE_INTEGER))) return null
    const potency = input.damagePotency ?? 0
    const exploded = raw && potency > 0 && result.roll === input.sides
    if (exploded ? !between(result.rolledDamage, input.sides! + 1, Number.MAX_SAFE_INTEGER) || result.rolledDamage % input.sides! === 0
      : result.rolledDamage !== undefined) return null
    if (raw) {
      const rolled = result.rolledDamage ?? result.roll!
      const dice = exploded ? Math.ceil(rolled / input.sides!) : 1
      const amount = rolled + potency * dice
      const weakDie = result.weakDie === undefined ? undefined : result.weakDie + potency
      if (!natural(amount) || weakDie !== undefined && !natural(weakDie)) return null
      damage.push({ amount, final: false, kind: input.damageType ?? 'other', dice, weakDie })
    }
    else if (input.damage) damage.push({ amount: result.damage!, final: true })
  }
  const remaining = effects.flatMap((effect): ConditionEffect[] => {
    const { duration } = effect
    if (!duration) return [effect]
    if (duration.kind === 'rounds') {
      const current = elapseFixedEffect(effect, elapsed)
      return current ? [current] : []
    }
    if (reported.get(effectKey(effect))?.roll !== 1) return [effect]
    const smaller = nextCountdown(duration.sides, 1)
    return smaller ? [{ ...effect, duration: { kind: 'countdown', sides: smaller } }] : []
  })
  return { damage, remaining }
}
