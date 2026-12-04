import { deliveries, spells } from '../catalog/magic'
import { between, natural } from './condition-effects'

export const wizardSpells = new Map(spells.map((spell) => [spell.id, spell]))
const deliveryById = new Map(deliveries.map((delivery) => [delivery.id, delivery]))
const delayed = new Set(['glyph', 'imbue'])

export type WizardFocus = { spell: string; extra?: string; unknown?: boolean }
export type WizardPlay = { learned?: string[]; focused?: WizardFocus[]; attunedUsed?: boolean }
export type WizardCast = {
  type: 'wizard-cast'
  spell: string
  delivery: string
  phase?: 'prepare' | 'trigger'
  mode?: 'effect' | 'damage' | 'both'
  deliveryMana?: number
  damageMana?: number
  effectMana?: number
  targets?: number
  outcome: 'passed' | 'failed'
  extra?: string
  attuned?: boolean
  focus?: boolean
  usesAction?: boolean
}

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const isSpell = (value: unknown): value is string => typeof value === 'string' && wizardSpells.has(value)
const maybeBool = (value: unknown) => value === undefined || typeof value === 'boolean'

export function isWizardPlay(value: unknown): value is WizardPlay {
  if (!isRecord(value) || !maybeBool(value.attunedUsed)) return false
  const { learned, focused } = value
  return (learned === undefined || Array.isArray(learned) && learned.every(isSpell) && new Set(learned).size === learned.length)
    && (focused === undefined || Array.isArray(focused) && focused.every((row) => isRecord(row) && isSpell(row.spell)
      && (row.extra === undefined || isSpell(row.extra) && row.extra !== row.spell) && maybeBool(row.unknown))
      && new Set(focused.map(({ spell }) => spell)).size === focused.length)
}

export const wizardDeliveryDiscount = (level: number) => Math.floor(level / 4)

export function wizardCastCost(action: WizardCast, level: number, known: boolean, attunedEligible: boolean) {
  const spell = wizardSpells.get(action.spell)
  const delivery = deliveryById.get(action.delivery)
  if (!spell || !delivery || (!known && level < 10) || action.outcome !== 'passed' && action.outcome !== 'failed') return
  const { phase, mode, deliveryMana = 0, damageMana = 0, effectMana = 0, targets, extra, attuned, focus } = action
  const deferred = delayed.has(delivery.id)
  if (deferred ? phase !== 'prepare' && phase !== 'trigger' : phase !== undefined) return
  if (action.delivery === 'imbue' && phase === 'trigger' ? !between(targets, 1, Number.MAX_SAFE_INTEGER) : targets !== undefined) return
  if (phase === 'prepare') {
    if (mode !== undefined || deliveryMana || damageMana || effectMana || extra || focus || action.outcome !== 'passed') return
  } else {
    if (mode !== 'effect' && mode !== 'damage' && mode !== 'both') return
    if (mode !== 'effect' && !spell.damageBase || mode === 'effect' && damageMana
      || effectMana && (mode === 'damage' || !spell.upcast)) return
  }
  if (![deliveryMana, damageMana, effectMana].every(natural)
    || deliveryMana > 0 && (!delivery.upcast || delivery.id === 'cone' && deliveryMana % 2 !== 0)
    || !known && (deliveryMana || damageMana || effectMana)) return
  if (extra && (level < 6 || phase === 'prepare' || action.outcome === 'failed' || extra === spell.id)) return
  if (focus && action.outcome === 'failed') return
  const baseDelivery = phase === 'trigger' ? targets ?? 0 : delivery.cost
  const sculpt = Math.min(deliveryMana, wizardDeliveryDiscount(level))
  const discountedDelivery = baseDelivery + deliveryMana - sculpt
  if (attuned && (!attunedEligible || discountedDelivery < 1)) return
  const deliveryCost = discountedDelivery - Number(!!attuned)
  const total = deliveryCost + damageMana + effectMana + Number(mode === 'both')
  if (!natural(total)) return
  return { total, deliveryCost, sculpt }
}
