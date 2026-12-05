import type { Character } from './character'
import { skills } from './choices'
import type { Skill } from './choices'
import { between, natural } from './condition-effects'
import type { TrackedCondition } from './condition-effects'
import type { WeaponDie } from './gear'
import { defenseDieInPlay } from './gear'
import { carriesAmmoContainer } from './supplies'

export type WeaponDefense = {
  weapon: string; skill: Skill; outcome: 'passed' | 'failed' | 'critical'; benefit?: 'luck' | 'stat'
  dice?: { weapon: string; roll: number }[]
}
export type RangedShot = { weapon: string; ammo?: string; outcome: 'hit' | 'miss' | 'kill'; criticalLuck?: true }
export type ShootingIrons = Omit<RangedShot, 'outcome'> & { outcome: 'hit' | 'miss'; damage?: number }
export type GunslingerPlay = { deadeye: number; hit?: true; lastHit?: true; ironsUsed?: true; gritUsed?: true }
export const initialGunslinger: GunslingerPlay = { deadeye: 0 }
export const gritConditions: readonly TrackedCondition[] = ['blinded', 'burning', 'confused', 'dazed', 'frightened']
export const gritCost = (level: number) => level >= 4 ? Math.max(0, 4 - Math.floor(level / 4)) : undefined

export function isGunslingerPlay(value: unknown): value is GunslingerPlay {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const { deadeye, hit, lastHit, ironsUsed, gritUsed } = value as Record<string, unknown>
  return between(deadeye, 0, 3) && [hit, lastHit, ironsUsed, gritUsed].every((flag) => flag === undefined || flag === true)
}

export function afterRangedShot(state: GunslingerPlay | undefined, outcome: RangedShot['outcome'], level: number): GunslingerPlay {
  const current = state ?? initialGunslinger
  return { ...current, hit: outcome === 'miss' ? current.hit : true,
    deadeye: outcome === 'kill' && level >= 10 ? 3 : Math.min(3, current.deadeye + 1) }
}

export function endGunslingerTurn(state?: GunslingerPlay): GunslingerPlay | undefined {
  if (!state) return
  return { ...state, hit: undefined, lastHit: state.hit, deadeye: state.hit || state.lastHit ? state.deadeye : 0, gritUsed: true }
}

export function nextGunslingerRound(state: GunslingerPlay | undefined, elapsed: number): GunslingerPlay | undefined {
  return elapsed === 1 && state && (state.deadeye > 0 || state.hit || state.lastHit)
    ? { ...state, ironsUsed: undefined, gritUsed: undefined } : undefined
}

export function attackDefenseOptions(sheet: Character, berserk: boolean, smaller = false) {
  return sheet.gear.attacks.flatMap((attack) => {
    const die = defenseDieInPlay(attack, berserk, smaller)
    return die ? [{ attack, die }] : []
  })
}

function defenseRoll(roll: number | undefined, die: WeaponDie, explosionBonus: number) {
  if (!between(roll, 1, Number.MAX_SAFE_INTEGER)) return
  if (die.exploding && die.sides > 1 ? roll % die.sides === 0 : roll > die.sides) return
  const dice = die.exploding && die.sides > 1 ? Math.floor(roll / die.sides) + 1 : 1
  const total = roll + die.bonus + dice * explosionBonus
  return natural(total) ? total : undefined
}

export function weaponDefenseResult(sheet: Character, action: WeaponDefense, berserk: boolean, smaller = false) {
  const equipment = attackDefenseOptions(sheet, berserk, smaller)
  const chosen = equipment.find(({ attack }) => attack.id === action.weapon)
  if (!chosen?.attack.skills.some(({ id }) => id === action.skill)) return
  if (action.outcome === 'failed') return action.dice === undefined && action.benefit === undefined ? { reduction: 0, luck: false } : undefined
  if (action.outcome !== 'passed' && action.outcome !== 'critical') return
  if (action.outcome === 'critical' ? action.benefit !== 'luck' && action.benefit !== 'stat' : action.benefit !== undefined) return
  if (action.dice?.length !== equipment.length || new Set(action.dice.map(({ weapon }) => weapon)).size !== equipment.length) return
  const extra = action.benefit === 'stat' ? sheet.attributes[skills[action.skill].stat] : 0
  if (extra === undefined) return
  const explosionBonus = berserk && sheet.heroClass?.id === 'barbarian' ? Math.floor(sheet.level / 4) : 0
  const result = equipment.map(({ attack, die }) => defenseRoll(action.dice?.find(({ weapon }) => weapon === attack.id)?.roll, die, explosionBonus))
  if (!result.every((value) => value !== undefined)) return
  const reduction = result.reduce((total, value) => total + value, extra)
  return natural(reduction) ? { reduction, luck: action.benefit === 'luck' } : undefined
}

export function rangedWeaponOptions(sheet: Character) {
  return sheet.gear.attacks.flatMap((attack) => {
    const skill = attack.skills.find(({ id }) => id === 'ranged')
    if (!skill) return []
    const equipped = sheet.gear.equipped.find(({ line, copy }) => attack.id === `${line.key}-${copy}`)
    if (!equipped?.line.item.weapon) return []
    const ammo = equipped.line.item.weapon.ammo
    const options = sheet.gear.lines.filter(({ item, carried }) => carried > 0 && !!ammo && item.ammunition?.kind === ammo)
    const container = options.find(({ item }) => item.ammunition?.container)
    return [{ attack, item: equipped.line.item, skill, ammoRequired: !!ammo && !container,
      ammo: container ? [] : options.filter((line) => !carriesAmmoContainer(line, sheet.gear.lines)) }]
  })
}

export function rangedShotWeapon(sheet: Character, action: Pick<RangedShot, 'weapon' | 'ammo'>) {
  const selected = rangedWeaponOptions(sheet).find(({ attack }) => attack.id === action.weapon)
  if (!selected || (selected.ammoRequired ? !selected.ammo.some(({ key }) => key === action.ammo) : action.ammo !== undefined)) return
  return selected
}
