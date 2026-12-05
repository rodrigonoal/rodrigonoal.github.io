import type { Beast } from '../catalog/beasts'
import type { Character } from './character'
import { between, natural, roundsPer } from './condition-effects'
import { isDamageKind } from './choices'
import type { DamageKind } from './choices'
import type { ShootingIrons, WeaponDefense } from './defense-play'
import type { TableBeastProfile } from './polymorph-potion'

export const damageSources = ['attack', 'spell', 'status', 'other'] as const

export const resistanceElements = ['cold', 'fire', 'shock'] as const
export type ResistanceElement = typeof resistanceElements[number]
export type ResistanceEffects = Partial<Record<ResistanceElement, number>>
export const isResistanceElement = (value: unknown): value is ResistanceElement => resistanceElements.some((element) => element === value)
export const resistanceSupply = (element: ResistanceElement) => `potion-${element}-resistance`
export const resistancePotionByItem = (id: string) => resistanceElements.find((element) => resistanceSupply(element) === id)

export function isResistanceEffects(value: unknown): value is ResistanceEffects {
  return !!value && typeof value === 'object' && !Array.isArray(value)
    && Object.entries(value).every(([element, remaining]) => isResistanceElement(element) && between(remaining, 1, roundsPer.hour))
}

export function elapseResistance(effects: ResistanceEffects | undefined, elapsed: number) {
  if (!effects || !elapsed) return effects
  const remaining: ResistanceEffects = {}
  for (const element of resistanceElements) {
    const time = (effects[element] ?? 0) - elapsed
    if (time > 0) remaining[element] = time
  }
  return Object.keys(remaining).length ? remaining : undefined
}

export type IncomingDamage = {
  type: 'receive-damage'; source: typeof damageSources[number]; kind: DamageKind; total: number; dice: number
  ignoresArmor?: number; relic?: boolean; affinity?: 'weak' | 'immune'; weakDie?: number; fromAbility?: boolean
  weaponDefense?: WeaponDefense; shootingIrons?: ShootingIrons; enemyAttack?: boolean; passedSave?: boolean
  target?: 'self' | 'close-ally'
  moxieRoll?: number
}

type DamageDefense = { armor: number; beast?: Beast; berserk: boolean; resistance?: ResistanceEffects; weapon?: number; irons?: number; gaseous?: boolean; formProfile?: TableBeastProfile }
type Reduction = { id: 'armor' | 'rage' | 'rip-and-tear' | 'tempest' | 'mithridatism' | 'potion' | 'draconic' | 'defense' | 'shooting-irons'; amount: number }

export function damageAffinity(hit: Pick<IncomingDamage, 'kind' | 'relic' | 'affinity'> & Partial<Pick<IncomingDamage, 'source'>>,
  beast?: Beast, gaseous = false, profile?: TableBeastProfile) {
  const weak = hit.affinity === 'weak' || !!profile?.weak?.includes(hit.kind) || beast?.stats.Weak === 'Fire' && hit.kind === 'fire'
  const immune = !weak && (hit.affinity === 'immune' || beast?.stats.Immune === 'Cold' && hit.kind === 'cold'
    || beast?.stats.Immune === 'Blunt from non-Relics' && hit.kind === 'blunt' && !hit.relic
    || profile?.immune?.includes(hit.kind) || gaseous && hit.source === 'attack' && !hit.relic)
  return { weak, immune }
}

export function calculateDamage(hit: IncomingDamage, sheet: Character, defense: DamageDefense) {
  if (!damageSources.includes(hit.source) || !isDamageKind(hit.kind) || !natural(hit.total) || !natural(hit.dice)
    || hit.affinity !== undefined && hit.affinity !== 'weak' && hit.affinity !== 'immune'
    || hit.ignoresArmor !== undefined && !natural(hit.ignoresArmor)) return
  const { weak, immune } = damageAffinity(hit, defense.beast, defense.gaseous, defense.formProfile)
  if (weak ? !between(hit.weakDie, 1, Number.MAX_SAFE_INTEGER - hit.total) : hit.weakDie !== undefined) return
  const extra = hit.weakDie ?? 0
  const dice = hit.dice + Number(weak)
  if (!natural(dice)) return
  const reductions: Reduction[] = []
  if (immune) return { damage: 0, reductions, extra, immune, weak }
  let damage = hit.total + extra
  const reduce = (id: Reduction['id'], amount: number) => {
    const applied = Math.min(damage, amount)
    if (applied > 0) reductions.push({ id, amount: applied })
    damage -= applied
  }

  if (!weak && hit.source !== 'status') reduce('armor', Math.max(0, defense.armor - (hit.ignoresArmor ?? 0)))
  if (defense.weapon) reduce('defense', defense.weapon)
  if (defense.irons) reduce('shooting-irons', defense.irons)
  if (defense.berserk && sheet.heroClass?.id === 'barbarian') {
    const armor = sheet.gear.wornArmor?.item.id
    if (!armor || armor === 'light-armor') reduce('rage', dice)
    if (sheet.level >= 10) reduce('rip-and-tear', dice)
  }
  if (isResistanceElement(hit.kind)) {
    if (sheet.heroClass?.id === 'druid') reduce('tempest', Math.floor(sheet.level / 4) * dice)
    if (defense.resistance?.[hit.kind]) reduce('potion', dice)
  }
  if (hit.kind === 'poison') reduce('mithridatism', 2 * sheet.countPerk('mithridatism') * dice)
  if (hit.kind === sheet.draconicElement) reduce('draconic', Math.ceil(damage / 2))
  return { damage, reductions, extra, immune, weak }
}
