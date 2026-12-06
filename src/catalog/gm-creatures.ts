import { creatureProfiles } from './creature-profiles'
import type { CreatureProfile } from './creature-profiles'
import { gmReferenceProfiles } from './gm-reference-profiles'
import actionData from './gm-creature-actions.json'

// Alpha 4 bestiary. These rows index action names, types and damage where printed directly,
// along with Morale. The source page carries the full action and ability descriptions.
type Action = [name: string, type: string, damage: string]
const actions = actionData as unknown as Record<string, [morale: number | null, actions: Action[]]>
export type GmCreature = CreatureProfile & {
  morale: number | null; armor: number | null; attacks: Action[]
  referenceText?: { pt: string[]; en: string[] }
}
const libraryIds = new Set(creatureProfiles.map(({ id }) => id))
const parsedNumber = (text: string | undefined) => {
  const parsed = Number.parseInt(text ?? '', 10)
  return Number.isFinite(parsed) ? parsed : null
}

export const gmCreatures: GmCreature[] = creatureProfiles.map((profile) => {
  const [morale, attacks] = actions[profile.id]
  return { ...profile, morale, attacks, armor: parsedNumber(profile.stats.Armor) }
})
for (const { id, name, original, page, size, type, hd, hp, stats, translation, actions: printed } of gmReferenceProfiles) {
  if (libraryIds.has(id) || hd === null || typeof hp !== 'number' || !Number.isInteger(hp) || hp < 1) continue
  const en: string[] = []
  for (const line of printed) {
    if (['ACTIONS', 'ABILITIES', 'VARIANTS'].includes(line)) continue
    if (line.includes(':') || !en.length) en.push(line)
    else en[en.length - 1] += ' ' + line
  }
  gmCreatures.push({ id, name, original, page, size, type, hd, hp, stats,
    armor: parsedNumber(stats.Armor), morale: parsedNumber(stats.Morale), attacks: [],
    referenceText: { pt: translation.length ? translation : en, en } })
}
export const gmCreatureById = new Map(gmCreatures.map((entry) => [entry.id, entry]))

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
