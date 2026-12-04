import type { HeroClass } from '../catalog/people'
import { perkById } from './abilities'
import { deriveCharacter } from './character'
import type { Character } from './character'
import { skillIds, skills, statIds } from './choices'
import type { Decisions, Skill, Stat } from './choices'

// Suggestions for play, based on each class's training, casting skill, and role.
export const classSkillPins: Partial<Record<string, readonly [Skill, Skill, Skill]>> = {
  alchemist: ['craft', 'arcana', 'medicine'],
  barbarian: ['melee', 'survival', 'brawl'],
  bard: ['performance', 'influence', 'finesse'],
  dancer: ['finesse', 'performance', 'sneak'],
  druid: ['survival', 'mysticism', 'detect'],
  fighter: ['melee', 'ranged', 'detect'],
  gunslinger: ['ranged', 'detect', 'survival'],
  hunter: ['ranged', 'survival', 'melee'],
  luminary: ['mysticism', 'influence', 'medicine'],
  magus: ['arcana', 'melee', 'craft'],
  merchant: ['craft', 'influence', 'finesse'],
  pugilist: ['brawl', 'influence', 'melee'],
  revelator: ['leadership', 'melee', 'influence'],
  rogue: ['finesse', 'sneak', 'detect'],
  sorcerer: ['influence', 'arcana', 'leadership'],
  vanguard: ['melee', 'brawl', 'detect'],
  witch: ['mysticism', 'craft', 'detect'],
  wizard: ['arcana', 'mysticism', 'craft'],
}

// Key Stat in the Playing panels, pp. 29–63. The lowest priority is an app suggestion.
export const attributePriorities: Record<string, { key: Stat[][]; low: Stat }> = {
  alchemist: { key: [['reason']], low: 'presence' },
  barbarian: { key: [['might']], low: 'reason' },
  bard: { key: [['presence']], low: 'might' },
  dancer: { key: [['dexterity']], low: 'might' },
  druid: { key: [['awareness']], low: 'presence' },
  fighter: { key: [['might', 'awareness']], low: 'presence' },
  gunslinger: { key: [['awareness']], low: 'might' },
  hunter: { key: [['awareness']], low: 'presence' },
  luminary: { key: [['awareness']], low: 'might' },
  magus: { key: [['reason']], low: 'presence' },
  merchant: { key: [['luck', 'reason']], low: 'awareness' },
  pugilist: { key: [['might']], low: 'reason' },
  revelator: { key: [['might', 'presence']], low: 'reason' },
  rogue: { key: [['dexterity', 'awareness'], ['luck']], low: 'might' },
  sorcerer: { key: [['presence'], ['might']], low: 'dexterity' },
  vanguard: { key: [['might']], low: 'reason' },
  witch: { key: [['awareness']], low: 'might' },
  wizard: { key: [['reason']], low: 'might' },
}

function shuffle<T>(values: readonly T[], random: () => number) {
  const shuffled = [...values]
  for (let index = shuffled.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1))
    const last = shuffled[index]
    shuffled[index] = shuffled[other]
    shuffled[other] = last
  }
  return shuffled
}

export function assignClassAttributes(values: readonly number[], heroClass: HeroClass, potential: Decisions['potential'], random: () => number) {
  const { key, low } = attributePriorities[heroClass.id]
  const primary = key.flatMap((group) => shuffle(group, random))
  const secondary = [...new Set<Stat>(heroClass.trainings.map((skill) => skills[skill as Skill].stat))]
    .filter((stat) => stat !== low && !primary.includes(stat))
  const rest = statIds.filter((stat) => stat !== low && !primary.includes(stat) && !secondary.includes(stat))
  const order = [...primary, ...shuffle(secondary, random), ...shuffle(rest, random), low]
  const available = [...values].sort((a, b) => b - a)
  return Object.fromEntries(order.map((stat) => {
    const index = stat === potential ? available.findIndex((value) => value < 7) : 0
    const [value] = available.splice(index < 0 ? 0 : index, 1)
    return [stat, value]
  })) as Record<Stat, number>
}

export function suggestTrainings(state: Decisions, sheet: Character, random: () => number) {
  let current = sheet
  const draft = { ...state, trainings: { ...state.trainings } }
  const rolls: { skill: Skill; sides: number; face: number }[] = []
  const required = state.rulings.ancestryGrant === 'grant-without-training' ? []
    : sheet.ancestry?.perks?.flatMap((perk) => perkById.get(perk)?.requires.flatMap((rule) => rule.kind === 'training' ? [rule.any] : []) ?? []) ?? []

  while (true) {
    const ancestrySlot = (state.ancestry === 'human' || state.ancestry === 'elf') && !draft.ancestryTraining
    const slots = Array.from({ length: current.trainingCount ?? 0 }, (_, index) => index)
    const reasonSlot = slots.find((index) => !draft.trainings[index])
    if (!ancestrySlot && reasonSlot === undefined) break
    const existing = new Set([draft.ancestryTraining, ...Object.values(draft.trainings), ...current.trainings.keys()])
    const available = skillIds.filter((skill) => !existing.has(skill))
    if (!available.length) break

    const requiredTraining = required.find((group) => !group.some((skill) => current.trainings.has(skill as Skill))
      && group.some((skill) => available.includes(skill as Skill)))
    const eligible = requiredTraining ? available.filter((skill) => requiredTraining.includes(skill)) : available
    const score = (skill: Skill) => current.attributes[skills[skill].stat] ?? -Infinity
    const highest = Math.max(...eligible.map(score))
    const tied = eligible.filter((skill) => score(skill) === highest)
    const face = tied.length === 1 ? 1 : Math.floor(random() * tied.length) + 1
    const skill = tied[face - 1]
    if (ancestrySlot) draft.ancestryTraining = skill
    else if (reasonSlot !== undefined) draft.trainings[reasonSlot] = skill
    rolls.push({ skill, sides: tied.length, face })
    current = deriveCharacter(draft)
  }
  return { trainings: draft.trainings, ancestryTraining: draft.ancestryTraining, rolls }
}
