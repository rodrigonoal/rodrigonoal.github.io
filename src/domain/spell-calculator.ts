import { deliveries, spells } from '../catalog/magic'
import type { Character } from './character'
import type { SheetConditionId } from './sheet-tracking'

export const deliveryIds = ['aura', 'cone', 'cube', 'imbue', 'glyph', 'line', 'remote', 'sphere', 'touch'] as const
export type DeliveryId = typeof deliveryIds[number]
export type SpellMode = 'effect' | 'damage' | 'both'
type EffectUpcast = 'linear' | 'push' | 'enchant' | 'ward'

const spellById = new Map(spells.map((spell) => [spell.id, spell]))
const deliveryById = new Map(deliveries.map((delivery) => [delivery.id, delivery]))
const enchantCosts = [3, 6, 12] as const

// Each increment is a geometric or target-count change, not a Mana amount.
export const deliveryIncrement = {
  aura: { base: 10, step: 5, cost: 1 },
  cone: { base: 15, step: 5, cost: 2 },
  cube: { base: 1, step: 1, cost: 1 },
  imbue: undefined,
  glyph: undefined,
  line: { base: 30, step: 10, cost: 1 },
  remote: { base: 1, step: 1, cost: 1 },
  sphere: { base: 5, step: 5, cost: 1 },
  touch: undefined,
} satisfies Record<DeliveryId, { base: number; step: number; cost: number } | undefined>

export function spellDeliveryDimensions(delivery: DeliveryId, deliverySteps: number, lineWidthSteps: number, lineHeightSteps: number) {
  const increment = deliveryIncrement[delivery]
  return {
    size: increment && increment.base + increment.step * deliverySteps,
    width: delivery === 'line' ? 5 + 5 * lineWidthSteps : undefined,
    height: delivery === 'line' ? 10 + 5 * lineHeightSteps : undefined,
  }
}

export type SpellEstimate = {
  spellId: string
  delivery: DeliveryId
  mode: SpellMode
  deliverySteps?: number
  lineWidthSteps?: number
  lineHeightSteps?: number
  imbueTargets?: number
  damageSteps?: number
  effectSteps?: number
  pushDistanceSteps?: number
  enchantedItems?: readonly [number, number, number]
  elvenDiscount?: boolean
  snareroot?: boolean
  arcaneSurge?: boolean
  quickening?: boolean
  hpPayment?: number
  prepHpPayment?: number
  wardReaction?: number
}

export type CastingResources = {
  currentMana?: number | null
  maximumMana?: number | null
  currentHp?: number | null
  castMaxModifier?: number
  conditionIds?: readonly SheetConditionId[]
}

type CastingCost = {
  base: number
  deliveryUpcast: number
  discount: number
  damage: number
  effect: number
  both: number
  limit: number
  maximumMana: number
  currentMana: number
  currentHp: number
  hp: number
}

const nonnegativeInteger = (value: number) => Number.isSafeInteger(value) && value >= 0

export function spellForCalculator(sheet: Character, id: string) {
  const known = sheet.spells.find(({ entry }) => entry.id === id)
  if (known) return { entry: known.entry, casts: known.casts, archwizard: false, temporary: known.temporary }
  const entry = sheet.heroClass?.id === 'wizard' && sheet.level >= 10 ? spellById.get(id) : undefined
  if (entry) return { entry, casts: [], archwizard: true, temporary: false }
}

export function castingOptions(sheet: Character, spellId: string, delivery: DeliveryId, mode: SpellMode) {
  const spell = spellForCalculator(sheet, spellId)
  const delayed = delivery === 'imbue' || delivery === 'glyph'
  const { level, heroClass } = sheet
  const isWizard = heroClass?.id === 'wizard'
  const isRevelator = heroClass?.id === 'revelator'
  const isMagus = heroClass?.id === 'magus'
  const isSorcerer = heroClass?.id === 'sorcerer'
  const canUpcast = Boolean(spell && !spell.archwizard)
  const effect: EffectUpcast | undefined = canUpcast && spell?.entry.upcast && mode !== 'damage'
    ? spellId === 'ward' ? 'ward'
      : spellId === 'aqua' || spellId === 'gust' ? 'push'
        : spellId === 'enchant' ? 'enchant' : 'linear'
    : undefined
  const instrument = sheet.gear.heldFocus?.line.item
  return {
    spell,
    delayed,
    damage: Boolean(spell?.entry.damageBase && mode !== 'effect'),
    deliveryUpcast: canUpcast ? deliveryIncrement[delivery] : undefined,
    effect,
    isSorcerer,
    elven: spell?.casts.some(({ discount }) => Boolean(discount)) ?? false,
    sculpt: isWizard ? Math.floor(level / 4) : 0,
    aura: isRevelator && delivery === 'aura' ? 1 + Math.floor(level / 4) : 0,
    resonance: sheet.countPerk('harmonic-resonance') > 0 && instrument?.category === 'Música'
      && (delivery === 'aura' || delivery === 'cone') && mode === 'effect',
    snareroot: delivery === 'glyph' && spellId === 'sprout' && sheet.countPerk('snareroot-trapper') > 0,
    surge: isMagus && delivery === 'imbue' ? Math.floor(level / 4) : 0,
    quickening: isSorcerer && level >= 2 ? Math.floor((level - 2) / 4) : undefined,
    imbueContinuously: delivery === 'imbue' && (isMagus || isRevelator),
    extracurricular: isWizard && level >= 6,
  }
}

function price({ base, deliveryUpcast, discount, damage, effect, both, limit, maximumMana, currentMana, currentHp, hp }: CastingCost) {
  const total = base + deliveryUpcast + damage + effect + both - discount
  if (!nonnegativeInteger(total) || hp > total) return
  const mana = total - hp
  return {
    base, deliveryUpcast, discount, damage, effect, both, total, mana, hp, limit,
    exceedsLimit: total > limit,
    exceedsPool: mana > maximumMana,
    missingMana: Math.max(0, mana - currentMana),
    missingHp: Math.max(0, hp - currentHp),
  }
}

export function estimateSpell(sheet: Character, draft: SpellEstimate, resources: CastingResources = {}) {
  const {
    spellId, delivery, mode, deliverySteps = 0, lineWidthSteps = 0, lineHeightSteps = 0, imbueTargets = 1,
    damageSteps = 0, effectSteps = 0, pushDistanceSteps = 0, enchantedItems = [0, 0, 0],
    hpPayment = 0, prepHpPayment = 0, wardReaction = 0,
  } = draft
  const deliveryRule = deliveryById.get(delivery)
  const choices = castingOptions(sheet, spellId, delivery, mode)
  const { spell, delayed, damage, effect, isSorcerer } = choices
  if (!spell || !deliveryRule || !['effect', 'damage', 'both'].includes(mode)
    || ![deliverySteps, lineWidthSteps, lineHeightSteps, imbueTargets, damageSteps, effectSteps, pushDistanceSteps,
      ...enchantedItems, hpPayment, prepHpPayment, wardReaction].every(nonnegativeInteger)
    || enchantedItems.length !== enchantCosts.length || imbueTargets < 1 || (delivery !== 'imbue' && imbueTargets !== 1)
    || mode !== 'effect' && !damage
    || deliverySteps > 0 && !choices.deliveryUpcast
    || (lineWidthSteps > 0 || lineHeightSteps > 0) && (delivery !== 'line' || !choices.deliveryUpcast)
    || damageSteps > 0 && (!damage || spell.archwizard)
    || effectSteps > 0 && effect !== 'linear' && effect !== 'push'
    || pushDistanceSteps > 0 && effect !== 'push'
    || enchantedItems.some((count) => count > 0) && effect !== 'enchant'
    || wardReaction > 0 && effect !== 'ward'
    || (hpPayment > 0 || prepHpPayment > 0) && !isSorcerer
    || prepHpPayment > 0 && !delayed
    || draft.elvenDiscount && !choices.elven || draft.snareroot && !choices.snareroot
    || draft.arcaneSurge && (!choices.surge || imbueTargets !== 1) || draft.quickening && choices.quickening === undefined) return

  const modifier = resources.castMaxModifier ?? 0
  const limits = {
    normal: Math.max(0, (sheet.castMax ?? 0) + modifier),
    // Quickening has its own feature-specific cap. The player supplies any table-confirmed modifier.
    firstCast: draft.quickening ? Math.max(0, (choices.quickening ?? 0) + modifier) : Math.max(0, (sheet.castMax ?? 0) + modifier),
  }
  const maximumMana = resources.maximumMana ?? sheet.mana ?? 0
  const currentMana = resources.currentMana ?? maximumMana
  const currentHp = resources.currentHp ?? sheet.hp ?? 0
  if (![limits.normal, limits.firstCast, maximumMana, currentMana, currentHp].every(nonnegativeInteger)) return

  const rawDelivery = (deliveryRule.cost + deliverySteps * (choices.deliveryUpcast?.cost ?? 0)) * 2 ** (lineWidthSteps + lineHeightSteps)
  if (!nonnegativeInteger(rawDelivery)) return
  const expandedDelivery = rawDelivery - deliveryRule.cost
  const sculpt = Math.min(expandedDelivery, choices.sculpt)
  const minusElven = Number(Boolean(draft.elvenDiscount))
  const directDiscount = Math.min(rawDelivery, sculpt + choices.aura + Number(choices.resonance) + minusElven)
  const payment = { maximumMana, currentMana, currentHp }
  const prep = delayed ? price({
    ...payment, base: deliveryRule.cost, deliveryUpcast: 0, damage: 0, effect: 0, both: 0,
    discount: Math.min(deliveryRule.cost, draft.snareroot ? deliveryRule.cost : minusElven),
    hp: prepHpPayment, limit: limits.firstCast,
  }) : undefined
  const effectCost = effectSteps + pushDistanceSteps + enchantedItems.reduce((sum, count, index) => sum + count * enchantCosts[index], 0)
  const castBase = delivery === 'imbue' ? imbueTargets : delayed ? 0 : deliveryRule.cost
  const both = Number(mode === 'both')
  const cast = price({
    ...payment, base: castBase, deliveryUpcast: delayed ? 0 : expandedDelivery,
    discount: delayed
      ? Math.min(castBase + damageSteps + effectCost + both, Math.min(castBase, minusElven) + (draft.arcaneSurge ? choices.surge : 0))
      : directDiscount,
    damage: damageSteps, effect: effectCost, both, hp: hpPayment, limit: delayed ? limits.normal : limits.firstCast,
  })
  if (!cast || delayed && !prep) return

  const { size, width, height } = spellDeliveryDimensions(delivery, deliverySteps, lineWidthSteps, lineHeightSteps)
  if (![size, width, height].every((value) => value === undefined || nonnegativeInteger(value))
    || damage && !nonnegativeInteger(1 + damageSteps)) return
  const prohibitingConditions = (['berserk', 'incapacitated', 'paralyzed', 'unconscious'] as const)
    .filter((id) => resources.conditionIds?.includes(id))
  return {
    prep, cast, maximumMana, currentMana, size, width, height,
    handsReady: sheet.gear.castingEquipment?.ready !== false,
    prohibitingConditions,
    damageDice: damage ? {
      count: 1 + damageSteps,
      sides: isSorcerer && sheet.level >= 4 ? 8 : 6,
      explodesOnOne: sheet.countPerk('vehement-magic') > 0,
    } : undefined,
    wardReaction: wardReaction ? { mana: wardReaction, missingMana: Math.max(0, wardReaction - currentMana) } : undefined,
  }
}
