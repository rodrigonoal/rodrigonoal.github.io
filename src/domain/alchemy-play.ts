import { coinValues } from '../catalog/gear'
import { alchemyItems } from '../catalog/magic'
import type { Character } from './character'
import { between, natural, roundsPer } from './condition-effects'
import type { ConditionEffect } from './condition-effects'
import { healingPotionHp, startRegeneration } from './potion-play'
import type { Regeneration } from './potion-play'
import { potionRanks, potionSupply } from './supplies'
import { isStatusPotion, potionStatus, startUtilityPotion, utilityPotionByItem } from './utility-potions'
import type { UtilityPotions } from './utility-potions'
import { resistancePotionByItem } from './damage-play'
import type { ResistanceEffects } from './damage-play'
import { polymorphPotion } from './polymorph-potion'
import type { PolymorphChoice } from './polymorph-potion'

export const formulaMaterialCost = 5 * coinValues.silver
export const primaMateriaLimit = 10 * coinValues.gold
export const alchemicalItems = new Map(alchemyItems.map((item) => [item.id, item]))

export type Mixture = { id: number; items: [string, string]; potency?: number }
export type AlchemyPlay = {
  materialSpent?: Record<string, number>
  mixtures?: Mixture[]
  nextMixture?: number
}

export type AlchemyCraft = {
  type: 'craft-alchemical'
  item: string
  method: 'catalyze' | 'prima-materia'
  tools: 'carried' | 'provided'
  materials?: 'carried' | 'provided'
}

export type AlchemyAction = AlchemyCraft
  | { type: 'make-mixture'; first: string; second: string }
  | { type: 'use-mixture'; id: number; self?: MixtureRolls; polymorph?: PolymorphChoice }

export type MixtureRoll = { total: number; dice?: number }
export type MixtureRolls = [MixtureRoll | undefined, MixtureRoll | undefined]
const recoveryFamilies = ['healing', 'mana', 'regeneration'] as const
const recoveryItems = new Map(recoveryFamilies.flatMap((family) => potionRanks.map((rank) =>
  [potionSupply(family, rank), { family, rank }] as const)))
export const mixturePotion = (id: string) => recoveryItems.get(id)
export const hasMixtureEffect = (id: string) => id === 'antitoxin' || id === polymorphPotion
  || recoveryItems.has(id) || !!utilityPotionByItem(id) || !!resistancePotionByItem(id)

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)

export function isAlchemyPlay(value: unknown): value is AlchemyPlay {
  if (!isRecord(value)) return false
  const { materialSpent, mixtures, nextMixture } = value
  if (materialSpent !== undefined && (!isRecord(materialSpent) || !Object.entries(materialSpent)
    .every(([key, spent]) => /^materials(?::[1-9]\d*)?$/.test(key) && natural(spent)))) return false
  if (nextMixture !== undefined && !natural(nextMixture)) return false
  if (mixtures === undefined) return true
  if (!Array.isArray(mixtures)) return false
  const ids = new Set<number>()
  for (const mixture of mixtures) {
    if (!isRecord(mixture) || !natural(nextMixture) || !between(mixture.id, 0, nextMixture - 1) || ids.has(mixture.id)
      || !Array.isArray(mixture.items) || mixture.items.length !== 2
      || mixture.potency !== undefined && !between(mixture.potency, 1, Math.floor(Number.MAX_SAFE_INTEGER / 4))
      || !mixture.items.every((id) => typeof id === 'string' && alchemicalItems.has(id))) return false
    ids.add(mixture.id)
  }
  return true
}

export function carriedMaterials(sheet: Character) {
  return sheet.gear.lines.reduce((sum, line) => Math.min(Number.MAX_SAFE_INTEGER, sum + (line.carriedMaterials ?? 0)), 0)
}

export function spendMaterials(sheet: Character, history: AlchemyPlay['materialSpent'], copper: number) {
  let remainder = copper
  const spent = { ...history }
  const available = sheet.gear.lines.filter(({ carriedMaterials }) => !!carriedMaterials)
    .sort((a, b) => a.carriedMaterials! - b.carriedMaterials!)
  for (const { key, carriedMaterials } of available) {
    if (carriedMaterials === undefined) continue
    const paid = Math.min(remainder, carriedMaterials)
    const total = (spent[key] ?? 0) + paid
    if (!natural(total)) return
    spent[key] = total
    remainder -= paid
    if (remainder === 0) return spent
  }
}

export function craftableAlchemy(sheet: Character, method: AlchemyCraft['method']) {
  if (sheet.heroClass?.id !== 'alchemist') return []
  if (method === 'catalyze') return sheet.formulas
  if (method === 'prima-materia' && sheet.level >= 10) return alchemyItems.filter(({ price }) => between(price, 0, primaMateriaLimit))
  return []
}

export function expireMixtures(alchemy: AlchemyPlay | undefined): AlchemyPlay | undefined {
  return alchemy?.mixtures?.length ? { ...alchemy, mixtures: undefined } : alchemy
}

export function mixtureRecovery(mixture: Mixture, rolls: MixtureRolls, current: {
  hp: number | null; maxHp: number | null; mana: number | null; maxMana: number | null; sickened: boolean; manaPotionUsed: boolean
  utilityPotions?: UtilityPotions
  resistanceEffects?: ResistanceEffects
  iceSkinAllowed?: boolean
}) {
  if (!Array.isArray(rolls) || rolls.length !== 2 || !mixture.items.some(hasMixtureEffect)) return
  const { hp, maxHp, mana, maxMana, sickened, manaPotionUsed } = current
  const potency = mixture.potency ?? 0
  const result = {
    healing: 0, mana: 0, antitoxin: false, regeneration: [] as Regeneration[],
    utilityPotions: current.utilityPotions, appliedPotions: [] as string[], blockedPotions: [] as string[],
    resistanceEffects: current.resistanceEffects,
    potionStatuses: [] as ConditionEffect[],
  }
  for (const [index, id] of mixture.items.entries()) {
    const potion = mixturePotion(id)
    const utilityPotion = utilityPotionByItem(id)
    const resistance = resistancePotionByItem(id)
    const roll = rolls[index]
    if (potion?.family === 'healing') {
      if (!roll) return
      const restored = healingPotionHp(potion.rank, roll.total, roll.dice ?? potion.rank, potency, sickened)
      if (restored === undefined) return
      result.healing = Math.min(maxHp === null || hp === null ? 0 : maxHp - hp, result.healing + restored)
    } else if (potion?.family === 'mana') {
      if (!roll || !between(roll.total, potion.rank, potion.rank * 6) || roll.dice !== undefined) return
      if (!manaPotionUsed && result.mana === 0 && mana !== null && maxMana !== null) {
        result.mana = Math.min(maxMana - mana, roll.total + potion.rank)
      }
    } else if (utilityPotion && isStatusPotion(utilityPotion)) {
      if (roll !== undefined && (!roll || roll.dice !== undefined || !natural(roll.total))) return
      const effect = potionStatus(utilityPotion, roll?.total)
      if (!effect) return
      result.potionStatuses.push(effect)
      result.appliedPotions.push(id)
    } else if (roll !== undefined) return
    else if (potion?.family === 'regeneration') result.regeneration.push(startRegeneration(potion.rank, potency))
    else if (id === 'antitoxin') result.antitoxin = true
    else if (id === polymorphPotion && !result.appliedPotions.includes(id)) result.appliedPotions.push(id)
    else if (resistance) {
      result.resistanceEffects = { ...result.resistanceEffects, [resistance]: roundsPer.hour }
      result.appliedPotions.push(id)
    } else if (utilityPotion) {
      const next = utilityPotion.family === 'ice-skin' && current.iceSkinAllowed === false
        ? undefined : startUtilityPotion(result.utilityPotions, utilityPotion)
      if (next) {
        result.utilityPotions = next
        result.appliedPotions.push(id)
      } else result.blockedPotions.push(id)
    }
  }
  return result
}
