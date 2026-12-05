import type { PerkDecision } from './choices'
const natural = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0

export type FeatureLocation =
  | { kind: 'spell' | 'perk' | 'secret'; slot: string }
  | { kind: 'formula'; index: number }
  | { kind: 'advance-spell' | 'advance-formula' | 'advance-style' | 'advance-secret'; level: number }

export type FeatureValue = string | PerkDecision
export type ResearchMethod = 'study' | 'recall'
export type FeatureRevision = {
  method: ResearchMethod
  level: number
  heroClass: string
  location: FeatureLocation
  before: FeatureValue
  after: FeatureValue
}

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const token = (value: unknown): value is string => typeof value === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(value)
const levelNumber = (value: unknown): value is number => natural(value) && value >= 1
const perkValue = (value: unknown): value is PerkDecision => isRecord(value) && token(value.id)
  && (value.variant === undefined || token(value.variant)) && (value.skill === undefined || token(value.skill))

export const isPerkLocation = (location: FeatureLocation) => location.kind === 'perk' || location.kind === 'advance-style'

function isLocation(value: unknown): value is FeatureLocation {
  if (!isRecord(value)) return false
  if (value.kind === 'spell' || value.kind === 'perk' || value.kind === 'secret') return token(value.slot)
  if (value.kind === 'formula') return natural(value.index)
  return ['advance-spell', 'advance-formula', 'advance-style', 'advance-secret'].includes(value.kind as string)
    && levelNumber(value.level) && value.level >= 2
}

export function featureKey(location: FeatureLocation) {
  return `${location.kind}/${'slot' in location ? location.slot : 'level' in location ? location.level : location.index}`
}

export function sameFeatureValue(first: FeatureValue, second: FeatureValue) {
  return typeof first === 'string' || typeof second === 'string' ? first === second
    : first.id === second.id && first.variant === second.variant && first.skill === second.skill
}

export function isFeatureRevision(value: unknown): value is FeatureRevision {
  if (!isRecord(value) || !isLocation(value.location) || !levelNumber(value.level) || !token(value.heroClass)
    || value.method !== 'study' && value.method !== 'recall') return false
  if ('level' in value.location && value.location.level > value.level) return false
  if (isPerkLocation(value.location)) return value.method === 'study' && perkValue(value.before) && perkValue(value.after)
    && !sameFeatureValue(value.before, value.after)
  return token(value.before) && token(value.after) && value.before !== value.after
    && (value.method === 'study' || !value.location.kind.includes('formula'))
}

export function activeFeatureRevision(
  revisions: readonly FeatureRevision[], heroClass: string, location: FeatureLocation, current: FeatureValue,
) {
  const key = featureKey(location)
  const newest = revisions.findLast((event) => event.heroClass === heroClass && featureKey(event.location) === key)
  return newest && sameFeatureValue(newest.after, current) ? newest : undefined
}
