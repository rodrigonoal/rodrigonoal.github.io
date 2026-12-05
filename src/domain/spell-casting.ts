import { deliveries } from '../catalog/magic'
import { spellById } from './abilities'
import type { Skill } from './choices'
import { between, natural } from './condition-effects'
import { isDelayedDelivery } from './prepared-spells'
import type { PreparationAction } from './prepared-spells'
import type { Character } from './character'
import type { WardTargets } from './ward-play'
import type { HarvestDefeat } from './assist-play'
import { wizardDeliveryDiscount } from './wizard-play'

const deliveryById = new Map(deliveries.map((delivery) => [delivery.id, delivery]))

export type SorceryPayment = { hp: number; quicken?: boolean; empower?: boolean }
export type SpellCast = {
  type: 'cast-spell'
  spell: string
  delivery: string
  phase?: 'prepare' | 'trigger'
  preparation?: PreparationAction
  ward?: WardTargets
  mode?: 'effect' | 'damage' | 'both'
  deliveryMana?: number
  lineWidth?: number
  lineHeight?: number
  damageMana?: number
  effectMana?: number
  targets?: number
  outcome: 'passed' | 'failed' | 'critical'
  unaffected?: true
  attemptHarm?: true
  critical?: 'luck' | 'damage' | 'spell'
  criticalSkill?: Skill
  criticalAttackStat?: number
  extra?: string
  attuned?: boolean
  paragon?: true
  harvest?: HarvestDefeat[]
  sleepHitDice?: number
  focus?: boolean
  usesAction?: boolean
  sorcery?: SorceryPayment
}

export type TurnCasts = Partial<Record<string, 1 | 2>>

export function isTurnCasts(value: unknown): value is TurnCasts {
  return !!value && typeof value === 'object' && !Array.isArray(value)
    && Object.entries(value).every(([spell, count]) => spellById.has(spell) && (count === 1 || count === 2))
}

export function spellManaRefund(hasPerk: boolean, paid: number, failed: boolean) {
  return hasPerk && failed ? Math.floor(paid / 2) : 0
}

export function initialEffectManaStep(spell: string) {
  if (spell === 'ward' || !spellById.get(spell)?.upcast) return 0
  return spell === 'enchant' ? 3 : 1
}

export function sleepHitDiceLimit(level: number, effectMana = 0) {
  return natural(level) && natural(effectMana) && natural(level + 1 + effectMana) ? level + 1 + effectMana : undefined
}

export function spellDeliveryDiscounts(sheet: Character, action: Pick<SpellCast, 'spell' | 'delivery' | 'phase' | 'preparation'>) {
  const { heroClass, level } = sheet
  const auraDiscount = heroClass?.id === 'revelator' && action.delivery === 'aura' ? 1 + Math.floor(level / 4) : 0
  const snareroot = action.phase === 'prepare' && action.delivery === 'glyph' && action.spell === 'sprout'
    && action.preparation && 'duration' in action.preparation && action.preparation.duration === 'snareroot' && sheet.countPerk('snareroot-trapper') > 0
  return { auraDiscount, flatDiscount: snareroot ? 2 : auraDiscount, deliveryDiscount: heroClass?.id === 'wizard' ? wizardDeliveryDiscount(level) : 0 }
}

export function spellCastCost(action: SpellCast, { canUpcast = true, deliveryDiscount = 0, flatDiscount = 0, attunedEligible = false } = {}) {
  const spell = spellById.get(action.spell)
  const delivery = deliveryById.get(action.delivery)
  if (!spell || !delivery || action.outcome !== 'passed' && action.outcome !== 'failed' && action.outcome !== 'critical') return
  const { phase, mode, deliveryMana = 0, lineWidth = 0, lineHeight = 0, damageMana = 0, effectMana = 0, targets, extra, attuned, focus } = action
  if (action.unaffected !== undefined && (action.unaffected !== true || phase === 'prepare' || action.outcome === 'failed')) return
  if (action.attemptHarm !== undefined && (action.attemptHarm !== true || phase === 'prepare')) return
  const noEffect = action.outcome === 'failed' || action.unaffected
  if (isDelayedDelivery(delivery.id) ? phase !== 'prepare' && phase !== 'trigger' : phase !== undefined || action.preparation !== undefined) return
  if (delivery.id === 'imbue' && phase === 'trigger' ? !between(targets, 1, Number.MAX_SAFE_INTEGER) : targets !== undefined) return
  if (phase === 'prepare') {
    if (mode !== undefined || damageMana || effectMana || extra || focus || action.outcome !== 'passed') return
  } else {
    if (mode !== 'effect' && mode !== 'damage' && mode !== 'both') return
    const effectStep = initialEffectManaStep(spell.id)
    if (mode !== 'effect' && !spell.damageBase || mode === 'effect' && damageMana
      || effectMana && (mode === 'damage' || !effectStep || effectMana % effectStep !== 0)) return
  }
  if (![deliveryMana, lineWidth, lineHeight, damageMana, effectMana].every(natural)
    || deliveryMana > 0 && (!delivery.upcast || delivery.id === 'cone' && deliveryMana % 2 !== 0)
    || delivery.id !== 'line' && (lineWidth || lineHeight)
    || !canUpcast && (deliveryMana || lineWidth || lineHeight || damageMana || effectMana)) return
  if (extra && (phase === 'prepare' || noEffect || extra === spell.id)) return
  if (focus && noEffect) return
  if (action.outcome === 'critical') {
    if (action.critical !== 'luck' && action.critical !== 'damage' && action.critical !== 'spell') return
    if (action.critical === 'spell' && !spell.critical) return
    if (action.critical === 'damage') {
      const attack = delivery.id === 'imbue' && phase === 'trigger'
      if ((!attack && mode === 'effect') || (attack ? action.criticalSkill !== undefined || !between(action.criticalAttackStat, 2, 7)
        : !action.criticalSkill || action.criticalAttackStat !== undefined)) return
    }
  } else if (action.critical !== undefined) return
  if (action.critical !== 'damage' && (action.criticalSkill !== undefined || action.criticalAttackStat !== undefined)) return
  const baseDelivery = phase === 'trigger' ? targets ?? 0 : delivery.cost
  const rawDelivery = (baseDelivery + deliveryMana) * 2 ** (lineWidth + lineHeight)
  if (!natural(rawDelivery)) return
  const discountedDelivery = Math.max(0, rawDelivery - Math.min(rawDelivery - baseDelivery, deliveryDiscount) - flatDiscount)
  if (attuned && (!attunedEligible || discountedDelivery < 1)) return
  const deliveryCost = discountedDelivery - Number(!!attuned)
  const total = deliveryCost + damageMana + effectMana + Number(mode === 'both')
  if (!natural(total)) return
  return { total, deliveryCost }
}
