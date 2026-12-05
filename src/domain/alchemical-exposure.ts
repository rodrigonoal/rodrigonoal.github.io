import { between, natural } from './condition-effects'
import type { ConditionEffect, CountdownDie, TrackedCondition } from './condition-effects'
import { isDamageKind } from './choices'
import type { DamageKind } from './choices'
import type { IncomingDamage } from './damage-play'
import { potionPotency } from './potion-play'
import type { PotionPotency } from './potion-play'

type ExposureRule = {
  circumstances?: readonly string[]
  damage?: DamageKind
  countdown?: { status: TrackedCondition; sides: CountdownDie; circumstance?: string; damage?: DamageKind }
  turnEffect?: true
}

const acid = (circumstance: string) => ({
  circumstances: ['flesh', circumstance], damage: 'acid',
  countdown: { status: 'burning', sides: 6, circumstance, damage: 'acid' },
}) as const satisfies ExposureRule
const poison = {
  circumstances: ['consumed', 'injury'], countdown: { status: 'sickened', sides: 4, damage: 'poison' },
} as const satisfies ExposureRule

// Alpha 4 pp. 83, 85–86, 89. These entries apply when the table confirms exposure.
export const exposureRules = {
  'acid-basic': { damage: 'acid', countdown: { status: 'burning', sides: 4, damage: 'acid' } },
  'acid-defoliator': acid('wood-or-plant'),
  'acid-oxidizing': acid('metal'),
  'alchemists-fire': { damage: 'fire', countdown: { status: 'burning', sides: 4, damage: 'fire' } },
  'dwarfblind-stone': { countdown: { status: 'blinded', sides: 6 } },
  'frigid-azote': { damage: 'cold', turnEffect: true },
  'holy-water': { circumstances: ['vulnerable-being', 'other-being'], damage: 'other', countdown: { status: 'burning', sides: 4, damage: 'other' } },
  'levin-shell': { circumstances: ['direct-hit', 'close-splash'], damage: 'shock', turnEffect: true },
  'poison-basic': poison,
  'poison-deadly-nightshade': poison,
  'poison-truth-serum': { countdown: { status: 'sickened', sides: 8 } },
  'tanglefoot-bag': { circumstances: ['dry', 'underwater'], countdown: { status: 'restrained', sides: 4, circumstance: 'dry' } },
  'thunderstone': { turnEffect: true },
} as const satisfies Record<string, ExposureRule>

export type ExposureItem = keyof typeof exposureRules
export const exposureItems = Object.keys(exposureRules) as ExposureItem[]
export const isExposureItem = (value: unknown): value is ExposureItem => typeof value === 'string' && Object.hasOwn(exposureRules, value)
export const exposureRule = (item: ExposureItem): ExposureRule => exposureRules[item]

const timedItems = ['frigid-azote', 'levin-shell', 'thunderstone'] as const
export type TimedExposure = typeof timedItems[number]
export type TimedExposures = Partial<Record<TimedExposure, number>>
export const isTimedExposure = (value: unknown): value is TimedExposure => timedItems.some((id) => id === value)
export function isTimedExposures(value: unknown): value is TimedExposures {
  return !!value && typeof value === 'object' && !Array.isArray(value)
    && Object.entries(value).every(([id, turns]) => isTimedExposure(id) && between(turns, 1, 2))
}
export function elapseTimedExposures(effects: TimedExposures | undefined, turns: number) {
  if (!effects || !turns) return effects
  const next: TimedExposures = {}
  for (const id of timedItems) {
    const remaining = (effects[id] ?? 0) - turns
    if (remaining > 0) next[id] = remaining
  }
  return Object.keys(next).length ? next : undefined
}

type ExposureDamage = Pick<IncomingDamage, 'total' | 'dice' | 'relic' | 'affinity' | 'weakDie' | 'moxieRoll'
  | 'weaponDefense' | 'shootingIrons' | 'enemyAttack'> & { kind?: DamageKind }
export type ReceiveAlchemical = {
  type: 'receive-alchemical'; item: ExposureItem; circumstance?: string; source?: string
  duringOwnTurn?: true; potency?: PotionPotency; hit?: ExposureDamage
}

export function exposureAtTable(action: ReceiveAlchemical, context: { darksight: boolean; classId?: string; level: number }) {
  if (!isExposureItem(action.item) || action.source !== undefined && (typeof action.source !== 'string' || action.source.length > 120)) return
  const { item, circumstance, duringOwnTurn, hit } = action
  const rule = exposureRule(item)
  if (rule.circumstances ? !rule.circumstances.some((id) => id === circumstance) : circumstance !== undefined) return
  if (duringOwnTurn !== undefined && (duringOwnTurn !== true || !rule.turnEffect)) return
  const ineffective = item === 'holy-water' && circumstance !== 'vulnerable-being'
    || item === 'dwarfblind-stone' && !context.darksight || item === 'tanglefoot-bag' && circumstance === 'underwater'
  const direct = !ineffective && rule.damage
  if (direct ? !hit || !natural(hit.total) || !between(hit.dice, 1, Number.MAX_SAFE_INTEGER)
    || hit.kind !== undefined && !isDamageKind(hit.kind) : hit !== undefined) return
  if (action.potency !== undefined && (ineffective || !rule.damage && !rule.countdown?.damage)) return
  const potency = potionPotency(action.potency, context.classId, context.level)
  if (potency === undefined) return
  const countdown = !ineffective && rule.countdown && (!rule.countdown.circumstance || circumstance === rule.countdown.circumstance)
    ? rule.countdown : undefined
  const effect: ConditionEffect | undefined = countdown ? {
    id: countdown.status, source: action.source?.trim() || item, alchemicalSource: item,
    duration: { kind: 'countdown', sides: countdown.sides },
    ...(countdown.damage && { damage: 'countdown' as const, damageType: countdown.damage, ...(potency && { damagePotency: potency }) }),
  } : undefined
  const timed = isTimedExposure(item) ? { item, turns: duringOwnTurn ? 2 : 1 } : undefined
  let damage: IncomingDamage | undefined
  if (direct && hit) {
    const splash = item === 'levin-shell' && circumstance === 'close-splash'
    if (splash && hit.shootingIrons) return
    const total = hit.total + potency * hit.dice
    const weakDie = hit.weakDie === undefined ? undefined : hit.weakDie + potency
    if (!natural(total) || hit.weakDie !== undefined && (!between(hit.weakDie, 1, Number.MAX_SAFE_INTEGER) || !natural(weakDie))) return
    damage = { ...hit, type: 'receive-damage', target: 'self', source: 'attack', kind: hit.kind ?? direct,
      total: splash ? Math.floor(total / 2) : total, weakDie }
  }
  return { damage, effect, timed, ineffective }
}

export function alchemicalEffectNote(item: string | undefined, english: boolean) {
  return item === 'poison-truth-serum' ? english ? 'Cannot willingly lie' : 'Não pode mentir voluntariamente' : undefined
}

export const timedExposureName = (item: TimedExposure, english: boolean) => ({
  'frigid-azote': english ? 'Half Speed' : 'Velocidade pela metade',
  'levin-shell': english ? 'Dazed' : 'Atordoado',
  thunderstone: english ? 'Cannot hear' : 'Sem audição',
})[item]
