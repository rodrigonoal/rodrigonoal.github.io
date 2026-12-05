import { roundsPer, roundsWithoutAir } from './condition-effects'
import type { ConditionEffect, TrackedCondition } from './condition-effects'
import type { Character } from './character'
import type { Beast } from '../catalog/beasts'
import { beastBreathLimit } from './beast-play'

export const maxTrackedBreath = 2 * roundsPer.hour

export function breathLimit(sheet: Character, beast?: Beast, breathMinutes = 0) {
  const swimmer = sheet.countPerk('swimmer')
  const otherSwim = sheet.heroClass?.id === 'hunter' && sheet.level >= 2 || /\bSwim\b/.test(beast?.stats.Speed ?? '')
  const swimmerLimit = swimmer > 1 || swimmer && otherSwim ? roundsPer.scene : roundsWithoutAir
  return Math.max(swimmerLimit, beastBreathLimit(beast), breathMinutes * roundsPer.minute)
}

type CoveredTime = { from: number; to: number }
type BreathConditions = {
  conditions: readonly TrackedCondition[]
  effects?: readonly ConditionEffect[]
}

function statusTime(state: BreathConditions, id: TrackedCondition, immune: readonly TrackedCondition[]) {
  if (immune.includes(id)) return 0
  if (state.conditions.includes(id)) return Infinity
  return state.effects?.reduce((longest, effect) => effect.id !== id ? longest
    : Math.max(longest, effect.duration?.kind === 'rounds' ? effect.duration.remaining : Infinity), 0) ?? 0
}

function coveredTime(state: BreathConditions, longbreath: number, freedom: number, immune: readonly TrackedCondition[]): CoveredTime[] {
  if (!longbreath) return []
  const start = Math.max(statusTime(state, 'incapacitated', immune), statusTime(state, 'unconscious', immune))
  const paralysis = statusTime(state, 'paralyzed', immune)
  if (paralysis <= freedom) return start < longbreath ? [{ from: start, to: longbreath }] : []
  const before = Math.min(freedom, longbreath)
  const after = Math.max(start, paralysis)
  return [
    ...(start < before ? [{ from: start, to: before }] : []),
    ...(after < longbreath ? [{ from: after, to: longbreath }] : []),
  ]
}

export function breathing(state: BreathConditions, elapsedWithoutProtection: number | undefined, limit: number,
  longbreath: number, freedom: number, immune: readonly TrackedCondition[]) {
  const covered = coveredTime(state, longbreath, freedom, immune)
  const protectedNow = covered[0]?.from === 0
  let remaining = Math.max(0, limit - (elapsedWithoutProtection ?? 0))
  let cursor = 0
  for (const { from, to } of covered) {
    const gap = from - cursor
    if (gap > remaining) break
    remaining -= gap
    cursor = to
  }
  return {
    limit, covered, protectedNow,
    untilSuffocation: elapsedWithoutProtection === undefined ? undefined : cursor + remaining,
    suffocating: elapsedWithoutProtection !== undefined && elapsedWithoutProtection >= limit && !protectedNow,
  }
}

export function advanceBreath(breath: number | undefined, elapsed: number, covered: readonly CoveredTime[], limit: number = roundsPer.scene) {
  if (breath === undefined) return
  const protectedRounds = covered.reduce((total, { from, to }) => total + Math.max(0, Math.min(to, elapsed) - from), 0)
  return Math.min(Math.max(breath, roundsPer.scene, limit), breath + (elapsed - protectedRounds))
}
