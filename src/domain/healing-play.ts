import { between, natural } from './condition-effects'

export const curableConditions = ['berserk', 'blinded', 'charmed', 'confused', 'dazed', 'frightened', 'paralyzed', 'sickened'] as const
export type CurableCondition = typeof curableConditions[number]
export type HealingRoll = { dice: number; total: number }
export type LifeHealing = { roll: HealingRoll; selfApplied: boolean }
export type LifeReturn = { hp: 0 | 1; fatigue: number; pending?: boolean }

export type HealingPlay = {
  bonusUsed?: boolean
  overflowUsed?: boolean
  life?: LifeHealing
  revived?: LifeReturn
}

export type HealingSource = { type: 'table'; amount: number }
  | { type: 'life'; mana: number; healingMana: number; roll: HealingRoll }
  | { type: 'same-life' }

export type HealingTarget = { type: 'self' }
  | { type: 'other'; missing: number; sickened: boolean }

export type HealingChoices = {
  bonus?: boolean
  cure: CurableCondition[]; overflow?: 'self' | 'other'
}

export type HealingAction = HealingChoices & { type: 'apply-healing'; source: HealingSource; target: HealingTarget }

export type LifeRevivalAction = {
  type: 'revive-with-life'; mana: number; fatigue: number; age: 'last-turn' | 'within-hour'
  diedFromDamage: boolean; focus?: boolean; usesAction?: boolean
}

export type ReceiveLifeAction = { type: 'receive-life'; lifeGiver: boolean; confirmed: boolean }

export const isCurableCondition = (id: unknown): id is CurableCondition => curableConditions.some((status) => status === id)

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function isHealingRoll(value: unknown): value is HealingRoll {
  return isRecord(value) && between(value.dice, 1, Number.MAX_SAFE_INTEGER) && between(value.total, value.dice, value.dice * 6)
}

export function isHealingPlay(value: unknown): value is HealingPlay {
  if (!isRecord(value)) return false
  const { bonusUsed, overflowUsed, life, revived } = value
  return [bonusUsed, overflowUsed].every((flag) => flag === undefined || typeof flag === 'boolean')
    && (life === undefined || isRecord(life) && isHealingRoll(life.roll) && typeof life.selfApplied === 'boolean')
    && (revived === undefined || isRecord(revived) && between(revived.hp, 0, 1) && between(revived.fatigue, 0, 5)
      && (revived.hp === 0) === (revived.fatigue === 5) && (revived.pending === undefined || typeof revived.pending === 'boolean'))
}

// Alpha 4 pp. 7, 45, 64, 96. Each chain ends with 2–6 if 1 explodes. At most
// all extra dice came from 6s if the caster has Radiant Healer.
export function isLifeRoll(roll: HealingRoll, base: number, assured: boolean, radiant: boolean) {
  if (!isHealingRoll(roll) || !natural(base) || base === 0 || roll.dice < base) return false
  if (!assured && !radiant) return roll.dice === base && between(roll.total, base, base * 6)
  const extra = roll.dice - base
  return between(roll.total, base * (assured ? 2 : 1) + extra * (assured ? 1 : 6), base * 6 + extra * (radiant ? 6 : 1))
}

export function cureLimit(level: number) {
  return Math.floor(level / 4)
}

export function lifeReturn(fatigue: number, lifeGiver: boolean, pending: boolean): LifeReturn {
  const after = lifeGiver ? Math.min(fatigue, 4) : Math.min(fatigue + 1, 5)
  return { fatigue: after, hp: after === 5 ? 0 : 1, ...(pending && { pending }) }
}

export function nextHealingAction(healing: HealingPlay | undefined): HealingPlay | undefined {
  if (!healing?.bonusUsed && !healing?.life) return healing
  return { ...healing, bonusUsed: undefined, life: undefined }
}

export function nextHealingTurn(healing: HealingPlay | undefined, ownTurn: boolean): HealingPlay | undefined {
  const next = nextHealingAction(healing)
  const pendingRevival = ownTurn && next?.revived?.pending ? next.revived : undefined
  if (!next?.overflowUsed && !pendingRevival) return next
  return {
    ...next, overflowUsed: undefined,
    revived: pendingRevival ? { ...pendingRevival, pending: undefined } : next?.revived,
  }
}
