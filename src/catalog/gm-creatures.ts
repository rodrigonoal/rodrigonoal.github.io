import { creatureProfiles } from './creature-profiles'
import actionData from './gm-creature-actions.json'

// Alpha 4 bestiary. These rows index action names, types and damage where printed directly,
// along with Morale. The source page carries the full action and ability descriptions.
type Action = [name: string, type: string, damage: string]
const actions = actionData as unknown as Record<string, [morale: number | null, actions: Action[]]>
export const gmCreatures = creatureProfiles.map((profile) => {
  const [morale, attacks] = actions[profile.id]
  const armor = Number.parseInt(profile.stats.Armor ?? '', 10)
  return { ...profile, morale, attacks, armor: Number.isFinite(armor) ? armor : null }
})
export const gmCreatureById = new Map(gmCreatures.map((entry) => [entry.id, entry]))
export type GmCreature = typeof gmCreatures[number]

export function creatureVariants(profile: GmCreature) {
  if (profile.beast?.size === '[Small/Medium]') {
    const hp = String(profile.hp).split('/').map(Number)
    const morale = profile.beast.stats.Morale?.split('/').map(Number)
    return [
      { size: 'Small', hp: hp[0], morale: morale?.[0] ?? profile.morale },
      { size: 'Medium', hp: hp[1], morale: morale?.[1] ?? profile.morale },
    ]
  }
  return [{ size: profile.size, hp: Number(profile.hp), morale: profile.morale }]
}

const actionTypes: Record<string, string> = {
  'Melee Attack': 'Armas Brancas', 'Ranged Attack': 'À distância', Attack: 'Ataque',
  Cast: 'Conjurar', Use: 'Usar', Rush: 'Correr', Ability: 'Habilidade',
  Action: 'Ação', Endure: 'Fortitude', Reflex: 'Reflexos', Will: 'Vontade',
}
export const actionType = (type: string, english: boolean) => english ? type : actionTypes[type] ?? type
