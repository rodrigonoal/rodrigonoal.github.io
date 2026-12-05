import { between, natural } from './condition-effects'
import type { Character } from './character'
import type { Beast } from '../catalog/beasts'
import { rangedWeaponOptions } from './defense-play'
import type { RangedShot } from './defense-play'

export const rallyConditions = ['charmed', 'frightened'] as const
export type RallyCondition = typeof rallyConditions[number]
export type HarvestDefeat = { damage: number; count: number }
export type GuardianAttack = Omit<RangedShot, 'criticalLuck'> & { critical?: 'luck' | 'damage' }

export function guardianAttacks(sheet: Character, beast?: Beast, boulders = false) {
  const boulder = boulders ? [{ id: 'boulder', name: 'Rochedo', original: 'Boulder', ranged: false, needsAmmo: false, ammo: [] }] : []
  if (beast) return [...beast.actions.flatMap(({ pt, en }, index) => {
    if (!/\[(?:(?:Melee|Ranged) )?Attack(?:\s*[,|]|\])/i.test(en)) return []
    return [{ id: `beast-${index}`, name: pt.split(' [')[0], original: en.split(' [')[0], ranged: false, needsAmmo: false, ammo: [] }]
  }), ...boulder]
  const ranged = rangedWeaponOptions(sheet)
  const weapons = sheet.gear.attacks.map((attack) => {
    const rangedWeapon = ranged.find(({ attack: weapon }) => weapon.id === attack.id)
    const equipped = sheet.gear.equipped.find(({ line, copy }) => attack.id === `${line.key}-${copy}`)
    const copy = equipped && equipped.line.quantity > 1 ? ` (${equipped.copy})` : ''
    return { id: attack.id, name: attack.name + copy, original: (equipped?.line.item.original ?? 'Unarmed') + copy,
      ranged: !!rangedWeapon, needsAmmo: !!rangedWeapon?.ammoRequired, ammo: rangedWeapon?.ammo ?? [] }
  })
  return [...weapons, ...boulder]
}

export function grimHarvestHealing(defeats: HarvestDefeat[]) {
  if (!Array.isArray(defeats) || !defeats.length) return
  let healing = 0
  for (const entry of defeats) {
    if (!entry || !between(entry.damage, 1, Number.MAX_SAFE_INTEGER) || !between(entry.count, 1, Number.MAX_SAFE_INTEGER)) return
    healing += entry.damage * entry.count
    if (!natural(healing)) return
  }
  return healing
}
