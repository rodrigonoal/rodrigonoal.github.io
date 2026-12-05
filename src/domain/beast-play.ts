import { beasts, maxBeastHitDice } from '../catalog/beasts'
import type { Beast } from '../catalog/beasts'
import { roundsPer } from './condition-effects'

export const formDurations = ['round', 'focus', 'continual'] as const
export type FormDuration = typeof formDurations[number]
export type BeastForm = { beast: string; duration: FormDuration }

// Alpha 4 p. 127 combines two sizes of Dog in a single stat block.
export const beastForms = beasts.flatMap((beast): Beast[] => {
  if (beast.id !== 'dog') return [beast]
  return [
    { id: 'dog-small', size: 'Small', name: 'Cão pequeno', original: 'Small Dog', threat: '0.2', hp: '1', speed: "30'", morale: '3', bite: '1 (1)' },
    { id: 'dog-medium', size: 'Medium', name: 'Cão médio', original: 'Medium Dog', threat: '0.5', hp: '4', speed: "40'", morale: '7', bite: '2 (d4)' },
  ].map(({ speed, morale, bite, ...variant }) => ({
    ...beast, ...variant, hitDice: '1',
    stats: { Speed: speed, Morale: morale, Zone: beast.stats.Zone, '# Appearing': beast.stats['# Appearing'], Armor: beast.stats.Armor },
    actions: [{ en: `Bite [Melee Attack]: ${bite}`, pt: `Mordida [Ataque corpo a corpo]: ${bite}` }],
  }))
})

const byId = new Map(beastForms.map((beast) => [beast.id, beast]))
export const beastById = (id: string) => byId.get(id)

export function isFormDuration(value: unknown): value is FormDuration {
  return formDurations.some((duration) => duration === value)
}

export function isBeastForm(value: unknown): value is BeastForm {
  if (!value || typeof value !== 'object') return false
  const { beast, duration } = value as Record<string, unknown>
  return typeof beast === 'string' && byId.has(beast) && isFormDuration(duration)
}

export function eligibleBeast(id: string, level: number) {
  const beast = byId.get(id)
  return beast && beast.hd <= maxBeastHitDice(level) ? beast : undefined
}

export function beastMovement(beast: Beast) {
  return Number.parseInt(beast.stats.Speed, 10)
}

export function beastFlySpeed(beast: Beast | undefined) {
  const speed = beast?.stats.Speed
  const fly = speed?.match(/\bFly (\d+)'/)
  return fly ? Number(fly[1]) : /\bFly\b/.test(speed ?? '') && beast ? beastMovement(beast) : 0
}

export function beastArmor(beast: Beast) {
  return Number.parseInt(beast.stats.Armor, 10)
}

const breathRounds: Readonly<Record<string, number>> = {
  'alligator-crocodile': roundsPer.hour, 'alligator-crocodile-giant': roundsPer.hour,
  'whale-blue': 2 * roundsPer.hour, 'whale-killer': 2 * roundsPer.hour,
}
export const beastBreathLimit = (beast?: Beast) => beast ? breathRounds[beast.id] ?? 0 : 0
