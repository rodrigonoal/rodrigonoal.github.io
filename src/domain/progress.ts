import type { HeroClass } from '../catalog/people'
import { skillIds, statIds } from './choices'
import type { PerkDecision, Skill, Stat } from './choices'
import { isFeatureRevision } from './feature-revision'
import type { FeatureRevision } from './feature-revision'

export const xpPaces = ['quick', 'normal', 'epic', 'saga'] as const
export type XpPace = typeof xpPaces[number]
export type LevelingMethod = XpPace | 'destiny'

export const destinyMilestones = 9
export const xpQuestions = ['quest', 'failure', 'boss', 'hindered', 'discovery', 'treasure'] as const
export type XpQuestion = typeof xpQuestions[number]

export type LevelChoices = {
  stat?: Stat
  training?: Skill
  perk?: PerkDecision
  fightingStyle?: PerkDecision
  spell?: string
  formula?: string
}

export type RecordedAdvance = { method: LevelingMethod; choices: LevelChoices }
export type ProgressState = { method?: LevelingMethod; xp: number; milestones: number; advances?: RecordedAdvance[]; revisions?: FeatureRevision[] }
export const initialProgress: ProgressState = { xp: 0, milestones: 0 }

export type ProgressAction = { type: 'method'; method?: LevelingMethod }
  | { type: 'session'; answers: readonly XpQuestion[] }
  | { type: 'milestone' }

const hasMethod = (value: unknown): value is LevelingMethod => value === 'destiny' || xpPaces.includes(value as XpPace)
const natural = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
const record = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value)
const text = (value: unknown) => typeof value === 'string'
const isPerk = (value: unknown) => record(value) && text(value.id) && (value.variant === undefined || text(value.variant))

export function isLevelChoices(value: unknown): value is LevelChoices {
  if (!record(value)) return false
  const { stat, training, perk, fightingStyle, spell, formula } = value
  return (stat === undefined || statIds.includes(stat as Stat)) && (training === undefined || skillIds.includes(training as Skill))
    && (perk === undefined || isPerk(perk)) && (fightingStyle === undefined || isPerk(fightingStyle))
    && (spell === undefined || text(spell)) && (formula === undefined || text(formula))
}

export function isProgressState(value: unknown): value is ProgressState {
  if (!record(value)) return false
  const { method, xp, milestones, advances, revisions } = value
  return (method === undefined || hasMethod(method)) && natural(xp) && natural(milestones) && milestones <= destinyMilestones
    && (advances === undefined || Array.isArray(advances)
      && advances.every((advance) => record(advance) && hasMethod(advance.method) && isLevelChoices(advance.choices))
      && advances.filter(({ method }) => method === 'destiny').length <= milestones)
    && (revisions === undefined || Array.isArray(revisions) && revisions.every((item) => isFeatureRevision(item)
      && item.level <= (Array.isArray(advances) ? advances.length + 1 : 1)))
}

export function xpToAdvance(pace: XpPace, nextLevel: number): number | null {
  if (!natural(nextLevel) || nextLevel < 2) return null
  const cost = { quick: 5, normal: 5 * nextLevel, epic: 7 * nextLevel, saga: 10 * nextLevel }[pace]
  return natural(cost) ? cost : null
}

export function advanceCost(state: ProgressState, nextLevel: number) {
  if (state.method === 'destiny') return state.milestones > (state.advances ?? []).filter(({ method }) => method === 'destiny').length ? 0 : null
  if (!state.method) return null
  const cost = xpToAdvance(state.method, nextLevel)
  return cost !== null && state.xp >= cost ? cost : null
}

const threeLevelCasters = new Set(['druid', 'magus', 'revelator'])

export function classGrowth(entry: HeroClass, level: number) {
  const slowCasting = threeLevelCasters.has(entry.id)
  const casting = entry.casting && {
    ...entry.casting,
    spells: entry.casting.spells + Math.floor((level - 1) / (slowCasting ? 3 : 2)),
    mana: entry.casting.mana * level,
    castMax: slowCasting ? 1 + Math.ceil(level / 2) : 2 + level,
  }
  const formulae = entry.formulae && {
    count: entry.formulae.count + Math.floor((level - 1) / 3),
    maxSilver: entry.formulae.maxSilver * level,
  }
  return { casting, formulae, sneakAttackDice: entry.id === 'rogue' ? Math.ceil(level / 3) : undefined }
}

export function maxHpForLevel(might: number | undefined, level: number, tough: number) {
  return might === undefined ? null : (might + tough) * level
}

export function recordProgress(state: ProgressState, action: ProgressAction): ProgressState {
  if (action.type === 'method') return (action.method === undefined || hasMethod(action.method)) && state.method !== action.method
    ? { ...state, method: action.method } : state
  if (action.type === 'milestone') return state.method === 'destiny' && state.milestones < destinyMilestones
    ? { ...state, milestones: state.milestones + 1 } : state
  if (!state.method || state.method === 'destiny' || !action.answers.every((question) => xpQuestions.includes(question))) return state
  const xp = state.xp + new Set(action.answers).size
  return natural(xp) && xp > state.xp ? { ...state, xp } : state
}
