import type { Decisions } from '../../src/domain/choices'
import type { LevelChoices, RecordedAdvance } from '../../src/domain/progress'
import { buyer } from './purchases'

export function advancedPlayClass(heroClass: 'sorcerer' | 'revelator' | 'bard' | 'rogue' | 'druid' | 'luminary' | 'alchemist' | 'wizard' | 'barbarian' | 'vanguard' | 'gunslinger' | 'pugilist', toLevel: number): Decisions {
  const firstSpells = {
    sorcerer: ['burn', 'ward', 'sleep', 'light'],
    wizard: ['burn', 'ward', 'sleep', 'light'],
    revelator: ['burn', 'ward'],
    luminary: ['burn', 'ward', 'sleep'],
    druid: ['burn'],
    bard: [],
    rogue: [],
    alchemist: [],
    barbarian: [],
    vanguard: [],
    gunslinger: [],
    pugilist: [],
  }[heroClass]
  const spells = Object.fromEntries(firstSpells.map((id, index) => [`class-${index + 1}`, id]))
  const attributes = ['might', 'might', 'might', 'dexterity', 'awareness', 'presence', 'presence'] as const
  const newSpells = ['aqua', 'blink', 'guide', 'mend', 'life', 'animate']
  const newFormulas = ['alchemists-fire', 'antitoxin', 'acid-defoliator', 'adhesive']
  const advances: RecordedAdvance[] = []
  for (let level = 2; level <= toLevel; level++) {
    const choices: LevelChoices = level % 2 === 0 ? { stat: attributes[level / 2 - 1] } : { perk: { id: 'pack-mule' } }
    if ((heroClass === 'sorcerer' || heroClass === 'luminary' || heroClass === 'wizard') && level % 2 === 1) choices.spell = newSpells[(level - 3) / 2]
    if ((heroClass === 'revelator' || heroClass === 'druid') && (level - 1) % 3 === 0) choices.spell = newSpells[(level - 4) / 3]
    if (heroClass === 'alchemist' && (level - 1) % 3 === 0) choices.formula = newFormulas[(level - 4) / 3]
    advances.push({ method: 'quick', choices })
  }
  return {
    ...buyer, heroClass, spells,
    ...(heroClass === 'alchemist' && { formulas: ['acid-basic', 'acid-oxidizing', 'oil-basic', 'oil-anointing'] }),
    trainings: { 0: heroClass === 'vanguard' || heroClass === 'pugilist' ? 'detect' : 'brawl',
      1: heroClass === 'druid' ? 'detect' : heroClass === 'barbarian' ? 'medicine' : 'survival' },
    perks: { ...buyer.perks, ...(heroClass === 'bard' && { 'class-bard': { id: 'bookworm' } }) },
    play: { hp: 4, luck: 4, mana: heroClass === 'sorcerer' || heroClass === 'luminary' || heroClass === 'wizard' ? 4 : heroClass === 'revelator' || heroClass === 'druid' ? 2 : undefined,
      fatigue: 0, conditions: [], breatherUsed: false },
    progress: { method: 'quick', xp: 15, milestones: 0, advances },
  }
}

export function supportCaster(): Decisions {
  const hero = advancedPlayClass('revelator', 3)
  return {
    ...hero,
    base: { might: 3, dexterity: 6, awareness: 6, reason: 4, presence: 4, luck: 3 },
    perks: { initial: { id: 'sage' } },
    progress: { ...hero.progress!, advances: [
      hero.progress!.advances[0], { method: 'quick', choices: { perk: { id: 'rally' } } },
    ] },
  }
}
