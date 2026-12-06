import { creatureProfiles } from './creature-profiles'
import { creatureActions } from './creature-actions'
import type { CreatureProfile } from './creature-profiles'
import profileFacts from './gm-reference-profile-facts.json'
import profileExtensions from './gm-reference-profile-extensions.json'
import { gmProfilesPt } from './gm-reference-profile-pt'

type ProfileBase = Omit<CreatureProfile, 'stats' | 'hp' | 'hd'> & { hp: number | string | null; hd: number | null }
type SourceFacts = { threat: string; stats: Record<string, string>; actions: string[]; description?: string }
const facts: Record<string, SourceFacts> = profileFacts
const extensions: Record<string, Omit<ProfileBase, 'id'>> = profileExtensions

export const creatureDamage = [
  ['Acid', 'Ácido'], ['Blunt', 'Contusão'], ['Cold', 'Frio'], ['Fire', 'Fogo'], ['Magic', 'Magia'], ['Physical', 'Físico'],
  ['Pierce', 'Perfuração'], ['Poison', 'Veneno'], ['Shock', 'Choque'], ['Slash', 'Corte'],
] as const
export const creatureMovement = [
  ['Climb', 'Escalar'], ['Cling', 'Aderir'], ['Fly', 'Voar'], ['Glide', 'Planar'], ['Phase', 'Movimento em Fase'], ['Swim', 'Nadar'],
] as const
export const creatureZones: Record<string, string> = { Frontline: 'Vanguarda', Midline: 'Linha Intermediária', Backline: 'Retaguarda' }
export const creatureStatNames: Record<string, string> = {
  HD: 'Dados de Vida', Speed: 'Velocidade', Zone: 'Zona', Morale: 'Moral', '# Appearing': 'Quantidade encontrada', Senses: 'Sentidos',
  Armor: 'Armadura', Immune: 'Imunidades', Weak: 'Fraquezas', 'Status Immunities': 'Imunidades a Estados', Resistant: 'Resistências',
}
const recognizedTypes = /\b(?:Artificial|Beast|Cryptid|Fae|Humanlike|Outer|Primordial|Undead|Beyonder|Divine|Djinn|Hellspawn|Plant|Shapechanger|Slime|Wyrm)\b/g
const values = (value: string | number | null | undefined) => String(value ?? '').split('/').flatMap((part) => {
  const parsed = Number.parseFloat(part)
  return Number.isFinite(parsed) ? [parsed] : []
})
const sourceLinks: Record<string, string[]> = {
  dungeonheart: ['dungeonheart-invocacao'], 'flail-snail': ['concha-refletora'], tarrasque: ['carapaca-refletora'],
  'sphinx-archon': ['esfinge-distorcao'], 'grim-reaper': ['baralho-muitas-coisas'], angel: ['anjo-dominador'], ogler: ['ogler-raios'], lich: ['lich-dominador'],
}

export const gmReferenceProfiles = [...creatureProfiles, ...Object.entries(extensions).map(([id, entry]) => ({ ...entry, id }))].map((profile) => {
  const source = facts[profile.id]
  const { stats, threat, actions, description } = source
  const moves = creatureMovement.filter(([original]) => new RegExp(`\\b${original}\\b`, 'i').test(stats.Speed ?? '')).map(([id]) => id)
  const endOfActions = actions.indexOf('ABILITIES')
  const attacks = endOfActions === -1 ? actions : actions.slice(0, endOfActions)
  const hasTypedDamage = (name: string) => attacks.some((line) => new RegExp(`\\b${name} (?:damage|dmg)\\b|\\b(?:damage|dmg) (?:is|of type) ${name}\\b`, 'i').test(line))
  const damage = creatureDamage.filter(([id]) => hasTypedDamage(id)).map(([id]) => id)
  const existing = creatureActions[profile.id]
  const translation = gmProfilesPt[profile.id] ?? (profile.beast ? [...profile.beast.actions, ...profile.beast.abilities].map(({ pt }) => pt)
    : [...existing?.actions ?? [], ...existing?.abilities ?? []].map(({ pt }) => `${pt.name}: ${pt.text}`))

  return { ...profile, stats, threat, description, actions, translation, moves, damage,
    types: [...profile.type.matchAll(recognizedTypes)].map(([type]) => type),
    boss: profile.id === 'dungeonheart',
    links: sourceLinks[profile.id] ?? [],
    numbers: { hd: values(stats.HD?.split(' ')[0] ?? profile.hd), hp: values(profile.hp), threat: values(threat), armor: values(stats.Armor), morale: values(stats.Morale) },
  }
})

export type GmReferenceProfile = typeof gmReferenceProfiles[number]
export type GmProfileNumber = keyof GmReferenceProfile['numbers']
export const gmReferenceProfileById = new Map(gmReferenceProfiles.map((profile) => [profile.id, profile]))
