import { maxBeastHitDice } from '../catalog/beasts'
import { eligibleCreature } from '../catalog/creature-profiles'
import type { CreatureProfile, CreatureUse } from '../catalog/creature-profiles'
import { supportedLevel } from './progress'

export type PlayerCreatureUse = Exclude<CreatureUse, 'polymorph' | 'raise'>

export const bestiaryLimits: Record<PlayerCreatureUse, number> = {
  druid: maxBeastHitDice(supportedLevel),
  summon: supportedLevel,
  companion: supportedLevel,
  familiar: 1,
}

export function eligibleBestiaryCreature(entry: CreatureProfile, use: PlayerCreatureUse) {
  return eligibleCreature(entry, use, bestiaryLimits[use])
    && (use !== 'summon' || !/\bHumanlike\b/u.test(entry.type))
}
