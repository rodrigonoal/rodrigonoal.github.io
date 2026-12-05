import type { Beast } from '../catalog/beasts'
import { damageAffinity } from './damage-play'
import type { ResistanceEffects } from './damage-play'
import type { CreatureSize } from './size-play'
import type { TableBeastProfile } from './polymorph-potion'

// Alpha 4 p. 17. Only Rest resets the two travel Shifts before Fatigue.
export const travelShiftsBeforeFatigue = 2

export const temperatures = ['cold', 'heat'] as const
export type Temperature = typeof temperatures[number]

// Alpha 4 pp. 10, 85 and 88. Damage immunity also grants automatic success.
export function temperatureProtection(beast: Beast | undefined, resistance: ResistanceEffects | undefined, iceSkinRounds: number, profile?: TableBeastProfile) {
  return {
    cold: !!(iceSkinRounds || resistance?.cold || damageAffinity({ kind: 'cold' }, beast, false, profile).immune),
    heat: !!(resistance?.fire || damageAffinity({ kind: 'fire' }, beast, false, profile).immune),
  }
}

export function iceSkinFits(size: CreatureSize | undefined) {
  return !size || size === 'Small' || size === 'Medium'
}
