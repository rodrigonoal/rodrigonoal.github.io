// Classify each perk by its main benefit. Its prerequisites are indexed separately.
export const perksByPurpose = {
  attack: [
    'akimbo-trigger', 'ambusher', 'beat-rush', 'bravado', 'bully', 'check-hook',
    'cross-counter', 'cryptozoologist', 'drunken-master', 'dusted-knuckle',
    'heavy-arms', 'instant-weapon', 'interceptor', 'knife-juggler', 'mage-slayer',
    'marksmanship', 'mounted-combatant', 'poisoner', 'quick-draw', 'ricochet',
    'sentinel', 'sharpshooter', 'steady-aim', 'strategist', 'ungarmax',
  ],
  protection: [
    'abjurer', 'assured-healer', 'briar-healer', 'fallaway-reverse', 'grim-harvest',
    'guardian-angel', 'inspiring-presence', 'master-chef', 'medic', 'mithridatism',
    'panache', 'patience', 'perfect-parry', 'protector', 'second-wind', 'selfless',
    'situational-awareness', 'tough', 'unfailing-guidance',
  ],
  magic: [
    'athame', 'cardistry', 'celestial-illuminator', 'conjurer', 'esoteric-recall',
    'familiar', 'gish', 'harmonic-resonance', 'ice-knife', 'infesting-burst',
    'magical-secret', 'medium', 'mesmer', 'necromancer', 'reanimator', 'ritualist',
    'salbenist', 'shapechanger', 'snareroot-trapper', 'storm-raiser', 'telepath',
    'transvection', 'vehement-magic', 'witchsight',
  ],
  exploration: [
    'animal-companion', 'archaeologist', 'cat-like-reflexes', 'chicanery', 'climber',
    'endless-stamina', 'fluid-motion', 'infravision', 'master-breaker', 'natural-instinct',
    'peerless-athlete', 'scout', 'sixth-sense', 'skirmisher', 'swimmer',
    'treads-lightly', 'vigilance', 'wander-the-wooded', 'water-walker',
  ],
  resources: [
    'advancement', 'arcane-artisan', 'bookworm', 'deft-hands', 'favors-the-bold',
    'heightened-cognition', 'heightened-intellect', 'limit-break', 'master-artisan',
    'new-training', 'pack-mule', 'quality-assurance', 'resourceful', 'sage',
    'secret-of-mana',
  ],
  social: [
    'diplomat', 'extrovert', 'heightened-magnetism', 'impersonator',
    'provoker', 'rally', 'silver-tongued', 'vituperation',
  ],
} as const

export type PerkPurpose = keyof typeof perksByPurpose

const purposes = Object.keys(perksByPurpose) as PerkPurpose[]
const purposeById = new Map<string, PerkPurpose>(
  purposes.flatMap((purpose) => perksByPurpose[purpose].map((id) => [id, purpose] as const)),
)

export function purposeOfPerk(id: string) {
  return purposeById.get(id)
}
