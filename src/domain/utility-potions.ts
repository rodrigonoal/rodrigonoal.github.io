import { between, roundsPer } from './condition-effects'
import type { ConditionEffect } from './condition-effects'
import { itemById } from './gear'
import { potionRanks, potionSupply } from './supplies'
import type { PotionRank } from './supplies'
import { mindPotionFamilies } from './mind-potions'

const hourPotions = ['freedom', 'clearbreath', 'longbreath', 'flying', 'levitation', 'gaseous', 'giant-strength', 'growth', 'diminution',
  ...mindPotionFamilies] as const
type HourPotion = typeof hourPotions[number]
type TimedPotion = { family: HourPotion } | { family: 'ice-skin' } | { family: 'invulnerability' | 'speed'; rank: PotionRank }
type StatusPotion = { family: 'invisibility' } | { family: 'anger'; rank: PotionRank }
export type UtilityPotion = TimedPotion | StatusPotion
type RankedPotionDose = { rank: PotionRank; remaining: number }
export type UtilityPotions = Partial<Record<HourPotion, number>> & {
  'ice-skin'?: number
  invulnerability?: RankedPotionDose
  speed?: RankedPotionDose[]
}

const invulnerabilityTime = roundsPer.minute + roundsPer.day
const invisibilityPotion = 'potion-invisibility'
const rankedFamilies = ['invulnerability', 'speed', 'anger'] as const
const unrankedItems = {
  freedom: 'potion-freedom', clearbreath: 'clearbreath', longbreath: 'longbreath', invisibility: invisibilityPotion,
  flying: 'potion-flying', levitation: 'potion-levitation', gaseous: 'potion-gaseous-form', 'ice-skin': 'ice-skin',
  'giant-strength': 'potion-giant-strength', growth: 'potion-growth', diminution: 'potion-diminution',
  clairaudience: 'potion-clairaudience', clairvoyance: 'potion-clairvoyance', esp: 'potion-esp',
  'control-beast': 'potion-control-beast', 'control-person': 'potion-control-person', 'control-monster': 'potion-control-monster',
} as const
export const potionFlySpeed = 120
export const freedomImmunities = ['restrained', 'paralyzed'] as const
const items = new Map<string, UtilityPotion>([
  ...([...hourPotions, 'ice-skin', 'invisibility'] as const).map((family) => [unrankedItems[family], { family }] as const),
  ...rankedFamilies.flatMap((family) => potionRanks.map((rank) =>
    [potionSupply(family, rank), { family, rank }] as const)),
])
export const utilityPotionByItem = (id: string) => items.get(id)
export const utilityPotionItem = (potion: UtilityPotion) =>
  'rank' in potion ? potionSupply(potion.family, potion.rank) : unrankedItems[potion.family]

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const isRank = (value: unknown): value is PotionRank => potionRanks.some((rank) => value === rank)
export const isUtilityPotion = (value: unknown): value is UtilityPotion => isRecord(value) &&
  (hourPotions.some((family) => family === value.family) || value.family === 'invisibility' || value.family === 'ice-skin' ? value.rank === undefined
    : rankedFamilies.some((family) => family === value.family) && isRank(value.rank))

export const isStatusPotion = (potion: UtilityPotion): potion is StatusPotion => potion.family === 'anger' || potion.family === 'invisibility'
export const angerDie = (rank: PotionRank) => ([4, 6, 8] as const)[rank - 1]

export function potionStatus(potion: StatusPotion, durationRoll?: number): ConditionEffect | undefined {
  const source = utilityPotionItem(potion)
  if (potion.family === 'invisibility') {
    if (durationRoll === undefined) return { id: 'invisible', source, duration: { kind: 'rounds', remaining: roundsPer.hour } }
    return
  }
  const sides = angerDie(potion.rank)
  if (durationRoll === undefined) return { id: 'berserk', source, duration: { kind: 'countdown', sides } }
  if (between(durationRoll, 1, sides)) return { id: 'berserk', source, duration: { kind: 'rounds', remaining: durationRoll } }
}

export const potionInvisibility = (effect: ConditionEffect) => effect.id === 'invisible' && effect.source === invisibilityPotion
export const potionAnger = (effect: ConditionEffect) => effect.id === 'berserk' && items.get(effect.source)?.family === 'anger'
export function potionStatusSource(source: string, english: boolean) {
  const potion = items.get(source)
  const item = potion && isStatusPotion(potion) ? itemById.get(source) : undefined
  return item ? english ? item.original : item.name : source
}

const isTimedDose = (dose: unknown, limit: number) => isRecord(dose) && isRank(dose.rank) && between(dose.remaining, 1, limit)

export function isUtilityPotions(value: unknown): value is UtilityPotions {
  return isRecord(value)
    && hourPotions.every((family) => value[family] === undefined || between(value[family], 1, roundsPer.hour))
    && (value['ice-skin'] === undefined || between(value['ice-skin'], 1, roundsPer.shift))
    && (value.invulnerability === undefined || isTimedDose(value.invulnerability, invulnerabilityTime))
    && (value.speed === undefined || Array.isArray(value.speed) && value.speed.every((dose) => isTimedDose(dose, roundsPer.hour)))
}

export function potionEffects(potions: UtilityPotions | undefined) {
  const invulnerability = potions?.invulnerability
  const armoredRounds = invulnerability ? Math.max(0, invulnerability.remaining - roundsPer.day) : 0
  return {
    armoredRounds,
    invulnerabilityRank: invulnerability?.rank,
    waitRounds: invulnerability && !armoredRounds ? invulnerability.remaining : 0,
    armorAndSaveBonus: invulnerability && armoredRounds ? invulnerability.rank : 0,
    speedBonus: 5 * (potions?.speed?.reduce((total, dose) => total + dose.rank, 0) ?? 0),
    speedDoses: potions?.speed ?? [],
    freedomRounds: potions?.freedom ?? 0,
    clearbreathRounds: potions?.clearbreath ?? 0,
    longbreathRounds: potions?.longbreath ?? 0,
    flyingRounds: potions?.flying ?? 0,
    levitationRounds: potions?.levitation ?? 0,
    gaseousRounds: potions?.gaseous ?? 0,
    iceSkinRounds: potions?.['ice-skin'] ?? 0,
    giantStrengthRounds: potions?.['giant-strength'] ?? 0,
    growthRounds: potions?.growth ?? 0,
    diminutionRounds: potions?.diminution ?? 0,
    mindPotions: mindPotionFamilies.flatMap((family) => {
      const remaining = potions?.[family]
      return remaining ? [{ family, item: unrankedItems[family], remaining }] : []
    }),
  }
}

export function startUtilityPotion(potions: UtilityPotions | undefined, potion: TimedPotion): UtilityPotions | undefined {
  switch (potion.family) {
    case 'freedom':
    case 'clearbreath':
    case 'flying':
    case 'levitation':
    case 'gaseous':
    case 'giant-strength':
    case 'growth':
    case 'diminution':
    case 'clairaudience':
    case 'clairvoyance':
    case 'esp':
    case 'control-beast':
    case 'control-person':
    case 'control-monster':
    case 'longbreath': return { ...potions, [potion.family]: roundsPer.hour }
    case 'ice-skin': return { ...potions, 'ice-skin': roundsPer.shift }
    case 'speed': return { ...potions, speed: [...potions?.speed ?? [], { rank: potion.rank, remaining: roundsPer.hour }] }
    case 'invulnerability': return potions?.invulnerability ? undefined
      : { ...potions, invulnerability: { rank: potion.rank, remaining: invulnerabilityTime } }
  }
}

export function elapseUtilityPotions(potions: UtilityPotions | undefined, elapsed: number): UtilityPotions | undefined {
  if (!potions || !elapsed) return potions
  const hourEffects: UtilityPotions = {}
  for (const family of hourPotions) {
    const remaining = (potions[family] ?? 0) - elapsed
    if (remaining > 0) hourEffects[family] = remaining
  }
  const iceSkinRemaining = (potions['ice-skin'] ?? 0) - elapsed
  if (iceSkinRemaining > 0) hourEffects['ice-skin'] = iceSkinRemaining
  const priorArmor = potions.invulnerability
  const invulnerability = priorArmor && priorArmor.remaining > elapsed ? { ...priorArmor, remaining: priorArmor.remaining - elapsed } : undefined
  const speed = potions.speed?.flatMap((dose) => dose.remaining > elapsed ? [{ ...dose, remaining: dose.remaining - elapsed }] : [])
  return Object.keys(hourEffects).length || invulnerability || speed?.length
    ? { ...hourEffects, invulnerability, speed: speed?.length ? speed : undefined } : undefined
}
