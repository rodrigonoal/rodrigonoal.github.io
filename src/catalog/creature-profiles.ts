import { beasts } from './beasts'
import type { Beast } from './beasts'
import summonProfiles from './summon-profiles.json'

export type CreatureUse = 'summon' | 'familiar' | 'companion' | 'druid' | 'polymorph' | 'raise'
export type CreatureStats = {
  Speed?: string; Senses?: string; Armor?: string; Immune?: string; Weak?: string; 'Status Immunities'?: string
}

export type CreatureProfile = {
  id: string; name: string; original: string; page: number; size: string; type: string
  hd: number; hp: number | string; stats: CreatureStats; beast?: Beast
}

type SummonRow = [id: string, original: string, name: string, page: number, size: string, type: string, hd: number, hp: number, stats: CreatureStats]

// The Alpha 4 profiles provide fixed player-facing facts. Threat, enemy behavior and encounter data are omitted.
export const creatureProfiles: CreatureProfile[] = [
  ...beasts.map((beast) => ({
    id: beast.id, name: beast.name, original: beast.original, page: beast.page, size: beast.size,
    type: 'Beast', hd: beast.hd, hp: beast.hp, stats: beast.stats, beast,
  })),
  ...(summonProfiles as SummonRow[]).map(([id, original, name, page, size, type, hd, hp, stats]) =>
    ({ id, original, name, page, size, type, hd, hp, stats })),
]

export const isBeastType = ({ type }: Pick<CreatureProfile, 'type'>) => /\bBeast\b/u.test(type)

export function eligibleCreature({ size, type, hd }: CreatureProfile, use: CreatureUse, hitDiceLimit: number) {
  if (use === 'familiar') return hd === 1 && (size === 'Small' || size === '[Small/Medium]')
  if (hd > hitDiceLimit) return false
  if (use === 'raise') return !/\b(?:Artificial|Undead)\b/u.test(type)
  return use === 'summon' || isBeastType({ type })
}
